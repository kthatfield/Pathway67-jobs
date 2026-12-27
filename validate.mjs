// Run: node validate.mjs   Exits with an error if jobs.json breaks a rule. Do not commit until it passes.
import fs from "node:fs";
const FIELDS = ["Cybersecurity", "AI and data", "IT support", "Software and engineering"];
const BANNED = /(^|\.)(linkedin|indeed|glassdoor|ziprecruiter|monster|simplyhired|dice|builtin|interninsider|hiringcafe|jobright|zapply|lensa|bebee|careerbuilder|facebook|bit|tinyurl)\.[a-z]+$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const real = (d) => DATE.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
const errors = [];
const data = JSON.parse(fs.readFileSync(new URL("./jobs.json", import.meta.url), "utf8"));
if (data.version !== 1 || !real(data.searchedOn) || !Array.isArray(data.jobs)) errors.push("The top of the file is wrong.");
if (data.jobs.length > 60) errors.push("Keep 60 jobs or fewer.");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
if (data.searchedOn > today) errors.push("searchedOn is in the future.");
const ids = new Set(), urls = new Set();
for (const j of data.jobs) {
  const e = (m) => errors.push(`${j.id ?? "no id"}: ${m}`);
  if (!/^[a-z0-9-]{3,80}$/.test(j.id ?? "")) e("bad id");
  if (ids.has(j.id)) e("repeated id"); ids.add(j.id);
  for (const [k, max] of [["title", 120], ["employer", 80], ["place", 90], ["who", 260]]) if (typeof j[k] !== "string" || !j[k].trim() || j[k].length > max) e(`bad ${k}`);
  for (const k of ["florida", "remote", "internship"]) if (typeof j[k] !== "boolean") e(`bad ${k}`);
  if (!j.florida && !j.remote) e("must be in Florida or remote");
  if (!FIELDS.includes(j.field)) e("bad field");
  if (j.pay !== null && (typeof j.pay !== "string" || j.pay.length > 60)) e("bad pay");
  if (j.check !== undefined && (typeof j.check !== "string" || j.check.length > 200)) e("bad check");
  if (!real(j.checkedOn ?? "") || j.checkedOn > today || days(j.checkedOn, today) > 8) e("checkedOn is missing or too old");
  if (!real(j.showUntil ?? "") || days(j.checkedOn, j.showUntil) > 45) e("showUntil must be within 45 days of checkedOn");
  if (j.closes !== null && (!real(j.closes ?? "") || j.closes < today || j.showUntil > j.closes)) e("closes is wrong or past");
  try {
    const u = new URL(j.url);
    if (u.protocol !== "https:" || u.username || BANNED.test(u.hostname)) e("link must be the employer's own https page");
  } catch { e("bad link"); }
  if (urls.has(j.url)) e("repeated link"); urls.add(j.url);
  if (/[\u2013\u2014<>]/.test(JSON.stringify([j.title, j.employer, j.place, j.who, j.pay, j.check]))) e("no long dashes or HTML");
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${data.jobs.length} jobs, searched ${data.searchedOn}`);
