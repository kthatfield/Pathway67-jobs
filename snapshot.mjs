// Saves a copy of the public lists exactly as visitors see them, so the scheduled checks can always read them. Runs every day.
import fs from "node:fs";
const SITE = "https://pathway67.lovable.app";
async function read(path) {
  const rows = [];
  for (let page = 1, pages = 1; page <= pages && page <= 50; page++) {
    const res = await fetch(`${SITE}${path}${path.includes("?") ? "&" : "?"}page=${page}`, { headers: { "user-agent": "Pathway67-snapshot (+https://pathway67.lovable.app/accuracy)" }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`${path} page ${page}: ${res.status}`);
    const text = await res.text();
    pages = Number(/page \d+ of (\d+)/.exec(text)?.[1] ?? 1);
    for (const block of text.split("\n\n").slice(1)) {
      const row = Object.fromEntries(block.split("\n").filter((l) => l.includes(": ")).map((l) => [l.slice(0, l.indexOf(": ")), l.slice(l.indexOf(": ") + 2)]));
      if (row.slug) rows.push(row);
    }
  }
  if (rows.length < 5) throw new Error(`${path}: only ${rows.length} rows`);
  return rows;
}
fs.mkdirSync(new URL("./snapshot/", import.meta.url), { recursive: true });
const save = (name, data) => fs.writeFileSync(new URL(`./snapshot/${name}.json`, import.meta.url), JSON.stringify(data, null, 1) + "\n");
const listings = await read("/listings.txt"); save("listings", listings); console.log("listings", listings.length);
for (const list of ["grants", "events", "community", "companies", "professional_development", "educator_resources"]) { const rows = await read(`/directory.txt?list=${list}`); save(list, rows); console.log(list, rows.length); }
