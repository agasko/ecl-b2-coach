export const WRITING_GENRES = [
  {
    id: 'informal_email',
    nameHu: 'Baráti / informális e-mail',
    nameEn: 'Informal Email',
    registerHu: 'Közvetlen, barátságos (informal, friendly)',
    featuresHu: [
      'Közvetlen megszólítás: "Hi [Név]," vagy "Dear [Név],"',
      'Összevont alakok (I\'m, don\'t, won\'t, you\'ll) bátran használhatók',
      'Barátságos nyitó és záró mondat, személyes hangvétel',
      'Baráti elköszönés + keresztnév: "Love, ..." / "Best wishes, ..." / "Write soon, ..."',
    ],
    paragraphPlan: {
      intro: '15–25 szó: Barátságos megszólítás, érdeklődés és az e-mail céljának felvezetése.',
      body: '100–120 szó: A 4 irányítási szempont logikus, 2–3 külön bekezdésbe rendezett kifejtése.',
      conclusion: '15–25 szó: Lelkes összegzés, kérdés vagy cselekvésre ösztönzés + baráti elköszönés.',
    },
  },
  {
    id: 'formal_letter',
    nameHu: 'Hivatalos e-mail / panaszlevél',
    nameEn: 'Formal Email / Letter',
    registerHu: 'Hivatalos, udvarias, tárgyilagos (formal, informative)',
    featuresHu: [
      'Hivatalos megszólítás: "Dear Sir/Madam," vagy "To Whom It May Concern,"',
      'Kerüld a szlenget és lehetőleg a túl közvetlen összevonásokat a hivatalos részekben',
      'Tények pontos közlése (dátum, terméknév, probléma) és világos, udvarias kérés',
      'Hivatalos elköszönés + teljes név: "Yours faithfully," vagy "Sincerely,"',
    ],
    paragraphPlan: {
      intro: '15–25 szó: Hivatalos megszólítás és a levél céljának azonnali, tárgyilagos megnevezése.',
      body: '100–120 szó: Ténybeli részletek, a probléma leírása és konkrét igényeid/elvárásaid külön bekezdésekben.',
      conclusion: '15–25 szó: Udvarias sürgetés, együttműködés felajánlása + hivatalos aláírás.',
    },
  },
  {
    id: 'job_application',
    nameHu: 'Álláspályázat / motivációs levél',
    nameEn: 'Job Application / Cover Letter',
    registerHu: 'Hivatalos, meggyőző, professzionális',
    featuresHu: [
      'Megszólítás: "Dear Sir/Madam," vagy "Dear Hiring Manager,"',
      'Az első bekezdésben nevezd meg pontosan, milyen pozícióra jelentkezel',
      'Tulajdonságaidat, készségeidet és tapasztalatodat konkrét eredményekkel támaszd alá',
      'Interjúkészség jelzése a végén + "Sincerely, [Teljes név]"',
    ],
    paragraphPlan: {
      intro: '15–25 szó: Bemutatkozás és a megpályázott állás pontos megnevezése.',
      body: '100–120 szó: Erősségek, készségek és releváns munkatapasztalat külön bekezdésekben.',
      conclusion: '15–25 szó: Összegzés, elérhetőség interjúra + hivatalos zárás.',
    },
  },
  {
    id: 'article',
    nameHu: 'Magazin- / újságcikk',
    nameEn: 'Magazine / Newspaper Article',
    registerHu: 'Informatív, tényszerű, olvasóbarát, személyes véleménnyel',
    featuresHu: [
      'Adj figyelemfelkeltő címet a cikk tetején (a cím szavai is beleszámítanak a szószámba!)',
      'Nincs levélmegszólítás és nincs aláírás a végén',
      'Rövid, tényeket és saját tapasztalatot ötvöző bekezdések',
      'A lezárásban hatásos egy elgondolkodtató kérdés az olvasókhoz',
    ],
    paragraphPlan: {
      intro: '15–25 szó: Figyelemfelkeltő cím + témafelvezető mondat az olvasó bevonásával.',
      body: '100–120 szó: A 4 szempont tényekkel és konkrét példákkal való kifejtése 2–3 bekezdésben.',
      conclusion: '15–25 szó: A fő üzenet összefoglalása, gyakran olvasói kérdéssel zárva.',
    },
  },
  {
    id: 'essay',
    nameHu: 'Esszé / fogalmazás',
    nameEn: 'Essay / Composition',
    registerHu: 'Igényes, kiegyensúlyozott, érvelő (előnyök és hátrányok)',
    featuresHu: [
      'Nincs levélforma (nem kell megszólítás vagy aláírás)',
      'Általános bevezető a témáról, világos tagolás bekezdésekkel',
      'Kötőelemek használata az érvek összekapcsolására (Firstly, On the other hand, Consequently)',
      'Összegző, világos saját álláspontot adó befejező bekezdés',
    ],
    paragraphPlan: {
      intro: '15–25 szó: A téma jelentőségének felvezetése és a fogalmazás irányának kijelölése.',
      body: '100–120 szó: Érvek, példák, személyes tapasztalat vagy előnyök–hátrányok kifejtése.',
      conclusion: '15–25 szó: Kiegyensúlyozott konklúzió és saját vélemény összegzése.',
    },
  },
  {
    id: 'formal_comment',
    nameHu: 'Formális online vitahozzászólás',
    nameEn: 'Formal Comment to Online Debate',
    registerHu: 'Formális, érvelő, világos állásfoglalás',
    featuresHu: [
      'Nincs levélmegszólítás és aláírás; rögtön a vitakérdésre reagáló állítással indul',
      'Formális hangnem: kerüld a szlenget és a túl laza kifejezéseket',
      'Minden állításodat indokold meg (because, since, therefore, which is why)',
      'A végén foglald össze határozottan a véleményedet a vitáról',
    ],
    paragraphPlan: {
      intro: '15–25 szó: Világos állásfoglalás az online vitakérdésben már az első mondatokban.',
      body: '100–120 szó: Érvek és ellenérvek logikus, bekezdésekre bontott ütköztetése.',
      conclusion: '15–25 szó: A vita tanulságának és saját véleményednek tömör összefoglalása.',
    },
  },
];

