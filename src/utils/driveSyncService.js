const DRIVE_SYNC_CONFIG_KEY = 'ecl_b2_drive_sync_v1';
export const RITA_ECL_FOLDER_ID = '1-P_ItubB4cjb_kcQReC0CBrU0WtVa6UV';
export const DRIVE_DB_FILENAME = 'ecl_b2_progress.json';

export function loadDriveSyncConfig() {
  try {
    const raw = localStorage.getItem(DRIVE_SYNC_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        webAppUrl: parsed.webAppUrl || '',
        secretToken: parsed.secretToken || '',
        autoSync: parsed.autoSync !== false,
        lastSyncedAt: parsed.lastSyncedAt || null,
      };
    }
  } catch {
    // ignore
  }
  return {
    webAppUrl: '',
    secretToken: '',
    autoSync: true,
    lastSyncedAt: null,
  };
}

export function saveDriveSyncConfig(config) {
  try {
    localStorage.setItem(DRIVE_SYNC_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function generateSecretToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let out = 'ecl_';
  for (let i = 0; i < 20; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Generates a ready-to-paste Google Apps Script Web App that uses a single JSON file
 * inside the user's RITA_ECL Google Drive folder as a cross-device database.
 */
export function buildAppsScriptCode(secretToken = 'CSERELD_LE_SAJAT_JELSZORA') {
  const safeToken = (secretToken || 'CSERELD_LE_SAJAT_JELSZORA').replace(/'/g, "\\'");
  return `// ECL B2 Angol Írásbeli Felkészítő — Google Drive Adatbázis Híd
// Mappa: RITA_ECL (${RITA_ECL_FOLDER_ID})
// Fájl: ${DRIVE_DB_FILENAME}

const FOLDER_ID = '${RITA_ECL_FOLDER_ID}';
const FILE_NAME = '${DRIVE_DB_FILENAME}';
const SECRET_TOKEN = '${safeToken}';

function getTargetFolder_() {
  try {
    return DriveApp.getFolderById(FOLDER_ID);
  } catch (e) {
    return DriveApp.getRootFolder();
  }
}

function getOrCreateDbFile_() {
  const folder = getTargetFolder_();
  const files = folder.getFilesByName(FILE_NAME);
  if (files.hasNext()) {
    return files.next();
  }
  return folder.createFile(FILE_NAME, JSON.stringify({ empty: true, updatedAt: 0 }), MimeType.PLAIN_TEXT);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const token = (e && e.parameter && e.parameter.token) || '';
    const action = (e && e.parameter && e.parameter.action) || 'pull';
    if (!SECRET_TOKEN || token !== SECRET_TOKEN) {
      return jsonOut_({ ok: false, error: 'Érvénytelen szinkron-jelszó (token).' });
    }
    const file = getOrCreateDbFile_();
    if (action === 'ping') {
      return jsonOut_({
        ok: true,
        fileName: file.getName(),
        fileId: file.getId(),
        lastUpdated: file.getLastUpdated().toISOString(),
      });
    }
    const content = file.getBlob().getDataAsString('UTF-8');
    let parsed = null;
    try {
      parsed = JSON.parse(content);
    } catch (_) {
      parsed = null;
    }
    return jsonOut_({
      ok: true,
      fileName: file.getName(),
      lastUpdated: file.getLastUpdated().toISOString(),
      data: parsed && !parsed.empty ? parsed : null,
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    if (!SECRET_TOKEN || body.token !== SECRET_TOKEN) {
      return jsonOut_({ ok: false, error: 'Érvénytelen szinkron-jelszó (token).' });
    }
    if (!body.data || typeof body.data !== 'object') {
      return jsonOut_({ ok: false, error: 'Hiányzó mentési adat (data).' });
    }
    const payload = Object.assign({}, body.data, { updatedAt: Date.now() });
    const file = getOrCreateDbFile_();
    file.setContent(JSON.stringify(payload, null, 2));
    return jsonOut_({
      ok: true,
      updatedAt: payload.updatedAt,
      fileName: file.getName(),
      lastUpdated: file.getLastUpdated().toISOString(),
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}
`;
}

/**
 * Smart multi-device merge so studying on phone + laptop never loses cards,
 * review stages, green calendar days, or exam attempts.
 */
export function mergeAppStates(localState, remoteState) {
  if (!remoteState || typeof remoteState !== 'object') {
    return { ...localState, updatedAt: Date.now() };
  }
  if (!localState || typeof localState !== 'object') {
    return { ...remoteState, updatedAt: Date.now() };
  }

  // 1. Merge cards by id or lowercase term (prefer the card with more recent review / higher reps)
  const cardMap = new Map();
  const upsertCard = (card) => {
    if (!card || !card.term) return;
    const key = (card.term || '').trim().toLowerCase();
    const existing = cardMap.get(key);
    if (!existing) {
      cardMap.set(key, card);
      return;
    }
    const aRev = existing.lastReviewedAt || 0;
    const bRev = card.lastReviewedAt || 0;
    if (bRev > aRev) {
      cardMap.set(key, card);
    } else if (bRev === aRev && (card.reps || 0) > (existing.reps || 0)) {
      cardMap.set(key, card);
    }
  };
  (remoteState.cards || []).forEach(upsertCard);
  (localState.cards || []).forEach(upsertCard);
  const mergedCards = Array.from(cardMap.values()).sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );

  // 2. Merge calendarByDate (take max seconds/counts per day so no study time or green day is lost)
  const mergedCalendar = {};
  const allDates = new Set([
    ...Object.keys(remoteState.calendarByDate || {}),
    ...Object.keys(localState.calendarByDate || {}),
  ]);
  for (const dateKey of allDates) {
    const r = (remoteState.calendarByDate || {})[dateKey] || {};
    const l = (localState.calendarByDate || {})[dateKey] || {};
    mergedCalendar[dateKey] = {
      totalSeconds: Math.max(r.totalSeconds || 0, l.totalSeconds || 0),
      vocabReviewSeconds: Math.max(r.vocabReviewSeconds || 0, l.vocabReviewSeconds || 0),
      readingSeconds: Math.max(r.readingSeconds || 0, l.readingSeconds || 0),
      writingSeconds: Math.max(r.writingSeconds || 0, l.writingSeconds || 0),
      sprintSeconds: Math.max(r.sprintSeconds || 0, l.sprintSeconds || 0),
      cardsReviewed: Math.max(r.cardsReviewed || 0, l.cardsReviewed || 0),
      tasksCompleted: Math.max(r.tasksCompleted || 0, l.tasksCompleted || 0),
      rescueCompleted: Boolean(r.rescueCompleted || l.rescueCompleted),
    };
  }

  // 3. Merge readingHistory & writingHistory by id
  const mergeById = (arrA = [], arrB = []) => {
    const m = new Map();
    [...arrB, ...arrA].forEach((item) => {
      if (item && item.id) m.set(item.id, item);
    });
    return Array.from(m.values());
  };

  // 4. Merge shieldErrors by ruleId
  const shieldMap = new Map();
  [...(remoteState.shieldErrors || []), ...(localState.shieldErrors || [])].forEach((err) => {
    if (!err || !err.ruleId) return;
    const prev = shieldMap.get(err.ruleId);
    if (!prev) {
      shieldMap.set(err.ruleId, err);
    } else {
      shieldMap.set(err.ruleId, {
        ...prev,
        ...err,
        count: Math.max(prev.count || 0, err.count || 0),
        savedToDb: Boolean(prev.savedToDb || err.savedToDb),
      });
    }
  });

  // 5. Merge collectedWordsSession by lowercase term
  const colMap = new Map();
  [...(remoteState.collectedWordsSession || []), ...(localState.collectedWordsSession || [])].forEach(
    (w) => {
      if (!w || !w.term) return;
      const key = w.term.toLowerCase();
      const prev = colMap.get(key);
      if (!prev || (w.revealed && !prev.revealed) || (w.savedToDb && !prev.savedToDb)) {
        colMap.set(key, w);
      }
    }
  );

  const remoteNewer = (remoteState.updatedAt || 0) > (localState.updatedAt || 0);

  return {
    ...localState,
    cards: mergedCards,
    calendarByDate: mergedCalendar,
    readingHistory: mergeById(localState.readingHistory, remoteState.readingHistory),
    writingHistory: mergeById(localState.writingHistory, remoteState.writingHistory),
    shieldErrors: Array.from(shieldMap.values()),
    completedGenres: Array.from(
      new Set([...(remoteState.completedGenres || []), ...(localState.completedGenres || [])])
    ),
    coveredTopics: Array.from(
      new Set([...(remoteState.coveredTopics || []), ...(localState.coveredTopics || [])])
    ),
    targetExamDate: remoteNewer
      ? remoteState.targetExamDate || localState.targetExamDate
      : localState.targetExamDate || remoteState.targetExamDate,
    comfortMode: remoteNewer
      ? Boolean(remoteState.comfortMode)
      : Boolean(localState.comfortMode),
    collectedWordsSession: Array.from(colMap.values()),
    updatedAt: Date.now(),
  };
}

function validateConfig(config) {
  const url = (config?.webAppUrl || '').trim();
  const token = (config?.secretToken || '').trim();
  if (!url || !url.startsWith('https://script.google.com/')) {
    throw new Error('Érvényes Google Apps Script Web App URL szükséges (https://script.google.com/...).');
  }
  if (!token) {
    throw new Error('Add meg a szinkron-jelszót (SECRET_TOKEN).');
  }
  return { url, token };
}

export async function testDriveConnection(config) {
  const { url, token } = validateConfig(config);
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}action=ping&token=${encodeURIComponent(token)}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} hiba a Drive-híd elérésekor.`);
  }
  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || 'Ismeretlen hiba a Google Drive kapcsolatnál.');
  }
  return json;
}

export async function pullFromDrive(config) {
  const { url, token } = validateConfig(config);
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}action=pull&token=${encodeURIComponent(token)}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} letöltési hiba.`);
  }
  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || 'Sikertelen letöltés a Google Drive-ról.');
  }
  return json;
}

export async function pushToDrive(config, stateData) {
  const { url, token } = validateConfig(config);
  // Use text/plain to avoid CORS preflight OPTIONS requests on Google Apps Script Web Apps
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      token,
      data: { ...stateData, updatedAt: Date.now() },
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} feltöltési hiba.`);
  }
  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || 'Sikertelen feltöltés a Google Drive-ra.');
  }
  return json;
}

export async function syncWithDrive(config, localState) {
  const pulled = await pullFromDrive(config);
  const merged = pulled.data ? mergeAppStates(localState, pulled.data) : { ...localState, updatedAt: Date.now() };
  const pushed = await pushToDrive(config, merged);
  return {
    mergedState: merged,
    syncedAt: pushed.lastUpdated || new Date().toISOString(),
    fileName: pushed.fileName || DRIVE_DB_FILENAME,
  };
}

export function exportStateToJsonFile(stateData) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify({ ...stateData, exportedAt: new Date().toISOString() }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ecl_b2_backup_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedStateJson(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.cards) && !parsed.calendarByDate)) {
    throw new Error('A kiválasztott fájl nem érvényes ECL B2 mentésfájl.');
  }
  return parsed;
}
