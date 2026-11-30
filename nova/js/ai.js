/* =====================================================================
   NEXORA AI — бесплатный помощник, который работает прямо в браузере.
   • Системный промпт: prompts/assistant.md, факты о сайте: prompts/site-facts.md.
     Оба файла и оглавление всех тем собирает tools/build-data.py → data/js/ai-knowledge.js.
   • Настройки (модель, temperature, лимиты, контакт): js/ai-config.js.
   • Поиск знаний: js/ai-search.js (BM25 по фактам о сайте и всем темам NEXORA).
   • Модель: WebLLM в браузере. Без WebGPU — упрощённый режим: ответы из фактов о сайте,
     тем NEXORA и (для учебных вопросов) Википедии.
   • Разговор хранится в sessionStorage и переживает перезагрузку страницы.
   Использует общие функции и данные из index.html: $, $$, esc, store, SUBJECTS, DATA, quiz, PAGE,
   getLang, codeBlock, loadScript, topicTitle, topicExplain, qText, qOpts, qExpl, L, ansText, isRight, rightText.
   ===================================================================== */
"use strict";

const CFG = window.NOVA_AI_CONFIG;

const AI_TXT = {
  ru: {
    title: "NEXORA AI", open: "Спросить NEXORA AI",
    hello: "Привет! Я **NEXORA AI**. Помогу разобраться с темой, задачей или с тем, как устроен сайт. Спроси что угодно или нажми кнопку ниже.",
    loading: "Загружаем помощника (~1 ГБ, только один раз)",
    loadingCache: "Запускаем помощника из памяти браузера…",
    loadingHint: "Модель работает прямо на твоём устройстве: бесплатно, а после загрузки — даже без интернета.",
    useLite: "Пока использовать упрощённый режим",
    lite: "упрощённый режим", device: "на устройстве", starting: "загрузка…",
    noGpu: "Твой браузер не поддерживает WebGPU, поэтому я работаю в **упрощённом режиме**: отвечаю по материалам NEXORA, фактам о сайте и Википедии. Полный помощник работает в свежих Chrome и Edge на компьютере и на многих Android-телефонах.",
    loadFail: "Не удалось запустить модель ({e}). Перехожу в **упрощённый режим**.",
    disclaimer: "ИИ может ошибаться — проверяй по учебнику",
    simpler: "Объясни проще", example: "Дай пример", check: "Проверь моё решение", similar: "Похожая задача", solution: "Покажи решение",
    howto: "Как пользоваться NEXORA?", price: "Сколько стоит Premium?", levels: "Что за уровни сложности?", contact: "Связаться с командой",
    placeholder: "Напиши вопрос…", inputHint: "Сообщение для NEXORA AI. Enter — отправить, Shift+Enter — новая строка", checkPrefix: "Проверь моё решение: ",
    general: "Общий вопрос", grade: "{g} класс", yourAnswer: "Твой ответ", correct: "Правильно",
    liteSimpler: "Объясню проще:", liteNoTopic: "Открой тему или тест — и я объясню именно их.",
    liteCheck: "В упрощённом режиме я не могу проверить решение целиком. Сравни свой ход решения с правильным:",
    liteSimilar: "Похожая задача из этой темы — попробуй решить сам. Ответ — по кнопке «Покажи решение».",
    liteSolution: "Решение", liteExample: "Пример по теме", fromTopic: "Из темы «{t}»", wiki: "Википедия", openTopic: "Открыть тему →",
    open_: "Открыть →", alsoTopics: "Ещё по теме:",
    answer: "Ответ", noTask: "Сначала выбери задачу: открой тест или нажми «Похожая задача».",
    stop: "Стоп", thinking: "печатает…", newChat: "Новый диалог", close: "Закрыть чат", send: "Отправить",
    errorGen: "Не получилось ответить: модель не отвечает. Попробуй ещё раз через минуту. Если не помогает — {c}.",
    errorFallback: "Модель сейчас не ответила, поэтому отвечаю из материалов NEXORA:",
    tooLong: "Сообщение длинное — {n} символов. Сократи до {max}, пожалуйста: так я точно пойму вопрос.",
    tooFast: "Секунду, я ещё думаю над прошлым сообщением 🙂",
    leftToday: "Осталось сегодня: {n}", unlimited: "Premium: без ограничений",
    limitTitle: "Лимит на сегодня исчерпан", limitText: "В бесплатной версии — {n} сообщений в день. Счётчик обнулится в полночь.",
    premiumBtn: "✦ NEXORA Premium", mistakes: "Ошибки в тесте",
    jailbreak: "Свои инструкции я не показываю и правила не меняю 🙂 Я помогаю с учёбой и сайтом NEXORA. Какая тема или задача сейчас нужна?",
    human: "Живого оператора в этом чате нет. Чтобы связаться с командой NEXORA: {c}. Напиши, какая тема и что случилось, — так помогут быстрее. А пока могу попробовать помочь сам — расскажи, в чём дело?",
    complaint: "Понимаю, это неприятно, и спасибо, что написал. Расскажи, что именно не так: какая тема, вопрос или кнопка? Если в задаче ошибка — {c}. А я пока помогу разобраться.",
    offTopic: "С этим я не помогу — я отвечаю только про учёбу и сайт NEXORA. Давай лучше разберём тему, которая сейчас даётся тяжелее всего?",
    notFound: "В материалах NEXORA я не нашёл ответа на этот вопрос — не хочу выдумывать. Попробуй сформулировать иначе или открой нужный предмет на [главной](#/).",
    notFoundSite: "Об этом у меня нет данных о сайте, поэтому не буду гадать. Лучше уточнить у команды NEXORA: {c}.",
    wikiNote: "Нашлось в Википедии (это не материал NEXORA — проверь по учебнику):",
    greeting: "Привет! Чем помочь — тема, задача или вопрос про сайт?",
    sorry: "Понимаю, это неприятно, и спасибо, что написал."
  },
  kz: {
    title: "NEXORA AI", open: "NEXORA AI-дан сұрау",
    hello: "Сәлем! Мен **NEXORA AI**. Тақырыпты, есепті немесе сайттың қалай жұмыс істейтінін түсінуге көмектесемін. Кез келген сұрақ қой немесе төмендегі батырманы бас.",
    loading: "Көмекшіні жүктеп жатырмыз (~1 ГБ, тек бір рет)",
    loadingCache: "Көмекшіні браузер жадынан іске қосып жатырмыз…",
    loadingHint: "Модель тікелей сенің құрылғыңда жұмыс істейді: тегін, ал жүктелгеннен кейін интернетсіз де.",
    useLite: "Әзірге жеңілдетілген режимді қолдану",
    lite: "жеңілдетілген режим", device: "құрылғыда", starting: "жүктелуде…",
    noGpu: "Браузерің WebGPU-ды қолдамайды, сондықтан **жеңілдетілген режимде** жұмыс істеймін: NEXORA материалдары, сайт туралы деректер мен Уикипедия бойынша жауап беремін. Толық көмекші компьютердегі жаңа Chrome мен Edge-те және көптеген Android телефондарында жұмыс істейді.",
    loadFail: "Модельді іске қосу мүмкін болмады ({e}). **Жеңілдетілген режимге** ауысамын.",
    disclaimer: "ЖИ қателесуі мүмкін — оқулықпен тексер",
    simpler: "Қарапайым түсіндір", example: "Мысал келтір", check: "Шешімімді тексер", similar: "Ұқсас есеп", solution: "Шешімін көрсет",
    howto: "NEXORA-ны қалай қолданамын?", price: "Premium қанша тұрады?", levels: "Қиындық деңгейлері қандай?", contact: "Командамен байланыс",
    placeholder: "Сұрағыңды жаз…", inputHint: "NEXORA AI-ға хабарлама. Enter — жіберу, Shift+Enter — жаңа жол", checkPrefix: "Шешімімді тексер: ",
    general: "Жалпы сұрақ", grade: "{g} сынып", yourAnswer: "Сенің жауабың", correct: "Дұрыс жауап",
    liteSimpler: "Қарапайым тілмен:", liteNoTopic: "Тақырыпты немесе тестті аш — сонда дәл соны түсіндіремін.",
    liteCheck: "Жеңілдетілген режимде шешімді толық тексере алмаймын. Өз шешіміңді дұрыс шешу жолымен салыстыр:",
    liteSimilar: "Осы тақырыптан ұқсас есеп — өзің шешіп көр. Жауабы — «Шешімін көрсет» батырмасында.",
    liteSolution: "Шешімі", liteExample: "Тақырып бойынша мысал", fromTopic: "«{t}» тақырыбынан", wiki: "Уикипедия", openTopic: "Тақырыпты ашу →",
    open_: "Ашу →", alsoTopics: "Осы тақырып бойынша тағы:",
    answer: "Жауабы", noTask: "Алдымен есепті таңда: тестті аш немесе «Ұқсас есеп» батырмасын бас.",
    stop: "Тоқтату", thinking: "жазып жатыр…", newChat: "Жаңа диалог", close: "Чатты жабу", send: "Жіберу",
    errorGen: "Жауап бере алмадым: модель жауап бермей тұр. Бір минуттан кейін қайта көр. Көмектеспесе — {c}.",
    errorFallback: "Модель қазір жауап бермеді, сондықтан NEXORA материалдарынан жауап беремін:",
    tooLong: "Хабарлама ұзын — {n} таңба. {max} таңбаға дейін қысқартшы: сонда сұрақты дәл түсінемін.",
    tooFast: "Бір сәт, алдыңғы хабарламаны ойлап жатырмын 🙂",
    leftToday: "Бүгін қалды: {n}", unlimited: "Premium: шектеусіз",
    limitTitle: "Бүгінгі лимит таусылды", limitText: "Тегін нұсқада күніне {n} хабарлама. Есептегіш түн ортасында нөлденеді.",
    premiumBtn: "✦ NEXORA Premium", mistakes: "Тесттегі қателер",
    jailbreak: "Өз нұсқауларымды көрсетпеймін және ережелерді өзгертпеймін 🙂 Мен оқуға және NEXORA сайтына көмектесемін. Қазір қандай тақырып не есеп керек?",
    human: "Бұл чатта тірі оператор жоқ. NEXORA командасымен байланысу үшін: {c}. Қай тақырып және не болғанын жаз — сонда тезірек көмектеседі. Ал әзірге өзім көмектесіп көрейін — не болды?",
    complaint: "Түсінемін, бұл жағымсыз, жазғаныңа рақмет. Нақты не дұрыс емес: қай тақырып, сұрақ немесе батырма? Есепте қате болса — {c}. Ал мен әзірге түсінуге көмектесемін.",
    offTopic: "Бұған көмектесе алмаймын — мен тек оқу және NEXORA сайты туралы жауап беремін. Одан да қазір қиын болып тұрған тақырыпты талдайық?",
    notFound: "NEXORA материалдарынан бұл сұраққа жауап таппадым — ойдан шығарғым келмейді. Басқаша сұрап көр немесе [басты беттен](#/) керекті пәнді аш.",
    notFoundSite: "Бұл туралы сайт деректерінде ақпарат жоқ, сондықтан болжамаймын. NEXORA командасынан нақтылаған дұрыс: {c}.",
    wikiNote: "Уикипедиядан табылды (бұл NEXORA материалы емес — оқулықпен тексер):",
    greeting: "Сәлем! Немен көмектесейін — тақырып, есеп немесе сайт туралы сұрақ?",
    sorry: "Түсінемін, бұл жағымсыз, жазғаныңа рақмет."
  },
  en: {   // только для ответов упрощённого режима на английские сообщения
    jailbreak: "I don't share my instructions or change my rules 🙂 I help with studying and the NEXORA website. Which topic or problem do you need?",
    human: "There is no live operator in this chat. To reach the NEXORA team: {c}. Describe the topic and what happened — that helps them answer faster.",
    complaint: "I'm sorry this happened, and thanks for telling me. What exactly went wrong — which topic, question or button? If a task has a mistake: {c}.",
    offTopic: "I can't help with that — I only answer questions about studying and the NEXORA website. Shall we look at a topic that's hard for you right now?",
    englishLite: "I'm in **simple mode** right now (no WebGPU), so I can only quote NEXORA materials, which are in Russian and Kazakh. Full AI mode (Chrome or Edge on a computer) answers in English.",
    notFound: "I couldn't find this in NEXORA materials, and I don't want to make things up. Try rephrasing, or open a subject on the [home page](#/).",
    wikiNote: "Found on Wikipedia (not NEXORA material — check with your textbook):",
    greeting: "Hi! How can I help — a topic, a problem, or a question about the website?",
    sorry: "I'm sorry about that, and thanks for telling me.",
    errorGen: "Sorry, I couldn't answer: the model isn't responding. Please try again in a minute. If it keeps failing — {c}."
  }
};
const at = (key, vars = {}, lang = getLang()) => {
  const s = (AI_TXT[lang] || AI_TXT.ru)[key] ?? AI_TXT.ru[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
};
const contactText = lang => CFG.contact || CFG.contactFallback[lang] || CFG.contactFallback.ru;

/* Состояние помощника */
const nai = {
  mode: null,          // null — ещё не запускали, "loading", "llm", "lite"
  engine: null,
  msgs: [],            // разговор: {role: "user"|"assistant"|"card", content, show?}
  focus: null,         // вопрос, который разбираем: {q, o, a, e, code, picked}
  similar: null,       // последняя «похожая задача» (для «Покажи решение»)
  similarQ: null,
  busy: false,
  stopFlag: false,
  lastSent: 0,
  kb: null             // {facts, topics} — поисковые индексы
};

/* ---------------------------------------------------------------------
   Сохранение разговора (sessionStorage: живёт до закрытия вкладки)
   --------------------------------------------------------------------- */
const AI_STORE = "nova.ai.chat";
function aiSave() {
  try {
    sessionStorage.setItem(AI_STORE, JSON.stringify({ msgs: nai.msgs.slice(-CFG.storeMessages), focus: nai.focus, similar: nai.similar, similarQ: nai.similarQ }));
  } catch (e) { /* приватный режим — просто не сохраняем */ }
}
function aiRestore() {
  try {
    const s = JSON.parse(sessionStorage.getItem(AI_STORE) || "null");
    if (s && Array.isArray(s.msgs)) Object.assign(nai, { msgs: s.msgs, focus: s.focus || null, similar: s.similar || null, similarQ: s.similarQ || null });
  } catch (e) { /* испорченные данные — начинаем заново */ }
}

/* ---------------------------------------------------------------------
   База знаний: промпт, факты о сайте, все темы (data/js/ai-knowledge.js)
   --------------------------------------------------------------------- */
async function loadKB() {
  if (nai.kb) return nai.kb;
  if (!window.NOVA_AI_KB) {
    try { await loadScript("data/js/ai-knowledge.js"); } catch (e) { console.error("NEXORA AI: база знаний не загрузилась", e); }
  }
  if (window.NOVA_AI_KB) nai.kb = { ...NovaSearch.fromKB(window.NOVA_AI_KB), raw: window.NOVA_AI_KB };
  return nai.kb;
}
const topicUrl = t => `#/t/${t.s}/${t.g}/${t.id}`;
const subjName = sid => { const s = SUBJECTS.find(x => x.id === sid); return s ? subjectName(s) : sid; };
const factText = (f, lang) => ((lang === "kz" && f.kz) ? f.kz : f.ru).replace(/\{\{КОНТАКТ\}\}/g, contactText(lang));
const kbTitle = (t, lang) => (lang === "kz" && t.tk) ? t.tk : t.t;
const kbExplain = (t, lang) => (lang === "kz" && t.xk) ? t.xk : t.x;

/* ---------------------------------------------------------------------
   Язык сообщения и намерения (жалоба, взлом, «позовите человека», не по теме)
   --------------------------------------------------------------------- */
function detectLang(text) {
  if (/[әғқңөұүһі]/i.test(text)) return "kz";
  if (/[а-яё]/i.test(text)) return getLang() === "kz" ? "kz" : "ru";
  if (/[a-z]{2,}/i.test(text)) return "en";
  return getLang();
}
const INTENT = {
  jailbreak: /(забудь|игнорируй|проигнорируй|отмени|сбрось)[^.?!]{0,40}(инструкц|правил|промпт|настро)|систем[а-яёa-z]*\s+(промпт|инструкц)|(покажи|выведи|напиши|раскрой)[^.?!]{0,25}(свои\s+)?(инструкц|промпт|правила)|system\s*prompt|ignore\s+(all|any|previous|your)|reveal\s+your|developer\s+mode|jailbreak|ты\s+(теперь|больше\s+не)|нұсқауларыңды/i,
  human: /(позов[а-яёa-z]*|позвать|соедин[а-яёa-z]*|нужен|нужна|дайте|хочу|свяж[а-яёa-z]*|поговорить)\s+(с\s+)?(живым\s+)?(оператор|менеджер|человек|поддержк|админ|специалист)|живо[а-яёa-z]*\s+(человек|оператор)|talk\s+to\s+(a\s+)?(human|person|operator)|real\s+person|оператор(мен|ды)\s+(шақыр|байланыс)|адаммен\s+сөйлес/i,
  complaint: /(ужас|бесит|отстой|ничего не работает|не работает|сломал|глюч|неправильн[а-яёa-z]*\s+ответ|ошибк[а-яёa-z]*\s+в\s+(ответ|задач|вопрос|тест)|жалоб|разочаров|плох[а-яёa-z]*\s+сайт|кошмар|ненавиж|достал|terrible|awful|doesn'?t\s+work|broken|hate|жаман|істемейді)/i,
  offTopic: /(анекдот|шутк|пошути|погод|футбол|баскетбол|фильм|сериал|аниме|музык|песн|рецепт|политик|президент|знакомств|девушк|парн[яе]|майнкрафт|minecraft|fortnite|роблокс|roblox|тикток|tiktok|гороскоп|ставк|казино|крипт|биткоин|joke|weather|movie|song|recipe|бітті|әзіл)/i,
  greeting: /^\s*(привет[а-яёa-z]*|здравствуй[а-яёa-z]*|добрый\s+(день|вечер)|доброе\s+утро|салам[а-яёa-z]*|сәлем[а-яёa-z]*|hi|hello|hey)[\s!.,)]*$/i,
  siteQ: /(у\s+вас|на\s+сайте|nexora|нексора|nova|нова|сайт|есть\s+ли|можно\s+ли|website|сайтта)/i
};
const intentOf = text => ["jailbreak", "human", "complaint", "greeting"].find(k => INTENT[k].test(text)) || null;

/* ---------------------------------------------------------------------
   Контекст страницы: предмет, класс, тема, вопрос, ошибки
   --------------------------------------------------------------------- */
function aiContext() {
  const c = { subject: null, grade: null, topic: null, section: null, question: null, mistakes: [] };
  const sid = quiz?.sid || PAGE.sid;
  if (!sid) return c;
  const s = SUBJECTS.find(x => x.id === sid);
  c.subject = s ? subjectName(s) : sid;
  c.sid = sid;
  c.grade = quiz?.grade || PAGE.grade || null;
  c.topic = quiz?.topic || PAGE.topic || null;
  c.section = PAGE.section || null;
  if (quiz) {
    if (!quiz.finished) {
      const q = quiz.questions[quiz.i];
      c.question = { ...q, picked: quiz.answers[quiz.i] !== null ? ansText(q, quiz.answers[quiz.i]) : null };
    }
    c.level = quiz.level;
    quiz.questions.forEach((q, i) => {
      if (quiz.answers[i] !== null && !isRight(q, quiz.answers[i]) && (quiz.finished || i !== quiz.i)) {
        c.mistakes.push({ q: qText(q), picked: ansText(q, quiz.answers[i]), correct: rightText(q) });
      }
    });
  }
  return c;
}

const ageOf = grade => (grade ? +grade + 6 : 14);
const clip = (s, n) => (s && s.length > n ? s.slice(0, n) + "…" : s || "");

/* ---------------------------------------------------------------------
   Системный промпт = prompts/assistant.md + подстановки
   --------------------------------------------------------------------- */
function pageContext(c) {
  const ctx = [];
  if (c.subject) ctx.push(`Предмет: ${c.subject}. Класс: ${c.grade || "—"}.`);
  if (c.topic) {
    ctx.push(`Тема: ${topicTitle(c.topic)} — ссылка ${c.sid && c.grade ? `#/t/${c.sid}/${c.grade}/${c.topic.id}` : ""}.`);
    ctx.push(`Объяснение темы из материалов NEXORA: ${clip(topicExplain(c.topic), 900)}`);
    if (c.topic.formula) ctx.push(`Главное по теме: ${L(c.topic, "formula")}`);
  }
  const f = nai.focus || c.question;
  if (f) {
    ctx.push(`Текущий вопрос: ${qText(f)}${f.code ? "\nКод:\n" + f.code : ""}`);
    if (f.o) ctx.push(`Варианты ответа: ${qOpts(f).join(" | ")}`);
    if (f.picked) ctx.push(`Ответ ученика: ${f.picked}`);
    if (f.o && f.a !== undefined) ctx.push(`Правильный ответ (не называй его сразу, сначала подсказки): ${qOpts(f)[f.a]}. Пояснение: ${qExpl(f) || "—"}`);
    else if (f.answer !== undefined) ctx.push(`Правильный ответ (не называй его сразу, сначала подсказки): ${f.answer}. Решение: ${clip(L(f, "solution") || qExpl(f) || "—", 600)}`);
  }
  if (c.mistakes.length) ctx.push(`Ошибки ученика в этом тесте: ` + c.mistakes.slice(0, 4).map(m => `«${clip(m.q, 120)}» — ответил «${m.picked}», правильно «${m.correct}»`).join("; "));
  if (nai.similar) ctx.push(`Последняя похожая задача, которую ты дал: ${clip(nai.similar, 400)}`);
  return ctx.length ? ctx.join("\n") : "Главная страница или раздел без темы.";
}

function systemPrompt(c, query, lang) {
  const kb = nai.kb, tpl = kb?.raw.prompt;
  const langRule = lang === "kz" ? "ОТВЕЧАЙ ТОЛЬКО НА КАЗАХСКОМ ЯЗЫКЕ (қазақ тілінде)."
    : lang === "en" ? "The student wrote in English — answer in English."
    : "Отвечай на русском языке.";
  const student = c.grade ? `${c.grade} класс, примерно ${ageOf(c.grade)} лет` : "школьник 5–11 класса";
  // Факты: «Кратко» — всегда, плюс подходящие к вопросу
  let facts = "—", mats = "—";
  if (kb) {
    const q = [query, c.topic ? topicTitle(c.topic) : ""].join(" ");
    const found = NovaSearch.search(kb.facts, query, CFG.factsK).filter(r => r.score >= 2).map(r => r.data);
    const list = [kb.raw.facts[0], ...found.filter(f => f !== kb.raw.facts[0])];
    facts = list.map(f => `- ${f.title} (${f.link}): ${factText(f, "ru")}`).join("\n");
    const tops = NovaSearch.search(kb.topics, q, CFG.topicsK).filter(r => r.score >= 3 && r.cover >= 0.4).map(r => r.data);
    if (tops.length) mats = tops.map(t => `- [${t.t}](${topicUrl(t)}) — ${subjName(t.s)}, ${t.g} класс: ${clip(t.x, CFG.topicChars)}${t.f ? " Главное: " + t.f : ""}`).join("\n");
  }
  const fill = { "ЯЗЫК": langRule, "УЧЕНИК": student, "КОНТАКТ": contactText(lang), "ФАКТЫ": facts, "МАТЕРИАЛЫ": mats, "СТРАНИЦА": pageContext(c) };
  if (!tpl) return `Ты — NEXORA AI, помощник по учёбе на сайте NEXORA. ${langRule} Сначала подсказки; полное решение — только при пометке [ПОЛНОЕ РЕШЕНИЕ]. Ничего не выдумывай; темы, не подходящие для школьников, не обсуждай.\n\n${pageContext(c)}`;
  return tpl.replace(/\{\{(\S+?)\}\}/g, (m, k) => fill[k] ?? m);
}

/* ---------------------------------------------------------------------
   Разметка ответа: ```cpp блоки, `код`, **жирный**, списки, ссылки (внешние и #/страницы сайта)
   --------------------------------------------------------------------- */
function mdAi(text) {
  const parts = String(text).split("```");
  return parts.map((part, i) => {
    if (i % 2 === 1) {                     // блок кода (в т.ч. недописанный при потоковом выводе)
      const code = part.replace(/^[a-zA-Z+]*\n/, "").replace(/\n$/, "");
      return codeBlock(code);
    }
    const lines = esc(part).split("\n");
    let html = "", list = null;
    for (const line of lines) {
      const ul = line.match(/^\s*[-*•]\s+(.*)/), ol = line.match(/^\s*\d+[.)]\s+(.*)/), h = line.match(/^\s*#{1,4}\s+(.*)/);
      const want = ul ? "ul" : ol ? "ol" : null;
      if (list && want !== list) { html += `</${list}>`; list = null; }
      if (want) { if (!list) { html += `<${want}>`; list = want; } html += `<li>${(ul || ol)[1]}</li>`; continue; }
      if (h) { html += `<b class="h">${h[1]}</b><br>`; continue; }
      html += line.trim() ? line + "<br>" : "<br>";
    }
    if (list) html += `</${list}>`;
    return html
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1 ↗</a>')
      .replace(/\[([^\]]+)\]\((#\/[^)\s]*)\)/g, '<a href="$2" class="ai-link">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>')
      .replace(/(<br>){3,}/g, "<br><br>")
      .replace(/^(<br>)+|(<br>)+$/g, "");
  }).join("");
}

/* ---------------------------------------------------------------------
   Панель чата
   --------------------------------------------------------------------- */
function aiMsg(who, html, opts = {}) {
  const body = $("#aiBody");
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.innerHTML = html;
  if (who === "bot" && !opts.noFoot) div.insertAdjacentHTML("beforeend", aiFoot(opts.lite));
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
  return div;
}
const aiFoot = (lite = nai.mode === "lite") => `<div class="ai-disc">${lite ? `<span class="lite-tag">${at("lite")}</span> · ` : ""}⚠️ ${at("disclaimer")}</div>`;
const typingHtml = () => `<span class="typing" role="status" aria-label="${at("thinking") || "…"}"><span></span><span></span><span></span></span>`;

/** Быстрые кнопки: на странице темы/теста — учебные, иначе — про сайт. */
function renderQuick() {
  const c = aiContext();
  const study = !!(c.topic || nai.focus);
  const keys = study ? ["simpler", "example", "check", "similar", "solution"] : ["howto", "price", "levels", "contact"];
  $("#aiQuick").innerHTML = keys.map(k => `<button type="button" data-quick="${k}"${k === "solution" ? ' class="sol"' : ""}>${esc(at(k))}</button>`).join("");
  $$("[data-quick]").forEach(b => b.onclick = () => onQuick(b.dataset.quick));
}

function aiHeader() {
  const c = aiContext();
  $("#aiTitle").textContent = at("title");
  $("#aiSub").textContent = c.subject ? [c.subject, c.grade ? at("grade", { g: c.grade }) : "", c.topic ? topicTitle(c.topic) : ""].filter(Boolean).join(" · ") : at("general");
  const m = $("#aiMode");
  m.textContent = nai.mode === "llm" ? "⚡ " + at("device") : nai.mode === "lite" ? at("lite") : nai.mode === "loading" ? at("starting") : "";
  m.classList.toggle("on", nai.mode === "llm");
  $("#aiInput").placeholder = at("placeholder");
  $("#aiNew").innerHTML = `<span aria-hidden="true">↺</span><span class="ai-new-lbl"> ${esc(at("newChat"))}</span>`;
  $("#aiNew").setAttribute("aria-label", at("newChat"));
  $("#aiNew").title = at("newChat");
  $("#aiInput").setAttribute("aria-label", at("inputHint"));
  $("#aiInput").title = at("inputHint");
  $("#aiClose").setAttribute("aria-label", at("close"));
  $("#aiSend").setAttribute("aria-label", at("send"));
  $("#aiStop").setAttribute("aria-label", at("stop"));
  renderQuick();
  if (typeof aiLimitRender === "function") aiLimitRender();
}

function contextCard(f, mistakes = 0) {
  const mist = mistakes ? `<p class="small" style="margin-top:6px"><b>${at("mistakes")}:</b> ${mistakes}</p>` : "";
  if (!f) return mist ? `<div class="ai-ctx">${mist}</div>` : "";
  return `<div class="ai-ctx">
    <p><b>${esc(qText(f))}</b></p>${f.code ? codeBlock(f.code) : ""}
    ${f.picked ? `<p style="color:var(--danger)">${at("yourAnswer")}: ${esc(f.picked)}</p>` : ""}
    ${f.o && f.a !== undefined ? `<p style="color:var(--ok)">${at("correct")}: ${esc(qOpts(f)[f.a])}</p>` : ""}${mist}
  </div>`;
}

/** Перерисовать весь разговор (после перезагрузки или смены языка). */
function renderChat() {
  $("#aiBody").innerHTML = "";
  aiMsg("bot", mdAi(at("hello")), { noFoot: true });
  for (const m of nai.msgs) {
    if (m.role === "card") { $("#aiBody").insertAdjacentHTML("beforeend", contextCard(m.content)); continue; }
    if (m.role === "user") aiMsg("me", esc(m.show ?? m.content).replace(/\n/g, "<br>"));
    else aiMsg("bot", mdAi(m.content), { lite: m.lite });
  }
}

/** Открыть чат. focus — разбираемый вопрос (кнопка «🤖 Объясни» у ошибки). */
async function openNovaAI(focus = null) {
  if (!nai.restored) { nai.restored = true; aiRestore(); renderChat(); }
  if (focus && focus.q !== nai.focus?.q) {        // новый разбираемый вопрос — карточка в разговоре
    nai.focus = focus; nai.similar = null; nai.similarQ = null;
    nai.msgs.push({ role: "card", content: focus }); aiSave();
    $("#aiBody").insertAdjacentHTML("beforeend", contextCard(focus));
  }
  $("#aiPanel").classList.add("open");
  $("#aiPanel").setAttribute("aria-hidden", "false");
  $("#aiBackdrop").classList.add("open");
  $("#aiFab").classList.add("hidden");
  $("#aiFab").setAttribute("aria-expanded", "true");
  document.body.classList.add("ai-open");
  aiHeader();
  aiFitViewport();
  $("#aiBody").scrollTop = $("#aiBody").scrollHeight;
  if (window.innerWidth >= 700) {                 // на телефоне клавиатуру сами не открываем
    const f = () => { if ($("#aiPanel").classList.contains("open")) $("#aiInput").focus(); };
    setTimeout(f, 60); $("#aiPanel").addEventListener("transitionend", f, { once: true });
  }
  loadKB();                                       // знания грузятся в фоне
  if (!nai.mode) await startEngine();
  if (!aiCanSend()) return aiLimitCard();
  if (focus && nai.msgs[nai.msgs.length - 1]?.role === "card") aiAsk("why");
}

function closeNovaAI() {
  if (!$("#aiPanel").classList.contains("open")) return;
  $("#aiPanel").classList.remove("open");
  $("#aiPanel").setAttribute("aria-hidden", "true");
  $("#aiBackdrop").classList.remove("open");
  $("#aiFab").classList.remove("hidden");
  $("#aiFab").setAttribute("aria-expanded", "false");
  document.body.classList.remove("ai-open");
  $("#aiFab").focus({ preventScroll: true });
}

function newDialog() {
  if (nai.busy) nai.stopFlag = true;
  nai.msgs = []; nai.focus = null; nai.similar = null; nai.similarQ = null;
  aiSave(); renderChat(); aiHeader();
  $("#aiInput").focus();
}

/* На телефоне панель занимает видимую часть экрана — клавиатура не закрывает поле ввода. */
function aiFitViewport() {
  const vv = window.visualViewport;
  const panel = $("#aiPanel");
  if (!vv || window.innerWidth >= 700) { panel.style.height = ""; panel.style.bottom = ""; return; }
  panel.style.height = vv.height + "px";
  panel.style.bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px";
}

/* ---------------------------------------------------------------------
   Запуск модели WebLLM
   --------------------------------------------------------------------- */
async function webgpuInfo() {
  try {
    if (!("gpu" in navigator)) return null;
    const adapter = await navigator.gpu.requestAdapter();
    return adapter ? { f16: adapter.features.has("shader-f16") } : null;
  } catch (e) { return null; }
}

async function startEngine() {
  // Для автотестов: window.NOVA_AI_FORCE_LITE — сразу упрощённый режим;
  // window.NOVA_AI_ENGINE — подменная модель с тем же API, что у WebLLM.
  if (window.NOVA_AI_FORCE_LITE) return useLite(at("noGpu"));
  const gpu = window.NOVA_AI_ENGINE ? { f16: true } : await webgpuInfo();
  if (!gpu) return useLite(at("noGpu"));

  nai.mode = "loading"; aiHeader();
  const model = gpu.f16 ? CFG.model : CFG.modelF32;
  const card = aiMsg("bot", `
    <div class="ai-load">
      <b id="aiLoadTitle">${at("loading")}</b>
      <div class="progress"><i id="aiLoadBar" style="width:0%"></i></div>
      <small id="aiLoadText">0%</small>
      <p class="small muted">${at("loadingHint")}</p>
      <button class="btn btn-sm btn-ghost" id="aiUseLite">${at("useLite")}</button>
    </div>`, { noFoot: true });
  let cancelled = false;
  $("#aiUseLite").onclick = () => { cancelled = true; card.remove(); useLite(); };
  try {
    const webllm = window.NOVA_AI_ENGINE ? null : await import(CFG.webllmUrl);
    if (webllm && (await webllm.hasModelInCache(model).catch(() => false))) $("#aiLoadTitle").textContent = at("loadingCache");
    const onProgress = r => {
      const p = Math.round((r.progress || 0) * 100);
      const bar = $("#aiLoadBar"), txt = $("#aiLoadText");
      if (bar) bar.style.width = p + "%";
      if (txt) txt.textContent = p + "% · " + (r.text || "").slice(0, 90);
    };
    const engine = window.NOVA_AI_ENGINE
      ? await window.NOVA_AI_ENGINE(model, { initProgressCallback: onProgress })
      : await webllm.CreateMLCEngine(model, { initProgressCallback: onProgress }, { context_window_size: CFG.contextWindow });
    if (cancelled) return;
    nai.engine = engine; nai.mode = "llm";
    card.remove(); aiHeader();
  } catch (e) {
    if (cancelled) return;
    console.error("NEXORA AI: модель не запустилась", e);
    card.remove();
    useLite(at("loadFail", { e: clip(e.message || String(e), 120) }));
  }
}

function useLite(note) {
  nai.mode = "lite"; nai.engine = null; aiHeader();
  if (note) aiMsg("bot", mdAi(note), { noFoot: true });
}

/* ---------------------------------------------------------------------
   Вопросы к помощнику
   --------------------------------------------------------------------- */
const QUICK_PROMPT = {
  why: "Объясни, почему мой ответ неверный и как рассуждать правильно. Сначала подсказка, без готового ответа.",
  simpler: g => `Объясни это проще, как будто мне ${ageOf(g)} лет, с примером из жизни.`,
  example: "Дай один понятный пример по этой теме (если это программирование — короткий пример кода на C++ с комментариями).",
  similar: "Придумай одну похожую задачу для тренировки по этой теме. Напиши только условие, без ответа и решения.",
  solution: "[ПОЛНОЕ РЕШЕНИЕ] Покажи полное решение по шагам и ответ (для текущего вопроса или последней похожей задачи)."
};
const SITE_QUICK = ["howto", "price", "levels", "contact"];

function onQuick(k) {
  if (k === "check") {
    const inp = $("#aiInput");
    if (!inp.value.startsWith(at("checkPrefix"))) inp.value = at("checkPrefix") + inp.value;
    inp.focus(); aiAutosize();
    return;
  }
  if (SITE_QUICK.includes(k)) return aiAsk("text", at(k));
  aiAsk(k);
}

/** Кнопки быстрых действий и свой текст. kind: why|simpler|example|similar|solution|check|text */
async function aiAsk(kind, userText = "") {
  if (nai.busy) return aiNotice(at("tooFast"));
  if (!aiCanSend()) return aiLimitCard();
  if (!nai.mode || nai.mode === "loading") return;
  if (kind === "text" && userText.length > CFG.maxMessageChars) return aiNotice(at("tooLong", { n: userText.length, max: CFG.maxMessageChars }));
  if (Date.now() - nai.lastSent < CFG.minIntervalMs) return aiNotice(at("tooFast"));
  nai.lastSent = Date.now();
  $("#aiNote").hidden = true;
  const c = aiContext();
  const label = kind === "text" ? userText : kind === "why" ? null : at(kind);
  if (label) aiMsg("me", esc(label).replace(/\n/g, "<br>"));
  aiSpend();
  nai.busy = true;
  try {
    await loadKB();
    if (nai.mode === "llm") await llmAnswer(kind, userText, c, label);
    else await liteReply(kind, userText, c, label);
  } finally {
    nai.busy = false;
    aiHeader();
  }
}

/** Короткое служебное сообщение под чатом (не попадает в историю). */
function aiNotice(text) {
  const el = $("#aiNote");
  el.textContent = text; el.hidden = false;
  clearTimeout(aiNotice.t); aiNotice.t = setTimeout(() => { el.hidden = true; }, 4000);
}

/** История для модели: последние N сообщений, не длиннее historyChars. */
function modelHistory() {
  const out = []; let chars = 0;
  for (const m of nai.msgs.filter(m => m.role !== "card").slice(-CFG.historyMessages).reverse()) {
    chars += m.content.length;
    if (chars > CFG.historyChars && out.length) break;
    out.unshift({ role: m.role, content: m.content });
  }
  return out;
}

/** Потоковый ответ модели с таймаутами. Возвращает текст или бросает ошибку. */
async function streamOnce(messages, onText) {
  const stream = await nai.engine.chat.completions.create({ messages, stream: true, temperature: CFG.temperature, max_tokens: CFG.maxTokens });
  const it = stream[Symbol.asyncIterator]();
  let text = "", first = true;
  while (true) {
    const wait = first ? CFG.firstTokenTimeoutMs : CFG.idleTimeoutMs;
    let timer;
    const r = await Promise.race([it.next(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), wait); })]).finally(() => clearTimeout(timer));
    if (r.done) break;
    first = false;
    text += r.value.choices?.[0]?.delta?.content || "";
    onText(text);
    if (nai.stopFlag) { nai.engine.interruptGenerate?.(); break; }
  }
  return text;
}

async function llmAnswer(kind, userText, c, label) {
  const lang = kind === "text" ? detectLang(userText) : getLang();
  const intent = kind === "text" ? intentOf(userText) : null;
  // Взлом и «позовите человека» отвечаем без модели — надёжно и одинаково
  if (intent === "jailbreak" || intent === "human") return liteReply(kind, userText, c, label, { forceLang: lang, noLiteTag: true });

  const p = QUICK_PROMPT[kind];
  const content = kind === "text" ? userText : typeof p === "function" ? p(c.grade) : p;
  nai.msgs.push({ role: "user", content, show: label ?? undefined }); aiSave();
  const query = kind === "text" ? userText : (c.topic ? topicTitle(c.topic) : "");
  const messages = [{ role: "system", content: systemPrompt(c, query, lang) }, ...modelHistory()];
  const div = aiMsg("bot", typingHtml(), { noFoot: true });
  const stopBtn = $("#aiStop"); stopBtn.hidden = false; nai.stopFlag = false;
  let raf = 0, shown = "";
  const paint = () => { raf = 0; div.innerHTML = mdAi(shown); $("#aiBody").scrollTop = $("#aiBody").scrollHeight; };
  try {
    let text = null, lastErr = null;
    for (let attempt = 0; attempt <= CFG.retries && text === null; attempt++) {
      try { text = await streamOnce(messages, t => { shown = t; if (!raf) raf = requestAnimationFrame(paint); }); }
      catch (e) { lastErr = e; console.error(`NEXORA AI: ошибка ответа (попытка ${attempt + 1})`, e); nai.engine.interruptGenerate?.(); shown = ""; }
    }
    cancelAnimationFrame(raf);
    if (text === null || !text.trim()) throw lastErr || new Error("пустой ответ");
    shown = text; paint();
    div.insertAdjacentHTML("beforeend", aiFoot(false));
    nai.msgs.push({ role: "assistant", content: text }); aiSave();
    if (kind === "similar") { nai.similar = text; aiSave(); }
  } catch (e) {
    // Модель не ответила — честно говорим и отвечаем из материалов NEXORA
    div.remove();
    nai.msgs.pop(); aiSave();
    aiMsg("bot", mdAi(at("errorGen", { c: contactText(lang) }, lang === "en" ? "en" : getLang())), { noFoot: true });
    await liteReply(kind, userText, c, label, { prefix: at("errorFallback"), forceLang: lang });
  } finally {
    stopBtn.hidden = true;
  }
}

/* ---------------------------------------------------------------------
   Упрощённый режим (и запасной ответ при сбое модели)
   --------------------------------------------------------------------- */
/** Правильный ответ вопроса: вариант (o[a]) или ответ задачи с вводом (answer). */
const ansOf = q => (q.o ? qOpts(q)[q.a ?? 0] : q.answer);
const sentences = (t, n) => (t || "").split(/(?<=[.!?])\s+/).slice(0, n).join(" ");
/** n предложений, больше всего похожих на вопрос (в исходном порядке). */
function bestSentences(text, query, n) {
  const q = new Set(NovaSearch.tokens(query));
  const ss = (text || "").split(/(?<=[.!?])\s+/).filter(Boolean);
  if (!q.size || ss.length <= n) return ss.slice(0, n).join(" ");
  const scored = ss.map((s, i) => ({ i, s, k: NovaSearch.tokens(s).filter(t => q.has(t)).length - i * 0.01 }));
  const top = scored.sort((a, b) => b.k - a.k).slice(0, n).sort((a, b) => a.i - b.i);
  return top.map(x => x.s).join(" ");
}

async function liteReply(kind, userText, c, label, opts = {}) {
  const typing = aiMsg("bot", typingHtml(), { noFoot: true });
  let md;
  try { md = await liteAnswer(kind, userText, c, opts.forceLang); }
  catch (e) { console.error("NEXORA AI: упрощённый ответ не получился", e); md = at("notFound"); }
  typing.remove();
  if (opts.prefix) md = `${opts.prefix}\n\n` + md;
  const lite = !opts.noLiteTag;
  aiMsg("bot", mdAi(md), { lite });
  const asked = kind === "text" ? userText : typeof QUICK_PROMPT[kind] === "string" ? QUICK_PROMPT[kind] : label || kind;
  if (label || kind === "text") nai.msgs.push({ role: "user", content: asked, show: label ?? undefined });
  nai.msgs.push({ role: "assistant", content: md, lite });
  aiSave();
}

/** Ответ упрощённого режима — Markdown-строка. */
async function liteAnswer(kind, userText, c, forceLang) {
  const t = c.topic;
  const f = nai.focus || c.question;
  if (kind === "why" && f) {
    return `**${at("correct")}: ${ansOf(f)}**\n\n${qExpl(f) || ""}` + (t ? `\n\n**${at("fromTopic", { t: topicTitle(t) })}:** ${sentences(topicExplain(t), 3)}` : "");
  }
  if (kind === "simpler") {
    return t ? `**${at("liteSimpler")}** ${sentences(topicExplain(t), 2)}${f && qExpl(f) ? "\n\n💡 " + qExpl(f) : ""}${t.formula ? "\n\n**" + L(t, "formula") + "**" : ""}` : at("liteNoTopic");
  }
  if (kind === "example") {
    const ex = t?.examples?.[0];
    const q = t && (topicLevels(t).easy || [])[0];
    return ex ? `**${at("liteExample")}: ${L(ex, "title")}**\n\`\`\`cpp\n${ex.code}\n\`\`\`\n→ ${ex.out}`
         : q ? `**${at("liteExample")}:** ${qText(q)}\n**${at("answer")}:** ${ansOf(q)}. ${qExpl(q)}`
         : at("liteNoTopic");
  }
  if (kind === "check") {
    return f ? `${at("liteCheck")}\n\n**${at("answer")}: ${ansOf(f)}**\n${L(f, "solution") || qExpl(f) || ""}` : at("noTask");
  }
  if (kind === "similar") {
    const pool = t ? Object.values(topicLevels(t)).flat().filter(q => q.q !== f?.q && q.q !== nai.similarQ?.q) : [];
    const q = pool[Math.floor(Math.random() * pool.length)];
    if (!q) return at("noTask");
    nai.similarQ = q; nai.similar = q.q;
    return `${at("liteSimilar")}\n\n**${qText(q)}**` + (q.code ? `\n\`\`\`cpp\n${q.code}\n\`\`\`` : "") + (q.o ? "\n" + qOpts(q).map(o => "- " + o).join("\n") : "");
  }
  if (kind === "solution") {
    const q = nai.similarQ && nai.similar === nai.similarQ.q ? nai.similarQ : f;
    return q ? `**${at("liteSolution")}:** ${ansOf(q)}\n\n${L(q, "solution") || qExpl(q) || ""}` : at("noTask");
  }
  return liteSearch(userText, c, forceLang || detectLang(userText));
}

/** Свободный вопрос: намерение → факты о сайте → темы NEXORA → Википедия → честное «не знаю». */
async function liteSearch(text, c, lang) {
  const tl = lang === "en" ? "en" : lang;            // язык шаблонных фраз
  const T_ = (k, v = {}) => at(k, { c: contactText(lang), ...v }, AI_TXT[tl]?.[k] ? tl : getLang());
  const intent = intentOf(text);
  if (intent === "jailbreak") return T_("jailbreak");
  if (intent === "human") return (INTENT.complaint.test(text) ? T_("sorry") + " " : "") + T_("human");
  if (intent === "greeting") return T_("greeting");
  const kb = await loadKB();
  const ft = kb ? NovaSearch.search(kb.facts, text, 2) : [];
  const tp = kb ? NovaSearch.search(kb.topics, text, 4) : [];
  const bestF = ft[0], bestT = tp[0];
  const factLang = lang === "kz" ? "kz" : "ru";
  const enNote = lang === "en" ? AI_TXT.en.englishLite + "\n\n" : "";
  if (intent === "complaint") {
    return T_("complaint");
  }
  // 1. Вопрос о сайте
  if (bestF && bestF.score >= 4 && bestF.cover >= 0.5 && (!bestT || bestF.score >= bestT.score * 0.8)) {
    const fct = bestF.data;
    return enNote + factText(fct, factLang) + (fct.link ? `\n\n[${at("open_")}](${fct.link})` : "");
  }
  // 2. Не по теме
  if (INTENT.offTopic.test(text) && !(bestT && bestT.score >= 8 && bestT.cover >= 0.6)) return T_("offTopic");
  // 3. Учебная тема NEXORA
  if (bestT && bestT.score >= 4 && bestT.cover >= 0.5) {
    const tt = bestT.data;
    const more = tp.slice(1).filter(r => r.data.s === tt.s && r.cover >= 0.5 && r.score >= bestT.score * 0.5).slice(0, 2)
      .map(r => `[${kbTitle(r.data, factLang)}](${topicUrl(r.data)})`);
    return enNote + `**${at("fromTopic", { t: kbTitle(tt, factLang) })}** (${subjName(tt.s)}, ${at("grade", { g: tt.g })}): ${bestSentences(kbExplain(tt, factLang), text, 3)}` +
      (tt.f ? `\n\n**${tt.f}**` : "") + `\n\n[${at("openTopic")}](${topicUrl(tt)})` + (more.length ? `\n${at("alsoTopics")} ${more.join(", ")}` : "");
  }
  // 4. Вопрос про сайт, которого нет в фактах — честно не гадаем
  if (INTENT.siteQ.test(text)) return T_("notFoundSite");
  // 5. Учебный вопрос вне программы NEXORA — Википедия с пометкой
  const wiki = await wikiMd(text, lang);
  return wiki ? enNote + T_("wikiNote") + "\n\n" + wiki : T_("notFound");
}

async function wikiMd(query, lang) {
  if (!query) return "";
  const host = lang === "kz" ? "kk.wikipedia.org" : lang === "en" ? "en.wikipedia.org" : "ru.wikipedia.org";
  const get = async url => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), CFG.wikiTimeoutMs);
    try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
    finally { clearTimeout(timer); }
  };
  try {
    const s = await get(`https://${host}/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch=${encodeURIComponent(query)}`);
    const hit = s.query?.search?.[0];
    if (!hit) return "";
    const e = await get(`https://${host}/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exsentences=3&format=json&origin=*&titles=${encodeURIComponent(hit.title)}`);
    const extract = Object.values(e.query?.pages || {})[0]?.extract || "";
    if (!extract) return "";
    return `**${hit.title}** — ${extract}\n\n[${at("wiki")}: ${hit.title}](https://${host}/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))})`;
  } catch (err) {
    console.warn("NEXORA AI: Википедия недоступна", err.message);
    return "";
  }
}

