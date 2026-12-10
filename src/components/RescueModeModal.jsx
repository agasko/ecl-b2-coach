import { useMemo, useState } from 'react';
import { TEMPLATE_PHRASES } from '../data/writingData';
import { getDueQueue, speakEnglish } from '../utils/fsrsEngine';
import { IconLifebuoy, IconVolume } from './Icons';

export default function RescueModeModal({
  cards,
  onGradeCard,
  onCompleteRescue,
  onClose,
}) {
  const dueCards = useMemo(() => {
    const q = getDueQueue(cards).queue;
    return (q.length > 0 ? q : cards).slice(0, 4);
  }, [cards]);

  const [step, setStep] = useState(0); // 0..dueCards-1 = vocab, dueCards = template, dueCards+1 = compression, final = done
  const [revealed, setRevealed] = useState(false);
  const [tplChoice, setTplChoice] = useState('');
  const [part2Input, setPart2Input] = useState('');
  const [part2Checked, setPart2Checked] = useState(false);

  const totalSteps = dueCards.length + 2;
  const progressPct = Math.round((Math.min(step, totalSteps) / totalSteps) * 100);

  const sampleTpl = TEMPLATE_PHRASES[5]; // formal complaint look forward / complain about

  const handleCardAnswer = (grade) => {
    const c = dueCards[step];
    if (c) onGradeCard(c.id, grade, 9000);
    setRevealed(false);
    setStep((s) => s + 1);
  };

  const handleFinishAll = () => {
    onCompleteRescue();
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rescue-title">
      <div className="modal-card" id="rescue-mode-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2 id="rescue-title" className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--ecl-green-dark)' }}>
              <IconLifebuoy size={20} />
              Napi 5 perces Mentőöv Mód
            </h2>
            <p className="section-subtitle">
              Stresszmentes mini-adag fáradt napokra: életben tartja a zöld naptársorozatodat!
            </p>
          </div>
          <button id="btn-close-rescue" type="button" className="btn-ghost btn-sm" onClick={onClose}>
            Bezár ✕
          </button>
        </div>

        <div style={{ margin: '14px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
            <span>Haladás a Mentőövben</span>
            <strong>{Math.min(step + 1, totalSteps)} / {totalSteps} lépés</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {step < dueCards.length ? (
          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ecl-navy)', marginBottom: '6px' }}>
              1. LÉPÉS: Villám szó- és sablonismétlés ({step + 1} / {dueCards.length})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <span style={{ fontSize: '20px', fontWeight: 800 }}>{dueCards[step].term}</span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => speakEnglish(dueCards[step].term)}
              >
                <IconVolume />
              </button>
            </div>
            {dueCards[step].contextEn && (
              <p style={{ fontStyle: 'italic', color: 'var(--ink-secondary)', margin: '0 0 12px', fontSize: '14px' }}>
                „{dueCards[step].contextEn}”
              </p>
            )}

            {!revealed ? (
              <button
                id="btn-rescue-reveal"
                type="button"
                className="btn-primary"
                onClick={() => setRevealed(true)}
              >
                Jelentés és memóriafogas mutatása
              </button>
            ) : (
              <div>
                <div className="alert-box alert-success">
                  <strong>{dueCards[step].meaningHu}</strong>
                  {dueCards[step].mnemonicHu && <div style={{ marginTop: '4px', fontSize: '12.5px' }}>💡 {dueCards[step].mnemonicHu}</div>}
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => handleCardAnswer(1)}>
                    Még gyakorlom
                  </button>
                  <button id="btn-rescue-good" type="button" className="btn-success btn-sm" onClick={() => handleCardAnswer(3)}>
                    Tudtam! Következő →
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : step === dueCards.length ? (
          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ecl-navy)', marginBottom: '6px' }}>
              2. LÉPÉS: Villám levélsablon-kiegészítés
            </div>
            <p style={{ fontWeight: 600, margin: '0 0 10px' }}>
              Egészítsd ki a hivatalos B2 panaszlevél nyitó mondatát:
            </p>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '16px', background: '#FFFFFF', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-hairline)' }}>
              „Dear Sir/Madam, I am writing to ______ a faulty product I recently purchased.”
            </p>
            <div className="mcq-grid">
              {['complain about', 'complain for', 'say about', 'angry with'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`mcq-btn ${
                    tplChoice
                      ? opt === 'complain about'
                        ? 'correct'
                        : tplChoice === opt
                          ? 'wrong'
                          : ''
                      : ''
                  }`}
                  onClick={() => setTplChoice(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            {tplChoice && (
              <div style={{ marginTop: '12px' }}>
                <div className="alert-box alert-info">
                  A helyes B2 panaszpanel: <strong>complain ABOUT</strong> ({sampleTpl.mnemonicHu})
                </div>
                <button
                  id="btn-rescue-next-2"
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: '10px' }}
                  onClick={() => setStep((s) => s + 1)}
                >
                  Utolsó lépés →
                </button>
              </div>
            )}
          </div>
        ) : step === dueCards.length + 1 ? (
          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ecl-navy)', marginBottom: '6px' }}>
              3. LÉPÉS: ECL Reading Part 2 „NOT:-csapda” tömörítés
            </div>
            <p style={{ fontSize: '14px', margin: '0 0 8px' }}>
              Szövegrészlet: <em>„In 2002, his novel was quietly accepted by a small publisher, and word spread quickly so people talked about it everywhere.”</em>
            </p>
            <p style={{ fontWeight: 700, margin: '0 0 8px' }}>
              Kérdés: How was this novel advertised? (Add meg 2–4 szóval!)
            </p>
            <input
              id="input-rescue-part2"
              type="text"
              className="input-field"
              placeholder="pl. word spread"
              value={part2Input}
              onChange={(e) => setPart2Input(e.target.value)}
            />
            <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
              <button
                id="btn-rescue-check-p2"
                type="button"
                className="btn-primary btn-sm"
                onClick={() => setPart2Checked(true)}
              >
                Ellenőrzés
              </button>
            </div>
            {part2Checked && (
              <div style={{ marginTop: '10px' }}>
                <div className="alert-box alert-success">
                  Hivatalos kulcs: <strong>word spread / people talked about it / it wasn't</strong>. (Vigázz: a „quietly” vagy „small publisher” NOT-csapda!)
                </div>
                <button
                  id="btn-rescue-complete"
                  type="button"
                  className="btn-success"
                  style={{ marginTop: '12px' }}
                  onClick={() => setStep((s) => s + 1)}
                >
                  Mentőöv befejezése ✓
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '18px 8px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🌿</div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--ecl-green-dark)' }}>
              Mai nap teljesítve — a naptárad ma ZÖLD!
            </h3>
            <p style={{ color: 'var(--ink-secondary)', margin: '0 0 16px' }}>
              Az elvégzett szóismétlési idő és a mini-feladatok automatikusan jóváírva a mai napodhoz. Holnap folytathatod tovább!
            </p>
            <button id="btn-rescue-done-close" type="button" className="btn-success" onClick={handleFinishAll}>
              Vissza az alkalmazáshoz
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
