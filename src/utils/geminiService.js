import { HUNGARISM_RULES, lookupLocalWord } from '../data/lexiconAndShield';
import { WRITING_GENRES } from '../data/writingData';
import { levenshtein, normalizeEnglishAnswer } from './fsrsEngine';

const CONFIG_KEY = 'ecl_b2_gemini_config_v1';

export const RECOMMENDED_ULTRA_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-4-neon',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-carbon',
];

export function loadGeminiConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      return {
        apiKey: '',
        modelId: 'gemini-4-hydrogen',
        availableModels: [],
        promptTokensUsed: 0,
        outputTokensUsed: 0,
        requestCount: 0,
        ...JSON.parse(raw),
      };
    }
  } catch {
    // ignore
  }
  return {
    apiKey: '',
    modelId: 'gemini-4-hydrogen',
    availableModels: [],
    promptTokensUsed: 0,
    outputTokensUsed: 0,
    requestCount: 0,
  };
}

export function saveGeminiConfig(cfg) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
}

export function estimateUsdCost(promptTokens = 0, outputTokens = 0) {
  // Approximate blended Flash/Hydrogen pricing (~$0.50/M input, $2.50/M output) covered by Ultra's $40-$100 monthly credit
  return (promptTokens / 1_000_000) * 0.5 + (outputTokens / 1_000_000) * 2.5;
}

export async function discoverModels(apiKey) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Adj meg egy érvényes Google AI Studio API-kulcsot!');

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
    headers: {
      'x-goog-api-key': key,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API hiba (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const supported = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''));

  const prioritized = [
    ...RECOMMENDED_ULTRA_MODELS.filter((id) => supported.includes(id)),
    ...supported.filter((id) => !RECOMMENDED_ULTRA_MODELS.includes(id) && !id.includes('embedding') && !id.includes('imagen')),
  ];

  const chosen = prioritized[0] || supported[0] || 'gemini-4-hydrogen';
  const prev = loadGeminiConfig();
  const updated = {
    ...prev,
    apiKey: key,
    modelId: chosen,
    availableModels: prioritized.slice(0, 15),
  };
  saveGeminiConfig(updated);
  return updated;
}

