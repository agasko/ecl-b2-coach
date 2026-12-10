import { useMemo, useState } from 'react';
import { ECL_B2_TOPICS, UPCOMING_ECL_B2_EXAMS } from '../data/eclTopics';
import { B2_WRITING_RUBRIC, WRITING_GENRES } from '../data/writingData';
import { estimateReviewMinutes, getDueQueue, getTodayKey } from '../utils/fsrsEngine';
import {
  computeReadinessMetrics,
  ensureDayRecord,
  formatMinutesPrecise,
} from '../utils/storageAndTimer';
import { IconLifebuoy } from './Icons';

const HU_MONTHS = [
  'Január',
  'Február',
  'Március',
  'Április',
  'Május',
  'Június',
  'Július',
  'Augusztus',
  'Szeptember',
  'Október',
  'November',
  'December',
];

const HU_WEEKDAYS = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];

export default function CalendarDashboardView({
  state,
  onNavigate,
  onOpenRescue,
  onSetTargetExamDate,
  onResetEmptyProfile,
}) {
  const today = new Date();
  const todayKey = getTodayKey(today);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState(todayKey);

  const metrics = useMemo(() => computeReadinessMetrics(state), [state]);
  const dueInfo = useMemo(() => getDueQueue(state.cards || []), [state.cards]);
  const estReviewMins = useMemo(
    () => estimateReviewMinutes(state.cards || [], dueInfo.queue.length),
    [state.cards, dueInfo.queue.length]
  );

  // Estimated daily total (word/template review + 1 reading part + 1 writing / sprint block)
  const estReadingMins = 12;
  const estWritingMins = 10;
  const estTotalMins = estReviewMins + estReadingMins + estWritingMins;

  const todayRec = ensureDayRecord(state.calendarByDate || {}, todayKey);
  const selectedRec = ensureDayRecord(state.calendarByDate || {}, selectedDayKey);

  const stageCounts = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const c of state.cards || []) {
      counts[c.stage || 1] = (counts[c.stage || 1] || 0) + 1;
    }
    return counts;
  }, [state.cards]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const offset = (firstDay.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push({ empty: true, key: `empty_${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const rec = state.calendarByDate?.[dateStr];
      const mins = Math.round((rec?.totalSeconds || 0) / 60);
      const studied = Boolean(rec && (rec.totalSeconds >= 180 || rec.rescueCompleted));
      let tier = '';
      if (studied) {
        if (mins >= 25) tier = 'studied-tier3';
        else if (mins >= 10) tier = 'studied-tier2';
        else tier = 'studied-tier1';
      }
      const isExam = UPCOMING_ECL_B2_EXAMS.some((ex) => ex.date === dateStr) || state.targetExamDate === dateStr;
      cells.push({
        empty: false,
        day: d,
        key: dateStr,
        mins,
        vocabMins: Math.round((rec?.vocabReviewSeconds || 0) / 60),
        studied,
        tier,
        isToday: dateStr === todayKey,
        isExam,
      });
    }
    return cells;
  }, [calYear, calMonth, state.calendarByDate, state.targetExamDate, todayKey]);

  const changeMonth = (delta) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  return (
    <div id="view-dashboard">
      <div className="dashboard-grid-top">
        {/* Main Readiness Progress Bar Card */}
        <section className="surface-card" aria-labelledby="readiness-heading">
          <div className="section-header">
            <div>
              <h2 id="readiness-heading" className="section-title">
                ECL B2 Írásbeli Vizsgakészültség
              </h2>
              <p className="section-subtitle">
                Hivatalos küszöb: mindkét készség min. 40% (10/25 pont), összesített átlag min. 60% (30/50 pont)
              </p>
            </div>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontWeight: 800,
                fontSize: '13px',
                background: metrics.eclPassProjected ? 'var(--ecl-green-soft)' : 'var(--ecl-amber-soft)',
                color: metrics.eclPassProjected ? 'var(--ecl-green-dark)' : 'var(--ecl-amber)',
              }}
            >
              {metrics.eclPassProjected ? '✓ Átmenő szint felett' : 'Fejlődési fázisban'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              Összesített vizsgakészültségi mutató
            </span>
            <span id="overall-readiness-pct" style={{ fontSize: '26px', fontWeight: 800, color: 'var(--ecl-navy)' }}>
              {metrics.overallReadiness}%
            </span>
          </div>
          <div className="progress-track lg">
            <div
              className={`progress-fill ${metrics.overallReadiness >= 60 ? '' : 'amber'}`}
              style={{ width: `${metrics.overallReadiness}%` }}
            />
          </div>

          <div className="metric-strip">
            <div className="metric-box">
              <div className="metric-label">Olvasáskészség átlag</div>
              <div className="metric-value">{metrics.readingAvgPct}%</div>
              <div className="metric-hint">Küszöb: min. 40% (10p)</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Íráskészség átlag</div>
              <div className="metric-value">{metrics.writingAvgPct}%</div>
              <div className="metric-hint">Küszöb: min. 40% (10p)</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Zöld tanulási sorozat</div>
              <div className="metric-value">{metrics.streak} nap</div>
              <div className="metric-hint">Napi aktív jelenlét</div>
            </div>
          </div>

          {/* 5 Criteria Writing Profile */}
          <div style={{ marginTop: '18px' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '14.5px', fontWeight: 700 }}>
              Íráskészség fejlődés az 5 hivatalos ECL B2 szempont szerint (0–5 pont)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {B2_WRITING_RUBRIC.map((crit) => {
                const val = metrics.criteriaAvg[crit.key] || 0;
                const pct = Math.round((val / 5) * 100);
                return (
                  <div key={crit.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '3px' }}>
                      <span style={{ fontWeight: 600 }}>{crit.titleHu}</span>
                      <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{val} / 5</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${val >= 3 ? '' : val >= 2 ? 'amber' : 'crimson'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Today's Plan & Explicit Word Review Time Estimate */}
        <section className="surface-card" aria-labelledby="today-plan-heading">
          <div className="section-header">
            <div>
              <h2 id="today-plan-heading" className="section-title">
                Mai Tanulási Terv &amp; Időigény
              </h2>
              <p className="section-subtitle">
                Személyes tempód alapján kalkulált napi penzum
              </p>
            </div>
            <span
              id="today-estimated-total"
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--ecl-navy-soft)',
                color: 'var(--ecl-navy)',
                fontWeight: 800,
                fontSize: '14px',
              }}
            >
              Összesen ~{estTotalMins} perc
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              id="estimate-vocab-review-card"
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--ecl-green-soft)',
                border: '1px solid #B4DEC8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--ecl-green-dark)' }}>
                  1. Szó- és sablonismétlés (FSRS): ~{estReviewMins} perc
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                  {dueInfo.queue.length} esedékes kártya ({dueInfo.dueReviewCount} ismétlés + {dueInfo.newCount} új) •{' '}
                  <strong>Ma már ismételve: {formatMinutesPrecise(todayRec.vocabReviewSeconds)}</strong>
                </div>
              </div>
              <button
                id="btn-dash-start-vocab"
                type="button"
                className="btn-success btn-sm"
                onClick={() => onNavigate('database')}
              >
                Indítás →
              </button>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>
                  2. Olvasáskészség gyakorlás: ~{estReadingMins} perc
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--ink-muted)' }}>
                  1 szövegértési rész + ismeretlen szavak jobb oldali gyűjtése • Ma: {formatMinutesPrecise(todayRec.readingSeconds)}
                </div>
              </div>
              <button
                id="btn-dash-start-reading"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => onNavigate('reading')}
              >
                Megnyitás →
              </button>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>
                  3. Íráskészség / Sablonépítő: ~{estWritingMins} perc
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--ink-muted)' }}>
                  Bekezdés-varázsló vagy Papírszótár-sprint • Ma: {formatMinutesPrecise(todayRec.writingSeconds + todayRec.sprintSeconds)}
                </div>
              </div>
              <button
                id="btn-dash-start-writing"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => onNavigate('writing')}
              >
                Megnyitás →
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--ecl-green)',
              background: '#F6FBF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: '13px', color: 'var(--ink-secondary)', flex: '1 1 220px' }}>
              <strong>Fáradt napod van?</strong> Ne szakadjon meg a sorozat! Az 5 perces Mentőöv móddal 3 perc aktív ismétlés után máris zöld lesz a mai napod.
            </div>
            <button
              id="btn-dash-rescue"
              type="button"
              className="btn-success btn-sm"
              onClick={onOpenRescue}
            >
              <IconLifebuoy />
              5 perces Mentőöv indítása
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Interactive Green Learning Calendar + Mastery & Topic Coverage */}
      <div className="dashboard-grid-bottom">
        <section className="surface-card" aria-labelledby="calendar-heading">
          <div className="calendar-header">
            <div>
              <h2 id="calendar-heading" className="section-title">
                Tanulási Naptár (Zöld napok = teljesített tanulás)
              </h2>
              <p className="section-subtitle">
                Kattints bármelyik napra a szóismétlésre és feladatokra fordított pontos idő megtekintéséhez!
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                id="btn-cal-prev"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => changeMonth(-1)}
              >
                ◀
              </button>
              <span style={{ fontWeight: 700, fontSize: '14px', minWidth: '126px', textAlign: 'center' }}>
                {calYear}. {HU_MONTHS[calMonth]}
              </span>
              <button
                id="btn-cal-next"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => changeMonth(1)}
              >
                ▶
              </button>
            </div>
          </div>

          <div className="calendar-weekdays">
            {HU_WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="calendar-grid" id="study-calendar-grid">
            {calendarCells.map((c) =>
              c.empty ? (
                <div key={c.key} className="calendar-cell empty" />
              ) : (
                <button
                  key={c.key}
                  id={`cal-day-${c.key}`}
                  type="button"
                  onClick={() => setSelectedDayKey(c.key)}
                  className={`calendar-cell ${c.tier} ${c.isToday ? 'is-today' : ''} ${
                    selectedDayKey === c.key ? 'is-selected' : ''
                  } ${c.isExam ? 'is-exam-day' : ''}`}
                >
                  <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="cal-day-num">{c.day}</span>
                    {c.isExam && <span className="cal-exam-tag">VIZSGA</span>}
                  </div>
                  <div style={{ width: '100%' }}>
                    {c.mins > 0 ? (
                      <div className="cal-mins">{c.mins} p</div>
                    ) : c.studied ? (
                      <div className="cal-mins">✓ 5p</div>
                    ) : (
                      <div style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>—</div>
                    )}
                  </div>
                </button>
              )
            )}
          </div>

          {/* Selected Day Detailed Time Log (with explicit Word Review time) */}
          <div
            id="selected-day-details"
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontSize: '14px' }}>
                Kiválasztott nap: {selectedDayKey}{' '}
                {selectedDayKey === todayKey ? '(Ma)' : ''}
              </strong>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background:
                    selectedRec.totalSeconds >= 180 || selectedRec.rescueCompleted
                      ? 'var(--ecl-green-soft)'
                      : 'var(--bg-surface)',
                  color:
                    selectedRec.totalSeconds >= 180 || selectedRec.rescueCompleted
                      ? 'var(--ecl-green-dark)'
                      : 'var(--ink-muted)',
                }}
              >
                {selectedRec.totalSeconds >= 180 || selectedRec.rescueCompleted
                  ? '✓ Zöld aktív nap'
                  : 'Még nem teljesített nap'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: '8px',
                marginTop: '10px',
                fontSize: '12.5px',
              }}
            >
              <div>
                <div style={{ color: 'var(--ink-muted)' }}>Összes tanulási idő</div>
                <strong>{formatMinutesPrecise(selectedRec.totalSeconds)}</strong>
              </div>
              <div>
                <div style={{ color: 'var(--ecl-green-dark)', fontWeight: 600 }}>Szóismétlés ideje</div>
                <strong style={{ color: 'var(--ecl-green-dark)' }}>
                  {formatMinutesPrecise(selectedRec.vocabReviewSeconds)}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)' }}>Olvasás + Írás</div>
                <strong>
                  {formatMinutesPrecise(
                    (selectedRec.readingSeconds || 0) +
                      (selectedRec.writingSeconds || 0) +
                      (selectedRec.sprintSeconds || 0)
                  )}
                </strong>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)' }}>Átismételt kártyák</div>
                <strong>{selectedRec.cardsReviewed || 0} db</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Vocabulary Pipeline + 6 Genres & 20 Topics & Exam Date Selector */}
        <section className="surface-card" aria-labelledby="coverage-heading">
          <h2 id="coverage-heading" className="section-title">
            Tudásbázis, Műfajok &amp; Témakörök
          </h2>
          <p className="section-subtitle">
            4 lépcsős kognitív elmélyülés (Felismerés → Beillesztés → Helyesírás → Aktív használat)
          </p>

          <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                <span>Saját adatbázis érettsége ({state.cards.length} kártya)</span>
                <strong>{metrics.masteryPct}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill navy" style={{ width: `${metrics.masteryPct}%` }} />
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px', fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
                <span>1. Felismerés: {stageCounts[1]}</span>
                <span>• 2. Beillesztés: {stageCounts[2]}</span>
                <span>• 3. Helyesírás: {stageCounts[3]}</span>
                <span>• 4. Aktív tudás: {stageCounts[4]}</span>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                <span>6 ECL B2 írásműfaj lefedettsége</span>
                <strong>{state.completedGenres.length} / {WRITING_GENRES.length}</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${metrics.genrePct}%` }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                <span>20 hivatalos ECL B2 témakör</span>
                <strong>{state.coveredTopics.length} / {ECL_B2_TOPICS.length}</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${metrics.topicPct}%` }} />
              </div>
            </div>
          </div>

          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
            <label htmlFor="select-target-exam" style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              Célzott ECL B2 írásbeli vizsgaidőpont (hivatalos 2027-es naptár):
            </label>
            <select
              id="select-target-exam"
              className="select-field"
              value={state.targetExamDate}
              onChange={(e) => onSetTargetExamDate(e.target.value)}
            >
              {UPCOMING_ECL_B2_EXAMS.map((ex) => (
                <option key={ex.date} value={ex.date}>
                  {ex.label} (Jelentkezés: {ex.regWindow})
                </option>
              ))}
            </select>

            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                A demó kezdőstatisztika helyett tiszta lappal is indulhatsz:
              </span>
              <button
                id="btn-reset-clean-profile"
                type="button"
                className="btn-ghost btn-sm"
                onClick={onResetEmptyProfile}
              >
                Üres saját profil indítása
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
