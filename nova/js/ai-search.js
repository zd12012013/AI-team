/* =====================================================================
   Поиск знаний для NEXORA AI: факты о сайте + все темы NEXORA.
   Простой BM25 по «основам» слов (обрезка окончаний) — без библиотек.
   Работает и в браузере (window.NovaSearch), и в Node (для тестов).
   ===================================================================== */
"use strict";
(function (root) {
  const STOP = new Set(("и в во на не что как это такое а но или ли же бы то по для от до из за о об про у к ко с со " +
    "я мне меня мой ты тебя твой мы вы он она они его её их там тут где когда какой какая какие каков " +
    "есть был быть будет можно нужно надо очень просто скажи расскажи объясни подскажи пожалуйста привет здравствуйте " +
    "the a an is are what how do does did can could i this that it of to in on for and or please me my you your " +
    "мен сен ол біз сіз және не қалай қандай деген бар жоқ үшін ны ні ға ге қа ке да де та те ды ді ты ті " +
    "nexora нексора nova нова").split(" "));

  /** Основа слова: нижний регистр, ё→е, отрезаем окончание (грубо, но для поиска хватает). */
  function stem(w) {
    w = w.toLowerCase().replace(/ё/g, "е");
    if (/^[a-z]+$/.test(w)) return w.replace(/(ing|es|s|ed)$/, "").slice(0, 7);
    return w.length > 5 ? w.slice(0, 5) : w;      // одинаковая длина основы: «плотность/плотности», «ауыстыру/ауыстырамын»
  }
  function tokens(text) {
    return String(text || "").toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}²³]+/gu, " ").split(" ")
      .filter(w => w.length > 1 && !STOP.has(w)).map(stem);
  }

  /** Индекс: docs = [{id, fields: [[текст, вес], …], data}] */
  function build(docs) {
    const idx = { docs: [], df: new Map(), avg: 0 };
    for (const d of docs) {
      const tf = new Map(); let len = 0;
      for (const [text, w] of d.fields) for (const t of tokens(text)) { tf.set(t, (tf.get(t) || 0) + w); len += w; }
      idx.docs.push({ id: d.id, tf, len, data: d.data, phrases: d.phrases || [] });
      for (const t of tf.keys()) idx.df.set(t, (idx.df.get(t) || 0) + 1);
    }
    idx.avg = idx.docs.reduce((s, d) => s + d.len, 0) / Math.max(1, idx.docs.length);
    return idx;
  }

  /** Поиск: [{score, cover, data}], cover — доля слов запроса, найденных в документе. */
  function search(idx, query, k = 5) {
    const q = [...new Set(tokens(query))];
    if (!q.length) return [];
    const N = idx.docs.length, k1 = 1.4, b = 0.6, low = String(query).toLowerCase().replace(/ё/g, "е");
    const res = [];
    for (const d of idx.docs) {
      let s = 0, hit = 0;
      for (const t of q) {
        const f = d.tf.get(t);
        if (!f) continue;
        hit++;
        const idf = Math.log(1 + (N - idx.df.get(t) + 0.5) / (idx.df.get(t) + 0.5));
        s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / idx.avg));
      }
      for (const p of d.phrases) if (p.length > 3 && low.includes(p)) { s += 3; hit = Math.max(hit, 1); }
      if (s > 0) res.push({ score: s, cover: hit / q.length, data: d.data });
    }
    return res.sort((a, b2) => b2.score - a.score).slice(0, k);
  }

  /** Индексы из базы знаний (data/js/ai-knowledge.js → window.NOVA_AI_KB). */
  function fromKB(kb) {
    const facts = build(kb.facts.map((f, i) => ({
      id: "f" + i, data: f,
      fields: [[f.title, 3], [f.keys, 3], [f.ru, 1], [f.kz, 1]],
      phrases: f.keys.split(",").map(s => s.trim().toLowerCase().replace(/ё/g, "е")).filter(Boolean)
    })));
    const topics = build(kb.topics.map((t, i) => ({
      id: "t" + i, data: t,
      fields: [[t.t, 4], [t.tk, 4], [t.sec, 1], [t.x, 1], [t.xk, 1], [t.f, 2]],
      phrases: [t.t.toLowerCase().replace(/ё/g, "е")]
    })));
    return { facts, topics };
  }

  const api = { stem, tokens, build, search, fromKB };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NovaSearch = api;
})(typeof window !== "undefined" ? window : globalThis);
