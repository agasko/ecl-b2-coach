import { CONTEXT_LEXICON } from '../data/lexiconAndShield';
import { createCard, DAY_MS, getTodayKey } from './fsrsEngine';

const STATE_KEY = 'ecl_b2_coach_state_v1';

function buildStarterCards() {
  const now = Date.now();
  const seeds = [
    {
      term: 'censorship',
      lemma: 'censorship',
      posHu: 'főnév [U]',
      meaningHu: 'cenzúra',
      chunk: 'battle censorship',
      contextEn: 'He spent years battling censorship to get published.',
      mnemonicHu: 'Man from Cairo 0. mintapélda!',
      topicId: 13,
      sourceType: 'word',
      stage: 2,
      dueOffsetDays: 0,
    },
    {
      term: 'boasts',
      lemma: 'boast',
      posHu: 'ige',
      meaningHu: 'büszkélkedik (lenyűgöző kilátással rendelkezik)',
      chunk: 'boast amazing views',
      contextEn: 'A reception can be held on the roof terrace, which boasts amazing views.',
      mnemonicHu: 'Weddings Abroad szövegből: gyönyörű kilátással büszkélkedik.',
      topicId: 5,
      sourceType: 'word',
      stage: 1,
      dueOffsetDays: 0,
    },
    {
      term: 'embrace',
      lemma: 'embrace',
      posHu: 'ige',
      meaningHu: 'felölel, magába foglal',
      chunk: 'embrace every layer of society',
      contextEn: 'His novels embrace every layer of Egyptian society.',
      mnemonicHu: 'Man from Cairo 7. kérdés kulcsszava!',
      topicId: 9,
      sourceType: 'word',
      stage: 1,
      dueOffsetDays: 0,
    },
    {
      term: 'word spread',
      lemma: 'spread',
      posHu: 'kifejezés',
      meaningHu: 'szájról szájra terjedt a híre',
      chunk: 'word spread quickly',
      contextEn: 'Word spread quickly, people talked about it.',
      mnemonicHu: 'Man from Cairo 6. kérdés: Így terjedt a könyv híre reklám nélkül!',
      topicId: 13,
      sourceType: 'word',
      stage: 3,
      dueOffsetDays: 0,
    },
    {
      term: 'reliable',
      lemma: 'reliable',
      posHu: 'melléknév',
      meaningHu: 'megbízható',
      chunk: 'reliable illumination / transport',
      contextEn: 'Luckily, our local public transport is quite reliable.',
      mnemonicHu: 'rely (támaszkodik) -> akire biztosan lehet számítani.',
      topicId: 5,
      sourceType: 'word',
      stage: 2,
      dueOffsetDays: 0,
    },
    {
      term: 'inconvenience',
      lemma: 'inconvenience',
      posHu: 'főnév',
      meaningHu: 'kellemetlenség',
      chunk: 'compensate for this inconvenience',
      contextEn: 'I would expect free shipping to compensate me for this inconvenience.',
      mnemonicHu: 'Panaszlevél (Formal Letter) kötelező B2 alapszava!',
      topicId: 8,
      sourceType: 'word',
      stage: 1,
      dueOffsetDays: 0,
    },
    {
      term: 'I look forward to hearing from you at your earliest convenience.',
      lemma: 'look forward to + -ing',
      posHu: 'hivatalos levélzárás',
      meaningHu: 'Várom mielőbbi megtisztelő válaszát.',
      chunk: 'look forward to + -ing',
      contextEn: 'I look forward to hearing from you at your earliest convenience. Sincerely, Jen Davis',
      mnemonicHu: 'A "to" után MINDIG "-ing" jön ("hearing")!',
      topicId: 7,
      sourceType: 'template',
      stage: 2,
      dueOffsetDays: 0,
    },
    {
      term: 'On the one hand, it offers convenience; on the other hand, it has drawbacks.',
      lemma: 'On the one hand ... on the other hand',
      posHu: 'érvelő sablonpanel',
      meaningHu: 'Egyrészt kényelmet nyújt, másrészt hátrányai vannak.',
      chunk: 'On the one hand ... on the other hand',
      contextEn: 'On the one hand, cycling saves money; on the other hand, winter weather is challenging.',
      mnemonicHu: 'Esszében és baráti levélben is aranyat érő párhuzamos szerkezet!',
      topicId: 5,
      sourceType: 'template',
      stage: 1,
      dueOffsetDays: 0,
    },
    {
      term: 'depend ON (not from)',
      lemma: 'depend ON',
      posHu: 'hibajavító kártya',
      meaningHu: 'függ valamitől (mindig ON, soha ne from!)',
      chunk: 'depend ON something',
      contextEn: 'The required budget depends on a family\'s location.',
      mnemonicHu: 'Hungarizmus-pajzs: magyarul "valamitől", angolban "depend ON"!',
      topicId: 6,
      sourceType: 'error_shield',
      stage: 3,
      dueOffsetDays: 0,
    },
  ];

  return seeds.map((s, idx) => {
    const base = createCard(s);
    const lex = CONTEXT_LEXICON[s.lemma?.toLowerCase()] || {};
    return {
      ...base,
      id: `seed_${idx + 1}`,
      mnemonicHu: s.mnemonicHu || lex.mnemonicHu || '',
      stage: s.stage || 1,
      reps: s.stage > 1 ? s.stage - 1 : 0,
      dueAt: now + (s.dueOffsetDays || 0) * DAY_MS,
      lastReviewedAt: s.stage > 1 ? now - DAY_MS : null,
      stabilityDays: s.stage > 1 ? 2 : 0.5,
    };
  });
}