export const WRITING_TASKS = [
  {
    id: 'official_cycle_email',
    badge: 'Hivatalos ECL B2 Minta (230502_FS-673_B2_W – Part 2)',
    genreId: 'informal_email',
    topicId: 5,
    targetWords: 150,
    starter: 'Hi Tom,\nThanks for your last email! Let me tell you about a new campaign in my town...',
    promptEn:
      'The mayor\'s office of your town has launched a campaign called "Cycle to Work". Write an email (around 150 words) to your English friend and include the following:',
    bullets: [
      'Would you cycle to work/school? Why/why not?',
      'the advantages of cycling',
      'the disadvantages of cycling',
      'public transportation at your place of living',
    ],
    bulletsHu: [
      'Bicikliznél-e munkába/iskolába? Miért igen / miért nem?',
      'A kerékpározás előnyei',
      'A kerékpározás hátrányai',
      'A tömegközlekedés helyzete a lakóhelyeden',
    ],
    modelText: `Hi Tom,

I hope you're doing well. Our mayor's office has just launched a "Cycle to Work" campaign, and it made me think about my daily commute.

Personally, I would gladly cycle to work in spring and autumn because it keeps me fit and helps me avoid morning traffic jams. However, in freezing winter weather I definitely prefer staying indoors.

The main advantages of cycling are obvious: it saves a fortune on fuel, reduces air pollution, and energises you before the workday begins. On the other hand, a major disadvantage in our town is that bike lanes are still incomplete, and sudden rainstorms can turn a pleasant ride into a stressful experience.

Luckily, our local public transport is quite reliable. Modern electric buses run every ten minutes during rush hour, although tickets have become slightly expensive recently. How do people usually commute in your area?

Best wishes,
Anna`,
    clozeSegments: [
      'Hi Tom,\n\nI hope you\'re doing well. Our mayor\'s office has just launched a "Cycle to Work" campaign, and it ',
      { gapId: 'g1', answer: 'made me think about', options: ['made me think about', 'did me thinking', 'thought me for'] },
      ' my daily commute.\n\nPersonally, I would gladly cycle to work in spring and autumn ',
      { gapId: 'g2', answer: 'because it keeps me fit', options: ['because it keeps me fit', 'why it holds me fit', 'because of keeps fit'] },
      ' and helps me avoid morning traffic jams. However, in freezing winter weather I definitely prefer staying indoors.\n\nThe main advantages of cycling are obvious: it saves a fortune on fuel, reduces air pollution, and energises you before the workday begins. ',
      { gapId: 'g3', answer: 'On the other hand', options: ['On the other hand', 'On another side', 'In contrary'] },
      ', a major disadvantage in our town is that bike lanes are still incomplete, and sudden rainstorms can turn a pleasant ride into a stressful experience.\n\nLuckily, our local public transport is quite reliable. Modern electric buses run every ten minutes during rush hour, ',
      { gapId: 'g4', answer: 'although tickets have become', options: ['although tickets have become', 'despite tickets became', 'however tickets become'] },
      ' slightly expensive recently. How do people usually commute in your area?\n\n',
      { gapId: 'g5', answer: 'Best wishes,', options: ['Best wishes,', 'Yours faithfully,', 'Respectfully yours,'] },
      '\nAnna',
    ],
  },
  {
    id: 'official_friendship_essay',
    badge: 'Hivatalos ECL B2 Minta (230502_FS-673_B2_W – Part 1)',
    genreId: 'essay',
    topicId: 2,
    targetWords: 150,
    starter: 'Friendship plays an essential role in everyone\'s life, and I am fortunate to have a truly reliable best friend.',
    promptEn:
      'An English website has called on young people to write about friendship. Write a composition (around 150 words) about the following:',
    bullets: [
      'When and how did you meet your best friend?',
      'What do you like the most in him/her?',
      'What role does your friend play in your life?',
      'How do young people make friends today?',
    ],
    bulletsHu: [
      'Mikor és hogyan találkoztál a legjobb barátoddal?',
      'Mit szeretsz benne a legjobban?',
      'Milyen szerepet játszik az életedben?',
      'Hogyan barátkoznak ma a fiatalok?',
    ],
    modelText: `Friendship is one of the most valuable parts of human life, especially when you are lucky enough to meet someone truly trustworthy.

I first met my best friend, David, eight years ago on the opening day of secondary school. We were accidentally seated at the same desk and immediately bonded over our shared love of cycling and sci-fi films. What I admire most about him is his calm sense of humour and his complete honesty: even when I make a mistake, he tells me gently without judging me.

In my daily life, David acts as both a loyal supporter and an honest adviser. Whenever I feel overwhelmed by exams or work pressure, a half-hour coffee with him restores my confidence.

Nowadays, many young people make friends online through gaming communities or social media groups before ever meeting face to face. While digital platforms help shy teenagers find shared interests, real friendship still depends on personal trust and shared experiences.`,
    clozeSegments: [
      'Friendship is one of the most valuable parts of human life, especially when you are lucky enough to meet someone truly trustworthy.\n\nI first met my best friend, David, eight years ago on the opening day of secondary school. We were accidentally seated at the same desk and immediately ',
      { gapId: 'g1', answer: 'bonded over our shared love of', options: ['bonded over our shared love of', 'friendlied with each other on', 'connected about our loving'] },
      ' cycling and sci-fi films. ',
      { gapId: 'g2', answer: 'What I admire most about him', options: ['What I admire most about him', 'Which I like the biggest in him', 'That I respect mostly at him'] },
      ' is his calm sense of humour and his complete honesty: even when I make a mistake, he tells me gently without judging me.\n\nIn my daily life, David acts as both a loyal supporter and an honest adviser. ',
      { gapId: 'g3', answer: 'Whenever I feel overwhelmed by', options: ['Whenever I feel overwhelmed by', 'When I am feeling full with', 'Every time I stress on'] },
      ' exams or work pressure, a half-hour coffee with him restores my confidence.\n\nNowadays, many young people make friends online through gaming communities or social media groups before ever meeting face to face. ',
      { gapId: 'g4', answer: 'While digital platforms help', options: ['While digital platforms help', 'During digital platforms help', 'Despite digital platforms help'] },
      ' shy teenagers find shared interests, real friendship still ',
      { gapId: 'g5', answer: 'depends on personal trust', options: ['depends on personal trust', 'depends from personal trust', 'relies for personal trust'] },
      ' and shared experiences.',
    ],
  },
  {
    id: 'guide_formal_complaint',
    badge: 'Hivatalos ECL Writing Guide (Formal Email/Letter – 164 szó)',
    genreId: 'formal_letter',
    topicId: 8,
    targetWords: 150,
    starter: 'To Whom It May Concern,\nI recently purchased...',
    promptEn:
      'You recently purchased a product from an online vendor, but you would like to return or exchange it because it has malfunctioned. Write a formal email/letter (around 150 words) of complaint to the manufacturer to explain the situation. Include the following:',
    bullets: [
      'what product you purchased, as well as when and where the purchase was made',
      'description of what the problem is with the product',
      'expectations you have for the return, refund, or exchange',
      'promise to give positive online review if issue is resolved',
    ],
    bulletsHu: [
      'Milyen terméket vásároltál, mikor és hol?',
      'A termékkel kapcsolatos hiba részletes leírása',
      'Elvárások a visszaküldéssel, visszatérítéssel vagy cserével kapcsolatban',
      'Ígéret pozitív online értékelésre a gyors megoldás esetén',
    ],
    modelText: `To Whom It May Concern,

I purchased a LED light for my bike online on 3/7/2018 – a Bikolite (model number JBK-L122).

Unfortunately, the light is no longer functioning. I attached the light to the handle bar and used it to commute to work. It got wet in a rainstorm, but the product description claims it is waterproof. Currently, it won't charge. Please see the attached photos – the LED lights are dim.

This light is advertised as having a 1-year guarantee. Therefore, I'm requesting either a full refund to the credit card, or a free exchange. I would also expect that you deliver the replacement Bikolite with free shipping to compensate me for this inconvenience. During the commute home on Friday at night, the light failed and it was extremely dangerous getting home without reliable illumination in the streets.

Thanks for your prompt attention to this matter. If we can resolve this quickly, I can provide a positive review on your website despite the faulty product.

Sincerely,
Jen Davis`,
    clozeSegments: [
      { gapId: 'g1', answer: 'To Whom It May Concern,', options: ['To Whom It May Concern,', 'Hello Manufacturer,', 'Hi Dear Team,'] },
      '\n\nI purchased a LED light for my bike online on 3/7/2018 – a Bikolite (model number JBK-L122).\n\nUnfortunately, the light is no longer functioning. I attached the light to the handle bar and used it to commute to work. It got wet in a rainstorm, but the product description claims it is waterproof. Currently, it won\'t charge.\n\nThis light is advertised as having a 1-year guarantee. ',
      { gapId: 'g2', answer: 'Therefore, I\'m requesting either', options: ['Therefore, I\'m requesting either', 'So I want you give both', 'Because of this I demand or'] },
      ' a full refund to the credit card, or a free exchange. I would also expect that you deliver the replacement Bikolite with free shipping ',
      { gapId: 'g3', answer: 'to compensate me for this inconvenience', options: ['to compensate me for this inconvenience', 'for paying me the bad mood', 'to repair my angry'] },
      '.\n\n',
      { gapId: 'g4', answer: 'Thanks for your prompt attention to this matter.', options: ['Thanks for your prompt attention to this matter.', 'Please answer quick now.', 'I wait your fast email soon.'] },
      ' If we can resolve this quickly, I can provide a positive review on your website ',
      { gapId: 'g5', answer: 'despite the faulty product', options: ['despite the faulty product', 'although the faulty product', 'in spite the faulty product'] },
      '.\n\nSincerely,\nJen Davis',
    ],
  },
  {
    id: 'guide_job_application',
    badge: 'Hivatalos ECL Writing Guide (Job Application – 165 szó)',
    genreId: 'job_application',
    topicId: 16,
    targetWords: 150,
    starter: 'Dear Sir/Madam,\nI am writing to apply for...',
    promptEn:
      'You found an interesting job advertised online that you would like to apply for. Write a job application letter (around 150 words) to the employer, addressing the following:',
    bullets: [
      'Introduce yourself and discuss what job you are applying for.',
      'Your positive character traits and how they will help you do the job.',
      'Your job skills and how they will help you be successful at work.',
      'Your work history and how this qualifies you for the position.',
    ],
    bulletsHu: [
      'Bemutatkozás és a megpályázott állás bemutatása',
      'Pozitív személyiségjegyek és hasznuk a munkában',
      'Szakmai készségek, amelyek sikeressé tesznek',
      'Korábbi munkatapasztalat és alkalmasságod indoklása',
    ],
    modelText: `Dear Sir/Madam,

I'm applying for the Distribution Supervisor management position. My name is Mark Marosi and I'm interested in this job because I'd be a great fit for your multinational company.

I'm very organized and task-driven, two traits that will help me manage employees at your company. I'm also a detail-oriented perfectionist and I set high standards for all of the individuals I would supervise.

I have a Master's in Business Management and Product Distribution, and I've also worked in this field of distribution, supervision, and management. Please see my attached resume for more details and the recommendation letters I've submitted from previous employers. I currently work for Compflex, a computer chip manufacturer distributing products worldwide. I manage 50 employees and coordinate international distribution with 100 vendors. My skills and work experience history will help me succeed at your company.

I'm available for a job interview. Please contact me at the email or phone number below if you'd like to schedule an interview.

Sincerely,
Mark Marosi`,
    clozeSegments: [
      { gapId: 'g1', answer: 'Dear Sir/Madam,', options: ['Dear Sir/Madam,', 'Hi Boss,', 'Dear Friend,'] },
      '\n\nI\'m applying for the Distribution Supervisor management position. My name is Mark Marosi and I\'m interested in this job because ',
      { gapId: 'g2', answer: 'I\'d be a great fit for', options: ['I\'d be a great fit for', 'I am very good on', 'I fit well into inside'] },
      ' your multinational company.\n\nI\'m very organized and task-driven, two traits that will help me manage employees at your company.\n\nI have a Master\'s in Business Management and Product Distribution, and I\'ve also worked in this field. ',
      { gapId: 'g3', answer: 'Please see my attached resume', options: ['Please see my attached resume', 'Look at my paper below', 'Here I send my life story'] },
      ' for more details and the recommendation letters I\'ve submitted from previous employers. I currently work for Compflex, managing 50 employees and coordinating international distribution.\n\n',
      { gapId: 'g4', answer: 'I\'m available for a job interview.', options: ['I\'m available for a job interview.', 'Give me a job interview tomorrow.', 'I wait you call me soon.'] },
      ' Please contact me at the email or phone number below if you\'d like to schedule one.\n\n',
      { gapId: 'g5', answer: 'Sincerely,', options: ['Sincerely,', 'Kisses,', 'See you later,'] },
      '\nMark Marosi',
    ],
  },
  {
    id: 'guide_article_schools',
    badge: 'Hivatalos ECL Writing Guide (Article – 163 szó)',
    genreId: 'article',
    topicId: 15,
    targetWords: 150,
    starter: 'Hungarian Schools\nI am a student...',
    promptEn:
      'A local magazine, All for One, invites short articles on the educational system of your country and the fields needing improvement. You decide to write an article (around 150 words) in which you include the following:',
    bullets: [
      'What are pre-schooling options in your country (age limits, public and private daycare)?',
      'What schools do you have in your country? (e.g. primary schools, etc.)',
      'How satisfied are parents/students with school quality?',
      'What are other specific issues (targeted by parents/students) that need improvement?',
    ],
    bulletsHu: [
      'Óvodai / bölcsődei lehetőségek (korhatár, állami és magán)',
      'Iskolarendszer felépítése (általános, középiskola, egyetem)',
      'Mennyire elégedettek a szülők és diákok a minőséggel?',
      'Konkrét területek, amelyek fejlesztésre szorulnak',
    ],
    modelText: `Hungarian Schools

I'm a student. Schools must improve in Hungary.

Nurseries and pre-schools are maintained by the government. It's hard to enroll in pre-school because of overcrowding. Another option is to hire a baby-sitter or find a daycare. This is expensive for Hungarians. The government should provide free childcare.

Primary and secondary education is tuition-free, but the cost of raising children has increased. Parents spend money on books, stationery, uniforms, and programs. Universities have costs for accommodation, meals, travel and books. Private colleges cost 500,000 HUF per year. Many students don't have family support, and work jobs or get loans. They graduate with debt.

Parents and students complain about the quality of schools. The curriculum is too rigid with tests. There are unhealthy meals and safety issues. This is why parents move children to private schools.

These are the issues: increasing costs, decreasing quality. If you lived in Hungary, could you put up with these problems, or would you fight for quality reform?`,
    clozeSegments: [
      'Hungarian Schools\n\nI\'m a student, and I strongly believe that schools must improve in Hungary.\n\nNurseries and pre-schools are maintained by the government, yet it\'s hard to enroll ',
      { gapId: 'g1', answer: 'because of overcrowding', options: ['because of overcrowding', 'because overcrowding', 'since overcrowding'] },
      '. Another option is to hire a baby-sitter or find a private daycare, though this is expensive for many families.\n\nPrimary and secondary education is tuition-free, ',
      { gapId: 'g2', answer: 'but the cost of raising children', options: ['but the cost of raising children', 'but raising kids price', 'however the child cost'] },
      ' has increased significantly. Universities involve costs for accommodation, meals, and travel, so many students work part-time jobs or graduate with debt.\n\nParents and students often ',
      { gapId: 'g3', answer: 'complain about the quality', options: ['complain about the quality', 'complain for the quality', 'criticise about quality'] },
      ' of schools. The curriculum is too rigid with endless tests, and unhealthy canteen meals remain a concern.\n\n',
      { gapId: 'g4', answer: 'These are the key issues:', options: ['These are the key issues:', 'Dear All for One,', 'With best regards,'] },
      ' increasing costs and decreasing quality. If you lived here, could you ',
      { gapId: 'g5', answer: 'put up with these problems', options: ['put up with these problems', 'stand up to this problem', 'keep out these problems'] },
      ', or would you push for meaningful reform?',
    ],
  },
  {
    id: 'guide_formal_comment_wealth',
    badge: 'Hivatalos ECL Writing Guide (Formal Comment – 161 szó)',
    genreId: 'formal_comment',
    topicId: 6,
    targetWords: 150,
    starter: 'Wealth is / isn\'t necessary for happiness, because...',
    promptEn:
      'On an online forum, students are debating the advantages and disadvantages of being wealthy. Write a formal comment (around 150 words) about your opinion, including the following points:',
    bullets: [
      'Is money necessary for happiness? Why/Why not?',
      'How much money is required in your country for having a comfortable living standard? Explain.',
      'Should the super rich pay higher taxes? Why/why not?',
      'What are some pros and cons to being extremely wealthy?',
    ],
    bulletsHu: [
      'Szükséges-e a pénz a boldogsághoz? Miért / miért nem?',
      'Mennyi pénz kell hazánkban a kényelmes életszínvonalhoz? Magyarázd meg!',
      'Fizessenek-e magasabb adót a szupergazdagok? Miért?',
      'A rendkívüli gazdagság előnyei és hátrányai',
    ],
    modelText: `Wealth is not necessary for happiness, but some money is needed for having a comfortable living standard.

Studies show that increased wealth doesn't increase happiness, though media frequently depicts the opposite. The glorification of wealth is everywhere in our culture, but too much money can cause materialism.

However, a healthy amount of money is justifiable. The amount depends on a family's location and the number of children parents are raising. For a family of four living in a big city, more is required than for a village family growing crops, vegetables and fruits, or raising livestock, to save money.

I believe the super rich should be subjected to higher taxes, which is fair. One's tax burden should be proportional to one's income.

The main advantage of wealth is buying anything. The main disadvantage is psychological – money can't buy happiness and too much money leads to overconsumption. A stable family life and love lead to more happiness than being surrounded by money.`,
    clozeSegments: [
      'Wealth is not necessary for happiness, ',
      { gapId: 'g1', answer: 'but some money is needed for', options: ['but some money is needed for', 'so many money needs to', 'and few moneys need'] },
      ' having a comfortable living standard.\n\nStudies show that increased wealth doesn\'t guarantee happiness, ',
      { gapId: 'g2', answer: 'though media frequently depicts', options: ['though media frequently depicts', 'however media shows often', 'despite media depicts'] },
      ' the opposite. A healthy amount of money is justifiable, and it largely ',
      { gapId: 'g3', answer: 'depends on a family\'s location', options: ['depends on a family\'s location', 'depends from a family location', 'bases on where family is'] },
      ' and the number of children parents are raising.\n\nI believe the super rich should be subjected to higher taxes, ',
      { gapId: 'g4', answer: 'which is fair', options: ['which is fair', 'what is fair', 'that is fair'] },
      '. One\'s tax burden should be proportional to one\'s income.\n\nThe main advantage of wealth is financial security, whereas the main disadvantage is psychological – too much money often ',
      { gapId: 'g5', answer: 'leads to overconsumption', options: ['leads to overconsumption', 'makes overconsumption happen', 'brings for overconsuming'] },
      '. A stable family life leads to far greater happiness than simply being surrounded by luxury.',
    ],
  },
];

