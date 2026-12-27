// Run: node validate-listings.mjs   Exits with an error if listings.json breaks a rule. Do not commit until it passes.
import fs from "node:fs";
import { execSync } from "node:child_process";
const real = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const text = (max) => (v) => typeof v === "string" && v.trim().length > 0 && v.length <= max && !/[<>\u2013\u2014]/.test(v);
const orNull = (f) => (v) => v === null || f(v);
const one = (...all) => (v) => all.includes(v);
const bool = (v) => typeof v === "boolean";
const slug = (v) => /^[a-z0-9][a-z0-9-]{1,90}$/.test(v ?? "");
const age = orNull((v) => Number.isInteger(v) && v >= 5 && v <= 99);
const link = (v) => { try { const u = new URL(v); return u.protocol === "https:" && !u.username; } catch { return false; } };
const FACTS = {
  title: text(160), organization: text(120), summary: text(400), description: orNull(text(1500)), url: link,
  deadline: orNull(real), deadline_note: (v) => v === "" || text(200)(v),
  cycle_status: one("Open", "Closed for cycle", "Not yet posted", "Rolling", "Paused", "Discontinued"), next_cycle_expected: orNull(text(120)),
  citizenship: text(200), eligibility: orNull(text(500)), min_age: age, max_age: age, pay_text: orNull(text(160)), cost_text: text(200), location: orNull(text(160)),
};
const EXTRA = {
  type: one("competition", "program", "research", "scholarship", "internship", "course", "community"),
  track: one("ai", "cybersecurity", "computing", "cross"), tier: one("intro", "intermediate", "advanced", "elite"),
  audience: (v) => Array.isArray(v) && v.length > 0 && v.every(one("middle_school", "high_school", "college", "all")),
  format: one("in_person", "virtual", "hybrid"), free: bool, counties: (v) => Array.isArray(v) && v.every(slug), statewide: bool, national: bool,
  work_type: one(null, "Summer Job", "Internship", "Apprenticeship", "Part-Time Job"),
};
const errors = [];
const data = JSON.parse(fs.readFileSync(new URL("./listings.json", import.meta.url), "utf8"));
if (data.version !== 1) errors.push("version must be 1");
const seen = new Map();
function basics(x, kind) {
  const at = `${kind} ${x.slug}`;
  if (!slug(x.slug)) errors.push(`${at}: bad slug`);
  if (!real(x.checkedOn) || x.checkedOn > today) errors.push(`${at}: bad checkedOn`);
  if (seen.has(x.slug)) errors.push(`${at}: also listed under ${seen.get(x.slug)}`);
  seen.set(x.slug, kind);
  return at;
}
function fields(at, item, shape, all) {
  for (const k of Object.keys(item)) if (!(k in shape)) errors.push(`${at}: unknown field ${k}`);
  for (const [k, ok] of Object.entries(shape)) if (all || k in item) if (!ok(item[k])) errors.push(`${at}: bad ${k}`);
  if (item.cycle_status === "Open" && item.deadline && item.deadline < today) errors.push(`${at}: marked Open but the deadline passed`);
  if (item.min_age && item.max_age && item.min_age > item.max_age) errors.push(`${at}: ages are backwards`);
}
for (const c of data.corrections) { const at = basics(c, "correction"); if (!Object.keys(c.set ?? {}).length) errors.push(`${at}: nothing to change`); else fields(at, c.set, FACTS, false); }
for (const h of data.hidden) { const at = basics(h, "hidden"); if (!text(200)(h.why)) errors.push(`${at}: say why`); }
for (const a of data.additions) { const at = basics(a, "addition"); const { slug: _s, checkedOn: _c, ...rest } = a; fields(at, rest, { ...FACTS, ...EXTRA }, true); }
try {
  const old = JSON.parse(execSync("git show HEAD:listings.json", { cwd: new URL(".", import.meta.url), stdio: ["ignore", "pipe", "ignore"] }).toString());
  const newlyHidden = data.hidden.filter((h) => !old.hidden.some((o) => o.slug === h.slug)).length;
  if (newlyHidden > 10) errors.push(`${newlyHidden} listings hidden at once. Hide 10 or fewer in one run.`);
  if (data.corrections.length < old.corrections.length * 0.6) errors.push("Too many corrections removed at once.");
} catch { /* first version */ }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${data.corrections.length} corrections, ${data.hidden.length} hidden, ${data.additions.length} additions`);