function buildStarterCalendar() {
  const cal = {};
  const today = new Date();
  // Seed a realistic recent learning streak so the green calendar and progress visualization are immediately meaningful
  const offsets = [
    { d: -11, total: 1440, vocab: 480, read: 600, write: 360, sprint: 0, cards: 14, tasks: 1, rescue: false },
    { d: -9, total: 1080, vocab: 420, read: 0, write: 660, sprint: 0, cards: 12, tasks: 1, rescue: false },
    { d: -7, total: 360, vocab: 240, read: 60, write: 60, sprint: 0, cards: 8, tasks: 1, rescue: true },
    { d: -5, total: 1620, vocab: 540, read: 720, write: 0, sprint: 360, cards: 16, tasks: 2, rescue: false },
    { d: -3, total: 1320, vocab: 480, read: 0, write: 840, sprint: 0, cards: 13, tasks: 1, rescue: false },
    { d: -2, total: 330, vocab: 210, read: 60, write: 60, sprint: 0, cards: 8, tasks: 1, rescue: true },
    { d: -1, total: 1500, vocab: 540, read: 600, write: 360, sprint: 0, cards: 15, tasks: 2, rescue: false },
  ];

  for (const item of offsets) {
    const dt = new Date(today.getTime() + item.d * DAY_MS);
    const key = getTodayKey(dt);
    cal[key] = {
      totalSeconds: item.total,
      vocabReviewSeconds: item.vocab,
      readingSeconds: item.read,
      writingSeconds: item.write,
      sprintSeconds: item.sprint,
      cardsReviewed: item.cards,
      tasksCompleted: item.tasks,
      rescueCompleted: item.rescue,
    };
  }
  return cal;
}

export function createFreshEmptyState() {
  return {
    cards: [],
    calendarByDate: {},
    readingHistory: [],
    writingHistory: [],
    shieldErrors: [],
    completedGenres: [],
    coveredTopics: [],
    targetExamDate: '2027-02-13',
    comfortMode: false,
    collectedWordsSession: [],
  };
}

export function loadInitialState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...createFreshEmptyState(),
        ...parsed,
      };
    }
  } catch {
    // ignore
  }

  // First visit: provide an authentic starter profile with sample RITA_ECL words, green days & baseline progress
  const initial = {
    cards: buildStarterCards(),
    calendarByDate: buildStarterCalendar(),
    readingHistory: [
      {
        id: 'hist_r_seed',
        setId: 'official_2023_b2',
        title: 'Weddings Abroad & Man from Cairo',
        date: getTodayKey(new Date(Date.now() - DAY_MS)),
        part1Score: 10, // 8/10
        part2Score: 7.5, // 6/10
        totalScore: 17.5,
        percent: 70,
      },
    ],
    writingHistory: [
      {
        id: 'hist_w_seed',
        taskId: 'official_cycle_email',
        genreId: 'informal_email',
        date: getTodayKey(new Date(Date.now() - 3 * DAY_MS)),
        wordCount: 154,
        scores: { grammar: 3, mechanics: 4, vocabulary: 4, style: 4, communicative: 4 },
        totalOutOf25: 19,
        percent: 76,
      },
    ],
    shieldErrors: [
      {
        id: 'err_seed_1',
        ruleId: 'hun_depend_from',
        titleHu: 'Magyaros tükörvonzat: "depend from"',
        wrongExample: 'It depends from the weather.',
        rightExample: 'It depends ON the weather.',
        count: 2,
        savedToDb: true,
      },
    ],
    completedGenres: ['informal_email'],
    coveredTopics: [2, 5, 6, 8, 9, 13],
    targetExamDate: '2027-02-13',
    comfortMode: false,
    collectedWordsSession: [],
    isUntouchedStarter: true,
  };
  saveAppState(initial);
  return initial;
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota edge cases
  }
}

