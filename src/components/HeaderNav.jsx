import {
  IconBookOpen,
  IconBrain,
  IconCalendar,
  IconCloud,
  IconEye,
  IconLifebuoy,
  IconPen,
  IconSpark,
} from './Icons';
import { formatMinutesPrecise } from '../utils/storageAndTimer';

export default function HeaderNav({
  activeTab,
  setActiveTab,
  dueQueueCount,
  comfortMode,
  onToggleComfort,
  onOpenRescue,
  onOpenUltra,
  ultraConnected,
  ultraModelId,
  onOpenDriveSync,
  authSession,
  driveSyncStatus,
  todayStats,
  targetExamDate,
}) {
  const daysUntilExam = (() => {
    const target = new Date(`${targetExamDate}T09:00:00`);
    const diff = Math.ceil((target.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
    return diff > 0 ? diff : 0;
  })();

  const userFirstName =
    authSession?.user?.givenName ||
    (authSession?.user?.name || '').split(' ')[0] ||
    'Fiók';

  const driveBtnLabel = authSession?.isLocalPreview
    ? 'Helyi mód'
    : driveSyncStatus === 'syncing'
      ? `${userFirstName} • Szinkron...`
      : driveSyncStatus === 'expired'
        ? `${userFirstName} • Megújítás`
        : driveSyncStatus === 'error'
          ? `${userFirstName} • Hiba`
          : `${userFirstName} • Drive ✓`;

  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="header-top-row">
          <div className="brand-block">
            <div className="brand-seal" aria-hidden="true">
              ECL
            </div>
            <div>
              <h1 className="brand-title">ECL B2 Angol Írásbeli Felkészítő</h1>
              <div className="brand-sub">
                <span>Olvasáskészség (45p) + Íráskészség (60p) • 105 perc • 50 pont</span>
                <span>•</span>
                <span>
                  Célvizsga: <strong>{targetExamDate}</strong> ({daysUntilExam} nap múlva)
                </span>
              </div>
            </div>
          </div>

          <div className="header-actions">
            <div className="live-timer-pill" id="header-today-timer" title="Aktív mai tanulási idő és szóismétlési idő">
              <span className="live-dot" />
              <span>
                Ma: <strong>{formatMinutesPrecise(todayStats.totalSeconds)}</strong> • Szóismétlés:{' '}
                <strong>{formatMinutesPrecise(todayStats.vocabReviewSeconds)}</strong>
              </span>
            </div>

            <button
              id="btn-open-rescue"
              type="button"
              className="pill-btn rescue"
              onClick={onOpenRescue}
            >
              <IconLifebuoy />
              5 perces Mentőöv
            </button>

            <button
              id="btn-toggle-comfort"
              type="button"
              className={`pill-btn ${comfortMode ? 'comfort-active' : ''}`}
              onClick={onToggleComfort}
              title="Diszlexia- és figyelembarát olvasónézet váltása"
            >
              <IconEye />
              {comfortMode ? 'Komfort nézet: BE' : 'Komfort olvasónézet'}
            </button>

            <button
              id="btn-open-drive-sync"
              type="button"
              className={`pill-btn ${!authSession?.isLocalPreview && driveSyncStatus !== 'error' && driveSyncStatus !== 'expired' ? 'ultra-connected' : ''}`}
              onClick={onOpenDriveSync}
              title="Google Fiók, automatikus Drive szinkronizálás és kilépés"
            >
              <IconCloud />
              {driveBtnLabel}
            </button>

            <button
              id="btn-open-ultra"
              type="button"
              className={`pill-btn ${ultraConnected ? 'ultra-connected' : ''}`}
              onClick={onOpenUltra}
            >
              <IconSpark />
              {ultraConnected ? `Ultra AI (${ultraModelId})` : 'Google AI Ultra'}
            </button>
          </div>
        </div>

        <nav className="nav-tabs-row" aria-label="Fő navigáció">
          <div className="nav-tabs">
            <button
              id="nav-tab-dashboard"
              type="button"
              className={`nav-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <IconCalendar />
              Naptár &amp; Haladás
            </button>

            <button
              id="nav-tab-reading"
              type="button"
              className={`nav-tab-btn ${activeTab === 'reading' ? 'active' : ''}`}
              onClick={() => setActiveTab('reading')}
            >
              <IconBookOpen />
              Olvasáskészség (45p)
            </button>

            <button
              id="nav-tab-writing"
              type="button"
              className={`nav-tab-btn ${activeTab === 'writing' ? 'active' : ''}`}
              onClick={() => setActiveTab('writing')}
            >
              <IconPen />
              Íráskészség (60p)
            </button>

            <button
              id="nav-tab-database"
              type="button"
              className={`nav-tab-btn ${activeTab === 'database' ? 'active' : ''}`}
              onClick={() => setActiveTab('database')}
            >
              <IconBrain />
              Tanulási Adatbázis
              {dueQueueCount > 0 && <span className="badge-count">{dueQueueCount}</span>}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
