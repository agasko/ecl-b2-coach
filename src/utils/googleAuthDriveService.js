import { mergeAppStates } from './driveSyncService';

export const GOOGLE_CLIENT_ID =
  '875343438043-aha54skb5oa5a6orehovojmr565dm5a6.apps.googleusercontent.com';

export const GOOGLE_DRIVE_FILENAME = 'ecl_b2_progress.json';

const GOOGLE_SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.file';
const SESSION_KEY = 'ecl_b2_google_session_v1';
const LAST_EMAIL_KEY = 'ecl_b2_last_google_email_v1';

export function isLocalDevOrigin() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function loadStoredAuthSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.user?.email) return null;
    // Allow local preview session on localhost only
    if (parsed.isLocalPreview && !isLocalDevOrigin()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthSession(session) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    if (session?.user?.email && !session.isLocalPreview) {
      localStorage.setItem(LAST_EMAIL_KEY, session.user.email);
    }
  } catch {
    // ignore
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getLastGoogleEmail() {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function waitForGoogleGsi(timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google.accounts.oauth2);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(timer);
        resolve(window.google.accounts.oauth2);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(
          new Error(
            'A Google bejelentkezési modul nem töltődött be. Ellenőrizd az internetkapcsolatot, vagy kapcsold ki a blokkolót ezen az oldalon.'
          )
        );
      }
    }, 120);
  });
}

async function fetchGoogleUserInfo(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Nem sikerült lekérni a Google-fiók adatait (HTTP ${res.status}).`);
  }
  return res.json();
}

/**
 * Triggers 1-click Google Sign-In + Drive.file access token flow.
 */
export async function requestGoogleSignIn({ prompt = 'select_account', loginHint = '' } = {}) {
  const oauth2 = await waitForGoogleGsi();

  const tokenResp = await new Promise((resolve, reject) => {
    const clientConfig = {
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPES,
      callback: (resp) => {
        if (resp.error) {
          reject(
            new Error(
              resp.error === 'access_denied'
                ? 'A bejelentkezés megszakadt vagy a Google-fiók nincs engedélyezve.'
                : `Google bejelentkezési hiba: ${resp.error_description || resp.error}`
            )
          );
          return;
        }
        resolve(resp);
      },
      error_callback: (err) => {
        if (err?.type === 'popup_closed') {
          reject(new Error('Bezártad a Google-bejelentkezési ablakot. Próbáld újra!'));
        } else if (err?.type === 'popup_failed_to_open') {
          reject(new Error('A böngésző blokkolta a felugró Google-ablakot. Engedélyezd a felugró ablakokat!'));
        } else {
          reject(new Error(err?.message || 'Google bejelentkezési hiba történt.'));
        }
      },
    };
    if (loginHint) {
      clientConfig.hint = loginHint;
    }
    const tokenClient = oauth2.initTokenClient(clientConfig);
    tokenClient.requestAccessToken({ prompt });
  });

  const accessToken = tokenResp.access_token;
  const expiresInSec = Number(tokenResp.expires_in) || 3500;
  const userInfo = await fetchGoogleUserInfo(accessToken);

  const session = {
    accessToken,
    expiresAt: Date.now() + expiresInSec * 1000,
    user: {
      email: userInfo.email,
      name: userInfo.name || userInfo.email,
      givenName: userInfo.given_name || '',
      picture: userInfo.picture || '',
      sub: userInfo.sub || '',
    },
    isLocalPreview: false,
  };

  saveAuthSession(session);
  return session;
}

export function revokeGoogleSession(accessToken) {
  clearAuthSession();
  try {
    if (accessToken && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    }
  } catch {
    // ignore
  }
}

export function isAuthTokenExpired(session) {
  if (!session || session.isLocalPreview) return false;
  if (!session.accessToken || !session.expiresAt) return true;
  return Date.now() > session.expiresAt - 60000; // 1 min safety margin
}

async function findProgressFile(accessToken) {
  const q = encodeURIComponent(
    `name='${GOOGLE_DRIVE_FILENAME}' and trashed=false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    const err = new Error('AUTH_EXPIRED');
    err.code = 'AUTH_EXPIRED';
    throw err;
  }
  if (!res.ok) {
    throw new Error(`Google Drive keresési hiba (HTTP ${res.status}).`);
  }
  const json = await res.json();
  return json.files?.[0] || null;
}

export async function pullStateFromGoogleDrive(accessToken) {
  const file = await findProgressFile(accessToken);
  if (!file) {
    return { fileId: null, data: null, modifiedTime: null };
  }
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    const err = new Error('AUTH_EXPIRED');
    err.code = 'AUTH_EXPIRED';
    throw err;
  }
  if (!res.ok) {
    throw new Error(`Google Drive letöltési hiba (HTTP ${res.status}).`);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return {
    fileId: file.id,
    data,
    modifiedTime: file.modifiedTime || new Date().toISOString(),
  };
}

export async function pushStateToGoogleDrive(accessToken, stateData, existingFileId = null) {
  const payload = {
    ...stateData,
    isUntouchedStarter: false,
    updatedAt: Date.now(),
  };
  const bodyString = JSON.stringify(payload, null, 2);

  let fileId = existingFileId;
  if (!fileId) {
    const found = await findProgressFile(accessToken);
    fileId = found?.id || null;
  }

  if (fileId) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,modifiedTime`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: bodyString,
      }
    );
    if (res.status === 401) {
      const err = new Error('AUTH_EXPIRED');
      err.code = 'AUTH_EXPIRED';
      throw err;
    }
    if (!res.ok) {
      throw new Error(`Google Drive frissítési hiba (HTTP ${res.status}).`);
    }
    const updated = await res.json();
    return {
      fileId: updated.id || fileId,
      syncedAt: updated.modifiedTime || new Date().toISOString(),
    };
  }

  // Create new ecl_b2_progress.json file in the user's Google Drive
  const boundary = 'ecl_b2_boundary_' + Math.random().toString(36).slice(2);
  const metadata = {
    name: GOOGLE_DRIVE_FILENAME,
    mimeType: 'application/json',
  };
  const multipartBody =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${bodyString}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  if (res.status === 401) {
    const err = new Error('AUTH_EXPIRED');
    err.code = 'AUTH_EXPIRED';
    throw err;
  }
  if (!res.ok) {
    throw new Error(`Google Drive fájl-létrehozási hiba (HTTP ${res.status}).`);
  }
  const created = await res.json();
  return {
    fileId: created.id,
    syncedAt: created.modifiedTime || new Date().toISOString(),
  };
}

export async function syncStateWithGoogleDrive(
  accessToken,
  localState,
  existingFileId = null
) {
  const pulled = await pullStateFromGoogleDrive(accessToken);
  let nextState;

  if (pulled.data && localState?.isUntouchedStarter) {
    // Fresh device login: adopt the user's existing Google Drive session directly
    nextState = { ...pulled.data, isUntouchedStarter: false };
  } else if (pulled.data) {
    // Both devices have real study data: smart merge!
    nextState = { ...mergeAppStates(localState, pulled.data), isUntouchedStarter: false };
  } else {
    // First ever sync to Google Drive: upload current local state
    nextState = { ...localState, isUntouchedStarter: false, updatedAt: Date.now() };
  }

  const pushed = await pushStateToGoogleDrive(
    accessToken,
    nextState,
    pulled.fileId || existingFileId
  );

  return {
    mergedState: nextState,
    fileId: pushed.fileId,
    syncedAt: pushed.syncedAt,
  };
}
