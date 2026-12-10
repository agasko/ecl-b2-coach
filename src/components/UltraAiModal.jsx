import { useState } from 'react';
import {
  discoverModels,
  estimateUsdCost,
  loadGeminiConfig,
  saveGeminiConfig,
} from '../utils/geminiService';
import { IconSpark } from './Icons';

export default function UltraAiModal({ onClose, onConfigUpdated }) {
  const [cfg, setCfg] = useState(() => loadGeminiConfig());
  const [apiKeyInput, setApiKeyInput] = useState(cfg.apiKey || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      const updated = await discoverModels(apiKeyInput);
      setCfg(updated);
      setStatusMsg(
        `Sikeres kapcsolat! ${updated.availableModels.length} élő Gemini modell elérhető. Aktív modell: ${updated.modelId}`
      );
      onConfigUpdated(updated);
    } catch (err) {
      setErrorMsg(err.message || 'Sikertelen csatlakozás.');
    } finally {
      setLoading(false);
    }
  };

  const handleModelChange = (modelId) => {
    const next = { ...cfg, modelId };
    saveGeminiConfig(next);
    setCfg(next);
    onConfigUpdated(next);
  };

  const handleDisconnect = () => {
    const cleared = {
      ...cfg,
      apiKey: '',
      availableModels: [],
    };
    saveGeminiConfig(cleared);
    setApiKeyInput('');
    setCfg(cleared);
    setStatusMsg('API-kulcs törölve a böngészőből. Helyi tanuló mód aktív.');
    onConfigUpdated(cleared);
  };

  const usdUsed = estimateUsdCost(cfg.promptTokensUsed, cfg.outputTokensUsed);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ultra-title">
      <div className="modal-card" id="ultra-ai-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2 id="ultra-title" className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <IconSpark size={19} />
              Google AI Ultra Integráció &amp; Költségmentes API-használat
            </h2>
            <p className="section-subtitle">
              Futtasd az AI fogalmazásjavítást, kontextusos szótárt és szöveggenerálást a meglévő Google AI Ultra előfizetésedhez járó havi API-keret terhére!
            </p>
          </div>
          <button id="btn-close-ultra" type="button" className="btn-ghost btn-sm" onClick={onClose}>
            Bezár ✕
          </button>
        </div>

        <div className="alert-box alert-info" style={{ marginTop: '14px' }}>
          <strong>Hogyan használható a Google AI Ultra előfizetésed terhére ($0 többletköltséggel)?</strong>
          <ol style={{ margin: '8px 0 0', paddingLeft: '20px', fontSize: '13px', lineHeight: 1.6 }}>
            <li>
              Jelentkezz be az Ultra-s Google-fiókoddal a{' '}
              <a href="https://aistudio.google.com/learn/claim-google-ai-plan-credits-in-ai-studio" target="_blank" rel="noreferrer">
                Google AI Studio (Claim Ultra Credits)
              </a>{' '}
              oldalon, és igényeld az előfizetésedhez járó havi <strong>$40 / $100 API kreditet</strong>.
            </li>
            <li>
              Hozz létre egy Gemini API-kulcsot az{' '}
              <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer">
                AI Studio API Keys
              </a>{' '}
              menüpontban (fontos: korlátozd a kulcsot a <em>Gemini API</em>-ra!).
            </li>
            <li>
              Másold be ide a kulcsot: az app kizárólag a saját böngésződ <code>localStorage</code> tárhelyén őrzi, és közvetlenül a Google Gemini REST API-ját hívja.
            </li>
          </ol>
        </div>

        <div style={{ marginTop: '16px' }}>
          <label htmlFor="input-ultra-apikey" style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
            Google AI Studio Gemini API-kulcs (Ultra kredittel)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              id="input-ultra-apikey"
              type="password"
              className="input-field"
              style={{ flex: '1 1 260px' }}
              placeholder="AIza... vagy Google AI Studio auth kulcs"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <button
              id="btn-connect-ultra"
              type="button"
              className="btn-primary"
              disabled={loading || !apiKeyInput.trim()}
              onClick={handleConnect}
            >
              {loading ? 'Lekérdezés...' : 'Kapcsolódás & Modellek Lekérdezése'}
            </button>
            {cfg.apiKey && (
              <button id="btn-disconnect-ultra" type="button" className="btn-secondary" onClick={handleDisconnect}>
                Leválasztás
              </button>
            )}
          </div>
        </div>

        {statusMsg && <div className="alert-box alert-success">{statusMsg}</div>}
        {errorMsg && <div className="alert-box alert-danger">{errorMsg}</div>}

        {cfg.availableModels?.length > 0 && (
          <div style={{ marginTop: '14px' }}>
            <label htmlFor="select-ultra-model" style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              Aktív Gemini modell (automatikusan felfedezve a Google AI Studio-ból):
            </label>
            <select
              id="select-ultra-model"
              className="select-field"
              value={cfg.modelId}
              onChange={(e) => handleModelChange(e.target.value)}
            >
              {cfg.availableModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="metric-strip" style={{ marginTop: '16px' }}>
          <div className="metric-box">
            <div className="metric-label">AI kérések száma</div>
            <div className="metric-value">{cfg.requestCount || 0}</div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Felhasznált tokenek</div>
            <div className="metric-value">
              {((cfg.promptTokensUsed || 0) + (cfg.outputTokensUsed || 0)).toLocaleString('hu-HU')}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Becsült kreditfogyás</div>
            <div className="metric-value" style={{ color: 'var(--ecl-green-dark)' }}>
              ${usdUsed.toFixed(4)}
            </div>
            <div className="metric-hint">Az Ultra havi $40–$100 keretéből</div>
          </div>
        </div>

        <div
          style={{
            marginTop: '16px',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-subtle)',
            fontSize: '13px',
          }}
        >
          <strong>API-kulcs nélküli „Gemini Ultra Web-híd” + Helyi mód:</strong>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
            Kulcs nélkül is működik az app teljes helyi értékelője, a 650+ szavas kontextusos szótár, a 36 szabályos Hungarizmus-pajzs és az Újrahasznosító feladatgenerátor. Az Íráskészség modulban pedig egy kattintással bemásolhatod a vizsgapromptot a <a href="https://gemini.google.com" target="_blank" rel="noreferrer">gemini.google.com</a> Ultra felületedre is!
          </p>
        </div>
      </div>
    </div>
  );
}
