import { useRef, useState } from 'react';
import { exportStateToJsonFile, parseImportedStateJson } from '../utils/driveSyncService';
import { GOOGLE_DRIVE_FILENAME } from '../utils/googleAuthDriveService';
import { IconCloud } from './Icons';

export default function DriveSyncModal({
  authSession,
  state,
  syncStatus,
  lastSyncedAt,
  syncError,
  onSyncNow,
  onReauthGoogle,
  onSignOut,
  onImportState,
  onClose,
}) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [importMode, setImportMode] = useState('merge'); // 'merge' | 'replace'
  const fileInputRef = useRef(null);

  const isLocalPreview = Boolean(authSession?.isLocalPreview);

  const handleManualSync = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const res = await onSyncNow();
      if (res?.ok) {
        setStatusMsg(
          `Sikeres szinkronizálás! A munkameneted összefésülve és elmentve a Google Drive (${GOOGLE_DRIVE_FILENAME}) fájlba.`
        );
      } else {
        setErrorMsg(res?.error || 'A szinkronizálás sikertelen volt.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Hiba történt a szinkronizálás közben.');
    } finally {
      setBusy(false);
    }
  };

  const handleReauth = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      await onReauthGoogle();
      setStatusMsg('Google-munkamenet megújítva és szinkronizálva!');
    } catch (err) {
      setErrorMsg(err.message || 'Nem sikerült megújítani a Google-bejelentkezést.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const text = await file.text();
      const parsed = parseImportedStateJson(text);
      onImportState(parsed, importMode);
      setStatusMsg(
        importMode === 'merge'
          ? `Sikeres összefésülés a(z) "${file.name}" mentésből!`
          : `Sikeres teljes visszaállítás a(z) "${file.name}" mentésből!`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Nem sikerült beolvasni a JSON mentést.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('hu-HU')
    : 'Még nem történt szinkronizálás';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="drive-sync-title">
      <div className="modal-card" id="drive-sync-modal" style={{ maxWidth: '640px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2
              id="drive-sync-title"
              className="section-title"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <IconCloud size={20} />
              Google Fiók &amp; Automatikus Drive Mentés
            </h2>
            <p className="section-subtitle">
              A haladásod automatikusan a saját Google Drive-od <code>{GOOGLE_DRIVE_FILENAME}</code> fájljába mentődik — minden készülékeden belépés után rögtön a saját munkameneteddel folytathatod.
            </p>
          </div>
          <button id="btn-close-drive-sync" type="button" className="btn-ghost btn-sm" onClick={onClose}>
            Bezár ✕
          </button>
        </div>

        {/* Account card */}
        <div
          style={{
            marginTop: '14px',
            padding: '14px 16px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {authSession?.user?.picture ? (
              <img
                src={authSession.user.picture}
                alt={authSession.user.name}
                referrerPolicy="no-referrer"
                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--navy-900)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                }}
              >
                {(authSession?.user?.name || 'E').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>
                {authSession?.user?.name || 'Google felhasználó'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                {authSession?.user?.email}
              </div>
            </div>
          </div>

          <button
            id="btn-google-signout"
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              onClose();
              onSignOut();
            }}
          >
            Kilépés
          </button>
        </div>

        {/* Live Drive sync controls */}
        <div className="alert-box alert-info" style={{ marginTop: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <strong>Google Drive szinkron állapot:</strong>{' '}
              {isLocalPreview
                ? 'Helyi előnézeti mód (localhost)'
                : syncStatus === 'syncing'
                  ? 'Szinkronizálás folyamatban...'
                  : syncStatus === 'expired'
                    ? 'A Google-munkamenet lejárt (1 kattintással megújítható)'
                    : syncStatus === 'error'
                      ? 'Szinkronizálási hiba'
                      : 'Aktív (automatikus mentés bekapcsolva)'}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Utolsó mentés: <strong>{formattedLastSync}</strong>
            </span>
          </div>

          {!isLocalPreview && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button
                id="btn-sync-drive-now"
                type="button"
                className="btn-primary btn-sm"
                disabled={busy || syncStatus === 'syncing'}
                onClick={handleManualSync}
              >
                {busy || syncStatus === 'syncing' ? 'Szinkronizálás...' : '🔄 Szinkronizálás most'}
              </button>

              {(syncStatus === 'expired' || syncStatus === 'error') && (
                <button
                  id="btn-reauth-google"
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={busy}
                  onClick={handleReauth}
                >
                  🔑 Google-munkamenet megújítása
                </button>
              )}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="alert-box alert-success" style={{ marginTop: '12px' }}>
            {statusMsg}
          </div>
        )}
        {(errorMsg || syncError) && (
          <div className="alert-box alert-danger" style={{ marginTop: '12px' }}>
            {errorMsg || syncError}
          </div>
        )}

        {/* Offline JSON Backup / Restore */}
        <div
          style={{
            marginTop: '16px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <strong style={{ fontSize: '13.5px' }}>💾 Helyi JSON biztonsági mentés</strong>
          <p style={{ margin: '4px 0 10px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Bármikor letölthetsz egy offline biztonsági másolatot (<code>.json</code>), vagy visszatölthetsz egy korábbi mentést.
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              id="btn-export-json-backup"
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                exportStateToJsonFile(state);
                setStatusMsg('JSON biztonsági mentés letöltve!');
                setErrorMsg('');
              }}
            >
              ⬇️ Mentés letöltése (.json)
            </button>

            <select
              aria-label="Visszatöltési mód"
              className="input-field"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
              value={importMode}
              onChange={(e) => setImportMode(e.target.value)}
            >
              <option value="merge">Visszatöltés: Összefésülés (ajánlott)</option>
              <option value="replace">Visszatöltés: Teljes felülírás</option>
            </select>

            <button
              id="btn-import-json-backup"
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              ⬆️ Mentés visszatöltése (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleFileImport}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
