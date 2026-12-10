import { useState } from 'react';
import {
  getLastGoogleEmail,
  isLocalDevOrigin,
  requestGoogleSignIn,
} from '../utils/googleAuthDriveService';

function GoogleLogoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthGateScreen({ onAuthenticated, onLocalPreviewBypass }) {
  const [busy, setBusy] = useState(false);
  const [statusStep, setStatusStep] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const lastEmail = getLastGoogleEmail();
  const showLocalDevBypass = isLocalDevOrigin();

  const handleSignIn = async () => {
    setErrorMsg('');
    setBusy(true);
    setStatusStep('Google-fiók azonosítása...');
    try {
      const session = await requestGoogleSignIn({
        prompt: lastEmail ? '' : 'select_account',
        loginHint: lastEmail,
      });
      setStatusStep('Saját munkamenet és Google Drive adatok betöltése...');
      await onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err.message || 'Sikertelen Google-bejelentkezés.');
      setBusy(false);
      setStatusStep('');
    }
  };

  return (
    <div
      id="auth-gate-screen"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background:
          'radial-gradient(circle at top left, rgba(30, 58, 95, 0.08), transparent 45%), var(--bg-page)',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '32px 28px',
          textAlign: 'center',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.10)',
        }}
      >
        <div
          className="brand-seal"
          style={{
            margin: '0 auto 16px',
            width: '56px',
            height: '56px',
            fontSize: '18px',
          }}
          aria-hidden="true"
        >
          ECL
        </div>

        <h1
          style={{
            margin: '0 0 8px',
            fontSize: '22px',
            fontWeight: 800,
            color: 'var(--navy-900)',
            letterSpacing: '-0.02em',
          }}
        >
          ECL B2 Angol Írásbeli Felkészítő
        </h1>
        <p
          style={{
            margin: '0 0 22px',
            fontSize: '14px',
            lineHeight: 1.6,
            color: 'var(--text-muted)',
          }}
        >
          Jelentkezz be a Google-fiókoddal. Belépés után azonnal a saját tanulási
          munkameneted, szókártyáid és naptárad indul — automatikus Google Drive
          mentéssel minden készülékeden.
        </p>

        <button
          id="btn-google-signin"
          type="button"
          disabled={busy}
          onClick={handleSignIn}
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            padding: '13px 18px',
            borderRadius: '12px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '15px',
            fontWeight: 700,
            cursor: busy ? 'wait' : 'pointer',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
            transition: 'transform 0.12s ease, box-shadow 0.12s ease',
          }}
        >
          <GoogleLogoIcon />
          <span>{busy ? statusStep || 'Bejelentkezés...' : 'Bejelentkezés Google-lal'}</span>
        </button>

        {lastEmail && !busy && (
          <p style={{ margin: '10px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
            Utoljára használt fiók: <strong>{lastEmail}</strong>
          </p>
        )}

        {errorMsg && (
          <div className="alert-box alert-danger" style={{ marginTop: '14px', textAlign: 'left' }}>
            {errorMsg}
          </div>
        )}

        <div
          style={{
            marginTop: '22px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '12px',
            color: 'var(--text-muted)',
            lineHeight: 1.55,
            textAlign: 'left',
          }}
        >
          <strong>🔒 Privát hozzáférés:</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
            <li>Csak az engedélyezett Google-fiók léphet be az alkalmazásba.</li>
            <li>
              Az app kizárólag a saját <code>ecl_b2_progress.json</code> mentésfájljához
              fér hozzá a Google Drive-odon, más fájlodat nem látja.
            </li>
            <li>Semmilyen kódot vagy jelszót nem kell megadnod új eszközön sem.</li>
          </ul>
        </div>

        {showLocalDevBypass && (
          <div style={{ marginTop: '14px' }}>
            <button
              id="btn-local-preview-bypass"
              type="button"
              className="btn-ghost btn-sm"
              onClick={onLocalPreviewBypass}
            >
              Helyi előnézeti mód (csak localhost)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
