// Run: node validate-content.mjs   Exits with an error if content.json breaks a rule. Do not commit until it passes.
import fs from "node:fs";
import { execSync } from "node:child_process";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const real = (d) => typeof d === "string" && DATE.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const STAGES = ["Middle school", "High school", "College", "Working adults", "Teachers"];
const AUDIENCES = ["Teachers", "Schools and districts", "Colleges"];
const COUNTIES = "alachua baker bay bradford brevard broward calhoun charlotte citrus clay collier columbia desoto dixie duval escambia flagler franklin gadsden gilchrist glades gulf hamilton hardee hendry hernando highlands hillsborough holmes indian-river jackson jefferson lafayette lake lee leon levy liberty madison manatee marion martin miami-dade monroe nassau okaloosa okeechobee orange osceola palm-beach pasco pinellas polk putnam santa-rosa sarasota seminole st-johns st-lucie sumter suwannee taylor union volusia wakulla walton washington".split(" ");
// ! required text, ? optional text, d date, d? optional date, b true or false, b? optional
const group = { name: "!", what: "!", cost: "!", note: "?", stages: "stages", url: "url", counties: "counties?", place: "?" };
const standing = { name: "!", detail: "!", url: "url", audience: "aud" };
const S = {
  openings: { id: "id", name: "!", org: "!", who: "!", level: "level", where: "!", pay: "!", citizenship: "!", opens: "d?", closes: "d", closesNote: "?", tip: "!", url: "url", florida: "b?" },
  planAhead: { name: "!", who: "!", when: "!", url: "url" },
  apprenticeships: { name: "!", org: "!", who: "!", status: "!", url: "url" },
  nationalGroups: group, localGroups: group,
  localPlaces: { name: "!", kind: "place", counties: "counties", city: "!", what: "!", url: "url", stages: "stages?" },
  events: { id: "id", name: "!", start: "d", end: "d", place: "!", florida: "b", what: "!", cost: "!", age: "!", stages: "stages", url: "url" },
  dueDates: { date: "d", what: "!", stages: "stages", url: "url" },
  grants: { name: "!", amount: "!", who: "!", audience: "aud", due: "dates", dueNote: "?", opens: "d?", know: "!", url: "url" },
  throughDistrict: standing, notOpen: standing,
  uwfCourses: { name: "!", start: "d", end: "d?", k12Only: "b", note: "!" },
  firstCerts: { name: "!", who: "!", cost: "!", note: "!", url: "url" },
  laterCerts: { name: "!", who: "any", cost: "any", note: "!", url: "url" },
};
const county = { name: "!", who: "!", note: "!", url: "url", closes: "d?" };
const errors = [];
const inList = (v, all) => Array.isArray(v) && v.length > 0 && v.every((x) => all.includes(x));
function check(where, item, shape) {
  for (const k of Object.keys(item)) if (!(k in shape)) errors.push(`${where}: unknown field ${k}`);
  for (const [k, kind] of Object.entries(shape)) {
    const v = item[k];
    const text = typeof v === "string" && v.trim() && v.length <= 420 && !/[<>\u2013\u2014]/.test(v);
    let ok = true;
    if (kind === "!") ok = text;
    else if (kind === "?") ok = v === undefined || text;
    else if (kind === "any") ok = typeof v === "string";
    else if (kind === "d") ok = real(v);
    else if (kind === "d?") ok = v === undefined || real(v);
    else if (kind === "b") ok = typeof v === "boolean";
    else if (kind === "b?") ok = v === undefined || typeof v === "boolean";
    else if (kind === "id") ok = /^[a-z0-9-]{2,80}$/.test(v ?? "");
    else if (kind === "level") ok = ["High school", "College", "Adults"].includes(v);
    else if (kind === "stages") ok = inList(v, STAGES);
    else if (kind === "aud") ok = inList(v, AUDIENCES);
    else if (kind === "stages?") ok = v === undefined || inList(v, STAGES);
    else if (kind === "place") ok = ["college", "employer", "club"].includes(v);
    else if (kind === "counties") ok = inList(v, COUNTIES) && v.length <= 12;
    else if (kind === "counties?") ok = v === undefined || inList(v, COUNTIES);
    else if (kind === "dates") ok = Array.isArray(v) && v.length > 0 && v.every(real);
    else if (kind === "url") { try { const u = new URL(v); ok = u.protocol === "https:" && !u.username; } catch { ok = false; } }
    if (!ok) errors.push(`${where}: bad ${k}`);
  }
}
const data = JSON.parse(fs.readFileSync(new URL("./content.json", import.meta.url), "utf8"));
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
if (data.version !== 1) errors.push("version must be 1");
if (!real(data.checkedOn) || data.checkedOn > today) errors.push("checkedOn is wrong or in the future");
for (const [name, shape] of Object.entries(S)) {
  if (!Array.isArray(data[name])) { errors.push(`${name}: missing`); continue; }
  if (data[name].length > (name === "localPlaces" ? 400 : 120)) errors.push(`${name}: too long`);
  const seen = new Set();
  data[name].forEach((x, i) => {
    check(`${name}[${i}] ${x.name ?? x.what ?? ""}`, x, shape);
    const key = `${x.id ?? x.name ?? x.what}|${x.date ?? ""}`;
    if (seen.has(key)) errors.push(`${name}: repeated ${key}`);
    seen.add(key);
  });
}
for (const e of data.events ?? []) if (e.start > e.end) errors.push(`${e.name}: ends before it starts`);
for (const [slug, list] of Object.entries(data.countyPrograms ?? {})) {
  if (!COUNTIES.includes(slug)) errors.push(`not a Florida county: ${slug}`);
  list.forEach((x, i) => check(`countyPrograms.${slug}[${i}]`, x, county));
}
for (const [slug, text] of Object.entries(data.countyIntros ?? {})) {
  if (!COUNTIES.includes(slug)) errors.push(`countyIntros: not a Florida county: ${slug}`);
  if (typeof text !== "string" || !text.trim() || text.length > 300 || /[<>\u2013\u2014]/.test(text)) errors.push(`countyIntros.${slug}: needs 1 to 300 characters of plain text, with no long dashes`);
  else if (/\b(no|few|little|rare|almost|thin)\b/i.test(text)) errors.push(`countyIntros.${slug}: lead with what the county has`);
}
if (Object.keys(data.countyIntros ?? {}).length < 50) errors.push("countyIntros: keep a line for all 50 counties that have one");
// A sudden big drop is usually a mistake.
try {
  const old = JSON.parse(execSync("git show HEAD:content.json", { cwd: new URL(".", import.meta.url), stdio: ["ignore", "pipe", "ignore"] }).toString());
  for (const name of Object.keys(S)) {
    if (["dueDates", "uwfCourses", "openings", "events"].includes(name)) continue;
    if (!Array.isArray(old[name])) continue;
    if (data[name].length < old[name].length * 0.6) errors.push(`${name}: dropped from ${old[name].length} to ${data[name].length}. Restore entries you could not check.`);
  }
  if (Object.keys(data.countyPrograms).length < Object.keys(old.countyPrograms).length * 0.8) errors.push("countyPrograms: too many counties removed");
} catch { /* first version */ }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: checked ${data.checkedOn}, ` + Object.keys(S).map((k) => `${k} ${data[k].length}`).join(", "));
