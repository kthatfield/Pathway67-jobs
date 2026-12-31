// Opens every link in the public directory and writes link-report.json. Runs by itself each week (see .github/workflows/links.yml).
// "Broken" means the page is gone (404, 410, or the site no longer exists). Many government and company sites turn away
// automatic visitors, so those are counted as "blocked" and never called broken.
import fs from "node:fs";
const SITE = "https://pathway67.lovable.app";
const UA = "Pathway67-link-check (+https://pathway67.lovable.app/accuracy)";
const get = (url, ms = 20_000) => fetch(url, { redirect: "follow", headers: { "user-agent": UA, accept: "text/html,*/*" }, signal: AbortSignal.timeout(ms) });
const rows = [];
for (let page = 1, pages = 1; page <= pages && page <= 50; page++) {
  const text = await (await get(`${SITE}/listings.txt?page=${page}`)).text();
  pages = Number(/page \d+ of (\d+)/.exec(text)?.[1] ?? 1);
  for (const block of text.split("\n\n").slice(1)) {
    const f = Object.fromEntries(block.split("\n").map((l) => [l.slice(0, l.indexOf(": ")), l.slice(l.indexOf(": ") + 2)]));
    if (f.slug) rows.push({ slug: f.slug, title: f.title, url: f.url ?? null });
  }
}
if (rows.length < 50) throw new Error(`Only ${rows.length} listings loaded. Keeping the last report.`);
async function look(url) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await get(url); await r.body?.cancel();
      if (r.ok) return "ok";
      if (r.status === 404 || r.status === 410) return "broken";
      if (i) return "blocked";
    } catch (e) { if (i) return /ENOTFOUND/.test(String(e?.cause?.code ?? e)) ? "broken" : "blocked"; }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
const results = []; const queue = rows.filter((r) => r.url);
await Promise.all(Array.from({ length: 8 }, async () => { for (let r; (r = queue.shift()); ) results.push({ ...r, state: await look(r.url) }); }));
const count = (s) => results.filter((r) => r.state === s).length;
const report = {
  version: 1, checkedOn: new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()),
  listings: rows.length, ok: count("ok"), blocked: count("blocked"), noLink: rows.filter((r) => !r.url).length,
  broken: results.filter((r) => r.state === "broken").map(({ slug, title, url }) => ({ slug, title, url })).sort((a, b) => a.slug.localeCompare(b.slug)),
};
fs.writeFileSync(new URL("./link-report.json", import.meta.url), JSON.stringify(report, null, 2) + "\n");
console.log(report);
