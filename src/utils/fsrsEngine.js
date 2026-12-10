// FSRS-lite + 4-Stage Scaffolded Active Recall Scheduler

export const DAY_MS = 24 * 60 * 60 * 1000;

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createCard({
  id,
  term,
  lemma,
  posHu = 'szókincs',
  meaningHu,
  chunk,
  contextEn,
  mnemonicHu = '',
  topicId = 1,
  sourceType = 'word', // 'word' | 'template' | 'error_shield'
}) {
  const now = Date.now();
  return {
    id: id || `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    term: (term || '').trim(),
    lemma: (lemma || term || '').trim(),
    posHu,
    meaningHu: (meaningHu || '').trim(),
    chunk: (chunk || term || '').trim(),
    contextEn: (contextEn || '').trim(),
    mnemonicHu: (mnemonicHu || '').trim(),
    topicId,
    sourceType,
    stage: 1, // 1: Recognition, 2: Context cloze, 3: Spelling/Builder, 4: Active production
    stabilityDays: 0.5,
    difficulty: 5.0,
    reps: 0,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: null,
    avgResponseMs: 18000,
    createdAt: now,
  };
}

// Grade: 1 = Újra (Again), 2 = Nehéz (Hard), 3 = Jó (Good), 4 = Könnyű (Easy)
export function scheduleCardReview(card, grade, responseMs = 15000) {
  const now = Date.now();
  let { stabilityDays, difficulty, reps, lapses, stage, avgResponseMs } = card;

  const clampedMs = Math.min(Math.max(responseMs || 15000, 3000), 60000);
  const newAvgMs = reps === 0 ? clampedMs : Math.round(avgResponseMs * 0.7 + clampedMs * 0.3);

  if (grade === 1) {
    // Forgot: drop stability, step back one stage if > 1, repeat soon
    lapses += 1;
    reps = 0;
    stabilityDays = 0.25;
    difficulty = Math.min(9.5, difficulty + 0.8);
    stage = Math.max(1, stage - 1);
    return {
      ...card,
      stage,
      stabilityDays,
      difficulty,
      reps,
      lapses,
      dueAt: now + 10 * 60 * 1000, // 10 minutes
      lastReviewedAt: now,
      avgResponseMs: newAvgMs,
    };
  }

  reps += 1;
  if (grade === 2) {
    difficulty = Math.min(9.0, difficulty + 0.25);
    stabilityDays = reps === 1 ? 1 : Math.max(1.5, stabilityDays * 1.35);
  } else if (grade === 3) {
    difficulty = Math.max(2.0, difficulty - 0.15);
    stabilityDays = reps === 1 ? 1.5 : reps === 2 ? 4 : Math.round(stabilityDays * 2.2 * 10) / 10;
    if (stage < 4) stage += 1;
  } else if (grade === 4) {
    difficulty = Math.max(1.5, difficulty - 0.4);
    stabilityDays = reps === 1 ? 3.5 : Math.round(stabilityDays * 2.8 * 10) / 10;
    if (stage < 4) stage += 1;
  }

  const cappedDays = Math.min(90, stabilityDays);
  const dueAt = now + Math.round(cappedDays * DAY_MS);

  return {
    ...card,
    stage,
    stabilityDays: cappedDays,
    difficulty,
    reps,
    lapses,
    dueAt,
    lastReviewedAt: now,
    avgResponseMs: newAvgMs,
  };
}

export function previewIntervals(card) {
  return {
    1: '10 perc',
    2: formatIntervalDays(scheduleCardReview(card, 2).stabilityDays),
    3: formatIntervalDays(scheduleCardReview(card, 3).stabilityDays),
    4: formatIntervalDays(scheduleCardReview(card, 4).stabilityDays),
  };
}

export function formatIntervalDays(days) {
  if (days < 1) return 'Ma';
  if (days < 2) return '1 nap';
  const rounded = Math.round(days);
  return `${rounded} nap`;
}

export function getDueQueue(cards, { maxNewPerDay = 7 } = {}) {
  const now = Date.now();
  const dueReview = [];
  const newCards = [];

  for (const c of cards) {
    if ((c.dueAt || 0) <= now) {
      if (c.reps === 0 && !c.lastReviewedAt) {
        newCards.push(c);
      } else {
        dueReview.push(c);
      }
    }
  }

  // Cognitive overload guard ("ismétlési lavina elleni védelem")
  const allowedNew =
    dueReview.length > 25 ? 2 : dueReview.length > 15 ? 4 : maxNewPerDay;

  dueReview.sort((a, b) => a.dueAt - b.dueAt);
  const limitedNew = newCards.slice(0, allowedNew);
  return {
    queue: [...dueReview, ...limitedNew],
    dueReviewCount: dueReview.length,
    newCount: limitedNew.length,
    totalNewWaiting: newCards.length,
    cognitiveCapApplied: newCards.length > allowedNew,
  };
}

export function estimateReviewMinutes(cards, queueCount) {
  if (!queueCount || queueCount <= 0) return 0;
  const reviewed = cards.filter((c) => c.avgResponseMs);
  const avgMs =
    reviewed.length > 0
      ? reviewed.reduce((acc, c) => acc + c.avgResponseMs, 0) / reviewed.length
      : 18000;
  // Minimum 1 min if at least 1 card due
  return Math.max(1, Math.round((queueCount * (avgMs / 1000)) / 60));
}

export function splitWordIntoSyllableHints(word) {
  const clean = (word || '').trim();
  if (!clean || clean.includes(' ') || clean.length <= 4) return clean;
  // Simple phonetic-visual English chunking for dyslexic / struggling learners
  return clean.replace(/([^aeiouy][aeiouy]+[^aeiouy]{1,2})(?=[aeiouy])/gi, '$1 · ');
}

export function buildClozeSentence(card) {
  const sentence = card.contextEn || card.term;
  const target = (card.lemma || card.term).split(' ')[0];
  if (!target || target.length < 2) return { masked: sentence, answer: card.term };

  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${escaped}[a-z]*\\b`, 'i');
  if (re.test(sentence)) {
    const match = sentence.match(re)[0];
    return {
      masked: sentence.replace(re, '______'),
      answer: match,
    };
  }
  return {
    masked: `${sentence} [ → ______ ]`,
    answer: card.term,
  };
}

