// Run: node validate-directory.mjs   Exits with an error if directory.json breaks a rule. Do not commit until it passes.
// The allowed fields are in directory-spec.json, which is a copy of the website's own rules. Do not edit it here.
import fs from "node:fs";
import { execSync } from "node:child_process";
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
const SPEC = read("./directory-spec.json");
const data = read("./directory.json");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const real = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max && !/[<>\u2013\u2014]/.test(v);
const link = (v) => { try { const u = new URL(v); return u.protocol === "https:" && !u.username && v.length <= 600; } catch { return false; } };
function fits(kind, v) {
  const i = kind.indexOf(":"), k = i < 0 ? kind : kind.slice(0, i), arg = kind.slice(i + 1);
  if (k === "text") return text(v, +arg);
  if (k === "text?") return v === null || text(v, +arg);
  if (k === "blank") return v === "" || text(v, +arg);
  if (k === "url") return link(v);
  if (k === "url?") return v === null || link(v);
  if (k === "urlblank") return v === "" || link(v);
  if (k === "date?") return v === null || real(v);
  if (k === "bool") return typeof v === "boolean";
  if (k === "int?") return v === null || (Number.isInteger(v) && v >= 1 && v <= 2100);
  if (k === "enum") return arg.split("|").includes(v);
  if (k === "list") return Array.isArray(v) && v.length > 0 && v.every((x) => arg.split("|").includes(x));
  return false;
}
const COUNTIES = new Set([...fs.readFileSync(new URL("./validate-content.mjs", import.meta.url), "utf8").match(/const COUNTIES = "([^"]+)"/)[1].split(" ")]);
const errors = [];
if (data.version !== 1) errors.push("version must be 1");
for (const t of Object.keys(data.tables)) if (!(t in SPEC)) errors.push(`unknown list: ${t}`);
let old = null;
try { old = JSON.parse(execSync("git show HEAD:directory.json", { cwd: new URL(".", import.meta.url), stdio: ["ignore", "pipe", "ignore"] }).toString()); } catch { /* first version */ }
const counts = [];
for (const [t, spec] of Object.entries(SPEC)) {
  const d = data.tables[t];
  if (!d || !Array.isArray(d.corrections) || !Array.isArray(d.hidden) || !Array.isArray(d.additions)) { errors.push(`${t}: needs corrections, hidden, and additions`); continue; }
  const seen = new Set();
  const basics = (x, kind) => {
    const at = `${t} ${kind} ${x.slug}`;
    if (!/^[a-z0-9][a-z0-9-]{1,90}$/.test(x.slug ?? "")) errors.push(`${at}: bad slug`);
    if (!real(x.checkedOn) || x.checkedOn > today) errors.push(`${at}: bad checkedOn`);
    if (seen.has(x.slug)) errors.push(`${at}: listed twice`);
    seen.add(x.slug);
    return at;
  };
  const set = (at, s) => {
    for (const [k, v] of Object.entries(s ?? {})) { if (!(k in spec.fields)) errors.push(`${at}: ${k} cannot be changed`); else if (!fits(spec.fields[k], v)) errors.push(`${at}: bad ${k}`); }
    if (s?.start_date && s?.end_date && s.start_date > s.end_date) errors.push(`${at}: ends before it starts`);
    if (s?.cycle_status === "Open" && s.application_deadline && s.application_deadline < today) errors.push(`${at}: marked Open but the deadline passed`);
  };
  for (const c of d.corrections) { const at = basics(c, "correction"); if (!Object.keys(c.set ?? {}).length) errors.push(`${at}: nothing to change`); set(at, c.set); }
  for (const h of d.hidden) { const at = basics(h, "hidden"); if (!text(h.why, 200)) errors.push(`${at}: say why`); }
  if (d.additions.length && !spec.required.length) errors.push(`${t}: new entries are not allowed here`);
  for (const a of d.additions) {
    const at = basics(a, "addition"); set(at, a.set);
    for (const k of spec.required) if (!(k in (a.set ?? {}))) errors.push(`${at}: missing ${k}`);
    if (!Array.isArray(a.counties) || a.counties.some((c) => !COUNTIES.has(c))) errors.push(`${at}: bad counties`);
  }
  const was = old?.tables?.[t];
  if (was) {
    if (d.hidden.filter((h) => !was.hidden.some((o) => o.slug === h.slug)).length > 5) errors.push(`${t}: hide 5 or fewer in one run`);
    if (d.corrections.length < was.corrections.length * 0.6) errors.push(`${t}: too many corrections removed at once`);
  }
  counts.push(`${t} ${d.corrections.length}/${d.hidden.length}/${d.additions.length}`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK (corrections/hidden/additions): ${counts.join(", ")}`);