export function ensureDayRecord(calendarByDate, dateKey = getTodayKey()) {
  return (
    calendarByDate[dateKey] || {
      totalSeconds: 0,
      vocabReviewSeconds: 0,
      readingSeconds: 0,
      writingSeconds: 0,
      sprintSeconds: 0,
      cardsReviewed: 0,
      tasksCompleted: 0,
      rescueCompleted: false,
    }
  );
}

export function formatMinutes(seconds) {
  const mins = Math.round((seconds || 0) / 60);
  return `${mins} perc`;
}

export function formatMinutesPrecise(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0 && s > 0) return `${s} mp`;
  return `${m} p ${String(rem).padStart(2, '0')} mp`;
}

export function computeReadinessMetrics(state) {
  // Reading avg %
  const rHist = state.readingHistory || [];
  const readingAvgPct =
    rHist.length > 0
      ? Math.round(rHist.reduce((sum, h) => sum + h.percent, 0) / rHist.length)
      : 0;

  // Writing avg % & 5-criteria average
  const wHist = state.writingHistory || [];
  const writingAvgPct =
    wHist.length > 0
      ? Math.round(wHist.reduce((sum, h) => sum + h.percent, 0) / wHist.length)
      : 0;

  const criteriaAvg = {
    grammar: 0,
    mechanics: 0,
    vocabulary: 0,
    style: 0,
    communicative: 0,
  };
  if (wHist.length > 0) {
    for (const key of Object.keys(criteriaAvg)) {
      criteriaAvg[key] =
        Math.round(
          (wHist.reduce((s, h) => s + (h.scores?.[key] || 0), 0) / wHist.length) * 10
        ) / 10;
    }
  }

  // Vocabulary mastery %
  const cards = state.cards || [];
  const masteryPct =
    cards.length > 0
      ? Math.round(
          (cards.reduce((s, c) => s + ((c.stage || 1) / 4), 0) / cards.length) * 100
        )
      : 0;

  // ECL threshold evaluation (min 40% each + min 60% average)
  const writtenAvgPct =
    rHist.length > 0 && wHist.length > 0
      ? Math.round((readingAvgPct + writingAvgPct) / 2)
      : Math.round((readingAvgPct + writingAvgPct) / (rHist.length || wHist.length ? 1 : 1));

  const eclPassProjected =
    rHist.length > 0 &&
    wHist.length > 0 &&
    readingAvgPct >= 40 &&
    writingAvgPct >= 40 &&
    writtenAvgPct >= 60;

  // Overall readiness score (combines exam scores + vocab + topic/genre coverage)
  const genrePct = Math.round(((state.completedGenres?.length || 0) / 6) * 100);
  const topicPct = Math.round(((state.coveredTopics?.length || 0) / 20) * 100);
  const overallReadiness = Math.min(
    100,
    Math.round(
      readingAvgPct * 0.35 +
        writingAvgPct * 0.35 +
        masteryPct * 0.15 +
        genrePct * 0.08 +
        topicPct * 0.07
    )
  );

  // Study streak in green days
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const key = getTodayKey(new Date(today.getTime() - i * DAY_MS));
    const rec = state.calendarByDate?.[key];
    if (rec && (rec.totalSeconds >= 180 || rec.rescueCompleted)) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }

  return {
    readingAvgPct,
    writingAvgPct,
    writtenAvgPct,
    eclPassProjected,
    criteriaAvg,
    masteryPct,
    genrePct,
    topicPct,
    overallReadiness,
    streak,
  };
}
