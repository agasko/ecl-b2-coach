import { useEffect, useMemo, useState } from 'react';
import { ECL_B2_TOPICS } from '../data/eclTopics';
import { CONTEXT_LEXICON } from '../data/lexiconAndShield';
import { TEMPLATE_PHRASES, WRITING_GENRES } from '../data/writingData';
import {
  buildClozeSentence,
  buildScrambleTiles,
  createCard,
  estimateReviewMinutes,
  getDueQueue,
  levenshtein,
  normalizeEnglishAnswer,
  previewIntervals,
  speakEnglish,
  splitWordIntoSyllableHints,
} from '../utils/fsrsEngine';
import { lookupWordInContext } from '../utils/geminiService';
import { formatMinutesPrecise } from '../utils/storageAndTimer';
import { IconVolume } from './Icons';

const STAGE_LABELS = {
  1: '1. Felismerés (Multiszenzoros)',
  2: '2. Kontextusba illesztés',
  3: '3. Helyesírás / Mondatépítő',
  4: '4. Aktív produkció',
};

export default function LearningDbView({
  state,
  todayVocabSeconds,
  onGradeCard,
  onAddCards,
  onDeleteCard,
  onResetCardStage,
  onActiveStudyModeChange,
}) {
  const [subTab, setSubTab] = useState('review'); // 'review' | 'phrasebank' | 'manage'

  // Notify parent whether we are actively inside the Vocab/Template SRS review session
  useEffect(() => {
    onActiveStudyModeChange?.(subTab === 'review');
    return () => onActiveStudyModeChange?.(false);
  }, [subTab, onActiveStudyModeChange]);

  const dueInfo = useMemo(() => getDueQueue(state.cards || []), [state.cards]);
  const [sessionQueueIds, setSessionQueueIds] = useState(() => dueInfo.queue.map((c) => c.id));
  const [cardStartedAt, setCardStartedAt] = useState(() => Date.now());

  // Sync queue if user adds new cards or finishes them
  useEffect(() => {
    setSessionQueueIds((prev) => {
      const existingMap = new Set((state.cards || []).map((c) => c.id));
      const dueIds = dueInfo.queue.map((c) => c.id);
      const kept = prev.filter((id) => existingMap.has(id) && dueIds.includes(id));
      const extras = dueIds.filter((id) => !kept.includes(id));
      return [...kept, ...extras];
    });
  }, [dueInfo.queue, state.cards]);

  const activeCard = useMemo(
    () => (state.cards || []).find((c) => c.id === sessionQueueIds[0]) || null,
    [state.cards, sessionQueueIds]
  );

  // Per-card exercise interactive state
  const [pickedOption, setPickedOption] = useState(null);
  const [tilePickedIds, setTilePickedIds] = useState([]);
  const [typedInput, setTypedInput] = useState('');
  const [stepCompleted, setStepCompleted] = useState(false);
  const [stepFeedback, setStepFeedback] = useState(null);
  const [showMnemonic, setShowMnemonic] = useState(true);

  useEffect(() => {
    setPickedOption(null);
    setTilePickedIds([]);
    setTypedInput('');
    setStepCompleted(false);
    setStepFeedback(null);
    setCardStartedAt(Date.now());
  }, [activeCard?.id]);

  // Build deterministic 4 options for Stage 1 (HU meanings) & Stage 2 (EN chunks/words)
  const stageOptions = useMemo(() => {
    if (!activeCard) return [];
    const pool = [...(state.cards || []), ...TEMPLATE_PHRASES];
    if (activeCard.stage === 1) {
      const distractors = [];
      for (const p of pool) {
        if (p.meaningHu && p.meaningHu !== activeCard.meaningHu && !distractors.includes(p.meaningHu)) {
          distractors.push(p.meaningHu);
        }
        if (distractors.length >= 3) break;
      }
      const fallbackHu = ['elkerülhetetlen kockázat', 'hosszú távú megoldás', 'személyes meggyőződés'];
      while (distractors.length < 3) distractors.push(fallbackHu[distractors.length]);
      const all = [activeCard.meaningHu, ...distractors];
      return rotateByString(all, activeCard.id);
    }

    if (activeCard.stage === 2) {
      const cloze = buildClozeSentence(activeCard);
      const target = cloze.answer;
      const distractors = [];
      for (const key of Object.keys(CONTEXT_LEXICON)) {
        if (key !== target.toLowerCase() && key.length >= 4 && !distractors.includes(key)) {
          distractors.push(key);
        }
        if (distractors.length >= 3) break;
      }
      return rotateByString([target, ...distractors], activeCard.id);
    }
    return [];
  }, [activeCard, state.cards]);

  const clozeData = useMemo(() => (activeCard ? buildClozeSentence(activeCard) : null), [activeCard]);
  const scrambleData = useMemo(() => (activeCard ? buildScrambleTiles(activeCard) : null), [activeCard]);
  const intervals = useMemo(() => (activeCard ? previewIntervals(activeCard) : {}), [activeCard]);

  const handleStage1Pick = (opt) => {
    if (stepCompleted) return;
    setPickedOption(opt);
    const ok = opt === activeCard.meaningHu;
    setStepCompleted(true);
    setStepFeedback(
      ok
        ? { ok: true, msg: 'Helyes felismerés! Értékeld, mennyire volt könnyű, hogy az FSRS ütemezze a következő ismétlést.' }
        : { ok: false, msg: `A helyes jelentés: „${activeCard.meaningHu}”.` }
    );
  };

  const handleStage2Pick = (opt) => {
    if (stepCompleted) return;
    setPickedOption(opt);
    const ok = opt.toLowerCase() === clozeData.answer.toLowerCase();
    setStepCompleted(true);
    setStepFeedback(
      ok
        ? { ok: true, msg: `Tökéletes kontextusba illesztés! (${clozeData.answer})` }
        : { ok: false, msg: `A mondatba illő alak: „${clozeData.answer}”.` }
    );
  };

  const handleCheckStage3 = () => {
    if (!scrambleData) return;
    const built = tilePickedIds
      .map((id) => scrambleData.shuffled.find((t) => t.id === id)?.text || '')
      .join(scrambleData.mode === 'words' ? ' ' : '');
    const target =
      scrambleData.mode === 'words'
        ? scrambleData.targetWords.join(' ')
        : scrambleData.targetText;

    const ok = normalizeEnglishAnswer(built) === normalizeEnglishAnswer(target);
    setStepCompleted(true);
    setStepFeedback(
      ok
        ? { ok: true, msg: `Hibátlan felépítés: "${target}"!` }
        : { ok: false, msg: `A helyes sorrend/alak: "${target}" (a tiéd: "${built}").` }
    );
  };

  const handleCheckStage4 = () => {
    const normUser = normalizeEnglishAnswer(typedInput);
    const normTarget = normalizeEnglishAnswer(activeCard.term);
    const normLemma = normalizeEnglishAnswer(activeCard.lemma);
    if (normUser === normTarget || normUser === normLemma) {
      setStepCompleted(true);
      setStepFeedback({ ok: true, msg: 'Kiváló aktív előhívás hibátlan helyesírással!' });
      return;
    }
    const dist = Math.min(levenshtein(normUser, normTarget), levenshtein(normUser, normLemma));
    if (dist <= 2 && normUser.length >= 4) {
      setStepCompleted(true);
      setStepFeedback({
        ok: true,
        msg: `Majdnem tökéletes (apró elgépelés)! A pontos alak: "${activeCard.term}".`,
      });
      return;
    }
    setStepCompleted(true);
    setStepFeedback({
      ok: false,
      msg: `A keresett angol alak: "${activeCard.term}" (${activeCard.chunk}).`,
    });
  };

  const handleRate = (grade) => {
    if (!activeCard) return;
    const elapsedMs = Date.now() - cardStartedAt;
    onGradeCard(activeCard.id, grade, elapsedMs);
    if (grade === 1) {
      // Move to end of current queue to re-practice in same session
      setSessionQueueIds((prev) => [...prev.slice(1), prev[0]]);
    } else {
      setSessionQueueIds((prev) => prev.slice(1));
    }
  };

  // Phrasebank filters
  const [pbGenre, setPbGenre] = useState('all');
  const [pbFunc, setPbFunc] = useState('all');
  const filteredTemplates = useMemo(
    () =>
      TEMPLATE_PHRASES.filter((t) => {
        if (pbGenre !== 'all' && t.genreId !== pbGenre) return false;
        if (pbFunc !== 'all' && t.fn !== pbFunc) return false;
        return true;
      }),
    [pbGenre, pbFunc]
  );
  const templateFunctions = useMemo(
    () => ['all', ...Array.from(new Set(TEMPLATE_PHRASES.map((t) => t.fn)))],
    []
  );

  // Manage DB filters & manual adder
  const [dbSearch, setDbSearch] = useState('');
  const [dbSourceFilter, setDbSourceFilter] = useState('all');
  const [newTerm, setNewTerm] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newContext, setNewContext] = useState('');
  const [newMnemonic, setNewMnemonic] = useState('');
  const [newTopicId, setNewTopicId] = useState(5);
  const [autoFilling, setAutoFilling] = useState(false);

  const handleAutoFillManual = async () => {
    if (!newTerm.trim()) return;
    setAutoFilling(true);
    try {
      const topic = ECL_B2_TOPICS.find((t) => t.id === Number(newTopicId));
      const res = await lookupWordInContext(newTerm.trim(), newContext.trim() || newTerm.trim(), topic?.nameHu);
      if (res.meaningHu && !res.meaningHu.startsWith('Nincs a beépített')) setNewMeaning(res.meaningHu);
      if (res.mnemonicHu) setNewMnemonic(res.mnemonicHu);
    } finally {
      setAutoFilling(false);
    }
  };

  const handleCreateManualCard = (e) => {
    e.preventDefault();
    if (!newTerm.trim() || !newMeaning.trim()) return;
    onAddCards([
      createCard({
        term: newTerm.trim(),
        lemma: newTerm.trim(),
        meaningHu: newMeaning.trim(),
        contextEn: newContext.trim() || newTerm.trim(),
        mnemonicHu: newMnemonic.trim(),
        topicId: Number(newTopicId),
        sourceType: 'word',
      }),
    ]);
    setNewTerm('');
    setNewMeaning('');
    setNewContext('');
    setNewMnemonic('');
  };

  const savedTermsSet = useMemo(() => {
    const s = new Set();
    for (const c of state.cards || []) {
      s.add(c.term.toLowerCase());
      if (c.lemma) s.add(c.lemma.toLowerCase());
    }
    return s;
  }, [state.cards]);

  const estRemainingMins = estimateReviewMinutes(state.cards || [], sessionQueueIds.length);

  return (
    <div id="view-database">
      <div className="sub-tabs">
        <button
          id="subtab-db-review"
          type="button"
          className={`sub-tab-btn ${subTab === 'review' ? 'active' : ''}`}
          onClick={() => setSubTab('review')}
        >
          🧠 Esedékes Ismétlés ({sessionQueueIds.length} kártya)
        </button>
        <button
          id="subtab-db-phrasebank"
          type="button"
          className={`sub-tab-btn ${subTab === 'phrasebank' ? 'active' : ''}`}
          onClick={() => setSubTab('phrasebank')}
        >
          ✉️ 6 Műfaji Sablonfordulat-tár ({TEMPLATE_PHRASES.length})
        </button>
        <button
          id="subtab-db-manage"
          type="button"
          className={`sub-tab-btn ${subTab === 'manage' ? 'active' : ''}`}
          onClick={() => setSubTab('manage')}
        >
          🗂️ Saját Adatbázis ({state.cards.length} kártya)
        </button>
      </div>

      {/* SUBTAB 1: 4-STAGE FSRS TRAINER */}
      {subTab === 'review' && (
        <section>
          <div className="surface-card" style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 className="section-title">Tudományos 4 lépcsős FSRS Szó- és Sablontanuló</h2>
                <p className="section-subtitle">
                  Adaptív felejtési görbe + multiszenzoros kódolás + kollokációs tanulás (kognitív túlterhelés elleni napi új limit bekapcsolva)
                </p>
              </div>
              <div style={{ textAlign: 'right', fontSize: '13px' }}>
                <div>
                  Mai szóismétlési idő: <strong style={{ color: 'var(--ecl-green-dark)' }}>{formatMinutesPrecise(todayVocabSeconds)}</strong>
                </div>
                <div style={{ color: 'var(--ink-muted)' }}>
                  Hátralévő becsült idő: <strong>~{estRemainingMins} perc</strong> ({sessionQueueIds.length} db)
                </div>
              </div>
            </div>
            {dueInfo.cognitiveCapApplied && (
              <div className="alert-box alert-info" style={{ marginTop: '10px', padding: '8px 12px', fontSize: '12.5px' }}>
                🛡️ Kognitív tehervédelem aktív: az ismétlési lavina elkerülése érdekében ma legfeljebb {dueInfo.newCount} új kártyát adagolunk ({dueInfo.totalNewWaiting} várakozóból).
              </div>
            )}
          </div>

          {!activeCard ? (
            <div className="flashcard-stage" style={{ textAlign: 'center', padding: '36px 24px' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>🎉</div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--ecl-green-dark)' }}>
                Minden mára esedékes szót és sablont átismételtél!
              </h3>
              <p style={{ color: 'var(--ink-secondary)', margin: '0 0 18px' }}>
                Ma eddig <strong>{formatMinutesPrecise(todayVocabSeconds)}</strong> időt fordítottál szóismétlésre. Gyűjts új szavakat az Olvasáskészségben vagy adj hozzá új sablonfordulatokat a Phrasebankből!
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn-primary" onClick={() => setSubTab('phrasebank')}>
                  Sablonfordulatok böngészése →
                </button>
                <button type="button" className="btn-secondary" onClick={() => setSubTab('manage')}>
                  Saját kártyák megtekintése
                </button>
              </div>
            </div>
          ) : (
            <div className="flashcard-stage" id="active-fsrs-card">
              {/* Top stage indicator */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
                <div className="stage-pills">
                  {[1, 2, 3, 4].map((st) => (
                    <span
                      key={st}
                      className={`stage-pill ${
                        activeCard.stage === st ? 'current' : activeCard.stage > st ? 'done' : ''
                      }`}
                    >
                      {STAGE_LABELS[st]}
                    </span>
                  ))}
                </div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-muted)' }}>
                  {activeCard.sourceType === 'template'
                    ? '✉️ Levélsablon'
                    : activeCard.sourceType === 'error_shield'
                      ? '🛡️ Hungarizmus-pajzs'
                      : '📘 Szókincs'}
                </span>
              </div>

              {/* STAGE 1: Multisensory Dual-Coding + Meaning Recognition */}
              {activeCard.stage === 1 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--ecl-navy)' }}>
                      {activeCard.term}
                    </span>
                    <button
                      id="btn-card-speak"
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => speakEnglish(activeCard.term)}
                    >
                      <IconVolume /> Kiejtés
                    </button>
                    {!activeCard.term.includes(' ') && activeCard.term.length > 4 && (
                      <span className="syllable-chip">
                        Szótagolva: {splitWordIntoSyllableHints(activeCard.term)}
                      </span>
                    )}
                  </div>

                  {activeCard.chunk && (
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: '6px' }}>
                      Kollokáció / panel: <code>{activeCard.chunk}</code>
                    </div>
                  )}

                  {activeCard.contextEn && (
                    <p style={{ fontFamily: 'var(--font-serif)', fontSize: '16px', background: 'var(--bg-subtle)', padding: '12px 14px', borderRadius: '6px', margin: '0 0 12px' }}>
                      „{activeCard.contextEn}”
                    </p>
                  )}

                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>
                    1. lépcső — Melyik a helyes magyar jelentés ebben a környezetben?
                  </div>
                  <div className="mcq-grid">
                    {stageOptions.map((opt, idx) => (
                      <button
                        key={idx}
                        id={`btn-s1-opt-${idx}`}
                        type="button"
                        disabled={stepCompleted}
                        className={`mcq-btn ${
                          stepCompleted
                            ? opt === activeCard.meaningHu
                              ? 'correct'
                              : pickedOption === opt
                                ? 'wrong'
                                : ''
                            : ''
                        }`}
                        onClick={() => handleStage1Pick(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STAGE 2: Cloze Context Completion */}
              {activeCard.stage === 2 && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '8px' }}>
                    2. lépcső — Illeszd vissza a hiányzó angol elemet a szövegkörnyezetbe!
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginBottom: '8px' }}>
                    Magyar segítség: <strong>{activeCard.meaningHu}</strong>
                  </div>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '17px', background: 'var(--bg-subtle)', padding: '14px', borderRadius: '6px' }}>
                    {clozeData.masked}
                  </p>
                  <div className="mcq-grid">
                    {stageOptions.map((opt, idx) => (
                      <button
                        key={idx}
                        id={`btn-s2-opt-${idx}`}
                        type="button"
                        disabled={stepCompleted}
                        className={`mcq-btn ${
                          stepCompleted
                            ? opt.toLowerCase() === clozeData.answer.toLowerCase()
                              ? 'correct'
                              : pickedOption === opt
                                ? 'wrong'
                                : ''
                            : ''
                        }`}
                        onClick={() => handleStage2Pick(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STAGE 3: Guided Spelling / Chunk Tile Builder */}
              {activeCard.stage === 3 && scrambleData && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>
                    3. lépcső — Irányított helyesírás / Mondatépítő (stresszmentes betű- és szóblokkok)
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--ecl-green-dark)', marginBottom: '8px' }}>
                    {activeCard.meaningHu}
                  </div>
                  {activeCard.contextEn && (
                    <p style={{ fontSize: '13px', color: 'var(--ink-muted)', fontStyle: 'italic', margin: '0 0 10px' }}>
                      Kontextus: „{buildClozeSentence(activeCard).masked}”
                    </p>
                  )}

                  {/* Assembled area */}
                  <div
                    style={{
                      minHeight: '52px',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-subtle)',
                      border: '1.5px dashed var(--ecl-navy)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      alignItems: 'center',
                    }}
                  >
                    {tilePickedIds.length === 0 ? (
                      <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                        Kattints az alábbi blokkokra sorrendben...
                      </span>
                    ) : (
                      tilePickedIds.map((id, i) => {
                        const tile = scrambleData.shuffled.find((t) => t.id === id);
                        return (
                          <button
                            key={`${id}_${i}`}
                            type="button"
                            className="word-tile selected"
                            onClick={() =>
                              !stepCompleted &&
                              setTilePickedIds((prev) => prev.filter((_, idx) => idx !== i))
                            }
                          >
                            {tile?.text}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="tile-pool">
                    {scrambleData.shuffled.map((t) => {
                      const used = tilePickedIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={used || stepCompleted}
                          className="word-tile"
                          onClick={() => setTilePickedIds((prev) => [...prev, t.id])}
                        >
                          {t.text}
                        </button>
                      );
                    })}
                  </div>

                  {!stepCompleted && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        id="btn-s3-check"
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={tilePickedIds.length === 0}
                        onClick={handleCheckStage3}
                      >
                        Ellenőrzés
                      </button>
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => setTilePickedIds([])}
                      >
                        Újrakezdés
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 4: Active Production */}
              {activeCard.stage === 4 && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>
                    4. lépcső — Önálló aktív felidézés (írásbeli transzfer)
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--ecl-green-dark)', marginBottom: '8px' }}>
                    {activeCard.meaningHu}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginBottom: '10px' }}>
                    Kezdőbetűs segítség: <code>{activeCard.term.slice(0, 2)}...</code> ({activeCard.posHu})
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      id="input-s4-answer"
                      type="text"
                      className="input-field"
                      style={{ flex: '1 1 260px' }}
                      placeholder="Írd le fejből angolul..."
                      value={typedInput}
                      disabled={stepCompleted}
                      onChange={(e) => setTypedInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !stepCompleted && typedInput.trim()) handleCheckStage4();
                      }}
                    />
                    {!stepCompleted && (
                      <button
                        id="btn-s4-check"
                        type="button"
                        className="btn-primary"
                        disabled={!typedInput.trim()}
                        onClick={handleCheckStage4}
                      >
                        Ellenőrzés
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Feedback & Mnemonic & FSRS Rating */}
              {stepFeedback && (
                <div className={`alert-box ${stepFeedback.ok ? 'alert-success' : 'alert-danger'}`}>
                  <strong>{stepFeedback.msg}</strong>
                  {activeCard.mnemonicHu && showMnemonic && (
                    <div style={{ marginTop: '6px', fontSize: '12.5px' }}>
                      💡 <strong>Memóriafogas:</strong> {activeCard.mnemonicHu}
                    </div>
                  )}
                </div>
              )}

              {activeCard.mnemonicHu && !stepFeedback && (
                <div style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setShowMnemonic((p) => !p)}
                  >
                    {showMnemonic ? '💡 Tipp elrejtése' : '💡 Memóriafogas mutatása'}
                  </button>
                  {showMnemonic && (
                    <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginTop: '4px' }}>
                      💡 {activeCard.mnemonicHu}
                    </div>
                  )}
                </div>
              )}

              {stepCompleted && (
                <div className="fsrs-rating-bar" id="fsrs-rating-bar">
                  <button id="btn-rate-1" type="button" className="rating-btn" onClick={() => handleRate(1)}>
                    <span>Újra</span>
                    <span className="rating-sub">{intervals[1]}</span>
                  </button>
                  <button id="btn-rate-2" type="button" className="rating-btn" onClick={() => handleRate(2)}>
                    <span>Nehéz</span>
                    <span className="rating-sub">{intervals[2]}</span>
                  </button>
                  <button
                    id="btn-rate-3"
                    type="button"
                    className="rating-btn"
                    style={{ background: 'var(--ecl-green-soft)', borderColor: '#A7DAC0', color: 'var(--ecl-green-dark)' }}
                    onClick={() => handleRate(3)}
                  >
                    <span>Jó ✓</span>
                    <span className="rating-sub">{intervals[3]}</span>
                  </button>
                  <button id="btn-rate-4" type="button" className="rating-btn" onClick={() => handleRate(4)}>
                    <span>Könnyű</span>
                    <span className="rating-sub">{intervals[4]}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* SUBTAB 2: 6-GENRE TEMPLATE PHRASEBANK */}
      {subTab === 'phrasebank' && (
        <section className="surface-card" id="phrasebank-section">
          <div className="section-header">
            <div>
              <h2 className="section-title">6 Hivatalos ECL B2 Műfaj Sablonfordulat-tára</h2>
              <p className="section-subtitle">
                Ha készségszinten tudsz 15–20 ilyen keretmondatot, a 150 szavas levél közel harmada már hibátlanul megvan az első percben!
              </p>
            </div>
            {pbGenre !== 'all' && (
              <button
                id="btn-add-entire-genre-pack"
                type="button"
                className="btn-success btn-sm"
                onClick={() => {
                  const toAdd = filteredTemplates
                    .filter((t) => !savedTermsSet.has(t.term.toLowerCase()))
                    .map((t) =>
                      createCard({
                        term: t.term,
                        lemma: t.chunk,
                        posHu: `${t.fn} sablon`,
                        meaningHu: t.meaningHu,
                        chunk: t.chunk,
                        contextEn: t.contextEn,
                        mnemonicHu: t.mnemonicHu,
                        topicId: t.topicId,
                        sourceType: 'template',
                      })
                    );
                  if (toAdd.length > 0) onAddCards(toAdd);
                }}
              >
                + Műfaj összes sablonjának felvétele az FSRS-be
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <select
              id="select-pb-genre"
              className="select-field"
              style={{ maxWidth: '280px' }}
              value={pbGenre}
              onChange={(e) => setPbGenre(e.target.value)}
            >
              <option value="all">Minden ECL B2 műfaj (6)</option>
              {WRITING_GENRES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nameHu}
                </option>
              ))}
            </select>

            <select
              id="select-pb-fn"
              className="select-field"
              style={{ maxWidth: '220px' }}
              value={pbFunc}
              onChange={(e) => setPbFunc(e.target.value)}
            >
              {templateFunctions.map((fn) => (
                <option key={fn} value={fn}>
                  {fn === 'all' ? 'Minden szövegfunkció' : fn}
                </option>
              ))}
            </select>
          </div>

          <div className="two-col-equal">
            {filteredTemplates.map((tpl) => {
              const genre = WRITING_GENRES.find((g) => g.id === tpl.genreId);
              const isSaved = savedTermsSet.has(tpl.term.toLowerCase());
              return (
                <div
                  key={tpl.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--ecl-navy)', background: 'var(--ecl-navy-soft)', padding: '2px 8px', borderRadius: '999px' }}>
                        {genre?.nameHu} • {tpl.fn}
                      </span>
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => speakEnglish(tpl.term)}
                      >
                        <IconVolume />
                      </button>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--ink-primary)' }}>{tpl.term}</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ecl-green-dark)', marginTop: '4px' }}>
                      {tpl.meaningHu}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                      💡 {tpl.mnemonicHu}
                    </div>
                  </div>
                  <div>
                    <button
                      id={`btn-add-tpl-${tpl.id}`}
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={isSaved}
                      onClick={() =>
                        onAddCards([
                          createCard({
                            term: tpl.term,
                            lemma: tpl.chunk,
                            posHu: `${tpl.fn} sablon`,
                            meaningHu: tpl.meaningHu,
                            chunk: tpl.chunk,
                            contextEn: tpl.contextEn,
                            mnemonicHu: tpl.mnemonicHu,
                            topicId: tpl.topicId,
                            sourceType: 'template',
                          }),
                        ])
                      }
                    >
                      {isSaved ? '✓ Tanulási adatbázisban' : '+ FSRS sablontanulásba'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUBTAB 3: MANAGE DATABASE & MANUAL ADD */}
      {subTab === 'manage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section className="surface-card">
            <h3 className="section-title" style={{ marginBottom: '10px' }}>
              + Új saját szó vagy fordulat felvétele
            </h3>
            <form onSubmit={handleCreateManualCard} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              <input
                id="input-new-card-term"
                type="text"
                className="input-field"
                placeholder="Angol szó vagy kifejezés (pl. rely on)"
                value={newTerm}
                onChange={(e) => setNewTerm(e.target.value)}
                required
              />
              <input
                id="input-new-card-meaning"
                type="text"
                className="input-field"
                placeholder="Magyar jelentés"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                required
              />
              <input
                id="input-new-card-context"
                type="text"
                className="input-field"
                placeholder="Példamondat angolul (opcionális)"
                value={newContext}
                onChange={(e) => setNewContext(e.target.value)}
              />
              <select
                id="select-new-card-topic"
                className="select-field"
                value={newTopicId}
                onChange={(e) => setNewTopicId(Number(e.target.value))}
              >
                {ECL_B2_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id}. {t.nameHu}
                  </option>
                ))}
              </select>
              <input
                id="input-new-card-mnemonic"
                type="text"
                className="input-field"
                placeholder="Memóriafogas / vonzat tipp"
                value={newMnemonic}
                onChange={(e) => setNewMnemonic(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  id="btn-autofill-card"
                  type="button"
                  className="btn-secondary"
                  disabled={autoFilling || !newTerm.trim()}
                  onClick={handleAutoFillManual}
                >
                  {autoFilling ? '...' : 'AI/Szótár kitöltés'}
                </button>
                <button id="btn-submit-new-card" type="submit" className="btn-success">
                  Mentés
                </button>
              </div>
            </form>
          </section>

          <section className="surface-card">
            <div className="section-header">
              <h3 className="section-title">Saját kártyák ({state.cards.length} db)</h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  id="input-search-db"
                  type="text"
                  className="input-field"
                  style={{ width: '210px' }}
                  placeholder="Keresés..."
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                />
                <select
                  id="select-filter-source"
                  className="select-field"
                  style={{ width: '180px' }}
                  value={dbSourceFilter}
                  onChange={(e) => setDbSourceFilter(e.target.value)}
                >
                  <option value="all">Minden típus</option>
                  <option value="word">📘 Kattintott szavak</option>
                  <option value="template">✉️ Sablonfordulatok</option>
                  <option value="error_shield">🛡️ Hungarizmus-pajzs</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(state.cards || [])
                .filter((c) => {
                  if (dbSourceFilter !== 'all' && c.sourceType !== dbSourceFilter) return false;
                  const q = dbSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    c.term.toLowerCase().includes(q) ||
                    (c.meaningHu || '').toLowerCase().includes(q)
                  );
                })
                .map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{c.term}</strong>
                        <span style={{ fontSize: '12px', color: 'var(--ecl-green-dark)', fontWeight: 700 }}>
                          — {c.meaningHu}
                        </span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                        {STAGE_LABELS[c.stage || 1]} • Stabilitás: {c.stabilityDays} nap
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => speakEnglish(c.term)}>
                        <IconVolume />
                      </button>
                      <button type="button" className="btn-secondary btn-sm" onClick={() => onResetCardStage(c.id)}>
                        Ismétlés most
                      </button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => onDeleteCard(c.id)}>
                        Töröl
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function rotateByString(arr, seedStr) {
  let hash = 0;
  for (let i = 0; i < (seedStr || '').length; i++) hash = (hash * 31 + seedStr.charCodeAt(i)) % 97;
  const shift = hash % arr.length;
  return [...arr.slice(shift), ...arr.slice(0, shift)];
}
