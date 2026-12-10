import { useRef, useState } from 'react';
import {
  DRIVE_DB_FILENAME,
  RITA_ECL_FOLDER_ID,
  buildAppsScriptCode,
  exportStateToJsonFile,
  generateSecretToken,
  loadDriveSyncConfig,
  parseImportedStateJson,
  saveDriveSyncConfig,
  testDriveConnection,
} from '../utils/driveSyncService';
import { IconCloud } from './Icons';

export default function DriveSyncModal({
  state,
  syncStatus,
  onSyncNow,
  onConfigUpdated,
  onImportState,
  onClose,
}) {
  const [cfg, setCfg] = useState(() => {
    const loaded = loadDriveSyncConfig();
    if (!loaded.secretToken) {
      return { ...loaded, secretToken: generateSecretToken() };
    }
    return loaded;
  });
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [importMode, setImportMode] = useState('merge'); // 'merge' | 'replace'
  const fileInputRef = useRef(null);

  const scriptCode = buildAppsScriptCode(cfg.secretToken);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(scriptCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setShowScriptCode(true);
    }
  };

  const handleSaveAndTest = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const nextCfg = {
        ...cfg,
        webAppUrl: cfg.webAppUrl.trim(),
        secretToken: cfg.secretToken.trim(),
      };
      const res = await testDriveConnection(nextCfg);
      saveDriveSyncConfig(nextCfg);
      setCfg(nextCfg);
      onConfigUpdated(nextCfg);
      setStatusMsg(
        `Sikeres kapcsolat a Google Drive-val! Mentésfájl: ${res.fileName || DRIVE_DB_FILENAME}. Most futtasd az első szinkronizálást!`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Sikertelen kapcsolat a Google Drive-híddal.');
    } finally {
      setBusy(false);
    }
  };

  const handleManualSync = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const nextCfg = {
        ...cfg,
        webAppUrl: cfg.webAppUrl.trim(),
        secretToken: cfg.secretToken.trim(),
      };
      saveDriveSyncConfig(nextCfg);
      onConfigUpdated(nextCfg);
      const res = await onSyncNow(nextCfg);
      if (res?.ok) {
        const updated = { ...nextCfg, lastSyncedAt: res.syncedAt };
        setCfg(updated);
        setStatusMsg(
          `Szinkronizálás kész! Az adataid összefésülve és elmentve a Google Drive (${res.fileName || DRIVE_DB_FILENAME}) fájlba.`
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

  const handleDisconnect = () => {
    const cleared = {
      webAppUrl: '',
      secretToken: cfg.secretToken || generateSecretToken(),
      autoSync: true,
      lastSyncedAt: null,
    };
    saveDriveSyncConfig(cleared);
    setCfg(cleared);
    onConfigUpdated(cleared);
    setStatusMsg('Google Drive szinkron lekapcsolva. A helyi böngészős mentés továbbra is aktív.');
    setErrorMsg('');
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

  const formattedLastSync = cfg.lastSyncedAt
    ? new Date(cfg.lastSyncedAt).toLocaleString('hu-HU')
    : 'Még nem történt szinkronizálás';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="drive-sync-title">
      <div className="modal-card" id="drive-sync-modal" style={{ maxWidth: '760px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2
              id="drive-sync-title"
              className="section-title"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <IconCloud size={20} />
              Google Drive Adatbázis &amp; Többkészülékes Szinkron
            </h2>
            <p className="section-subtitle">
              Használd a saját Google Drive <code>RITA_ECL</code> mappádat adatbázisként (<code>{DRIVE_DB_FILENAME}</code>) — telefonon és laptopon is ugyanazzal a haladással tanulhatsz, okos összefésüléssel!
            </p>
          </div>
          <button id="btn-close-drive-sync" type="button" className="btn-ghost btn-sm" onClick={onClose}>
            Bezár ✕
          </button>
        </div>

        {/* Step 1 */}
        <div className="alert-box alert-info" style={{ marginTop: '14px' }}>
          <strong>1. lépés — Privát szinkron-jelszó &amp; Google Apps Script kód másolása</strong>
          <p style={{ margin: '6px 0 8px', fontSize: '13px', lineHeight: 1.55 }}>
            A script közvetlenül a <code>RITA_ECL</code> mappádba (<code>{RITA_ECL_FOLDER_ID}</code>) menti a{' '}
            <code>{DRIVE_DB_FILENAME}</code> fájlt, és csak az alábbi jelszóval fogad kéréseket.
          </p>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              id="input-drive-token"
              type="text"
              className="input-field"
              style={{ flex: '1 1 210px', fontFamily: 'var(--font-mono)', fontSize: '13px' }}
              value={cfg.secretToken}
              onChange={(e) => setCfg((prev) => ({ ...prev, secretToken: e.target.value }))}
              placeholder="Saját titkos szinkron-jelszó"
            />
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setCfg((prev) => ({ ...prev, secretToken: generateSecretToken() }))}
            >
              Új jelszó
            </button>
            <button
              id="btn-copy-apps-script"
              type="button"
              className="btn-primary btn-sm"
              onClick={handleCopyScript}
            >
              {copied ? '✓ Kód vágólapra másolva!' : '📋 Apps Script kód másolása'}
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setShowScriptCode((v) => !v)}
            >
              {showScriptCode ? 'Kód elrejtése' : 'Kód megtekintése'}
            </button>
          </div>

          {showScriptCode && (
            <pre
              id="apps-script-code-preview"
              style={{
                marginTop: '10px',
                padding: '10px 12px',
                background: '#0f172a',
                color: '#e2e8f0',
                borderRadius: '8px',
                fontSize: '11.5px',
                maxHeight: '210px',
                overflow: 'auto',
                lineHeight: 1.45,
              }}
            >
              {scriptCode}
            </pre>
          )}
        </div>

        {/* Step 2 */}
        <div
          style={{
            marginTop: '12px',
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-subtle)',
          }}
        >
          <strong style={{ fontSize: '13.5px' }}>2. lépés — Egyszeri közzététel a Google Drive-odban (~2 perc)</strong>
          <ol style={{ margin: '6px 0 0', paddingLeft: '20px', fontSize: '13px', lineHeight: 1.6 }}>
            <li>
              Nyisd meg a{' '}
              <a href="https://script.google.com/home/start" target="_blank" rel="noreferrer">
                script.google.com
              </a>{' '}
              oldalt a Google fiókoddal, és kattints az <strong>Új projekt</strong> gombra.
            </li>
            <li>
              Töröld ki az alapértelmezett <code>myFunction()</code> kódot, illeszd be a fenti kimásolt kódot, majd nyomd meg a <strong>Mentés</strong> (Ctrl+S) gombot.
            </li>
            <li>
              Jobb felül: <strong>Üzembe helyezés → Új üzembe helyezés</strong> → Típus: <strong>Webalkalmazás</strong>.
              <br />
              • <em>Végrehajtás a következő felhasználóként:</em> <strong>Én</strong>
              <br />
              • <em>Ki férhet hozzá:</em> <strong>Bárki</strong> (az adatokat a titkos jelszavad védi).
            </li>
            <li>
              Engedélyezd a Drive-hozzáférést (ha „A Google nem ellenőrizte” jelenik meg: <em>Speciális → Ugrás ide</em>), majd másold ki a kapott <strong>Webalkalmazás URL-t</strong>.
            </li>
          </ol>
        </div>

        {/* Step 3 */}
        <div style={{ marginTop: '14px' }}>
          <label
            htmlFor="input-drive-webapp-url"
            style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}
          >
            3. lépés — Google Apps Script Web App URL beillesztése
          </label>
          <input
            id="input-drive-webapp-url"
            type="url"
            className="input-field"
            style={{ width: '100%' }}
            placeholder="https://script.google.com/macros/s/.../exec"
            value={cfg.webAppUrl}
            onChange={(e) => setCfg((prev) => ({ ...prev, webAppUrl: e.target.value }))}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '10px',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={cfg.autoSync}
                onChange={(e) => {
                  const next = { ...cfg, autoSync: e.target.checked };
                  setCfg(next);
                  if (next.webAppUrl) {
                    saveDriveSyncConfig(next);
                    onConfigUpdated(next);
                  }
                }}
              />
              Automatikus szinkronizálás indításkor és tanulás közben
            </label>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Utolsó szinkron: <strong>{formattedLastSync}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
            <button
              id="btn-test-drive-sync"
              type="button"
              className="btn-secondary"
              disabled={busy || !cfg.webAppUrl.trim()}
              onClick={handleSaveAndTest}
            >
              {busy ? 'Kapcsolódás...' : 'Kapcsolat tesztelése & Mentés'}
            </button>

            <button
              id="btn-sync-drive-now"
              type="button"
              className="btn-primary"
              disabled={busy || !cfg.webAppUrl.trim() || syncStatus === 'syncing'}
              onClick={handleManualSync}
            >
              {syncStatus === 'syncing' || busy ? 'Szinkronizálás...' : '🔄 Szinkronizálás most'}
            </button>

            {cfg.webAppUrl && (
              <button type="button" className="btn-ghost btn-sm" onClick={handleDisconnect}>
                Lekapcsolás
              </button>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="alert-box alert-success" style={{ marginTop: '12px' }}>
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="alert-box alert-danger" style={{ marginTop: '12px' }}>
            {errorMsg}
          </div>
        )}

        {/* Section 4: Offline JSON Backup / Restore */}
        <div
          style={{
            marginTop: '16px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <strong style={{ fontSize: '13.5px' }}>💾 Helyi JSON biztonsági mentés (Drive nélkül is működik)</strong>
          <p style={{ margin: '4px 0 10px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Bármikor lementheted a teljes tanulási adatbázisodat (szókártyák, zöld naptár, vizsgaelőzmények) egyetlen <code>.json</code> fájlba, vagy visszatöltheted egy másik gépen.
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
