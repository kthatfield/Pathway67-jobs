// Run: node validate-accuracy.mjs   Exits with an error if accuracy.json breaks a rule. Do not commit until it passes.
import fs from "node:fs";
import { execSync } from "node:child_process";
const real = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "") && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const text = (v, max = 300) => typeof v === "string" && v.trim() && v.length <= max && !/[<>\u2013\u2014]/.test(v);
const errors = [];
const d = JSON.parse(fs.readFileSync(new URL("./accuracy.json", import.meta.url), "utf8"));
if (d.version !== 1) errors.push("version must be 1");
for (const a of d.audits) {
  if (!/^\d{4}-\d{2}$/.test(a.month) || !real(a.date) || a.date > today) errors.push(`${a.month}: bad date`);
  if (!Number.isInteger(a.pool) || a.pool < a.items.length) errors.push(`${a.month}: bad pool`);
  if (!text(a.by) || !text(a.summary, 500) || typeof a.personReviewed !== "boolean") errors.push(`${a.month}: missing words`);
  if (a.items.length < 20) errors.push(`${a.month}: check at least 20 listings`);
  if (new Set(a.items.map((x) => x.slug)).size !== a.items.length) errors.push(`${a.month}: a listing is repeated`);
  for (const x of a.items) {
    if (!text(x.slug, 90) || !text(x.title, 160) || !real(x.lastChecked)) errors.push(`${a.month} ${x.slug}: bad entry`);
    if (!["right", "wrong", "unreachable"].includes(x.result)) errors.push(`${a.month} ${x.slug}: bad result`);
    if (x.result !== "right" && !text(x.note)) errors.push(`${a.month} ${x.slug}: say what was wrong, or why it could not be checked`);
  }
}
if (new Set(d.audits.map((a) => a.month)).size !== d.audits.length) errors.push("one audit for each month");
for (const f of d.fixes) if (!real(f.date) || f.date > today || !text(f.title, 160) || !text(f.change)) errors.push(`fix ${f.title}: bad entry`);
// Past results are a public record. They may be added to, never rewritten.
try {
  const old = JSON.parse(execSync("git show HEAD:accuracy.json", { cwd: new URL(".", import.meta.url), stdio: ["ignore", "pipe", "ignore"] }).toString());
  for (const a of old.audits) if (JSON.stringify(a) !== JSON.stringify(d.audits.find((x) => x.month === a.month))) errors.push(`${a.month}: a finished audit was changed`);
} catch { /* first version */ }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${d.audits.length} audits, ${d.fixes.length} fixes`);
