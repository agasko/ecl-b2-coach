import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CalendarDashboardView from './components/CalendarDashboardView';
import DriveSyncModal from './components/DriveSyncModal';
import HeaderNav from './components/HeaderNav';
import LearningDbView from './components/LearningDbView';
import ReadingExamView from './components/ReadingExamView';
import RescueModeModal from './components/RescueModeModal';
import UltraAiModal from './components/UltraAiModal';
import WordCollectorPanel from './components/WordCollectorPanel';
import WritingExamView from './components/WritingExamView';
import { lemmatizeWord } from './data/lexiconAndShield';
import {
  loadDriveSyncConfig,
  mergeAppStates,
  pushToDrive,
  saveDriveSyncConfig,
  syncWithDrive,
} from './utils/driveSyncService';
import { createCard, getDueQueue, getTodayKey, scheduleCardReview } from './utils/fsrsEngine';
import { loadGeminiConfig, lookupWordInContext } from './utils/geminiService';
import {
  createFreshEmptyState,
  ensureDayRecord,
  loadInitialState,
  saveAppState,
} from './utils/storageAndTimer';

export default function App() {
  const [state, setState] = useState(() => loadInitialState());
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'reading' | 'writing' | 'database'
  const [isVocabReviewing, setIsVocabReviewing] = useState(false);

  // Two-step Right-Hand Collected Words List (persisted per session inside state)
  const [collectedWords, setCollectedWords] = useState(() => state.collectedWordsSession || []);
  const [examStrictLock, setExamStrictLock] = useState(false);
  const [mobileCollectorOpen, setMobileCollectorOpen] = useState(false);

  // Generated Tasks (Recycling Generator)
  const [generatedReadingSets, setGeneratedReadingSets] = useState([]);
  const [generatedWritingTasks, setGeneratedWritingTasks] = useState([]);

  // Modals, Ultra AI & Google Drive Sync config
  const [showRescueModal, setShowRescueModal] = useState(false);
  const [showUltraModal, setShowUltraModal] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [ultraConfig, setUltraConfig] = useState(() => loadGeminiConfig());
  const [driveConfig, setDriveConfig] = useState(() => loadDriveSyncConfig());
  const [driveSyncStatus, setDriveSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'

  // Floating phrase-selection collector button
  const [phrasePopup, setPhrasePopup] = useState(null);

  // Refs for background Drive sync without stale closures
  const latestFullStateRef = useRef({ ...state, collectedWordsSession: collectedWords });
  const isDirtyForDriveRef = useRef(false);
  const syncInFlightRef = useRef(false);

  // Active study timer heartbeat (60s idle guard)
  const lastActivityRef = useRef(Date.now());
  useEffect(() => {
    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', bump);
    window.addEventListener('keydown', bump);
    window.addEventListener('scroll', bump, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', bump);
      window.removeEventListener('keydown', bump);
      window.removeEventListener('scroll', bump);
    };
  }, []);

  // Persist state locally whenever state or collectedWords change
  useEffect(() => {
    const full = {
      ...state,
      collectedWordsSession: collectedWords,
    };
    latestFullStateRef.current = full;
    saveAppState(full);
    isDirtyForDriveRef.current = true;
  }, [state, collectedWords]);

  const handleSyncWithDrive = useCallback(
    async (overrideCfg) => {
      const cfg = overrideCfg || driveConfig;
      if (!cfg?.webAppUrl || !cfg?.secretToken) {
        return { ok: false, error: 'Hiányzó Google Drive Web App URL vagy jelszó.' };
      }
      if (syncInFlightRef.current) {
        return { ok: false, error: 'Szinkronizálás már folyamatban van.' };
      }
      syncInFlightRef.current = true;
      setDriveSyncStatus('syncing');
      try {
        const res = await syncWithDrive(cfg, latestFullStateRef.current);
        setState(res.mergedState);
        setCollectedWords(res.mergedState.collectedWordsSession || []);
        isDirtyForDriveRef.current = false;
        const nextCfg = { ...cfg, lastSyncedAt: res.syncedAt };
        saveDriveSyncConfig(nextCfg);
        setDriveConfig(nextCfg);
        setDriveSyncStatus('synced');
        return { ok: true, syncedAt: res.syncedAt, fileName: res.fileName };
      } catch (err) {
        setDriveSyncStatus('error');
        return { ok: false, error: err.message || 'Sikertelen Google Drive szinkron.' };
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [driveConfig]
  );

  // Initial pull & merge from Google Drive on app startup
  useEffect(() => {
    const initialCfg = loadDriveSyncConfig();
    if (initialCfg.webAppUrl && initialCfg.secretToken && initialCfg.autoSync) {
      handleSyncWithDrive(initialCfg);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic background push (every 25s if dirty) + flush when tab/app goes to background
  useEffect(() => {
    if (!driveConfig.webAppUrl || !driveConfig.secretToken || !driveConfig.autoSync) return;

    const pushIfDirty = async () => {
      if (!isDirtyForDriveRef.current || syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      setDriveSyncStatus('syncing');
      try {
        const res = await pushToDrive(driveConfig, latestFullStateRef.current);
        isDirtyForDriveRef.current = false;
        const nextCfg = { ...driveConfig, lastSyncedAt: res.lastUpdated || new Date().toISOString() };
        saveDriveSyncConfig(nextCfg);
        setDriveConfig(nextCfg);
        setDriveSyncStatus('synced');
      } catch {
        setDriveSyncStatus('error');
      } finally {
        syncInFlightRef.current = false;
      }
    };

    const intervalId = setInterval(pushIfDirty, 25000);
    const onVisibility = () => {
      if (document.hidden) pushIfDirty();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [driveConfig]);

  const handleImportState = useCallback((importedData, mode = 'merge') => {
    if (mode === 'replace') {
      const next = { ...createFreshEmptyState(), ...importedData };
      setState(next);
      setCollectedWords(next.collectedWordsSession || []);
    } else {
      const merged = mergeAppStates(latestFullStateRef.current, importedData);
      setState(merged);
      setCollectedWords(merged.collectedWordsSession || []);
    }
  }, []);

  // 1-second active learning heartbeat timer attributing exact time to today's calendar log
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      if (Date.now() - lastActivityRef.current > 60000) return;

      const isActiveModule =
        showRescueModal ||
        activeTab === 'reading' ||
        activeTab === 'writing' ||
        activeTab === 'database';

      if (!isActiveModule) return;

      const todayKey = getTodayKey();
      setState((prev) => {
        const cal = { ...(prev.calendarByDate || {}) };
        const day = { ...ensureDayRecord(cal, todayKey) };
        day.totalSeconds += 1;

        if (showRescueModal || (activeTab === 'database' && isVocabReviewing)) {
          day.vocabReviewSeconds += 1;
        } else if (activeTab === 'reading') {
          day.readingSeconds += 1;
        } else if (activeTab === 'writing') {
          day.writingSeconds += 1;
        }

        cal[todayKey] = day;
        return { ...prev, calendarByDate: cal };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeTab, isVocabReviewing, showRescueModal]);

  // Selection popup listener for collecting multi-word phrases (2-5 words)
  useEffect(() => {
    if (activeTab !== 'reading' && activeTab !== 'writing') {
      setPhrasePopup(null);
      return;
    }
    const handleMouseUp = () => {
      const sel = window.getSelection();
      const text = sel?.toString()?.trim();
      if (!text || !text.includes(' ') || text.length > 60 || !/[A-Za-z]/.test(text)) {
        setPhrasePopup(null);
        return;
      }
      try {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        if (rect.width > 0) {
          setPhrasePopup({
            phrase: text,
            context: sel.anchorNode?.textContent || text,
            top: Math.max(70, rect.top - 38),
            left: Math.min(window.innerWidth - 220, Math.max(12, rect.left)),
          });
        }
      } catch {
        setPhrasePopup(null);
      }
    };
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, [activeTab]);

  // Derived Sets
  const dueQueueCount = useMemo(() => getDueQueue(state.cards || []).queue.length, [state.cards]);
  const todayStats = ensureDayRecord(state.calendarByDate || {}, getTodayKey());

  const collectedTermsSet = useMemo(() => {
    const s = new Set();
    for (const w of collectedWords) {
      s.add(w.term.toLowerCase());
      if (w.lemma) s.add(w.lemma.toLowerCase());
    }
    return s;
  }, [collectedWords]);

  const savedCardTermsSet = useMemo(() => {
    const s = new Set();
    for (const c of state.cards || []) {
      s.add(c.term.toLowerCase());
      if (c.lemma) s.add(c.lemma.toLowerCase());
    }
    return s;
  }, [state.cards]);

  const recycledTermsSet = useMemo(() => {
    const s = new Set();
    for (const c of state.cards || []) {
      if (c.sourceType === 'word') {
        s.add(c.term.toLowerCase());
        if (c.lemma) s.add(c.lemma.toLowerCase());
      }
    }
    return s;
  }, [state.cards]);

  // Step 1: Collect English word/phrase ONLY into right-hand panel (no Hungarian spoiler yet!)
  const handleCollectWord = useCallback((rawTerm, contextSentence = '') => {
    const clean = (rawTerm || '').trim().replace(/^[^A-Za-z0-9'’-]+|[^A-Za-z0-9'’-]+$/g, '');
    if (!clean) return;
    const lemma = clean.includes(' ') ? clean.toLowerCase() : lemmatizeWord(clean);

    setCollectedWords((prev) => {
      const exists = prev.find(
        (item) =>
          item.term.toLowerCase() === clean.toLowerCase() ||
          (item.lemma && item.lemma.toLowerCase() === lemma.toLowerCase())
      );
      if (exists) return prev;
      return [
        {
          id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          term: clean,
          lemma,
          contextEn: (contextSentence || '').slice(0, 220),
          revealed: false,
          savedToDb: false,
        },
        ...prev,
      ];
    });
  }, []);

  // Step 2: Reveal Hungarian meaning when user clicks the English word in right-hand panel
  const handleRevealWord = useCallback(async (colId) => {
    const target = collectedWords.find((w) => w.id === colId);
    if (!target) return;
    const lookup = await lookupWordInContext(target.term, target.contextEn);
    setCollectedWords((prev) =>
      prev.map((w) =>
        w.id === colId
          ? {
              ...w,
              ...lookup,
              revealed: true,
            }
          : w
      )
    );
  }, [collectedWords]);

  const handleAddCards = useCallback((newCards) => {
    setState((prev) => {
      const existingLower = new Set(
        (prev.cards || []).map((c) => c.term.toLowerCase())
      );
      const uniqueNew = newCards.filter((c) => !existingLower.has(c.term.toLowerCase()));
      const newTopics = new Set(prev.coveredTopics || []);
      uniqueNew.forEach((c) => {
        if (c.topicId) newTopics.add(c.topicId);
      });
      return {
        ...prev,
        cards: [...uniqueNew, ...(prev.cards || [])],
        coveredTopics: Array.from(newTopics),
      };
    });
  }, []);

  const handleAddFromCollector = useCallback(
    (colItem) => {
      const newCard = createCard({
        term: colItem.term,
        lemma: colItem.lemma || colItem.term,
        posHu: colItem.posHu || 'szókincs',
        meaningHu: colItem.meaningHu || '',
        chunk: colItem.chunk || colItem.term,
        contextEn: colItem.contextEn || '',
        mnemonicHu: colItem.mnemonicHu || '',
        topicId: 5,
        sourceType: 'word',
      });
      handleAddCards([newCard]);
      setCollectedWords((prev) =>
        prev.map((w) => (w.id === colItem.id ? { ...w, savedToDb: true } : w))
      );
    },
    [handleAddCards]
  );

  const handleAddCardFromShield = useCallback(
    (rule) => {
      const card = createCard({
        term: rule.rightExample,
        lemma: rule.titleHu,
        posHu: 'hibajavító kártya',
        meaningHu: `${rule.titleHu} — Helyesen: ${rule.rightExample}`,
        chunk: rule.rightExample,
        contextEn: `Kerüld: "${rule.wrongExample}" → Helyesen: "${rule.rightExample}"`,
        mnemonicHu: rule.explanationHu,
        topicId: rule.topicId || 7,
        sourceType: 'error_shield',
      });
      handleAddCards([card]);
    },
    [handleAddCards]
  );

  const handleGradeCard = useCallback((cardId, grade, responseMs) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const updatedCards = (prev.cards || []).map((c) =>
        c.id === cardId ? scheduleCardReview(c, grade, responseMs) : c
      );
      const cal = { ...(prev.calendarByDate || {}) };
      const day = { ...ensureDayRecord(cal, todayKey) };
      day.cardsReviewed += 1;
      cal[todayKey] = day;
      return {
        ...prev,
        cards: updatedCards,
        calendarByDate: cal,
      };
    });
  }, []);

  const handleSaveReadingResult = useCallback((result) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const cal = { ...(prev.calendarByDate || {}) };
      const day = { ...ensureDayRecord(cal, todayKey) };
      day.tasksCompleted += 1;
      cal[todayKey] = day;
      const topics = new Set(prev.coveredTopics || []);
      (result.topicIds || []).forEach((id) => topics.add(id));
      return {
        ...prev,
        readingHistory: [
          ...(prev.readingHistory || []),
          { ...result, id: `r_${Date.now()}`, date: todayKey },
        ],
        coveredTopics: Array.from(topics),
        calendarByDate: cal,
      };
    });
  }, []);

  const handleSaveWritingResult = useCallback((result) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const cal = { ...(prev.calendarByDate || {}) };
      const day = { ...ensureDayRecord(cal, todayKey) };
      day.tasksCompleted += 1;
      cal[todayKey] = day;

      const genres = new Set(prev.completedGenres || []);
      if (result.genreId) genres.add(result.genreId);

      const topics = new Set(prev.coveredTopics || []);
      if (result.topicId) topics.add(result.topicId);

      // Accumulate personal Hungarism shield error history
      const errMap = new Map((prev.shieldErrors || []).map((e) => [e.ruleId, { ...e }]));
      for (const h of result.hungarisms || []) {
        const existing = errMap.get(h.id);
        if (existing) {
          existing.count += 1;
        } else {
          errMap.set(h.id, {
            id: `err_${Date.now()}_${h.id}`,
            ruleId: h.id,
            titleHu: h.titleHu,
            wrongExample: h.wrongExample,
            rightExample: h.rightExample,
            count: 1,
          });
        }
      }

      return {
        ...prev,
        writingHistory: [
          ...(prev.writingHistory || []),
          { ...result, id: `w_${Date.now()}`, date: todayKey },
        ],
        completedGenres: Array.from(genres),
        coveredTopics: Array.from(topics),
        shieldErrors: Array.from(errMap.values()),
        calendarByDate: cal,
      };
    });
  }, []);

  const handleCompleteRescue = useCallback(() => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const cal = { ...(prev.calendarByDate || {}) };
      const day = { ...ensureDayRecord(cal, todayKey) };
      day.rescueCompleted = true;
      day.tasksCompleted += 1;
      // Ensure at least 3 minutes credited if user breezed through fast
      if (day.totalSeconds < 180) day.totalSeconds = 180;
      if (day.vocabReviewSeconds < 120) day.vocabReviewSeconds = 120;
      cal[todayKey] = day;
      return { ...prev, calendarByDate: cal };
    });
  }, []);

  const handleRecordSprintTime = useCallback(() => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const cal = { ...(prev.calendarByDate || {}) };
      const day = { ...ensureDayRecord(cal, todayKey) };
      day.sprintSeconds += 20;
      day.totalSeconds += 20;
      cal[todayKey] = day;
      return { ...prev, calendarByDate: cal };
    });
  }, []);

  const showCollectorSidebar = activeTab === 'reading' || activeTab === 'writing';

  return (
    <div className={`app-shell ${state.comfortMode ? 'comfort-mode' : ''}`}>
      <HeaderNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        dueQueueCount={dueQueueCount}
        comfortMode={state.comfortMode}
        onToggleComfort={() =>
          setState((p) => ({ ...p, comfortMode: !p.comfortMode }))
        }
        onOpenRescue={() => setShowRescueModal(true)}
        onOpenUltra={() => setShowUltraModal(true)}
        ultraConnected={Boolean(ultraConfig.apiKey)}
        ultraModelId={ultraConfig.modelId}
        onOpenDriveSync={() => setShowDriveModal(true)}
        driveConnected={Boolean(driveConfig.webAppUrl && driveConfig.secretToken)}
        driveSyncStatus={driveSyncStatus}
        todayStats={todayStats}
        targetExamDate={state.targetExamDate}
      />

      {phrasePopup && (
        <button
          id="btn-collect-phrase-popup"
          type="button"
          className="floating-phrase-btn"
          style={{ top: phrasePopup.top, left: phrasePopup.left }}
          onClick={() => {
            handleCollectWord(phrasePopup.phrase, phrasePopup.context);
            setPhrasePopup(null);
            window.getSelection()?.removeAllRanges();
          }}
        >
          + Kifejezés gyűjtése angolul
        </button>
      )}

      <main className="main-container">
        {activeTab === 'dashboard' && (
          <CalendarDashboardView
            state={state}
            onNavigate={setActiveTab}
            onOpenRescue={() => setShowRescueModal(true)}
            onSetTargetExamDate={(date) => setState((p) => ({ ...p, targetExamDate: date }))}
            onResetEmptyProfile={() => {
              const empty = createFreshEmptyState();
              setState(empty);
              setCollectedWords([]);
            }}
          />
        )}

        {showCollectorSidebar && (
          <div className="workspace-with-collector">
            <div className="workspace-main">
              {activeTab === 'reading' && (
                <ReadingExamView
                  state={state}
                  collectedTermsSet={collectedTermsSet}
                  recycledTermsSet={recycledTermsSet}
                  onCollectWord={handleCollectWord}
                  onSaveReadingResult={handleSaveReadingResult}
                  generatedReadingSets={generatedReadingSets}
                  onAddGeneratedSet={(s) => setGeneratedReadingSets((p) => [s, ...p])}
                />
              )}

              {activeTab === 'writing' && (
                <WritingExamView
                  state={state}
                  collectedTermsSet={collectedTermsSet}
                  recycledTermsSet={recycledTermsSet}
                  savedCardTermsSet={savedCardTermsSet}
                  onCollectWord={handleCollectWord}
                  onAddCardFromShield={handleAddCardFromShield}
                  onSaveWritingResult={handleSaveWritingResult}
                  generatedWritingTasks={generatedWritingTasks}
                  onAddGeneratedWritingTask={(t) => setGeneratedWritingTasks((p) => [t, ...p])}
                  onRecordSprintTime={handleRecordSprintTime}
                />
              )}
            </div>

            <WordCollectorPanel
              collectedWords={collectedWords}
              onRevealWord={handleRevealWord}
              onAddToDatabase={handleAddFromCollector}
              onRemoveWord={(id) =>
                setCollectedWords((prev) => prev.filter((w) => w.id !== id))
              }
              onClearAll={() => setCollectedWords([])}
              savedCardTermsSet={savedCardTermsSet}
              examStrictLock={examStrictLock}
              onToggleExamLock={setExamStrictLock}
              mobileOpen={mobileCollectorOpen}
              onCloseMobile={() => setMobileCollectorOpen(false)}
            />

            <button
              id="btn-mobile-collector-fab"
              type="button"
              className="mobile-collector-fab"
              onClick={() => setMobileCollectorOpen(true)}
            >
              📘 Kigyűjtött szavak ({collectedWords.length})
            </button>
          </div>
        )}

        {activeTab === 'database' && (
          <LearningDbView
            state={state}
            todayVocabSeconds={todayStats.vocabReviewSeconds}
            onGradeCard={handleGradeCard}
            onAddCards={handleAddCards}
            onDeleteCard={(id) =>
              setState((p) => ({
                ...p,
                cards: (p.cards || []).filter((c) => c.id !== id),
              }))
            }
            onResetCardStage={(id) =>
              setState((p) => ({
                ...p,
                cards: (p.cards || []).map((c) =>
                  c.id === id ? { ...c, dueAt: Date.now() - 1000 } : c
                ),
              }))
            }
            onActiveStudyModeChange={setIsVocabReviewing}
          />
        )}
      </main>

      {showRescueModal && (
        <RescueModeModal
          cards={state.cards || []}
          onGradeCard={handleGradeCard}
          onCompleteRescue={handleCompleteRescue}
          onClose={() => setShowRescueModal(false)}
        />
      )}

      {showUltraModal && (
        <UltraAiModal
          onClose={() => setShowUltraModal(false)}
          onConfigUpdated={(cfg) => setUltraConfig(cfg)}
        />
      )}

      {showDriveModal && (
        <DriveSyncModal
          state={{ ...state, collectedWordsSession: collectedWords }}
          syncStatus={driveSyncStatus}
          onSyncNow={handleSyncWithDrive}
          onConfigUpdated={(cfg) => {
            setDriveConfig(cfg);
            if (!cfg.webAppUrl) setDriveSyncStatus('idle');
          }}
          onImportState={handleImportState}
          onClose={() => setShowDriveModal(false)}
        />
      )}
    </div>
  );
}
