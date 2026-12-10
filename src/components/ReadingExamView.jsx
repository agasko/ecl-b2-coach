import { useEffect, useMemo, useState } from 'react';
import { ECL_B2_TOPICS } from '../data/eclTopics';
import { READING_TEST_SETS } from '../data/readingTests';
import { evaluateReadingPart2, generateRecycledTask } from '../utils/geminiService';
import { ClickableEnglishText } from './WordCollectorPanel';
import { IconClock, IconSpark } from './Icons';

export default function ReadingExamView({
  state,
  collectedTermsSet,
  recycledTermsSet,
  onCollectWord,
  onSaveReadingResult,
  onAddGeneratedSet,
  generatedReadingSets,
}) {
  const allSets = useMemo(
    () => [...READING_TEST_SETS, ...(generatedReadingSets || [])],
    [generatedReadingSets]
  );

  const [selectedSetId, setSelectedSetId] = useState(allSets[0].id);
  const currentSet = useMemo(
    () => allSets.find((s) => s.id === selectedSetId) || allSets[0],
    [allSets, selectedSetId]
  );

  const [examMode, setExamMode] = useState('learner'); // 'learner' | 'simulation'
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Part 1 state: { 1: 'C', ... } + shadedCorrections { '1_B': true }
  const [part1Answers, setPart1Answers] = useState({});
  const [shadedCells, setShadedCells] = useState({});
  const [activeBlank, setActiveBlank] = useState(null);

  // Part 2 state: { 1: 'answer...', ... }
  const [part2Answers, setPart2Answers] = useState({});
  const [highlightedPara, setHighlightedPara] = useState(null);

  // Evaluation results
  const [evalResult, setEvalResult] = useState(null);
  const [grading, setGrading] = useState(false);

  // Recycling Generator UI
  const [genTopicId, setGenTopicId] = useState(19);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setPart1Answers({});
    setShadedCells({});
    setPart2Answers({});
    setActiveBlank(null);
    setHighlightedPara(null);
    setEvalResult(null);
    setSecondsLeft(45 * 60);
    setTimerRunning(examMode === 'simulation');
  }, [selectedSetId, examMode]);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const blankNumbers = useMemo(
    () => Object.keys(currentSet.part1.answerKey).map(Number).sort((a, b) => a - b),
    [currentSet]
  );

  const usedLettersSet = useMemo(() => {
    const used = new Set();
    Object.values(part1Answers).forEach((l) => {
      if (l) used.add(l);
    });
    return used;
  }, [part1Answers]);

  const handleMarkGrid = (blankNum, letter) => {
    const prevLetter = part1Answers[blankNum];
    if (prevLetter === letter) {
      // Unmark
      const next = { ...part1Answers };
      delete next[blankNum];
      setPart1Answers(next);
      return;
    }
    if (prevLetter) {
      // Visual ECL "kisatírozás" on previously marked square
      setShadedCells((prev) => ({ ...prev, [`${blankNum}_${prevLetter}`]: true }));
    }
    setShadedCells((prev) => {
      const copy = { ...prev };
      delete copy[`${blankNum}_${letter}`];
      return copy;
    });
    setPart1Answers((prev) => ({ ...prev, [blankNum]: letter }));
  };

  const handleOptionClick = (letter) => {
    if (activeBlank !== null) {
      handleMarkGrid(activeBlank, letter);
      const idx = blankNumbers.indexOf(activeBlank);
      if (idx >= 0 && idx + 1 < blankNumbers.length) {
        setActiveBlank(blankNumbers[idx + 1]);
      } else {
        setActiveBlank(null);
      }
      return;
    }
    // Otherwise fill first unfilled blank
    const firstEmpty = blankNumbers.find((n) => !part1Answers[n]);
    if (firstEmpty !== undefined) {
      handleMarkGrid(firstEmpty, letter);
    }
  };

  const handleEvaluateAll = async () => {
    setGrading(true);
    setTimerRunning(false);
    try {
      // Grade Part 1
      const totalP1 = blankNumbers.length;
      const pointPerItem = 1.25;
      let p1Correct = 0;
      const p1Details = blankNumbers.map((num) => {
        const expected = currentSet.part1.answerKey[num];
        const actual = part1Answers[num] || '';
        const isCorrect = actual === expected;
        if (isCorrect) p1Correct++;
        return {
          number: num,
          expected,
          actual,
          isCorrect,
          explanationHu: currentSet.part1.explanationHu?.[num] || '',
        };
      });

      // Grade Part 2
      const passageFull = currentSet.part2.paragraphs
        .map((p) => p.text || (p.segments || []).map((s) => s.text).join(''))
        .join('\n');
      const p2Details = await evaluateReadingPart2(
        passageFull,
        currentSet.part2.questions,
        part2Answers
      );
      const p2Score = p2Details.reduce((s, item) => s + item.score, 0);
      const p1Score = p1Correct * pointPerItem;

      // Scale cleanly to 25 marks (20 items x 1.25 on full tests, or proportional if 10-item recycled mini-set)
      const totalItems = totalP1 + currentSet.part2.questions.length;
      const maxRaw = totalItems * pointPerItem;
      const rawTotal = p1Score + p2Score;
      const scaled25 = Math.round(((rawTotal / maxRaw) * 25) * 100) / 100;
      const percent = Math.round((rawTotal / maxRaw) * 100);

      const res = {
        p1Correct,
        totalP1,
        p1Score,
        p1Details,
        p2Details,
        p2Score,
        totalOutOf25: scaled25,
        percent,
      };
      setEvalResult(res);
      onSaveReadingResult({
        setId: currentSet.id,
        title: currentSet.title,
        topicIds: currentSet.topicIds,
        part1Score: p1Score,
        part2Score: p2Score,
        totalScore: scaled25,
        percent,
      });
    } finally {
      setGrading(false);
    }
  };

  const handleGenerateRecycled = async () => {
    setGenerating(true);
    try {
      const topic = ECL_B2_TOPICS.find((t) => t.id === Number(genTopicId)) || ECL_B2_TOPICS[18];
      const dueOrAll = [...(state.cards || [])].sort((a, b) => (a.stage || 1) - (b.stage || 1));
      const newSet = await generateRecycledTask({
        type: 'reading',
        topic,
        recycledCards: dueOrAll,
      });
      onAddGeneratedSet(newSet);
      setSelectedSetId(newSet.id);
    } finally {
      setGenerating(false);
    }
  };

  const emptyP1Count = blankNumbers.filter((n) => !part1Answers[n]).length;
  const emptyP2Count = currentSet.part2.questions.filter((q) => !(part2Answers[q.number] || '').trim()).length;

  return (
    <div id="view-reading">
      {/* Top Controls & Recycling Generator */}
      <div className="surface-card" style={{ marginBottom: '16px' }}>
        <div className="section-header" style={{ marginBottom: '10px' }}>
          <div>
            <h2 className="section-title">Olvasáskészség (Reading Comprehension)</h2>
            <p className="section-subtitle">
              45 perc • 2 feladat (20 item × 1,25 pont = 25 pont) • Szótár NEM használható • Kattints a szavakra a jobb oldali gyűjtéshez!
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="sub-tabs" style={{ margin: 0 }}>
              <button
                id="btn-reading-mode-learner"
                type="button"
                className={`sub-tab-btn ${examMode === 'learner' ? 'active' : ''}`}
                onClick={() => setExamMode('learner')}
              >
                Tanuló mód (tippek + sorrend)
              </button>
              <button
                id="btn-reading-mode-sim"
                type="button"
                className={`sub-tab-btn ${examMode === 'simulation' ? 'active' : ''}`}
                onClick={() => setExamMode('simulation')}
              >
                Éles 45p Szimuláció
              </button>
            </div>
            {examMode === 'simulation' && (
              <div
                id="reading-countdown"
                className="live-timer-pill"
                style={{
                  background: secondsLeft < 300 ? 'var(--ecl-crimson-soft)' : 'var(--ecl-navy-soft)',
                  color: secondsLeft < 300 ? 'var(--ecl-crimson)' : 'var(--ecl-navy)',
                  fontWeight: 800,
                }}
              >
                <IconClock />
                {formatCountdown(secondsLeft)}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 320px' }}>
            <label htmlFor="select-reading-set" style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>
              Válassz vizsgasort:
            </label>
            <select
              id="select-reading-set"
              className="select-field"
              value={currentSet.id}
              onChange={(e) => setSelectedSetId(e.target.value)}
            >
              {allSets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.badge} — {s.title}
                </option>
              ))}
            </select>
          </div>

          {/* Extra Feature #6: Recycling Generator */}
          <div
            style={{
              flex: '1 1 380px',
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
            <div style={{ flex: '1 1 180px' }}>
              <label htmlFor="select-recycle-read-topic" style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--ecl-green-dark)', marginBottom: '4px' }}>
                ♻️ Újrahasznosító szöveggenerátor (saját szavaiddal):
              </label>
              <select
                id="select-recycle-read-topic"
                className="select-field"
                value={genTopicId}
                onChange={(e) => setGenTopicId(Number(e.target.value))}
              >
                {ECL_B2_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id}. {t.nameHu} ({t.nameEn})
                  </option>
                ))}
              </select>
            </div>
            <button
              id="btn-generate-recycled-reading"
              type="button"
              className="btn-success"
              disabled={generating}
              onClick={handleGenerateRecycled}
            >
              <IconSpark />
              {generating ? 'Generálás...' : 'Új teszt generálása'}
            </button>
          </div>
        </div>

        {currentSet.recycledUsed && (
          <div className="alert-box alert-success" style={{ marginTop: '12px' }}>
            <strong>♻️ Újrahasznosított saját szavak ebben a szövegben (zölddel aláhúzva):</strong>{' '}
            {currentSet.recycledUsed.join(', ')}
          </div>
        )}
      </div>

      {/* PART 1 */}
      <article className="exam-paper" style={{ marginBottom: '20px' }}>
        <div className="exam-banner">
          <div>
            <div style={{ fontWeight: 800, fontSize: '16px' }}>READING, PART 1</div>
            <div className="exam-code">{currentSet.code}</div>
          </div>
          <span style={{ fontSize: '12.5px', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Tipp: Kattints egy üres [1]–[{blankNumbers.length}] mezőre a szövegben, majd az alatta lévő A–M listából egy elemre (vagy jelöld X-szel a rácsban!).
          </span>
        </div>

        <div className="exam-instruction">{currentSet.part1.instruction}</div>

        <div className="passage-box" id="reading-part1-passage">
          <h3 className="passage-title">{currentSet.part1.title}</h3>
          {currentSet.part1.paragraphs.map((para) =>
            para.heading ? (
              <h4
                key={para.id}
                style={{ fontFamily: 'var(--font-sans)', fontSize: '15px', fontWeight: 700, margin: '18px 0 8px' }}
              >
                {para.heading}
              </h4>
            ) : (
              <p key={para.id} className="passage-para">
                {para.segments.map((seg, idx) => {
                  if (seg.type === 'text') {
                    return (
                      <ClickableEnglishText
                        key={idx}
                        text={seg.text}
                        collectedTermsSet={collectedTermsSet}
                        recycledTermsSet={recycledTermsSet}
                        onCollectWord={onCollectWord}
                      />
                    );
                  }
                  if (seg.type === 'example') {
                    return (
                      <span key={idx} className="example-highlight">
                        ...[0] {seg.text}...
                      </span>
                    );
                  }
                  const chosenLetter = part1Answers[seg.number];
                  const chosenOpt = currentSet.part1.options.find((o) => o.letter === chosenLetter);
                  return (
                    <button
                      key={idx}
                      id={`blank-slot-${seg.number}`}
                      type="button"
                      className={`blank-slot ${chosenLetter ? 'filled' : ''} ${
                        activeBlank === seg.number ? 'active-slot' : ''
                      }`}
                      onClick={() => setActiveBlank(activeBlank === seg.number ? null : seg.number)}
                      title="Kattints a mező kiválasztásához"
                    >
                      [{seg.number}] {chosenOpt ? `${chosenLetter}: ${chosenOpt.text}` : '...'}
                    </button>
                  );
                })}
              </p>
            )
          )}
        </div>

        {/* Options List A-M with automatic strikethrough */}
        <div className="options-grid" id="reading-part1-options">
          {currentSet.part1.options.map((opt) => {
            const isUsed = usedLettersSet.has(opt.letter);
            return (
              <button
                key={opt.letter}
                id={`opt-btn-${opt.letter}`}
                type="button"
                disabled={Boolean(opt.isExample)}
                className={`option-chip ${opt.isExample ? 'is-example' : ''} ${isUsed ? 'is-used' : ''}`}
                onClick={() => handleOptionClick(opt.letter)}
              >
                <span className="opt-letter">{opt.letter}</span>
                <span className="opt-text">{opt.text}</span>
              </button>
            );
          })}
        </div>

        {/* Authentic ECL Answer Box */}
        <div className="answer-box-wrapper">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
            <strong style={{ fontSize: '13.5px' }}>
              ANSWER BOX (Hivatalos ECL rács – javításnál kisatírozás jelöléssel)
            </strong>
            <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              {emptyP1Count > 0 ? `Még ${emptyP1Count} üres sor` : 'Minden sor kitöltve ✓'}
            </span>
          </div>

          <table className="ecl-answer-grid" id="ecl-part1-answer-box">
            <thead>
              <tr>
                <th>#</th>
                {currentSet.part1.options.map((o) => (
                  <th key={o.letter}>{o.letter}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>0</strong>
                </td>
                {currentSet.part1.options.map((o) => (
                  <td key={o.letter}>
                    <div className="grid-cell-btn" style={{ color: 'var(--ink-muted)' }}>
                      {o.isExample ? 'X' : ''}
                    </div>
                  </td>
                ))}
              </tr>
              {blankNumbers.map((num) => {
                const chosen = part1Answers[num];
                const evalItem = evalResult?.p1Details?.find((d) => d.number === num);
                return (
                  <tr key={num}>
                    <td>
                      <strong>{num}</strong>
                    </td>
                    {currentSet.part1.options.map((o) => {
                      const isMarked = chosen === o.letter;
                      const isShaded = shadedCells[`${num}_${o.letter}`];
                      let evalClass = '';
                      if (evalItem && isMarked) {
                        evalClass = evalItem.isCorrect ? 'eval-correct' : 'eval-wrong';
                      } else if (evalItem && !evalItem.isCorrect && o.letter === evalItem.expected) {
                        evalClass = 'eval-correct';
                      }
                      return (
                        <td key={o.letter}>
                          <button
                            id={`grid-${num}-${o.letter}`}
                            type="button"
                            disabled={Boolean(o.isExample)}
                            className={`grid-cell-btn ${isMarked ? 'marked-x' : ''} ${
                              isShaded && !isMarked ? 'shaded-correction' : ''
                            } ${evalClass}`}
                            onClick={() => handleMarkGrid(num, o.letter)}
                            title={`${num}. sor – ${o.letter}`}
                          >
                            {isMarked ? 'X' : evalItem && o.letter === evalItem.expected ? '✓' : ''}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {evalResult && (
            <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {evalResult.p1Details.map((d) => (
                <div
                  key={d.number}
                  className={`alert-box ${d.isCorrect ? 'alert-success' : 'alert-danger'}`}
                  style={{ marginTop: 0, padding: '8px 12px' }}
                >
                  <strong>
                    {d.number}. feladat: {d.isCorrect ? 'Helyes (+1,25 pont)' : `Hibás (A te válaszod: ${d.actual || 'üres'}, Helyes: ${d.expected})`}
                  </strong>
                  {d.explanationHu && <div style={{ fontSize: '12.5px', marginTop: '2px' }}>{d.explanationHu}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* PART 2 */}
      <article className="exam-paper">
        <div className="exam-banner">
          <div>
            <div style={{ fontWeight: 800, fontSize: '16px' }}>READING, PART 2</div>
            <div className="exam-code">Rövid választ igénylő kérdések (nincs részpont, ne másolj be hosszú mondatokat!)</div>
          </div>
        </div>

        <div className="exam-instruction">{currentSet.part2.instruction}</div>

        <div className="passage-box" id="reading-part2-passage" style={{ marginBottom: '18px' }}>
          <h3 className="passage-title">{currentSet.part2.title}</h3>
          {currentSet.part2.paragraphs.map((para, pIdx) => (
            <p
              key={para.id}
              className={`passage-para ${
                examMode === 'learner' && highlightedPara === pIdx ? 'anchor-highlight' : ''
              }`}
            >
              {para.segments ? (
                para.segments.map((seg, idx) =>
                  seg.type === 'example' ? (
                    <span key={idx} className="example-highlight">
                      {seg.text}
                    </span>
                  ) : (
                    <ClickableEnglishText
                      key={idx}
                      text={seg.text}
                      collectedTermsSet={collectedTermsSet}
                      recycledTermsSet={recycledTermsSet}
                      onCollectWord={onCollectWord}
                    />
                  )
                )
              ) : (
                <ClickableEnglishText
                  text={para.text}
                  collectedTermsSet={collectedTermsSet}
                  recycledTermsSet={recycledTermsSet}
                  onCollectWord={onCollectWord}
                />
              )}
            </p>
          ))}
        </div>

        {/* Example Question 0 */}
        <div className="short-question-row" style={{ background: 'var(--bg-subtle)' }}>
          <div className="short-q-label">
            <span>0. {currentSet.part2.exampleQuestion.question}</span>
            <span style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>Mintapélda</span>
          </div>
          <div style={{ fontStyle: 'italic', fontWeight: 700, color: 'var(--ink-secondary)' }}>
            ...{currentSet.part2.exampleQuestion.answer}...
          </div>
        </div>

        {/* Questions 1..N */}
        <div id="reading-part2-questions">
          {currentSet.part2.questions.map((q) => {
            const evalItem = evalResult?.p2Details?.find((d) => d.number === q.number);
            return (
              <div key={q.number} className="short-question-row">
                <div className="short-q-label">
                  <span>
                    {q.number}. {q.question}
                  </span>
                  {examMode === 'learner' && (
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => setHighlightedPara(highlightedPara === q.paraIndex ? null : q.paraIndex)}
                    >
                      {highlightedPara === q.paraIndex ? 'Kiemelés elrejtése' : '📍 Hol van a szövegben?'}
                    </button>
                  )}
                </div>

                <input
                  id={`input-part2-q${q.number}`}
                  type="text"
                  className="dotted-answer-input"
                  placeholder="Írj rövid, tömör választ angolul (nem kell teljes mondat)..."
                  value={part2Answers[q.number] || ''}
                  onChange={(e) =>
                    setPart2Answers((prev) => ({ ...prev, [q.number]: e.target.value }))
                  }
                />

                {evalItem && (
                  <div
                    id={`eval-part2-q${q.number}`}
                    className={`alert-box ${
                      evalItem.score > 0
                        ? 'alert-success'
                        : evalItem.status === 'not_trap' || evalItem.status === 'too_long'
                          ? 'alert-amber'
                          : 'alert-danger'
                    }`}
                    style={{ padding: '8px 12px', marginTop: '8px' }}
                  >
                    <strong>
                      {evalItem.score > 0
                        ? '✓ +1,25 pont — '
                        : evalItem.status === 'not_trap' || evalItem.status === 'too_long'
                          ? '⚠️ 0 pont (ECL Csapda!) — '
                          : '✕ 0 pont — '}
                    </strong>
                    {evalItem.feedbackHu}
                    <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.9 }}>
                      Hivatalos mintakulcs: <strong>{q.sampleKey}</strong>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Submit / Results Bar */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
            {emptyP1Count + emptyP2Count > 0 ? (
              <span>
                Még <strong>{emptyP1Count + emptyP2Count}</strong> üres válasz van —{' '}
                <em>az ECL-en nincs pontlevonás a tippelésért!</em>
              </span>
            ) : (
              <span>Minden feladatpont kitöltve!</span>
            )}
          </div>
          <button
            id="btn-evaluate-reading"
            type="button"
            className="btn-primary"
            disabled={grading}
            onClick={handleEvaluateAll}
          >
            {grading ? 'Kiértékelés...' : 'Olvasáskészség beadása és javítása (25 pont)'}
          </button>
        </div>

        {evalResult && (
          <div
            id="reading-final-summary"
            className={`alert-box ${evalResult.percent >= 60 ? 'alert-success' : evalResult.percent >= 40 ? 'alert-amber' : 'alert-danger'}`}
            style={{ marginTop: '16px' }}
          >
            <div style={{ fontSize: '16px', fontWeight: 800 }}>
              Eredményed: {evalResult.totalOutOf25} / 25 pont ({evalResult.percent}%)
            </div>
            <div style={{ fontSize: '13.5px', marginTop: '4px' }}>
              Part 1: {evalResult.p1Correct}/{evalResult.totalP1} helyes • Part 2:{' '}
              {evalResult.p2Details.filter((d) => d.score > 0).length}/{evalResult.p2Details.length} helyes •{' '}
              {evalResult.percent >= 60
                ? 'Gratulálunk, ez önmagában teljesíti a 60%-os vizsgaküszöböt!'
                : evalResult.percent >= 40
                  ? 'Elérted a 40%-os készségminimumot! Az Íráskészségben elért magasabb pontszámmal együtt teljesíthető a 60%-os átlag.'
                  : '40% alatti eredmény — nézd át a piros/sárga magyarázatokat és gyűjtsd be az ismeretlen szavakat a jobb oldali panelre!'}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