export const TEMPLATE_PHRASES = [
  // Informal email
  {
    id: 'tpl_inf_1',
    genreId: 'informal_email',
    fn: 'Nyitás',
    term: "Thanks a lot for your last email – it was great to hear from you!",
    meaningHu: 'Köszönöm a legutóbbi e-mailedet – nagyszerű volt hallani felőled!',
    chunk: 'hear from somebody (hírt kapni valakiről)',
    contextEn: 'Hi Mark, Thanks a lot for your last email – it was great to hear from you!',
    mnemonicHu: '„Hear from” = hallani felőle; soha ne „hear about”-ot használj levélnyitásnál!',
    topicId: 7,
  },
  {
    id: 'tpl_inf_2',
    genreId: 'informal_email',
    fn: 'Nyitás',
    term: "I'm writing to tell you all about a new initiative in our town.",
    meaningHu: 'Azért írok, hogy mindent elmeséljek a városunk egy új kezdeményezéséről.',
    chunk: "I'm writing to tell you about...",
    contextEn: "I'm writing to tell you all about a new initiative in our town.",
    mnemonicHu: 'Baráti levélben az „I\'m writing to tell you...” rögtön megadja a közvetlen hangnemet.',
    topicId: 18,
  },
  {
    id: 'tpl_inf_3',
    genreId: 'informal_email',
    fn: 'Javaslat',
    term: "If I were you, I would definitely give it a try.",
    meaningHu: 'A helyedben mindenképp kipróbálnám.',
    chunk: 'give something a try (kipróbálni valamit)',
    contextEn: 'It is cheap and healthy, so if I were you, I would definitely give it a try.',
    mnemonicHu: '„If I were you, I would...” = 2. feltételes mód, fix B2-es pontszerző tanácsadáshoz!',
    topicId: 14,
  },
  {
    id: 'tpl_inf_4',
    genreId: 'informal_email',
    fn: 'Zárás',
    term: "Let me know what you think when you have a minute.",
    meaningHu: 'Írd meg, mit gondolsz, ha lesz egy perced!',
    chunk: 'let somebody know (tudatni valakivel)',
    contextEn: 'Anyway, let me know what you think when you have a minute. Love, Anna',
    mnemonicHu: 'Figyelj: „let me know” után NEM kell „to” (nem „let me to know”)!',
    topicId: 7,
  },
  {
    id: 'tpl_inf_5',
    genreId: 'informal_email',
    fn: 'Zárás',
    term: "I can't wait to hear all your news. Write back soon!",
    meaningHu: 'Alig várom, hogy halljam a híreidet. Írj vissza hamar!',
    chunk: "can't wait to + V1",
    contextEn: "I can't wait to hear all your news. Write back soon! Best wishes, Péter",
    mnemonicHu: 'A „can\'t wait” után főnévi igenév („to hear”) áll!',
    topicId: 2,
  },

  // Formal email / complaint
  {
    id: 'tpl_for_1',
    genreId: 'formal_letter',
    fn: 'Nyitás',
    term: "I am writing to complain about a faulty product I recently purchased.",
    meaningHu: 'Azért írok, hogy panaszt tegyek egy nemrég vásárolt hibás termék miatt.',
    chunk: 'complain about something (panaszkodni valamire)',
    contextEn: 'Dear Sir/Madam, I am writing to complain about a faulty product I recently purchased.',
    mnemonicHu: '„Complain ABOUT”, soha nem „complain FOR”!',
    topicId: 8,
  },
  {
    id: 'tpl_for_2',
    genreId: 'formal_letter',
    fn: 'Hiba leírása',
    term: "Unfortunately, the device stopped working properly within a few days.",
    meaningHu: 'Sajnos a készülék néhány napon belül nem működött megfelelően.',
    chunk: 'stop + -ing (abbahagyni valamit)',
    contextEn: 'Unfortunately, the device stopped working properly within a few days.',
    mnemonicHu: '„Stop working” = leáll a működése (-ing alak kell, mert megszűnt a folyamat!).',
    topicId: 8,
  },
  {
    id: 'tpl_for_3',
    genreId: 'formal_letter',
    fn: 'Igény / Kérés',
    term: "Therefore, I would like to request either a full refund or a free replacement.",
    meaningHu: 'Ezért vagy teljes visszatérítést, vagy ingyenes cserét szeretnék kérni.',
    chunk: 'either ... or ... / a full refund',
    contextEn: 'Since the item is under warranty, I would like to request either a full refund or a free replacement.',
    mnemonicHu: 'Hivatalos levélben a „request” sokkal elegánsabb, mint a „want”.',
    topicId: 6,
  },
  {
    id: 'tpl_for_4',
    genreId: 'formal_letter',
    fn: 'Zárás',
    term: "Thank you in advance for your prompt attention to this matter.",
    meaningHu: 'Előre is köszönöm, hogy mielőbb foglalkoznak az üggyel.',
    chunk: 'prompt attention to this matter',
    contextEn: 'Thank you in advance for your prompt attention to this matter. Sincerely, Jen Davis',
    mnemonicHu: 'Kész B2 hivatalos zárópanel (10 szó!).',
    topicId: 8,
  },
  {
    id: 'tpl_for_5',
    genreId: 'formal_letter',
    fn: 'Zárás',
    term: "I look forward to hearing from you at your earliest convenience.",
    meaningHu: 'Várom mielőbbi megtisztelő válaszát.',
    chunk: 'look forward to + -ing',
    contextEn: 'I look forward to hearing from you at your earliest convenience. Yours faithfully, Eva Kiss',
    mnemonicHu: 'Örök klasszikus B2 csapda: a „look forward TO” után MINDIG „-ing” jön („hearing”)!',
    topicId: 7,
  },

  // Job Application
  {
    id: 'tpl_job_1',
    genreId: 'job_application',
    fn: 'Nyitás',
    term: "I am writing to apply for the position advertised on your website.",
    meaningHu: 'Azért írok, hogy megpályázzam a honlapjukon meghirdetett állást.',
    chunk: 'apply for a position',
    contextEn: 'Dear Sir/Madam, I am writing to apply for the position advertised on your website.',
    mnemonicHu: 'Állásra mindig „apply FOR”, soha nem „apply TO”!',
    topicId: 16,
  },
  {
    id: 'tpl_job_2',
    genreId: 'job_application',
    fn: 'Erősségek',
    term: "I consider myself a reliable, well-organised and flexible team player.",
    meaningHu: 'Megbízható, jól szervezett és rugalmas csapatjátékosnak tartom magam.',
    chunk: 'consider oneself + jelző/főnév',
    contextEn: 'I consider myself a reliable, well-organised and flexible team player.',
    mnemonicHu: 'A „consider myself” után nem kell „as” vagy „to be” – rögtön jön a tulajdonság!',
    topicId: 16,
  },
  {
    id: 'tpl_job_3',
    genreId: 'job_application',
    fn: 'Tapasztalat',
    term: "My previous experience in customer service qualifies me well for this role.",
    meaningHu: 'Korábbi ügyfélszolgálati tapasztalatom kiválóan alkalmassá tesz erre a szerepkörre.',
    chunk: 'qualify somebody for something',
    contextEn: 'My previous experience in customer service qualifies me well for this role.',
    mnemonicHu: '„Qualify me FOR” = alkalmassá tesz valamire.',
    topicId: 16,
  },
  {
    id: 'tpl_job_4',
    genreId: 'job_application',
    fn: 'Zárás',
    term: "Please find my CV attached, and feel free to contact me for an interview.",
    meaningHu: 'Csatolva küldöm az önéletrajzomat, és kérem, keressen bizalommal interjú egyeztetéséhez.',
    chunk: 'Please find ... attached',
    contextEn: 'Please find my CV attached, and feel free to contact me for an interview. Sincerely, Mark Marosi',
    mnemonicHu: '„Please find attached” = üzleti angol alapfordulat a csatolmányhoz.',
    topicId: 16,
  },

  // Article
  {
    id: 'tpl_art_1',
    genreId: 'article',
    fn: 'Nyitás',
    term: "Have you ever wondered why this issue affects so many people today?",
    meaningHu: 'Elgondolkodtál már azon, miért érint ma oly sok embert ez a kérdés?',
    chunk: 'Have you ever wondered why...?',
    contextEn: 'Have you ever wondered why so many students feel stressed before exams?',
    mnemonicHu: 'Magazincikk indításához kiváló olvasóbevonó kérdés!',
    topicId: 13,
  },
  {
    id: 'tpl_art_2',
    genreId: 'article',
    fn: 'Tényközlés',
    term: "According to a recent survey, nearly half of all residents agree.",
    meaningHu: 'Egy friss felmérés szerint a lakosok közel fele egyetért.',
    chunk: 'according to + főnév',
    contextEn: 'According to a recent survey, nearly half of all residents support green parks.',
    mnemonicHu: 'FIGYELEM: Soha ne írj „according to me”-t! Saját véleményre „In my opinion” kell, az „according to” külső forrásra utal.',
    topicId: 18,
  },
  {
    id: 'tpl_art_3',
    genreId: 'article',
    fn: 'Érvelés',
    term: "What makes the situation even more challenging is the rising cost of living.",
    meaningHu: 'Ami még nehezebbé teszi a helyzetet, az a növekvő megélhetési költség.',
    chunk: 'What makes X + melléknév + is...',
    contextEn: 'What makes the situation even more challenging is the lack of affordable flats.',
    mnemonicHu: 'B2-es nyomatékosító mondatszerkezet („What makes ... is ...”).',
    topicId: 4,
  },
  {
    id: 'tpl_art_4',
    genreId: 'article',
    fn: 'Zárás',
    term: "All things considered, would you be ready to make a small change yourself?",
    meaningHu: 'Mindent egybevetve, készen állnál arra, hogy magad is változtass egy kicsit?',
    chunk: 'All things considered',
    contextEn: 'All things considered, would you be ready to reduce plastic waste yourself?',
    mnemonicHu: 'Cikkzárásnak tökéletes az olvasóhoz intézett zárókérdéssel.',
    topicId: 19,
  },

  // Essay & Formal Comment (Argumentation & Cohesion)
  {
    id: 'tpl_ess_1',
    genreId: 'essay',
    fn: 'Nyitás',
    term: "It is widely believed that modern technology has transformed our daily habits.",
    meaningHu: 'Széles körben elterjedt nézet, hogy a modern technológia átalakította napi szokásainkat.',
    chunk: 'It is widely believed that...',
    contextEn: 'It is widely believed that social media has transformed how young people make friends.',
    mnemonicHu: 'Személytelen passzív bevezető – azonnal B2-es nyelvtani pontot ér!',
    topicId: 20,
  },
  {
    id: 'tpl_ess_2',
    genreId: 'essay',
    fn: 'Előny–hátrány',
    term: "On the one hand, it offers huge convenience; on the other hand, it carries certain risks.",
    meaningHu: 'Egyrészt óriási kényelmet nyújt; másrészt bizonyos kockázatokkal jár.',
    chunk: 'On the one hand ... on the other hand...',
    contextEn: 'On the one hand, online shopping saves time; on the other hand, it reduces local jobs.',
    mnemonicHu: 'Páros kötőszó: csak akkor használd az „on the one hand”-et, ha utána jön az „on the other hand”!',
    topicId: 6,
  },
  {
    id: 'tpl_ess_3',
    genreId: 'essay',
    fn: 'Vélemény',
    term: "As far as I am concerned, personal contact remains irreplaceable.",
    meaningHu: 'Ami engem illet, a személyes kapcsolat továbbra is pótolhatatlan marad.',
    chunk: 'As far as I am concerned',
    contextEn: 'As far as I am concerned, face-to-face lessons are far more effective.',
    mnemonicHu: 'Elegáns csere az unalmas „I think” helyett!',
    topicId: 15,
  },
  {
    id: 'tpl_ess_4',
    genreId: 'essay',
    fn: 'Kötőelem',
    term: "Despite these undeniable benefits, several drawbacks must also be taken into account.",
    meaningHu: 'E tagadhatatlan előnyök ellenére több hátrányt is figyelembe kell venni.',
    chunk: 'Despite + főnévi szerkezet / take into account',
    contextEn: 'Despite these undeniable benefits, high prices must also be taken into account.',
    mnemonicHu: '„Despite” után SOHA nem jön „of” (nem „despite of”), hanem rögtön főnév vagy „-ing”!',
    topicId: 16,
  },
  {
    id: 'tpl_ess_5',
    genreId: 'essay',
    fn: 'Zárás',
    term: "To sum up, a balanced approach seems to be the wisest solution in the long run.",
    meaningHu: 'Összefoglalva, hosszú távon a kiegyensúlyozott megközelítés tűnik a legbölcsebb megoldásnak.',
    chunk: 'To sum up / in the long run',
    contextEn: 'To sum up, combining home office with office days seems best in the long run.',
    mnemonicHu: '„In the long run” = hosszú távon (idióma pluszpont a Szókincs kritériumra!).',
    topicId: 16,
  },
  {
    id: 'tpl_com_1',
    genreId: 'formal_comment',
    fn: 'Nyitás',
    term: "I strongly believe that public funds should be spent on prevention rather than cure.",
    meaningHu: 'Határozottan hiszem, hogy a közpénzt inkább megelőzésre, mintsem gyógykezelésre kellene fordítani.',
    chunk: 'rather than',
    contextEn: 'I strongly believe that schools should teach practical skills rather than facts alone.',
    mnemonicHu: 'Online vitahozzászólásnál azonnal mutasd meg az álláspontodat az első sorban!',
    topicId: 11,
  },
  {
    id: 'tpl_com_2',
    genreId: 'formal_comment',
    fn: 'Érvelés',
    term: "It is worth pointing out that not everyone enjoys the same opportunities.",
    meaningHu: 'Érdemes rámutatni, hogy nem mindenkinek adatnak meg ugyanazok a lehetőségek.',
    chunk: 'It is worth + -ing (érdemes valamit megtenni)',
    contextEn: 'It is worth pointing out that rural residents often lack fast public transport.',
    mnemonicHu: '„It is worth pointing out” = „worth” után MINDIG „-ing” alak áll!',
    topicId: 18,
  },
  {
    id: 'tpl_com_3',
    genreId: 'formal_comment',
    fn: 'Ok-okozat',
    term: "Consequently, local authorities ought to invest more in safe cycle paths.",
    meaningHu: 'Következésképpen a helyi hatóságoknak többet kellene befektetniük biztonságos kerékpárutakba.',
    chunk: 'Consequently / ought to / invest in',
    contextEn: 'Consequently, local authorities ought to invest more in renewable energy.',
    mnemonicHu: '„Invest IN” = befektetni valamibe.',
    topicId: 19,
  },
  {
    id: 'tpl_com_4',
    genreId: 'formal_comment',
    fn: 'Zárás',
    term: "Overall, I am convinced that stricter regulations would benefit society as a whole.",
    meaningHu: 'Összességében meg vagyok győződve arról, hogy a szigorúbb szabályozás az egész társadalom javát szolgálná.',
    chunk: 'be convinced that / benefit somebody',
    contextEn: 'Overall, I am convinced that cleaner cities would benefit society as a whole.',
    mnemonicHu: 'Figyelj: „benefit society” (nem kell „for” vagy „to” közvetlenül utána!).',
    topicId: 18,
  },
];