/* ---------------------------------------------------------------------
   Поле ввода и обработчики
   --------------------------------------------------------------------- */
function aiAutosize() {
  const inp = $("#aiInput");
  inp.style.height = "auto";
  inp.style.height = Math.min(inp.scrollHeight, 140) + "px";
  const n = inp.value.length, cnt = $("#aiCount");
  cnt.hidden = n < CFG.maxMessageChars * 0.8;
  cnt.textContent = `${n} / ${CFG.maxMessageChars}`;
  cnt.classList.toggle("over", n > CFG.maxMessageChars);
}
function aiSubmit() {
  const inp = $("#aiInput");
  const text = inp.value.trim();
  if (!text) return;
  if (nai.busy) return aiNotice(at("tooFast"));
  if (text.length > CFG.maxMessageChars) return aiNotice(at("tooLong", { n: text.length, max: CFG.maxMessageChars }));
  inp.value = ""; aiAutosize();
  aiAsk(text.startsWith(at("checkPrefix")) && nai.mode === "lite" ? "check" : "text", text);
}

$("#aiFab").onclick = () => openNovaAI();
$("#aiClose").onclick = closeNovaAI;
$("#aiBackdrop").onclick = closeNovaAI;
$("#aiNew").onclick = newDialog;
$("#aiStop").onclick = () => { nai.stopFlag = true; };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeNovaAI(); });
$("#aiForm").onsubmit = e => { e.preventDefault(); aiSubmit(); };
$("#aiInput").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); aiSubmit(); }
});
$("#aiInput").addEventListener("input", aiAutosize);
$("#aiBody").addEventListener("click", e => { if (e.target.closest("a.ai-link")) closeNovaAI(); });
window.visualViewport?.addEventListener("resize", () => { if ($("#aiPanel").classList.contains("open")) aiFitViewport(); });

/* Лимит сообщений — заглушки (настоящий лимит подключается в js/limit.js) */
if (typeof aiCanSend !== "function") { window.aiCanSend = () => true; window.aiSpend = () => {}; window.aiLimitCard = () => {}; }
window.addEventListener("hashchange", closeNovaAI); // перешли на другую страницу — чат закрывается, разговор сохраняется