export function buildScrambleTiles(card) {
  const target = (card.sourceType === 'word' && !card.term.includes(' ') ? card.term : card.term)
    .replace(/[.,!?;:]+$/g, '')
    .trim();

  if (target.includes(' ')) {
    // Multi-word template/chunk -> word tiles
    const words = target.split(/\s+/);
    const indexed = words.map((w, idx) => ({ id: `t_${idx}_${w}`, text: w, origIdx: idx }));
    return {
      mode: 'words',
      targetWords: words,
      shuffled: deterministicShuffle(indexed, target),
    };
  }

  // Single word -> 2-char / 3-char syllable-like chunks so spelling is encouraging, not tedious
  const chunks = [];
  for (let i = 0; i < target.length; i += 2) {
    chunks.push(target.slice(i, i + 2));
  }
  const indexed = chunks.map((ch, idx) => ({ id: `c_${idx}_${ch}`, text: ch, origIdx: idx }));
  return {
    mode: 'chunks',
    targetText: target,
    shuffled: deterministicShuffle(indexed, target),
  };
}

function deterministicShuffle(arr, seedStr) {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) % 9973;
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Ensure not identical order if length > 1
  if (copy.length > 1 && copy.every((item, idx) => item.origIdx === idx)) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}

export function speakEnglish(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-GB';
    utter.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find((v) => v.lang.startsWith('en-GB')) || voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function normalizeEnglishAnswer(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[.,!?;:'"()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