async function callGeminiJson(promptText, schemaDescription = '') {
  const cfg = loadGeminiConfig();
  if (!cfg.apiKey) return null;

  const model = cfg.modelId || 'gemini-4-hydrogen';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const body = {
    contents: [
      {
        parts: [
          {
            text: `${promptText}\n\nVálaszolj KIZÁRÓLAG érvényes JSON objektummal (markdown kódblokk nélkül). ${schemaDescription}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.35,
      responseMimeType: 'application/json',
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cfg.apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini kérés hiba (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = await res.json();
  const usage = json.usageMetadata || {};
  saveGeminiConfig({
    ...cfg,
    promptTokensUsed: (cfg.promptTokensUsed || 0) + (usage.promptTokenCount || 0),
    outputTokensUsed: (cfg.outputTokensUsed || 0) + (usage.candidatesTokenCount || 0),
    requestCount: (cfg.requestCount || 0) + 1,
  });

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned);
}

// 1. Contextual Word Lookup
export async function lookupWordInContext(word, sentence, topicName = 'Általános B2') {
  const local = lookupLocalWord(word, sentence);
  const cfg = loadGeminiConfig();
  if (!cfg.apiKey) {
    return local;
  }

  try {
    const prompt = `Te egy magyar nyelvű ECL B2 angol nyelvvizsga-felkészítő tanár vagy.
A felhasználó rákattintott erre az angol szóra/kifejezésre: "${word}"
Ebben az eredeti szövegkörnyezetben: "${sentence}"
Témakör: ${topicName}

Adj pontos, magyar nyelvű szótári segítséget egy nyelvet nehezen tanuló diáknak:
- lemma: angol szótári alapalak
- posHu: szófaj magyarul (pl. "ige", "főnév [U]", "melléknév", "kifejezés")
- meaningHu: az adott mondatban érvényes magyar jelentés (rövid, érthető)
- chunk: a szó leggyakoribb B2 kollokációja vagy vonzata (pl. "depend ON something")
- mnemonicHu: 1 mondatos magyar memóriafogas vagy helyesírási/vonzati figyelmeztetés.`;

    const aiRes = await callGeminiJson(prompt);
    if (aiRes && aiRes.meaningHu) {
      return {
        lemma: aiRes.lemma || local.lemma,
        posHu: aiRes.posHu || local.posHu,
        meaningHu: aiRes.meaningHu,
        chunk: aiRes.chunk || local.chunk,
        mnemonicHu: aiRes.mnemonicHu || local.mnemonicHu,
        source: 'gemini_ultra',
        contextEn: sentence,
      };
    }
  } catch {
    // Graceful fallback to local lexicon
  }
  return local;
}

// 2. ECL Reading Part 2 Short-Answer Grading (tolerates spelling typos, flags NOT: over-copying traps)
export async function evaluateReadingPart2(passageText, questions, userAnswers) {
  const cfg = loadGeminiConfig();

  // Deterministic ECL-rule scorer first (instant, works offline & handles official keys precisely)
  const localResults = questions.map((q) => {
    const rawUser = (userAnswers[q.number] || '').trim();
    const normUser = normalizeEnglishAnswer(rawUser);

    if (!normUser) {
      return {
        number: q.number,
        score: 0,
        status: 'empty',
        feedbackHu: 'Üresen maradt. Az ECL-en nincs pontlevonás a rossz válaszért, mindig tippelj!',
      };
    }

    // Check explicit NOT traps first
    const matchedNotTrap = (q.notTraps || []).find((trap) => {
      const nt = normalizeEnglishAnswer(trap);
      return normUser === nt || (normUser.includes(nt) && !q.acceptedAnswers.some((acc) => normUser.includes(normalizeEnglishAnswer(acc))));
    });

    if (matchedNotTrap) {
      return {
        number: q.number,
        score: 0,
        status: 'not_trap',
        feedbackHu: `ECL NOT-csapda! (${q.trapHintHu || 'Túl tág vagy pontatlan kimásolás a szövegből.'})`,
      };
    }

    // Over-copying check (> 11 words usually indicates copying a full paragraph/long sentence)
    const wordCount = normUser.split(' ').filter(Boolean).length;

    // Exact or token-inclusion match against accepted answers
    let bestScore = 0;
    let minorTypo = false;

    for (const acc of q.acceptedAnswers || []) {
      const normAcc = normalizeEnglishAnswer(acc);
      if (normUser === normAcc || normUser.includes(normAcc) || normAcc.includes(normUser) && normUser.length >= Math.min(6, normAcc.length)) {
        bestScore = 1.25;
        break;
      }
      // Fuzzy spelling tolerance (ECL rule: spelling mistakes don't lose points if clear)
      const userTokens = normUser.split(' ');
      const accTokens = normAcc.split(' ').filter((w) => !['a', 'an', 'the', 'to', 'it', 'is', 'he', 'she', 'they', 'because', 'of', 'in', 'on', 'by'].includes(w));
      if (accTokens.length > 0) {
        let matched = 0;
        let hadTypo = false;
        for (const at of accTokens) {
          const hit = userTokens.some((ut) => {
            if (ut === at) return true;
            if (at.length >= 4 && levenshtein(ut, at) <= Math.max(1, Math.floor(at.length / 5))) {
              hadTypo = true;
              return true;
            }
            return false;
          });
          if (hit) matched++;
        }
        if (matched === accTokens.length || (accTokens.length >= 3 && matched >= accTokens.length - 1)) {
          bestScore = 1.25;
          minorTypo = hadTypo;
          break;
        }
      }
    }

    if (bestScore > 0 && wordCount > 12) {
      return {
        number: q.number,
        score: 0,
        status: 'too_long',
        feedbackHu: `ECL Túl hosszú válasz (${wordCount} szó)! Bár a kulcsszó benne van, a hivatalos javítókulcs nem fogad el hosszú kimásolt mondatokat/bekezdéseket. Tömörítsd erre: "${q.sampleKey}".`,
      };
    }

    if (bestScore > 0) {
      return {
        number: q.number,
        score: 1.25,
        status: minorTypo ? 'correct_typo' : 'correct',
        feedbackHu: minorTypo
          ? `Teljes 1,25 pont! Előfordult kisebb helyesírási hiba, de az ECL olvasáskészség szabálya szerint ez nem jár pontlevonással, ha a válasz érthető.`
          : 'Helyes, tömör válasz (1,25 pont)!',
      };
    }

    return {
      number: q.number,
      score: 0,
      status: 'wrong',
      feedbackHu: `Nem egyezik a kulccsal. ${q.trapHintHu || ''}`,
    };
  });

  // If AI Ultra is connected and there are "wrong" non-empty answers (e.g. valid paraphrases), let AI double-check them!
  const needsAiCheck = localResults.filter((r) => r.status === 'wrong');
  if (cfg.apiKey && needsAiCheck.length > 0) {
    try {
      const checkItems = needsAiCheck.map((r) => {
        const q = questions.find((item) => item.number === r.number);
        return {
          number: q.number,
          question: q.question,
          sampleKey: q.sampleKey,
          notTraps: q.notTraps || [],
          userAnswer: userAnswers[q.number],
        };
      });
      const prompt = `Értékeld az ECL B2 Reading Part 2 nyitott kérdésekre adott diákválaszokat szigorúan az ECL szabályai szerint:
- Helyes és tömör parafrázis = 1.25 pont (helyesírási hiba nem von pontot, ha érthető).
- Ha tartalmazza a tiltott NOT-csapdát, felesleges információt, vagy >10 szavas bemásolt szöveget = 0 pont.
Szöveg: ${passageText.slice(0, 3200)}
Ellenőrizendő válaszok: ${JSON.stringify(checkItems)}
Adj vissza JSON-t: { "items": [ { "number": 1, "score": 1.25 vagy 0, "status": "correct"|"not_trap"|"wrong", "feedbackHu": "rövid magyar indoklás" } ] }`;

      const aiRes = await callGeminiJson(prompt);
      if (aiRes?.items) {
        for (const aiItem of aiRes.items) {
          const idx = localResults.findIndex((r) => r.number === aiItem.number);
          if (idx >= 0) {
            localResults[idx] = {
              number: aiItem.number,
              score: aiItem.score === 1.25 ? 1.25 : 0,
              status: aiItem.status || (aiItem.score ? 'correct' : 'wrong'),
              feedbackHu: aiItem.feedbackHu || localResults[idx].feedbackHu,
            };
          }
        }
      }
    } catch {
      // Keep local grading
    }
  }

  return localResults;
}

// 3. Detect Hungarisms & Typical Errors (deterministic + reusable in real time!)
export function detectHungarisms(text, genreId = 'essay') {
  const found = [];
  const src = text || '';
  for (const rule of HUNGARISM_RULES) {
    rule.pattern.lastIndex = 0;
    const match = rule.pattern.exec(src);
    if (match) {
      found.push({
        ...rule,
        matchedText: match[0].trim(),
      });
    }
  }

  // Genre register check: formal letters / job applications / formal comments should avoid informal contractions
  if (['formal_letter', 'job_application', 'formal_comment'].includes(genreId)) {
    const contr = src.match(/\b(?:don't|won't|can't|i'm|it's|didn't|wasn't|aren't|haven't)\b/i);
    if (contr) {
      found.push({
        id: 'hun_formal_contraction',
        titleHu: 'Stílusfigyelő: összevont alak formális műfajban',
        matchedText: contr[0],
        wrongExample: `...${contr[0]}... (hivatalos levélben/kommentben)`,
        rightExample: 'do not / will not / cannot / I am / it is',
        explanationHu: 'Hivatalos levélben, álláspályázatban és formális vitahozzászólásban biztonságosabb a kiírt teljes alak (do not, I am), mert a túl laza stílus csökkentheti a Stílus pontszámot!',
        topicId: 7,
      });
    }
  }

  return found;
}

// 4. Writing Evaluation (5 official ECL B2 Criteria, 0-5 each, 0-point Communicative rule)
export function countEclWords(text) {
  return (text || '')
    .trim()
    .split(/\s+/)
    .filter((t) => /[A-Za-z0-9]/.test(t)).length;
}

export async function evaluateWritingSubmission({ task, text, bulletsChecked }) {
  const words = countEclWords(text);
  const paragraphs = (text || '')
    .trim()
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const hungarisms = detectHungarisms(text, task.genreId);
  const cfg = loadGeminiConfig();

  if (cfg.apiKey) {
    try {
      const genre = WRITING_GENRES.find((g) => g.id === task.genreId);
      const prompt = `Te két független ECL B2 angol nyelvvizsga-értékelő szerepében elemzed a vizsgázó fogalmazását.
Műfaj: ${genre?.nameHu} (${genre?.nameEn})
Feladat: ${task.promptEn}
4 kötelező irányítási szempont: ${JSON.stringify(task.bullets)}
Vizsgázó szövege (${words} szó, elvárt ~150 szó, ±10% = 135–165):
"""
${text}
"""
Értékeld az 5 hivatalos ECL B2 szempont szerint 0–5 pont között (csak egész pontok):
1. grammar (Nyelvhelyesség: morfológia, mondatszerkezet)
2. mechanics (Írásbeliség: bekezdésekre tagolás, központozás, helyesírás)
3. vocabulary (Szókincs: terjedelem és változatosság)
4. style (Stílus: műfaji és regiszterbeli megfelelés, kötőelemek)
5. communicative (Kommunikatív hatékonyság: a 4 bullet point kidolgozottsága; ha 0 pont, akkor az összpontszám is 0!)

Adj vissza pontos JSON-t:
{
  "scores": { "grammar": 0-5, "mechanics": 0-5, "vocabulary": 0-5, "style": 0-5, "communicative": 0-5 },
  "summaryHu": "2-3 mondatos bátorító, konkrét magyar értékelés",
  "bulletFeedback": [ { "bullet": "...", "covered": true/false, "noteHu": "..." } ],
  "upgrades": [ { "original": "vizsgázó mondata", "b2Upgrade": "5 pontos B2 javított verzió", "whyHu": "magyarázat magyarul" } ],
  "detectedErrors": [ { "wrong": "...", "right": "...", "explanationHu": "..." } ]
}`;
      const aiRes = await callGeminiJson(prompt);
      if (aiRes && aiRes.scores) {
        const s = aiRes.scores;
        const comm = Number(s.communicative) || 0;
        const rawSum =
          comm === 0
            ? 0
            : (Number(s.grammar) || 0) +
              (Number(s.mechanics) || 0) +
              (Number(s.vocabulary) || 0) +
              (Number(s.style) || 0) +
              comm;
        return {
          mode: 'gemini_ultra',
          wordCount: words,
          paragraphCount: paragraphs.length,
          scores: {
            grammar: Number(s.grammar) || 0,
            mechanics: Number(s.mechanics) || 0,
            vocabulary: Number(s.vocabulary) || 0,
            style: Number(s.style) || 0,
            communicative: comm,
          },
          totalOutOf25: rawSum,
          percent: Math.round((rawSum / 25) * 100),
          zeroRuleTriggered: comm === 0,
          summaryHu: aiRes.summaryHu,
          bulletFeedback: aiRes.bulletFeedback || [],
          upgrades: aiRes.upgrades || [],
          hungarisms,
          detectedErrors: aiRes.detectedErrors || [],
        };
      }
    } catch {
      // Fallback below
    }
  }

  // Deterministic detailed local evaluator (works offline immediately!)
  const hasGreeting =
    task.genreId === 'informal_email'
      ? /^\s*(hi|hello|dear)\b/i.test(text)
      : task.genreId === 'formal_letter' || task.genreId === 'job_application'
        ? /(dear sir|to whom it may concern|dear hiring|dear mr|dear ms)/i.test(text)
        : true;
  const hasClosing =
    ['informal_email', 'formal_letter', 'job_application'].includes(task.genreId)
      ? /(best wishes|love|regards|sincerely|yours faithfully|yours sincerely|write soon)/i.test(text)
      : true;

  const connectorsUsed = (text.match(/\b(however|therefore|moreover|consequently|although|despite|on the one hand|on the other hand|firstly|secondly|finally|in addition|furthermore|because|since|personally|overall|to sum up)\b/gi) || []).length;

  let communicative = 4;
  if (words < 45) communicative = 0;
  else if (words < 100) communicative = 2;
  else if (words < 130) communicative = 3;
  else if (words >= 135 && words <= 175 && (bulletsChecked?.filter(Boolean).length ?? 4) >= 4) communicative = 5;
  else if (words > 185) communicative = 3;

  const mechanics = paragraphs.length >= 3 ? (hungarisms.some((h) => h.id === 'hun_lowercase_i') ? 4 : 5) : paragraphs.length === 2 ? 3 : 2;
  const grammar = Math.max(2, Math.min(5, 5 - Math.min(3, hungarisms.length)));
  const uniqueRatio = words > 0 ? new Set(text.toLowerCase().match(/[a-z]+/g) || []).size / words : 0;
  const vocabulary = words < 80 ? 2 : uniqueRatio > 0.56 ? 5 : uniqueRatio > 0.45 ? 4 : 3;
  const style =
    (hasGreeting && hasClosing ? 3 : 2) +
    (connectorsUsed >= 3 ? 2 : connectorsUsed >= 1 ? 1 : 0);

  const clampedStyle = Math.min(5, style);
  const totalOutOf25 =
    communicative === 0 ? 0 : grammar + mechanics + vocabulary + clampedStyle + communicative;

  const notes = [];
  if (words < 135) notes.push(`A szöveg jelenleg ${words} szavas, ami kevesebb a minimum 135 szónál (ideális sáv: 150–165 szó).`);
  else if (words > 165) notes.push(`A szöveg ${words} szavas – túllépte a +10%-os (165 szavas) felső határt.`);
  else notes.push(`Kiváló szószám (${words} szó – pontosan az ECL 150 ±10% sávon belül)!`);

  if (paragraphs.length < 3) {
    notes.push('Tipp: Tagold legalább 3–4 jól látható bekezdésre (üres sorral elválasztva), hogy az Írásbeliség 5 pontos legyen!');
  }
  if (!hasGreeting || !hasClosing) {
    notes.push('Figyelj a műfaji keretre (megszólítás és elköszönés a levél elején/végén)!');
  }
  if (connectorsUsed < 2) {
    notes.push('Használj több B2 kötőelemet (pl. However, Therefore, On the other hand, Consequently).');
  }

  return {
    mode: 'local_analyzer',
    wordCount: words,
    paragraphCount: paragraphs.length,
    scores: {
      grammar,
      mechanics,
      vocabulary,
      style: clampedStyle,
      communicative,
    },
    totalOutOf25,
    percent: Math.round((totalOutOf25 / 25) * 100),
    zeroRuleTriggered: communicative === 0,
    summaryHu: notes.join(' '),
    bulletFeedback: task.bullets.map((b, i) => ({
      bullet: b,
      covered: bulletsChecked ? !!bulletsChecked[i] : words >= 110,
      noteHu: bulletsChecked && !bulletsChecked[i] ? 'Ellenőrizd, hogy kifejtetted-e ezt az irányítási szempontot!' : 'Jelölve / figyelembe véve.',
    })),
    upgrades:
      hungarisms.slice(0, 3).map((h) => ({
        original: h.matchedText,
        b2Upgrade: h.rightExample,
        whyHu: h.explanationHu,
      })) || [],
    hungarisms,
    detectedErrors: [],
  };
}

// Build copyable prompt for zero-key Gemini Ultra Web Bridge (gemini.google.com)
export function buildUltraWebBridgePrompt({ task, text }) {
  const genre = WRITING_GENRES.find((g) => g.id === task.genreId);
  return `Kérlek értékelj egy magyar nyelvtanuló által írt ECL B2 angol írásbeli fogalmazást szigorúan a hivatalos ECL B2 értékelési kritériumok alapján (0–5 pont szempontonként: Nyelvhelyesség, Írásbeliség, Szókincs, Stílus, Kommunikatív hatékonyság; ha a Kommunikatív hatékonyság 0, akkor a teljes pontszám 0!).

Műfaj: ${genre?.nameHu} (${genre?.nameEn})
Feladat: ${task.promptEn}
Irányítási szempontok:
${task.bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}

A szövegem:
"""
${text}
"""

Kérlek adj magyar nyelvű pontozást (0–25 pont), jelöld az esetleges hungarizmusokat, és írd át 3 mondatomat 5 pontos B2 szintre!`;
}

// 5. EXTRA FEATURE #6: RECYCLING GENERATOR (Újrahasznosító szöveg- és feladatgenerátor)
export async function generateRecycledTask({ type, topic, recycledCards, genreId = 'essay' }) {
  const targetTerms = (recycledCards || []).slice(0, 7).map((c) => c.lemma || c.term);
  const cfg = loadGeminiConfig();

  if (cfg.apiKey) {
    try {
      if (type === 'reading') {
        const prompt = `Generálj egy vadonatúj, hiteles ECL B2 angol Olvasáskészség (Reading) gyakorlófeladatot!
Témakör: ${topic.id}. ${topic.nameHu} (${topic.nameEn}) — altémák: ${topic.subtopicsHu.join(', ')}.
FONTOS ÚJRAHASZNOSÍTÁSI SZABÁLY: Sződd bele természetes módon a szövegekbe az alábbi, felhasználó által már tanult szavak közül legalább 4-et (szó szerint vagy ragozva): ${targetTerms.join(', ')}.

Készíts egy komplett Part 1 (lyukas szöveg 1-6 vagy 1-10 kérdéssel, A-I vagy A-M opciókkal és 2 hamis opcióval) VAGY Part 2 (interjú/cikk + 5 rövid válaszos kérdés szigorú ECL elfogadott kulccsal és NOT-csapdákkal) feladatsort.
Válaszolj pontosan ezzel a JSON sémával:
{
  "title": "Angol cím",
  "recycledUsed": ["felhasznált tanult szavak"],
  "part1": {
    "title": "Part 1 cím",
    "instruction": "Fill in the blanks (1-5) using the possible missing parts (A-H). Two options are not needed.",
    "paragraphs": [ { "id": "gp1", "segments": [ {"type":"text","text":"..."}, {"type":"blank","number":1}, {"type":"text","text":"..."} ] } ],
    "options": [ {"letter":"A","text":"..."}, {"letter":"B","text":"..."}, {"letter":"C","text":"..."}, {"letter":"D","text":"..."}, {"letter":"E","text":"..."}, {"letter":"F","text":"..."}, {"letter":"G","text":"..."} ],
    "answerKey": { "1": "A", "2": "C", "3": "E", "4": "B", "5": "F" },
    "explanationHu": { "1": "magyar magyarázat..." }
  },
  "part2": {
    "title": "Part 2 cím",
    "instruction": "Read the text and answer the questions briefly on the answer lines.",
    "paragraphs": [ { "id": "gp2_1", "text": "..." }, { "id": "gp2_2", "text": "..." } ],
    "questions": [
      { "number": 1, "question": "...", "paraIndex": 0, "acceptedAnswers": ["..."], "notTraps": ["..."], "sampleKey": "...", "trapHintHu": "..." }
    ]
  }
}`;
        const aiRes = await callGeminiJson(prompt);
        if (aiRes && aiRes.part1 && aiRes.part2) {
          return {
            id: `gen_read_${Date.now()}`,
            badge: `♻️ AI Újrahasznosító B2 Olvasás (${topic.nameHu})`,
            title: aiRes.title || `${topic.nameEn} – Gyakorló szövegértés`,
            topicIds: [topic.id],
            code: 'ULTRA_AI_RECYCLED_R',
            recycledUsed: aiRes.recycledUsed || targetTerms,
            isGenerated: true,
            part1: {
              ...aiRes.part1,
              exampleSlot: { number: 0, letter: 'G', text: 'example' },
            },
            part2: {
              ...aiRes.part2,
              exampleQuestion: { number: 0, question: 'Topic of the text?', answer: topic.nameEn },
            },
          };
        }
      } else {
        const genre = WRITING_GENRES.find((g) => g.id === genreId) || WRITING_GENRES[4];
        const prompt = `Generálj egy hiteles ECL B2 angol Íráskészség (Writing) feladatot (~150 szó, pontosan 4 bullet point) ehhez a témához és műfajhoz:
Témakör: ${topic.nameHu} (${topic.nameEn}) — ${topic.subtopicsHu.join(', ')}.
Műfaj: ${genre.nameHu} (${genre.nameEn}).
Sződd bele a mintamegoldásba ezeket a tanult szavakat: ${targetTerms.join(', ')}.

JSON séma:
{
  "promptEn": "Angol szituáció + Write a(n) ... (around 150 words) ...",
  "starter": "Első soros kezdés...",
  "bullets": ["b1", "b2", "b3", "b4"],
  "bulletsHu": ["m1", "m2", "m3", "m4"],
  "recycledUsed": ["..."],
  "modelText": "155-163 szavas 5 pontos B2 mintaszöveg bekezdésekkel tagolva"
}`;
        const aiRes = await callGeminiJson(prompt);
        if (aiRes && aiRes.promptEn && aiRes.bullets) {
          return {
            id: `gen_write_${Date.now()}`,
            badge: `♻️ AI Újrahasznosító B2 Feladat (${topic.nameHu})`,
            genreId: genre.id,
            topicId: topic.id,
            targetWords: 150,
            starter: aiRes.starter || '',
            promptEn: aiRes.promptEn,
            bullets: aiRes.bullets,
            bulletsHu: aiRes.bulletsHu || aiRes.bullets,
            recycledUsed: aiRes.recycledUsed || targetTerms,
            modelText: aiRes.modelText || '',
            clozeSegments: null,
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Deterministic Offline Recycling Generator (weaves user's actual Personal DB words cleanly into grammatical B2 English!)
  const wordOnlyTerms = (recycledCards || [])
    .filter((c) => c.sourceType === 'word' && (c.lemma || c.term) && !(c.lemma || c.term).includes(' '))
    .map((c) => c.lemma || c.term);
  const w = wordOnlyTerms.length > 0 ? wordOnlyTerms : ['reliable', 'advantage', 'environment', 'avoid', 'improve'];
  const quotedList = w.slice(0, 5);
  const topicEnLower = topic.nameEn.toLowerCase();

  if (type === 'reading') {
    return {
      id: `gen_read_local_${Date.now()}`,
      badge: `♻️ Újrahasznosító B2 Olvasás (${topic.nameHu})`,
      title: `Újrahasznosított szöveg: ${topic.nameEn}`,
      topicIds: [topic.id],
      code: 'RECYCLED_B2_LOCAL',
      recycledUsed: quotedList,
      isGenerated: true,
      part1: {
        title: `${topic.nameEn}: Changing Habits`,
        instruction:
          'Fill in the blanks (1-5) using the possible missing parts (A-G). There are two extra parts you do not need.',
        exampleSlot: { number: 0, letter: 'G', text: 'in modern society' },
        paragraphs: [
          {
            id: 'gr1_0',
            segments: [
              { type: 'text', text: `Discussions about ${topicEnLower} have become increasingly common ` },
              { type: 'example', number: 0, text: 'in modern society' },
              {
                type: 'text',
                text: `, especially when local communities connect key ideas such as ${quotedList
                  .slice(0, 3)
                  .join(', ')} with their everyday budget and quality of life.`,
              },
            ],
          },
          {
            id: 'gr1_1',
            segments: [
              { type: 'text', text: 'First of all, experts point out ' },
              { type: 'blank', number: 1 },
              { type: 'text', text: ' when people ignore practical advice. Even a small daily step can help young adults ' },
              { type: 'blank', number: 2 },
              { type: 'text', text: ' and prevent unnecessary stress later.' },
            ],
          },
          {
            id: 'gr1_2',
            segments: [
              { type: 'blank', number: 3 },
              { type: 'text', text: ' , another clear benefit appears when citizens discuss concepts like ' },
              { type: 'text', text: `${quotedList.slice(3, 5).join(' and ') || quotedList[0]} locally. Residents who share reliable information ` },
              { type: 'blank', number: 4 },
              { type: 'text', text: ' often find practical solutions ' },
              { type: 'blank', number: 5 },
              { type: 'text', text: ' .' },
            ],
          },
        ],
        options: [
          { letter: 'A', text: 'that problems grow quickly' },
          { letter: 'B', text: 'make wiser decisions' },
          { letter: 'C', text: 'On the other hand' },
          { letter: 'D', text: 'in their neighbourhood' },
          { letter: 'E', text: 'without spending a fortune' },
          { letter: 'F', text: 'because nobody ever tried' },
          { letter: 'G', text: 'in modern society', isExample: true },
          { letter: 'H', text: 'although the bus arrived late' },
        ],
        answerKey: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E' },
        explanationHu: {
          1: 'A – "point out that problems grow quickly": tárgyi mellékmondat.',
          2: 'B – "help young adults make wiser decisions".',
          3: 'C – "On the other hand": kontrasztot indító B2 kötőszó.',
          4: 'D – "in their neighbourhood": helyhatározói kiegészítés.',
          5: 'E – "without spending a fortune": záró kifejezés.',
        },
      },
      part2: {
        title: `Focus on ${topic.nameEn}`,
        instruction: 'Answer the short questions (1-5) briefly on the basis of the text.',
        exampleQuestion: { number: 0, question: 'What topic is discussed?', answer: topic.nameEn },
        paragraphs: [
          {
            id: 'gr2_0',
            text: `Many Hungarian residents say that ${topicEnLower} requires a realistic long-term plan rather than quick promises. Local surveys confirm that when authorities listen to ordinary families and keep core priorities such as ${quotedList[0]} in mind, public services steadily get better within a single year.`,
          },
          {
            id: 'gr2_1',
            text: `However, critics warn that failing to check reliable facts—especially regarding ${quotedList.slice(1, 3).join(' or ') || 'costs'}—can create confusion or waste public money. To reduce costly mistakes, independent advisers recommend comparing at least three practical options before signing any contract.`,
          },
        ],
        questions: [
          {
            number: 1,
            question: 'What do residents think is better than quick promises?',
            paraIndex: 0,
            acceptedAnswers: ['a realistic long-term plan', 'long-term plan', 'a long-term plan'],
            notTraps: ['local surveys', 'ordinary families'],
            sampleKey: 'a realistic long-term plan',
            trapHintHu: 'Rövid főnévi szerkezet kell a gyors ígéretekkel szemben.',
          },
          {
            number: 2,
            question: 'When do public services get better according to surveys?',
            paraIndex: 0,
            acceptedAnswers: ['when authorities listen to families', 'within a single year', 'when authorities listen to ordinary families'],
            notTraps: ['quick promises'],
            sampleKey: 'when authorities listen to families (within a year)',
            trapHintHu: 'A feltételt vagy időtartamot add meg tömören!',
          },
          {
            number: 3,
            question: 'What can happen if people fail to check reliable facts?',
            paraIndex: 1,
            acceptedAnswers: ['waste public money', 'create confusion', 'waste money', 'confusion or waste public money'],
            notTraps: ['signing any contract'],
            sampleKey: 'it can create confusion or waste public money',
            trapHintHu: 'Röviden add meg a következményt.',
          },
          {
            number: 4,
            question: 'How many options should people compare before signing a contract?',
            paraIndex: 1,
            acceptedAnswers: ['at least three', 'three', '3'],
            notTraps: ['costly mistakes'],
            sampleKey: 'at least three',
            trapHintHu: 'Konkrét számot kérdez ("How many").',
          },
          {
            number: 5,
            question: 'Why do independent advisers recommend comparing options?',
            paraIndex: 1,
            acceptedAnswers: ['to reduce costly mistakes', 'reduce mistakes', 'reduce costly mistakes', 'avoid mistakes'],
            notTraps: ['public money'],
            sampleKey: 'to reduce costly mistakes',
            trapHintHu: 'Célhatározói rövid válasz elég.',
          },
        ],
      },
    };
  }

  // Recycled Writing task fallback
  const genre = WRITING_GENRES.find((g) => g.id === genreId) || WRITING_GENRES[4];
  return {
    id: `gen_write_local_${Date.now()}`,
    badge: `♻️ Újrahasznosító B2 Írásfeladat (${topic.nameHu})`,
    genreId: genre.id,
    topicId: topic.id,
    targetWords: 150,
    starter:
      genre.id === 'informal_email'
        ? `Hi Alex,\nI've been thinking a lot about ${topicEnLower} lately...`
        : genre.id === 'formal_letter'
          ? 'Dear Sir/Madam,\nI am writing to express my views on...'
          : `Nowadays, ${topicEnLower} has become a central issue for many people.`,
    promptEn: `Topic: ${topic.nameEn}. Write a ${genre.nameEn.toLowerCase()} (around 150 words) addressing the following four points (try using your saved vocabulary: ${quotedList.join(', ')}):`,
    bullets: [
      `your personal experience or current situation regarding ${topicEnLower}`,
      'the main advantages and positive examples in your country',
      'a common problem or disadvantage people face',
      'your practical advice or expectations for the future',
    ],
    bulletsHu: [
      `Saját tapasztalatod vagy a jelenlegi helyzet (${topic.nameHu})`,
      'Főbb előnyök és pozitív példák hazánkban',
      'Gyakori probléma vagy hátrány, amivel az emberek szembesülnek',
      'Gyakorlati javaslatod vagy elvárásaid a jövőre nézve',
    ],
    recycledUsed: quotedList,
    modelText: `Nowadays, issues connected to ${topicEnLower} affect almost every family in Hungary, so finding practical long-term solutions has never been more important.\n\nIn my daily life, I regularly review ideas like ${quotedList.slice(0, 3).join(', ')} because small everyday habits often lead to meaningful improvements. Sharing practical advice with friends also gives everyone a great chance to learn without spending too much money.\n\nOn the other hand, many residents still struggle with rising costs and incomplete information. If people do not check reliable sources carefully, it is difficult to avoid common misunderstandings.\n\nOverall, I believe that combining personal responsibility with stronger local support is the smartest way forward. When communities work together, positive changes soon become visible for everyone.`,
    clozeSegments: null,
  };
}