export const B2_WRITING_RUBRIC = [
  {
    key: 'grammar',
    titleHu: '1. Nyelvhelyesség',
    subHu: 'morfológia, mondatszerkezet',
    levels: {
      5: 'A szinten elvárt nyelvtani szerkezeteket változatosan és helyesen használja. A kisebb morfológiai és mondatszerkezeti hibák nem akadályozzák a megértést.',
      4: 'Meghaladja a 3-as szintet, de nem feleltethető meg pontosan az 5-ös minősítéssel.',
      3: 'A szinten elvárt nyelvtani szerkezeteket kellő helyességgel használja. Többször előfordulnak hibák, de csak kis mértékben nehezítik a megértést.',
      2: 'Felülmúlja az 1-es minősítést, de nem éri el a 3-as szintet.',
      1: 'Korlátozottan és gyakran hibásan használja a szerkezeteket; az elfogadhatatlan számú pontatlanság súlyosan akadályozza a megértést.',
      0: 'Értékelhetetlenül kevés, követhetetlen vagy irreleváns.',
    },
  },
  {
    key: 'mechanics',
    titleHu: '2. Írásbeliség',
    subHu: 'szövegtagolás, központozás, helyesírás',
    levels: {
      5: 'A bekezdésekre tagolás jó, a központozás helyes, nincsenek értelemzavaró helyesírási hibák.',
      4: 'Meghaladja a 3-as szintet, de nem éri el teljesen az 5-öst.',
      3: 'A szöveg elrendezése, helyesírása és központozása elég helyes ahhoz, hogy többnyire követhető legyen.',
      2: 'Köztes teljesítmény az 1-es és 3-as szint között.',
      1: 'Nem megfelelően tagolt bekezdésekre; a helyesírás és a központozás helytelen, sok esetben értelemzavaró.',
      0: 'Értékelhetetlen.',
    },
  },
  {
    key: 'vocabulary',
    titleHu: '3. Szókincs',
    subHu: 'terjedelem és mozgósítás',
    levels: {
      5: 'A témához tartozó szókincset hatékonyan és helyesen használja. Ismeretlen témák esetén még előfordulnak körülírások.',
      4: 'Meghaladja a 3-as szintet, de még nem éri el teljesen az 5-öst.',
      3: 'A szókincs terjedelme elegendő a feladat megoldásához. Némi körülírás és szótévesztés előfordul, de nem zavarja a megértést.',
      2: 'Köztes teljesítmény az 1-es és 3-as szint között.',
      1: 'Korlátozott szókincs, témához nem illő szóválasztás és gyakori szóismétlés.',
      0: 'Értékelhetetlen.',
    },
  },
  {
    key: 'style',
    titleHu: '4. Stílus',
    subHu: 'pragmatikai és szociolingvisztikai árnyaltság',
    levels: {
      5: 'A szöveg jól szerkesztett, logikusan felépített. A kötőelemek használata megfelelő, a stílus teljes mértékben megfelel a műfaji követelményeknek.',
      4: 'Köztes teljesítmény a 3-as és 5-ös szint között.',
      3: 'A tartalom elrendezése többnyire megfelelő, a stílus kisebb hiányosságok ellenére nagyrészt megfelel a műfajnak.',
      2: 'Köztes teljesítmény az 1-es és 3-as szint között.',
      1: 'Esetleges felépítés, alig vagy hibásan használ kötőelemeket, a stílus nem műfajhoz illő.',
      0: 'Értékelhetetlen.',
    },
  },
  {
    key: 'communicative',
    titleHu: '5. Kommunikatív hatékonyság',
    subHu: 'a helyzetnek megfelelő feladatmegoldás (0 pont = teljes produktum 0!)',
    levels: {
      5: 'Az összes (mind a 4) irányítási szempontot megfelelő terjedelemben dolgozta ki. Gondolatait, véleményét hatékonyan fejezte ki.',
      4: 'Köztes teljesítmény a 3-as és 5-ös szint között.',
      3: 'Két irányítási szempontot megfelelő terjedelemben dolgozott ki, a többit részlegesen. Előfordul oda nem illő rész, de többnyire kielégítő.',
      2: 'Köztes teljesítmény az 1-es és 3-as szint között.',
      1: 'A feladat befejezetlen, részben félreértett, sok az oda nem illő tartalom.',
      0: 'KRITIKUS ECL SZABÁLY: Amennyiben a kommunikatív hatékonyságra 0 pontot kap, a teljes fogalmazás 0 pontosnak számít!',
    },
  },
];
