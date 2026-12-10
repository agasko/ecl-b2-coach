import { useState } from 'react';
import { IconVolume } from './Icons';
import { lemmatizeWord } from '../data/lexiconAndShield';
import { speakEnglish } from '../utils/fsrsEngine';

// Reusable clickable English text span renderer (single word click + multi-word selection support)
export function ClickableEnglishText({
  text,
  collectedTermsSet,
  recycledTermsSet,
  onCollectWord,
}) {
  const tokens = (text || '').split(/(\s+)/);

  const handleTokenClick = (rawToken) => {
    const clean = rawToken.replace(/^[^A-Za-z0-9'’-]+|[^A-Za-z0-9'’-]+$/g, '');
    if (!clean || !/[A-Za-z]/.test(clean) || clean.length < 2) return;
    // Ignore if user was dragging a multi-word text selection
    const sel = window.getSelection()?.toString()?.trim();
    if (sel && sel.includes(' ')) return;
    onCollectWord(clean, text);
  };

  return (
    <>
      {tokens.map((tok, idx) => {
        if (/^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
        const clean = tok.replace(/^[^A-Za-z0-9'’-]+|[^A-Za-z0-9'’-]+$/g, '');
        const lower = clean.toLowerCase();
        const lemma = lemmatizeWord(clean);
        if (!clean || !/[A-Za-z]/.test(clean) || clean.length < 2) {
          return <span key={idx}>{tok}</span>;
        }
        const isCollected =
          collectedTermsSet?.has(lower) || collectedTermsSet?.has(lemma);
        const isRecycled =
          recycledTermsSet?.has(lower) || recycledTermsSet?.has(lemma);

        return (
          <span
            key={idx}
            role="button"
            tabIndex={0}
            className={`clickable-word ${isCollected ? 'is-collected' : ''} ${
              isRecycled ? 'is-recycled' : ''
            }`}
            title={
              isRecycled
                ? '♻️ Saját tanulási adatbázisodból újrahasznosított szó! Kattints a gyűjtéshez.'
                : 'Kattints, hogy angolul kigyűjtsd a jobb oldali panelre'
            }
            onClick={() => handleTokenClick(tok)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTokenClick(tok);
              }
            }}
          >
            {tok}
          </span>
        );
      })}
    </>
  );
}

export default function WordCollectorPanel({
  collectedWords,
  onRevealWord,
  onAddToDatabase,
  onRemoveWord,
  onClearAll,
  savedCardTermsSet,
  examStrictLock,
  onToggleExamLock,
  mobileOpen,
  onCloseMobile,
}) {
  const [loadingId, setLoadingId] = useState(null);

  const handleReveal = async (item) => {
    if (examStrictLock) return;
    if (item.revealed) return;
    setLoadingId(item.id);
    try {
      await onRevealWord(item.id);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <>
      <aside
        id="right-word-collector"
        className={`collector-panel ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Jobb oldali kigyűjtött szavak panel"
      >
        <div className="collector-head">
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px' }}>
              Kigyűjtött szavak ({collectedWords.length})
            </div>
            <div style={{ fontSize: '11.5px', opacity: 0.85 }}>
              1. kattintás: angolul gyűjt • 2. kattintás: magyar jelentés
            </div>
          </div>
          {mobileOpen && (
            <button
              id="btn-close-mobile-collector"
              type="button"
              className="btn-secondary btn-sm"
              onClick={onCloseMobile}
            >
              Bezár
            </button>
          )}
        </div>

        <div
          style={{
            padding: '8px 12px',
            borderBottom: '1px solid var(--border-hairline)',
            background: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12px',
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              id="chk-exam-strict-lock"
              type="checkbox"
              checked={examStrictLock}
              onChange={(e) => onToggleExamLock(e.target.checked)}
            />
            <span>Éles vizsgazár (magyar jelentés rejtve)</span>
          </label>
          {collectedWords.length > 0 && (
            <button
              id="btn-clear-collected"
              type="button"
              className="btn-ghost btn-sm"
              onClick={onClearAll}
            >
              Ürítés
            </button>
          )}
        </div>

        <div className="collector-body">
          {collectedWords.length === 0 ? (
            <div style={{ padding: '18px 8px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '13px' }}>
              <p style={{ margin: '0 0 8px', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Még nincs kigyűjtött szó.
              </p>
              <p style={{ margin: 0 }}>
                Olvasás vagy írás közben <strong>kattints bármelyik angol szóra</strong> (vagy jelölj ki egy kifejezést) a szövegben! Először szándékosan csak angolul jelenik meg itt, hogy ne zökkentsen ki a szövegértésből.
              </p>
            </div>
          ) : (
            collectedWords.map((item) => {
              const isSaved =
                item.savedToDb ||
                savedCardTermsSet.has(item.term.toLowerCase()) ||
                savedCardTermsSet.has((item.lemma || '').toLowerCase());

              return (
                <div
                  key={item.id}
                  id={`collected-card-${item.id}`}
                  className={`collected-item ${item.revealed ? 'revealed' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '6px' }}>
                    <button
                      id={`btn-reveal-${item.id}`}
                      type="button"
                      className="collected-en-btn"
                      onClick={() => handleReveal(item)}
                      disabled={examStrictLock && !item.revealed}
                    >
                      <div>
                        <div className="collected-word-title">{item.term}</div>
                        {item.lemma && item.lemma.toLowerCase() !== item.term.toLowerCase() && (
                          <div className="collected-lemma">szótári alak: {item.lemma}</div>
                        )}
                      </div>
                      {!item.revealed && (
                        <span className="reveal-pill">
                          {loadingId === item.id
                            ? 'Betöltés...'
                            : examStrictLock
                              ? 'Vizsga után'
                              : 'Magyar jelentés →'}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      title="Kiejtés meghallgatása"
                      onClick={() => speakEnglish(item.term)}
                    >
                      <IconVolume size={14} />
                    </button>
                  </div>

                  {item.revealed && (
                    <div className="collected-details">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span className="collected-hu">{item.meaningHu}</span>
                        <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>{item.posHu}</span>
                      </div>

                      {item.chunk && (
                        <div className="collected-chunk">Kollokáció: {item.chunk}</div>
                      )}

                      {item.contextEn && (
                        <div className="collected-context">„{item.contextEn}”</div>
                      )}

                      {item.mnemonicHu && (
                        <div style={{ fontSize: '12px', color: 'var(--ecl-navy)', marginBottom: '8px' }}>
                          💡 {item.mnemonicHu}
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        {isSaved ? (
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--ecl-green-dark)',
                              background: 'var(--ecl-green-soft)',
                              padding: '4px 9px',
                              borderRadius: '6px',
                            }}
                          >
                            ✓ Saját adatbázisban
                          </span>
                        ) : (
                          <button
                            id={`btn-save-db-${item.id}`}
                            type="button"
                            className="btn-success btn-sm"
                            onClick={() => onAddToDatabase(item)}
                          >
                            + Saját tanulási adatbázisba
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => onRemoveWord(item.id)}
                        >
                          Eltávolít
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
