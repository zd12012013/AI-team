/* Уровни 3–4 с числовым ответом (tol): node tests/levels34.js
   • для каждой усиленной темы: ≥5 задач уровня 3 и ≥5 уровня 4, у всех подсказки, решение и перевод;
   • в браузере на нескольких темах: ответ с отклонением +1% засчитан, +6% — нет;
     подсказка и решение открываются; в режиме ҚАЗ условие на казахском. */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const BASE = "file://" + path.resolve(__dirname, "..", "index.html");
const DATA = path.resolve(__dirname, "..", "data");
let fails = 0;
const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };

const strong = [];   // [sid, grade, topic]
for (const f of fs.readdirSync(DATA).filter(f => f.endsWith(".json") && f !== "index.json")) {
  const d = JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
  for (const [g, c] of Object.entries(d.classes)) for (const s of c.sections) for (const t of s.topics) {
    const l3 = t.levels.hard, l4 = t.levels.olympiad;
    if (!l3.some(q => q.tol !== undefined)) continue;
    strong.push([d.id, g, t]);
    const all = [...l3, ...l4];
    ok(l3.length >= 5 && l4.length >= 5 && all.every(q => q.tol !== undefined || q.samples),
      `${d.id}/${t.id}: уровень 3 — ${l3.length}, уровень 4 — ${l4.length}, все с вводом ответа`);
    ok(all.every(q => q.hints?.length && q.solution && q.kz?.q && q.kz?.solution && q.kz?.hints?.length),
      `${d.id}/${t.id}: подсказки, решение и казахский перевод у всех задач`);
  }
}
ok(strong.length > 0, `найдено усиленных тем: ${strong.length}`);

// ответ с отклонением: каждое число умножаем на k
const shift = (ans, k) => ans.split(";").map(x => {
  const v = parseFloat(x.replace(",", ".")) * k;
  return String(+v.toPrecision(6)).replace(".", ",");
}).join("; ");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.addInitScript(() => { window.NOVA_AI_FORCE_LITE = true; });

  // первые темы каждого предмета (не больше 4 всего)
  const seen = new Set(), sample = strong.filter(([sid]) => !seen.has(sid) && seen.add(sid)).concat(strong).slice(0, 4);
  for (const [sid, g, t] of [...new Map(sample.map(x => [x[2].id, x])).values()]) {
    for (const [level, kf, expectAll] of [["hard", tol => 1 + tol / 2, true], ["olympiad", tol => 1 + Math.max(3 * tol, 0.06), false]]) {
      const qs = t.levels[level];
      await page.goto(BASE + "#/"); await page.evaluate(() => localStorage.clear());
      await page.goto(BASE + `#/q/${sid}/${g}/${t.id}/${level}`); await page.reload(); await page.waitForSelector(".question");
      for (let i = 0; i < qs.length; i++) {
        const text = (await page.textContent(".question h2")).trim();
        const q = qs.find(x => text.startsWith(x.q.slice(0, 40)));
        if (i === 0) {
          await page.click("#hintBtn");
          ok((await page.$$(".hint")).length === 1, `${t.id}/${level}: подсказка открывается`);
        }
        await page.fill("#ansInput", shift(q.answer, kf(q.tol)));
        await page.click("#nextQ");
      }
      await page.waitForSelector(".result-top h2");
      const head = await page.textContent(".result-top h2");
      ok(expectAll ? head.startsWith(`${qs.length} из`) : head.startsWith(`0 из`),
        `${t.id}/${level}: ответы ${expectAll ? "в пределах допуска засчитаны" : "за пределами допуска не засчитаны"} (${head.trim()})`);
    }
    // решение и казахский язык
    await page.goto(BASE + `#/q/${sid}/${g}/${t.id}/olympiad`); await page.reload(); await page.waitForSelector(".question");
    await page.click("#solBtn");
    ok((await page.textContent(".solution")).includes("Ответ"), `${t.id}: решение показывается с ответом`);
    await page.click("[data-lang=kz]"); await page.waitForFunction(() => document.documentElement.lang === "kk");
    await page.goto(BASE + `#/q/${sid}/${g}/${t.id}/hard`); await page.reload(); await page.waitForSelector(".question");
    const kzText = (await page.textContent(".question h2")).trim();
    ok(t.levels.hard.some(q => kzText.startsWith(q.kz.q.slice(0, 30))), `${t.id}: условие на казахском`);
    await page.click("[data-lang=ru]"); await page.waitForFunction(() => document.documentElement.lang === "ru");
  }
  ok(!errs.length, "Нет ошибок JS" + (errs.length ? ": " + errs[0] : ""));
  await browser.close();
  console.log(fails ? `\nОШИБОК: ${fails}` : "\nВСЁ ОК");
  process.exit(fails ? 1 : 0);
})();
