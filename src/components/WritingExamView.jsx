import { useEffect, useMemo, useState } from 'react';
import { ECL_B2_TOPICS } from '../data/eclTopics';
import { DICTIONARY_SPRINT_DRILLS, HUNGARISM_RULES } from '../data/lexiconAndShield';
import {
  B2_WRITING_RUBRIC,
  TEMPLATE_PHRASES,
  WRITING_GENRES,
  WRITING_TASKS,
} from '../data/writingData';
import {
  buildUltraWebBridgePrompt,
  countEclWords,
  detectHungarisms,
  evaluateWritingSubmission,
  generateRecycledTask,
} from '../utils/geminiService';
import { ClickableEnglishText } from './WordCollectorPanel';
import { IconClock, IconShield, IconSpark } from './Icons';

export default function WritingExamView({
  state,
  collectedTermsSet,
  recycledTermsSet,
  savedCardTermsSet,
  onCollectWord,
  onAddCardFromShield,
  onSaveWritingResult,
  generatedWritingTasks,
  onAddGeneratedWritingTask,
  onRecordSprintTime,
}) {
  const [subTab, setSubTab] = useState('compose'); // 'compose' | 'sprint' | 'shield'

  const allTasks = useMemo(
    () => [...WRITING_TASKS, ...(generatedWritingTasks || [])],
    [generatedWritingTasks]
  );

  const [selectedTaskId, setSelectedTaskId] = useState(allTasks[0].id);
  const currentTask = useMemo(
    () => allTasks.find((t) => t.id === selectedTaskId) || allTasks[0],
    [allTasks, selectedTaskId]
  );
  const currentGenre = useMemo(
    () => WRITING_GENRES.find((g) => g.id === currentTask.genreId) || WRITING_GENRES[0],
    [currentTask]
  );

  // 4 Scaffolding Levels
  const [scaffoldMode, setScaffoldMode] = useState('free'); // 'cloze' | 'wizard' | 'free' | 'simulation'
  const [clozeAnswers, setClozeAnswers] = useState({});
  const [clozeChecked, setClozeChecked] = useState(false);

  // Wizard pieces
  const [wizIntro, setWizIntro] = useState('');
  const [wizB1, setWizB1] = useState('');
  const [wizB2, setWizB2] = useState('');
  const [wizB3, setWizB3] = useState('');
  const [wizB4, setWizB4] = useState('');
  const [wizEnd, setWizEnd] = useState('');

  // Main editor & Simulation Part 2
  const [draftText, setDraftText] = useState('');
  const [simPart2Text, setSimPart2Text] = useState('');
  const [bulletsChecked, setBulletsChecked] = useState([false, false, false, false]);
  const [showModel, setShowModel] = useState(false);

  // 60 min countdown for Simulation mode
  const [simSecondsLeft, setSimSecondsLeft] = useState(60 * 60);
  const [simTimerOn, setSimTimerOn] = useState(false);

  // Evaluation & Web Bridge
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState(null);
  const [copiedBridge, setCopiedBridge] = useState(false);

  // Recycling generator
  const [genTopicId, setGenTopicId] = useState(15);
  const [genGenreId, setGenGenreId] = useState('essay');
  const [generating, setGenerating] = useState(false);

  // Paper Dictionary Sprint state
  const [sprintModeFilter, setSprintModeFilter] = useState('all');
  const [sprintIndex, setSprintIndex] = useState(0);
  const [sprintChoice, setSprintChoice] = useState(null);
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchOn, setStopwatchOn] = useState(false);
  const [sprintFoundReveal, setSprintFoundReveal] = useState(false);

  // Shield Encyclopedia filter
  const [shieldSearch, setShieldSearch] = useState('');

  useEffect(() => {
    setClozeAnswers({});
    setClozeChecked(false);
    setWizIntro('');
    setWizB1('');
    setWizB2('');
    setWizB3('');
    setWizB4('');
    setWizEnd('');
    setDraftText('');
    setBulletsChecked([false, false, false, false]);
    setEvalResult(null);
    setShowModel(false);
  }, [selectedTaskId]);

  useEffect(() => {
    if (scaffoldMode === 'simulation') {
      setSimSecondsLeft(60 * 60);
      setSimTimerOn(true);
    } else {
      setSimTimerOn(false);
    }
  }, [scaffoldMode]);

  useEffect(() => {
    if (!simTimerOn || simSecondsLeft <= 0) return;
    const id = setInterval(() => setSimSecondsLeft((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(id);
  }, [simTimerOn, simSecondsLeft]);

  useEffect(() => {
    if (!stopwatchOn) return;
    const id = setInterval(() => setStopwatchMs((p) => p + 100), 100);
    return () => clearInterval(id);
  }, [stopwatchOn]);

  const wordCount = useMemo(() => countEclWords(draftText), [draftText]);
  const simP2WordCount = useMemo(() => countEclWords(simPart2Text), [simPart2Text]);
  const paragraphCount = useMemo(
    () =>
      (draftText || '')
        .trim()
        .split(/\n\s*\n+/)
        .map((p) => p.trim())
        .filter(Boolean).length,
    [draftText]
  );

  // Live Hungarism detection
  const liveHungarisms = useMemo(
    () => detectHungarisms(draftText, currentTask.genreId),
    [draftText, currentTask.genreId]
  );

  // Word radar visual badge
  const radarInfo = useMemo(() => {
    if (wordCount === 0) return { cls: 'radar-low', label: '0 szó • Cél: ~150 szó (135–165)' };
    if (wordCount < 135) return { cls: 'radar-low', label: `${wordCount} szó • Kevés (min. 135 kell!)` };
    if (wordCount < 150) return { cls: 'radar-border', label: `${wordCount} szó • Határeset (Writing Guide javaslat: 150–165)` };
    if (wordCount <= 165) return { cls: 'radar-ideal', label: `${wordCount} szó • Ideális ECL B2 sáv! ✓` };
    return { cls: 'radar-over', label: `${wordCount} szó • Túllépted a +10%-ot (max. 165 szó)!` };
  }, [wordCount]);

  // Topic & Genre helpful templates + personal saved cards for Wizard
  const genreTemplates = useMemo(
    () => TEMPLATE_PHRASES.filter((t) => t.genreId === currentTask.genreId),
    [currentTask.genreId]
  );
  const personalWordsForTopic = useMemo(
    () =>
      (state.cards || []).filter(
        (c) => c.sourceType === 'word' && (c.topicId === currentTask.topicId || (state.cards || []).length <= 15)
      ),
    [state.cards, currentTask.topicId]
  );

  const assembleWizardIntoDraft = () => {
    const bodyParts = [wizB1, wizB2, wizB3, wizB4]
      .map((s) => s.trim())
      .filter(Boolean);
    const assembled = [wizIntro.trim(), ...bodyParts, wizEnd.trim()]
      .filter(Boolean)
      .join('\n\n');
    setDraftText(assembled);
    setBulletsChecked([
      wizB1.trim().length > 5,
      wizB2.trim().length > 5,
      wizB3.trim().length > 5,
      wizB4.trim().length > 5,
    ]);
    setScaffoldMode('free');
  };

  const handleEvaluateWriting = async () => {
    setEvaluating(true);
    try {
      const res = await evaluateWritingSubmission({
        task: currentTask,
        text: draftText,
        bulletsChecked,
      });
      setEvalResult(res);
      onSaveWritingResult({
        taskId: currentTask.id,
        genreId: currentTask.genreId,
        topicId: currentTask.topicId,
        wordCount: res.wordCount,
        scores: res.scores,
        totalOutOf25: res.totalOutOf25,
        percent: res.percent,
        hungarisms: res.hungarisms,
      });
    } finally {
      setEvaluating(false);
    }
  };

  const handleCopyBridgePrompt = async () => {
    const prompt = buildUltraWebBridgePrompt({ task: currentTask, text: draftText });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedBridge(true);
      setTimeout(() => setCopiedBridge(false), 3000);
    } catch {
      // ignore
    }
  };

  const handleGenerateRecycledWriting = async () => {
    setGenerating(true);
    try {
      const topic = ECL_B2_TOPICS.find((t) => t.id === Number(genTopicId)) || ECL_B2_TOPICS[14];
      const newTask = await generateRecycledTask({
        type: 'writing',
        topic,
        recycledCards: state.cards || [],
        genreId: genGenreId,
      });
      onAddGeneratedWritingTask(newTask);
      setSelectedTaskId(newTask.id);
      setScaffoldMode('free');
    } finally {
      setGenerating(false);
    }
  };

  const filteredDrills = useMemo(() => {
    if (sprintModeFilter === 'all') return DICTIONARY_SPRINT_DRILLS;
    return DICTIONARY_SPRINT_DRILLS.filter((d) => d.mode === sprintModeFilter);
  }, [sprintModeFilter]);

  const activeDrill = filteredDrills[sprintIndex % filteredDrills.length] || DICTIONARY_SPRINT_DRILLS[0];

  const handleSelectSprintOption = (idx) => {
    setSprintChoice(idx);
    onRecordSprintTime?.();
  };

  const formatSimClock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div id="view-writing">
      {/* Sub-navigation inside Writing */}
      <div className="sub-tabs">
        <button
          id="subtab-writing-compose"
          type="button"
          className={`sub-tab-btn ${subTab === 'compose' ? 'active' : ''}`}
          onClick={() => setSubTab('compose')}
        >
          ✍️ Fogalmazás &amp; 4 lépcsős Szimuláció (60p)
        </button>
        <button
          id="subtab-writing-sprint"
          type="button"
          className={`sub-tab-btn ${subTab === 'sprint' ? 'active' : ''}`}
          onClick={() => setSubTab('sprint')}
        >
          📖 Papírszótár-sprint Tréning
        </button>
        <button
          id="subtab-writing-shield"
          type="button"
          className={`sub-tab-btn ${subTab === 'shield' ? 'active' : ''}`}
          onClick={() => setSubTab('shield')}
        >
          🛡️ Hungarizmus-pajzs Központ ({state.shieldErrors?.length || 0} észlelt hiba)
        </button>
      </div>

      {/* SUBTAB 1: COMPOSE & SIMULATION */}
      {subTab === 'compose' && (
        <>
          <div className="surface-card" style={{ marginBottom: '16px' }}>
            <div className="section-header" style={{ marginBottom: '10px' }}>
              <div>
                <h2 className="section-title">Íráskészség (Writing / Written Communication)</h2>
                <p className="section-subtitle">
                  60 perc • 2 feladat × ~150 szó (±10% = 135–165 szó) • 25 pont • Általános egy- vagy kétnyelvű nyomtatott szótár HASZNÁLHATÓ!
                </p>
              </div>
              {scaffoldMode === 'simulation' && (
                <div
                  id="writing-countdown"
                  className="live-timer-pill"
                  style={{ background: 'var(--ecl-navy-soft)', color: 'var(--ecl-navy)', fontWeight: 800 }}
                >
                  <IconClock />
                  {formatSimClock(simSecondsLeft)}
                </div>
              )}
            </div>

            {/* Task Selector + Recycling Writing Generator */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '14px' }}>
              <div style={{ flex: '1 1 320px' }}>
                <label htmlFor="select-writing-task" style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>
                  Válassz a 6 hivatalos ECL B2 műfaj feladatai közül:
                </label>
                <select
                  id="select-writing-task"
                  className="select-field"
                  value={currentTask.id}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                >
                  {allTasks.map((t) => {
                    const g = WRITING_GENRES.find((x) => x.id === t.genreId);
                    return (
                      <option key={t.id} value={t.id}>
                        [{g?.nameHu}] — {t.badge}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div
                style={{
                  flex: '1 1 400px',
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'flex-end',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--ecl-green-soft)',
                  border: '1px solid #B4DEC8',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 150px' }}>
                  <label htmlFor="select-gen-write-topic" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--ecl-green-dark)', marginBottom: '3px' }}>
                    ♻️ Újrahasznosító témakör:
                  </label>
                  <select
                    id="select-gen-write-topic"
                    className="select-field"
                    value={genTopicId}
                    onChange={(e) => setGenTopicId(Number(e.target.value))}
                  >
                    {ECL_B2_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id}. {t.nameHu}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: '1 1 140px' }}>
                  <label htmlFor="select-gen-write-genre" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--ecl-green-dark)', marginBottom: '3px' }}>
                    Műfaj:
                  </label>
                  <select
                    id="select-gen-write-genre"
                    className="select-field"
                    value={genGenreId}
                    onChange={(e) => setGenGenreId(e.target.value)}
                  >
                    {WRITING_GENRES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameHu}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  id="btn-generate-recycled-writing"
                  type="button"
                  className="btn-success btn-sm"
                  disabled={generating}
                  onClick={handleGenerateRecycledWriting}
                >
                  <IconSpark />
                  {generating ? 'Generálás...' : 'Új feladat'}
                </button>
              </div>
            </div>

            {/* 4-Step Fading Scaffolding Switcher */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                id="btn-scaffold-cloze"
                type="button"
                className={`sub-tab-btn ${scaffoldMode === 'cloze' ? 'active' : ''}`}
                onClick={() => setScaffoldMode('cloze')}
              >
                1. Sablon-illesztő (Minta)
              </button>
              <button
                id="btn-scaffold-wizard"
                type="button"
                className={`sub-tab-btn ${scaffoldMode === 'wizard' ? 'active' : ''}`}
                onClick={() => setScaffoldMode('wizard')}
              >
                2. Bekezdés-varázsló (Lépésenként)
              </button>
              <button
                id="btn-scaffold-free"
                type="button"
                className={`sub-tab-btn ${scaffoldMode === 'free' ? 'active' : ''}`}
                onClick={() => setScaffoldMode('free')}
              >
                3. Önálló írás + Szószám-radar
              </button>
              <button
                id="btn-scaffold-sim"
                type="button"
                className={`sub-tab-btn ${scaffoldMode === 'simulation' ? 'active' : ''}`}
                onClick={() => setScaffoldMode('simulation')}
              >
                4. Éles 60p Szimuláció (2 feladat)
              </button>
            </div>
          </div>

          {/* Task Prompt & Genre Guide Box */}
          <article className="exam-paper" style={{ marginBottom: '16px' }}>
            <div className="exam-banner">
              <div>
                <div style={{ fontWeight: 800, fontSize: '16px' }}>
                  Műfaj: {currentGenre.nameHu} ({currentGenre.nameEn})
                </div>
                <div className="exam-code">Hangnem: {currentGenre.registerHu}</div>
              </div>
              <button
                id="btn-toggle-writing-model"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setShowModel((p) => !p)}
              >
                {showModel ? '5 pontos mintamegoldás elrejtése' : '5 pontos ECL mintamegoldás mutatása'}
              </button>
            </div>

            {currentTask.recycledUsed && (
              <div className="alert-box alert-success" style={{ marginBottom: '12px' }}>
                <strong>♻️ Próbáld meg beleszőni ezeket a saját tanult szavaidat:</strong>{' '}
                {currentTask.recycledUsed.join(', ')}
              </div>
            )}

            <div className="passage-box" style={{ marginBottom: '14px' }}>
              <p style={{ margin: '0 0 10px', fontStyle: 'italic' }}>
                <ClickableEnglishText
                  text={currentTask.promptEn}
                  collectedTermsSet={collectedTermsSet}
                  recycledTermsSet={recycledTermsSet}
                  onCollectWord={onCollectWord}
                />
              </p>
              <ul style={{ margin: 0, paddingLeft: '22px' }}>
                {currentTask.bullets.map((b, i) => (
                  <li key={i} style={{ marginBottom: '4px' }}>
                    <ClickableEnglishText
                      text={b}
                      collectedTermsSet={collectedTermsSet}
                      recycledTermsSet={recycledTermsSet}
                      onCollectWord={onCollectWord}
                    />
                    {currentTask.bulletsHu?.[i] && (
                      <span style={{ fontFamily: 'var(--font-sans)', fontSize: '12.5px', color: 'var(--ink-muted)', marginLeft: '8px' }}>
                        ({currentTask.bulletsHu[i]})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="two-col-equal" style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
              <div style={{ padding: '10px 12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <strong>Műfaji szabályok:</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                  {currentGenre.featuresHu.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <strong>Ajánlott bekezdés-terv (~150–165 szó):</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                  <li>{currentGenre.paragraphPlan.intro}</li>
                  <li>{currentGenre.paragraphPlan.body}</li>
                  <li>{currentGenre.paragraphPlan.conclusion}</li>
                </ul>
              </div>
            </div>

            {showModel && currentTask.modelText && (
              <div className="alert-box alert-info" style={{ marginTop: '14px', background: '#FFFFFF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong>Hivatalos 5 pontos ECL B2 mintamegoldás ({countEclWords(currentTask.modelText)} szó) — kattints a szavakra!</strong>
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                  <ClickableEnglishText
                    text={currentTask.modelText}
                    collectedTermsSet={collectedTermsSet}
                    recycledTermsSet={recycledTermsSet}
                    onCollectWord={onCollectWord}
                  />
                </div>
              </div>
            )}
          </article>

          {/* MODE 1: CLOZE SCAFFOLDING */}
          {scaffoldMode === 'cloze' && (
            <section className="surface-card">
              <h3 className="section-title" style={{ marginBottom: '6px' }}>
                1. lépcső: Sablon-illesztő (Minta-kiegészítés)
              </h3>
              <p className="section-subtitle" style={{ marginBottom: '14px' }}>
                Válaszd ki a megfelelő B2-es kötőelemeket és műfaji fordulatokat az 5 pontos mintaszövegbe!
              </p>

              {currentTask.clozeSegments ? (
                <div className="passage-box" style={{ lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>
                  {currentTask.clozeSegments.map((seg, i) => {
                    if (typeof seg === 'string') return <span key={i}>{seg}</span>;
                    const chosen = clozeAnswers[seg.gapId] || '';
                    const isRight = chosen === seg.answer;
                    return (
                      <select
                        key={seg.gapId}
                        id={`cloze-select-${seg.gapId}`}
                        className="select-field"
                        style={{
                          width: 'auto',
                          display: 'inline-block',
                          padding: '3px 8px',
                          margin: '0 4px',
                          fontSize: '13.5px',
                          fontWeight: 700,
                          borderColor: clozeChecked
                            ? isRight
                              ? 'var(--ecl-green)'
                              : 'var(--ecl-crimson)'
                            : 'var(--ecl-navy)',
                          background: clozeChecked
                            ? isRight
                              ? 'var(--ecl-green-soft)'
                              : 'var(--ecl-crimson-soft)'
                            : '#F4F7FB',
                        }}
                        value={chosen}
                        onChange={(e) =>
                          setClozeAnswers((prev) => ({ ...prev, [seg.gapId]: e.target.value }))
                        }
                      >
                        <option value="">-- válassz B2 fordulatot --</option>
                        {seg.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    );
                  })}
                </div>
              ) : (
                <div className="alert-box alert-info">
                  Ez egy frissen generált feladat — válts át a <strong>2. Bekezdés-varázsló</strong> vagy <strong>3. Önálló írás</strong> módra a megírásához!
                </div>
              )}

              {currentTask.clozeSegments && (
                <div style={{ marginTop: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    id="btn-check-writing-cloze"
                    type="button"
                    className="btn-primary"
                    onClick={() => setClozeChecked(true)}
                  >
                    Sablonok ellenőrzése
                  </button>
                  <button
                    type="button"
                    className="btn-success"
                    onClick={() => setScaffoldMode('wizard')}
                  >
                    Tovább a 2. lépcsőre (Bekezdés-varázsló) →
                  </button>
                </div>
              )}
            </section>
          )}

          {/* MODE 2: PARAGRAPH WIZARD */}
          {scaffoldMode === 'wizard' && (
            <section className="surface-card">
              <div className="section-header">
                <div>
                  <h3 className="section-title">2. lépcső: Bekezdés-varázsló (Bullet-point Wizard)</h3>
                  <p className="section-subtitle">
                    Nem kell egyszerre 150 szót írnod! Írj 2–3 mondatot dobozonként, és kattints a jobb oldali B2 kezdőpanelekre.
                  </p>
                </div>
                <button
                  id="btn-assemble-wizard"
                  type="button"
                  className="btn-success"
                  onClick={assembleWizardIntoDraft}
                >
                  Összefűzés a Válaszlapra →
                </button>
              </div>

              <div className="two-col-equal" style={{ alignItems: 'start' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label htmlFor="wiz-intro" style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      Bevezetés ({countEclWords(wizIntro)} szó • cél: 15–25 szó)
                    </label>
                    <textarea
                      id="wiz-intro"
                      rows={2}
                      className="textarea-field"
                      placeholder={currentTask.starter || 'Kezdő bekezdés...'}
                      value={wizIntro}
                      onChange={(e) => setWizIntro(e.target.value)}
                    />
                  </div>

                  {[
                    { idx: 0, val: wizB1, set: setWizB1 },
                    { idx: 1, val: wizB2, set: setWizB2 },
                    { idx: 2, val: wizB3, set: setWizB3 },
                    { idx: 3, val: wizB4, set: setWizB4 },
                  ].map(({ idx, val, set }) => (
                    <div key={idx}>
                      <label htmlFor={`wiz-b${idx + 1}`} style={{ fontSize: '12.5px', fontWeight: 700 }}>
                        {idx + 1}. szempont: {currentTask.bullets[idx]} ({countEclWords(val)} szó • cél: 25–30 szó)
                      </label>
                      <textarea
                        id={`wiz-b${idx + 1}`}
                        rows={2}
                        className="textarea-field"
                        placeholder={currentTask.bulletsHu?.[idx] || 'Írj 2 mondatot erről a szempontról...'}
                        value={val}
                        onChange={(e) => set(e.target.value)}
                      />
                    </div>
                  ))}

                  <div>
                    <label htmlFor="wiz-end" style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      Lezárás ({countEclWords(wizEnd)} szó • cél: 15–25 szó)
                    </label>
                    <textarea
                      id="wiz-end"
                      rows={2}
                      className="textarea-field"
                      placeholder="Összegzés / elköszönés..."
                      value={wizEnd}
                      onChange={(e) => setWizEnd(e.target.value)}
                    />
                  </div>
                </div>

                {/* Clickable Helper Templates & Learned Topic Vocabulary */}
                <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
                  <h4 style={{ margin: '0 0 8px', fontSize: '13.5px' }}>
                    Beilleszthető B2 sablonfordulatok ({currentGenre.nameHu}):
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
                    {genreTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        className="option-chip"
                        style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}
                        onClick={() => {
                          if (tpl.fn === 'Nyitás') setWizIntro((p) => (p ? `${p} ${tpl.term}` : tpl.term));
                          else if (tpl.fn === 'Zárás') setWizEnd((p) => (p ? `${p} ${tpl.term}` : tpl.term));
                          else setWizB2((p) => (p ? `${p} ${tpl.term}` : tpl.term));
                        }}
                      >
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ecl-navy)' }}>
                          + Beszúrás ({tpl.fn})
                        </span>
                        <span style={{ fontSize: '12.5px' }}>{tpl.term}</span>
                      </button>
                    ))}
                  </div>

                  <h4 style={{ margin: '0 0 8px', fontSize: '13.5px' }}>
                    Saját megtanult szavaid a témához:
                  </h4>
                  <div className="tile-pool" style={{ margin: 0 }}>
                    {personalWordsForTopic.slice(0, 10).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="word-tile"
                        style={{ fontSize: '12px', padding: '5px 9px' }}
                        onClick={() => setWizB1((p) => (p ? `${p} ${c.lemma}` : c.lemma))}
                        title={`${c.meaningHu} — kattints a beszúráshoz`}
                      >
                        {c.lemma} ({c.meaningHu.split(',')[0]})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* MODE 3 & 4: FREE WRITING WITH LIVE WORD RADAR & HUNGARISM SHIELD (and Sim Part 2) */}
          {(scaffoldMode === 'free' || scaffoldMode === 'simulation') && (
            <section className="surface-card">
              {scaffoldMode === 'simulation' && (
                <div className="alert-box alert-info" style={{ marginBottom: '12px' }}>
                  <strong>Éles 60 perces ECL B2 Íráskészség Szimuláció:</strong> Az asztalodon használhatsz saját általános egy- vagy kétnyelvű <em>nyomtatott</em> szótárt (tematikus szótár tilos!). Mindkét feladatra (Part 1 + Part 2) kb. 150–150 szó szükséges.
                </div>
              )}

              {/* Live Word Count Radar */}
              <div className="word-radar-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span id="writing-word-radar" className={`word-radar-pill ${radarInfo.cls}`}>
                    {radarInfo.label}
                  </span>
                  <span style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                    Bekezdések: <strong>{paragraphCount} db</strong> {paragraphCount >= 3 ? '✓' : '(ajánlott min. 3)'}
                  </span>
                </div>
                <span style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                  *Minden szó számít (megszólítás, névelők, aláírás is)!
                </span>
              </div>

              {/* 4 Bullet Point Checkboxes */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {currentTask.bullets.map((b, idx) => (
                  <label
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      background: bulletsChecked[idx] ? 'var(--ecl-green-soft)' : 'var(--bg-subtle)',
                      border: '1px solid var(--border-hairline)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      id={`chk-bullet-${idx + 1}`}
                      type="checkbox"
                      checked={bulletsChecked[idx]}
                      onChange={(e) => {
                        const next = [...bulletsChecked];
                        next[idx] = e.target.checked;
                        setBulletsChecked(next);
                      }}
                    />
                    <span>{idx + 1}. szempont pipa</span>
                  </label>
                ))}
              </div>

              <label htmlFor="textarea-writing-draft" style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                {scaffoldMode === 'simulation' ? 'PART 1 Válaszlap (kb. 150 szó):' : 'ECL Válaszlap (hagyj üres sort a bekezdések között!):'}
              </label>
              <textarea
                id="textarea-writing-draft"
                className="lined-textarea"
                placeholder={currentTask.starter || 'Kezdd el írni a fogalmazást angolul...'}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
              />

              {scaffoldMode === 'simulation' && (
                <div style={{ marginTop: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label htmlFor="textarea-sim-part2" style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      PART 2 Második feladat – Write an informal email about &quot;Cycle to Work&quot; (kb. 150 szó):
                    </label>
                    <span className={`word-radar-pill ${simP2WordCount >= 150 && simP2WordCount <= 165 ? 'radar-ideal' : 'radar-low'}`}>
                      {simP2WordCount} szó
                    </span>
                  </div>
                  <textarea
                    id="textarea-sim-part2"
                    className="lined-textarea"
                    style={{ minHeight: '260px' }}
                    placeholder="Hi Tom,&#10;&#10;I hope you are doing well..."
                    value={simPart2Text}
                    onChange={(e) => setSimPart2Text(e.target.value)}
                  />
                </div>
              )}

              {/* Live Hungarism & Typical Error Shield Banner */}
              {liveHungarisms.length > 0 && (
                <div id="live-hungarism-shield" className="alert-box alert-amber" style={{ marginTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, marginBottom: '6px' }}>
                    <IconShield />
                    🛡️ Élő Hungarizmus-pajzs ({liveHungarisms.length} tipikus hiba észlelve írás közben!):
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {liveHungarisms.map((h) => {
                      const alreadySaved = savedCardTermsSet.has(h.titleHu.toLowerCase()) || savedCardTermsSet.has(h.rightExample.toLowerCase());
                      return (
                        <div
                          key={h.id}
                          style={{
                            padding: '8px 10px',
                            background: '#FFFFFF',
                            borderRadius: '6px',
                            border: '1px solid #EED5AE',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ flex: '1 1 260px', fontSize: '12.5px' }}>
                            <strong>{h.titleHu}</strong> (észlelve: <code>{h.matchedText}</code>)
                            <div>{h.explanationHu}</div>
                            <div style={{ color: 'var(--ecl-green-dark)', fontWeight: 700, marginTop: '2px' }}>
                              ✓ Helyesen: {h.rightExample}
                            </div>
                          </div>
                          <button
                            id={`btn-save-shield-${h.id}`}
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={alreadySaved}
                            onClick={() => onAddCardFromShield(h)}
                          >
                            {alreadySaved ? '✓ Adatbázisban' : '+ Hibajavító kártya'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div style={{ marginTop: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  id="btn-evaluate-writing"
                  type="button"
                  className="btn-primary"
                  disabled={evaluating || wordCount < 5}
                  onClick={handleEvaluateWriting}
                >
                  {evaluating ? 'Értékelés folyamatban...' : 'Értékelés az 5 ECL B2 szempont alapján (25 pont)'}
                </button>

                <button
                  id="btn-copy-ultra-bridge"
                  type="button"
                  className="btn-secondary"
                  disabled={wordCount < 5}
                  onClick={handleCopyBridgePrompt}
                >
                  {copiedBridge ? '✓ Prompt kimásolva a vágólapra!' : '⚡ Gemini Ultra Web-híd (Prompt másolása)'}
                </button>
              </div>

              {/* Writing Evaluation Report */}
              {evalResult && (
                <div id="writing-eval-report" style={{ marginTop: '16px' }}>
                  <div className={`alert-box ${evalResult.zeroRuleTriggered ? 'alert-danger' : evalResult.percent >= 60 ? 'alert-success' : 'alert-amber'}`}>
                    <div style={{ fontSize: '17px', fontWeight: 800 }}>
                      Összpontszám: {evalResult.totalOutOf25} / 25 pont ({evalResult.percent}%)
                      {evalResult.mode === 'gemini_ultra' ? ' • Gemini Ultra AI értékelés' : ' • Helyi ECL elemző'}
                    </div>
                    {evalResult.zeroRuleTriggered && (
                      <div style={{ fontWeight: 700, marginTop: '4px' }}>
                        ⚠️ ECL 0 pontos szabály aktiválódott: a Kommunikatív hatékonyság 0 pont lett, így a teljes fogalmazás 0 pontos!
                      </div>
                    )}
                    <p style={{ margin: '6px 0 0', fontSize: '13.5px' }}>{evalResult.summaryHu}</p>
                  </div>

                  <div className="metric-strip" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                    {B2_WRITING_RUBRIC.map((crit) => {
                      const score = evalResult.scores[crit.key] ?? 0;
                      return (
                        <div key={crit.key} className="metric-box">
                          <div className="metric-label">{crit.titleHu}</div>
                          <div className="metric-value">{score} / 5</div>
                          <div className="metric-hint">{crit.levels[score]}</div>
                        </div>
                      );
                    })}
                  </div>

                  {evalResult.upgrades?.length > 0 && (
                    <div className="surface-card" style={{ marginTop: '12px', padding: '14px' }}>
                      <strong style={{ fontSize: '13.5px' }}>Javasolt 5 pontos B2 javítások:</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                        {evalResult.upgrades.map((u, i) => (
                          <div key={i} style={{ padding: '8px 10px', background: 'var(--bg-subtle)', borderRadius: '6px', fontSize: '13px' }}>
                            <div style={{ color: 'var(--ecl-crimson)' }}>Eredeti: <code>{u.original}</code></div>
                            <div style={{ color: 'var(--ecl-green-dark)', fontWeight: 700 }}>B2 5 pontos: {u.b2Upgrade}</div>
                            <div style={{ color: 'var(--ink-secondary)', fontSize: '12px', marginTop: '2px' }}>{u.whyHu}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* SUBTAB 2: EXTRA FEATURE #2 — PAPER DICTIONARY SPRINT */}
      {subTab === 'sprint' && (
        <section className="surface-card" id="paper-dictionary-sprint">
          <div className="section-header">
            <div>
              <h2 className="section-title">📖 Papírszótár-sprint Tréning (az Íráskészség 60 percéhez)</h2>
              <p className="section-subtitle">
                Az éles ECL Íráskészségen kizárólag nyomtatott szótár használható. Tanuld meg 20 másodperc alatt kiszűrni a tükörfordítást és megtalálni a helyes vonzatot!
              </p>
            </div>
            <div className="sub-tabs" style={{ margin: 0 }}>
              {[
                { id: 'all', label: 'Mind (15)' },
                { id: 'decide', label: '1. Keressem/kerüljem' },
                { id: 'decode', label: '2. Szótári kódok' },
                { id: 'stopwatch', label: '3. Stopper-kihívás' },
              ].map((m) => (
                <button
                  key={m.id}
                  id={`btn-sprint-mode-${m.id}`}
                  type="button"
                  className={`sub-tab-btn ${sprintModeFilter === m.id ? 'active' : ''}`}
                  onClick={() => {
                    setSprintModeFilter(m.id);
                    setSprintIndex(0);
                    setSprintChoice(null);
                    setStopwatchOn(false);
                    setStopwatchMs(0);
                    setSprintFoundReveal(false);
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: '20px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ecl-navy)' }}>
                {activeDrill.modeLabel} • Feladat {(sprintIndex % filteredDrills.length) + 1} / {filteredDrills.length}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                Célidő: max. {activeDrill.targetTimeSec} mp
              </span>
            </div>

            <p style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 14px' }}>{activeDrill.promptHu}</p>

            {activeDrill.mode !== 'stopwatch' ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeDrill.options.map((opt, idx) => {
                    const isPicked = sprintChoice === idx;
                    const isRight = idx === activeDrill.correctIndex;
                    return (
                      <button
                        key={idx}
                        id={`btn-sprint-opt-${idx}`}
                        type="button"
                        className={`mcq-btn ${
                          sprintChoice !== null
                            ? isRight
                              ? 'correct'
                              : isPicked
                                ? 'wrong'
                                : ''
                            : ''
                        }`}
                        onClick={() => handleSelectSprintOption(idx)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {sprintChoice !== null && (
                  <div className="alert-box alert-info" style={{ marginTop: '12px' }}>
                    {activeDrill.explanationHu}
                  </div>
                )}
              </>
            ) : (
              <div style={{ padding: '14px', background: '#FFFFFF', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  <div
                    id="sprint-stopwatch-readout"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '26px',
                      fontWeight: 800,
                      color: stopwatchMs > 25000 ? 'var(--ecl-crimson)' : 'var(--ecl-navy)',
                    }}
                  >
                    {(stopwatchMs / 1000).toFixed(1)} mp
                  </div>
                  <button
                    id="btn-sprint-stopwatch-toggle"
                    type="button"
                    className={stopwatchOn ? 'btn-secondary' : 'btn-primary'}
                    onClick={() => {
                      if (stopwatchOn) {
                        setStopwatchOn(false);
                        setSprintFoundReveal(true);
                        onRecordSprintTime?.();
                      } else {
                        setStopwatchMs(0);
                        setSprintFoundReveal(false);
                        setStopwatchOn(true);
                      }
                    }}
                  >
                    {stopwatchOn ? 'Megtaláltam! Stopper megállítása' : 'Stopper indítása (Papírszótár keresés)'}
                  </button>
                </div>
                {sprintFoundReveal && (
                  <div className="alert-box alert-success">
                    <div>
                      <strong>Keresett szócikk:</strong> <code>{activeDrill.targetWord}</code> →{' '}
                      <strong>{activeDrill.expectedAnswer}</strong>
                    </div>
                    <div style={{ marginTop: '4px', fontSize: '12.5px' }}>💡 {activeDrill.tipHu}</div>
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                id="btn-sprint-next"
                type="button"
                className="btn-primary btn-sm"
                onClick={() => {
                  setSprintIndex((i) => i + 1);
                  setSprintChoice(null);
                  setStopwatchOn(false);
                  setStopwatchMs(0);
                  setSprintFoundReveal(false);
                }}
              >
                Következő sprint feladat →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* SUBTAB 3: EXTRA FEATURE #3 — HUNGARISM SHIELD CENTER */}
      {subTab === 'shield' && (
        <section className="surface-card" id="hungarism-shield-center">
          <div className="section-header">
            <div>
              <h2 className="section-title">🛡️ Személyes Hungarizmus- és Tipikushiba-pajzs</h2>
              <p className="section-subtitle">
                A fogalmazásaidban elkapott magyaros hibák + mind a 36 klasszikus magyar B2 csapda egy helyen. Egy kattintással FSRS tanulókártyává alakíthatók!
              </p>
            </div>
            <input
              id="input-search-shield"
              type="text"
              className="input-field"
              style={{ maxWidth: '280px' }}
              placeholder="Keresés (pl. depend, advice, since)..."
              value={shieldSearch}
              onChange={(e) => setShieldSearch(e.target.value)}
            />
          </div>

          {state.shieldErrors?.length > 0 && (
            <div className="alert-box alert-amber" style={{ marginBottom: '16px' }}>
              <strong>Eddig észlelt személyes csapdáid:</strong>{' '}
              {state.shieldErrors.map((e) => `${e.titleHu} (${e.count}×)`).join(' • ')}
            </div>
          )}

          <div className="two-col-equal">
            {HUNGARISM_RULES.filter((r) => {
              const q = shieldSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                r.titleHu.toLowerCase().includes(q) ||
                r.wrongExample.toLowerCase().includes(q) ||
                r.rightExample.toLowerCase().includes(q)
              );
            }).map((rule) => {
              const saved =
                savedCardTermsSet.has(rule.titleHu.toLowerCase()) ||
                savedCardTermsSet.has(rule.rightExample.toLowerCase());
              return (
                <div
                  key={rule.id}
                  style={{
                    padding: '12px 14px',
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
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--ink-primary)' }}>{rule.titleHu}</div>
                    <div style={{ fontSize: '12.5px', color: 'var(--ecl-crimson)', marginTop: '4px' }}>
                      ✕ {rule.wrongExample}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--ecl-green-dark)', fontWeight: 700 }}>
                      ✓ {rule.rightExample}
                    </div>
                    <p style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', margin: '6px 0 0' }}>
                      {rule.explanationHu}
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={saved}
                      onClick={() => onAddCardFromShield(rule)}
                    >
                      {saved ? '✓ Saját adatbázisban' : '+ Felvétel hibajavító kártyaként'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
