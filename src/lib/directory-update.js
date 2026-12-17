// « Mise à jour de l'annuaire » (Réglages): refreshes the operators, their fleets and the FBO from the
// latest directory, on demand and one part at a time. The latest directory is the one published with
// the last release (directory.json, see scripts/export-directory.mjs) when the computer is online,
// else the one bundled with the app.
//
// What the user typed is never lost:
//   - a field is refreshed only if it is empty, if the record was never edited by the user (no
//     updatedAt), or if it still holds the value the directory gave it last time (seedValues);
//   - records the user created themselves are left alone;
//   - an aircraft is added to a fleet only when that operator has no aircraft of that type yet
//     (or, with a registration, no aircraft with that registration).
import { OPERATOR_SEED } from './operators-seed.js';
import { FBO_SEED } from './fbo-seed.js';
import { TYPE_BY_KEY } from './aircraft-types.js';

export const DIRECTORY_FORMAT = 'onesky-directory';
export const DIRECTORY_URL = 'https://github.com/Pekarga/CRM/releases/latest/download/directory.json';
export const PARTS = { operators: 'Opérateurs', fleets: 'Flottes', fbos: 'FBO' };

const OP_FIELDS = ['country', 'city', 'airports', 'aocCountry', 'aocNumber', 'fleet', 'categories', 'specialties', 'regions', 'phone', 'email', 'website', 'notes'];
const FBO_FIELDS = ['network', 'airportName', 'city', 'country', 'address', 'phone', 'email', 'website', 'hours', 'services', 'fees', 'feeGrid', 'notes'];
const STALE_NOTE = /(à compléter|réservés aux abonnés)/;
const norm = s => String(s || '').trim().toLowerCase();
const isEmpty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
const fboKey = f => `${norm(f.name)}|${norm(f.airport)}`;

// The directory bundled with this version of the app.
export const bundledDirectory = () => ({ operators: OPERATOR_SEED, fbos: FBO_SEED, source: 'app' });

// The file published with each release: the bundled directory, as plain JSON.
export function exportDirectory({ version, appVersion, generatedAt = new Date().toISOString() } = {}) {
  return { format: DIRECTORY_FORMAT, version, appVersion, generatedAt, operators: OPERATOR_SEED, fbos: FBO_SEED };
}

// ---- Checking a downloaded file: only known fields, only plain values, https links. ----
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const url = v => (typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(v) ? v.slice(0, 500) : '');
const sources = v => (Array.isArray(v) ? v : []).map(s => ({ label: str(s?.label, 300), url: url(s?.url) })).filter(s => s.url).slice(0, 20);
const strings = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string').map(x => x.slice(0, 100)).slice(0, 20) : []);
const date = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 30) : '');

function cleanOperator(o) {
  if (!o || typeof o !== 'object' || !str(o.name, 200).trim()) return null;
  const r = { name: str(o.name, 200).trim(), seeded: true, myRating: 0, safety: '', sources: sources(o.sources), checkedOn: date(o.checkedOn) };
  for (const k of OP_FIELDS) r[k] = k === 'categories' ? strings(o[k]) : k === 'website' ? url(o[k]) : str(o[k]);
  r.aircraft = (Array.isArray(o.aircraft) ? o.aircraft : []).filter(a => Array.isArray(a) && TYPE_BY_KEY[a[0]])
    .map(([k, reg, count, notes]) => [k, str(reg, 20), Number.isFinite(count) && count > 0 && count < 1000 ? count : 1, str(notes, 300)]).slice(0, 200);
  return r;
}

function cleanGrid(g) {
  if (!g || typeof g !== 'object' || !Array.isArray(g.bands)) return null;
  const bands = g.bands.filter(b => Array.isArray(b) && b.length === 2 && b.every(Number.isFinite)).slice(0, 30);
  if (!bands.length) return null;
  return { currency: str(g.currency, 3) || 'EUR', basis: str(g.basis, 300), validFrom: date(g.validFrom), paxFee: Number.isFinite(g.paxFee) ? g.paxFee : null, bands };
}

function cleanFbo(f) {
  if (!f || typeof f !== 'object' || !str(f.name, 200).trim() || !str(f.airport, 60).trim()) return null;
  const r = { name: str(f.name, 200).trim(), airport: str(f.airport, 60).trim(), seeded: true, myRating: 0, sources: sources(f.sources), checkedOn: date(f.checkedOn) };
  for (const k of FBO_FIELDS) r[k] = k === 'feeGrid' ? cleanGrid(f[k]) : k === 'website' ? url(f[k]) : str(f[k]);
  if (!r.feeGrid) delete r.feeGrid;
  return r;
}

// Returns the checked directory, or null when the file is not a directory.
export function parseDirectory(json) {
  if (!json || json.format !== DIRECTORY_FORMAT || !Array.isArray(json.operators) || !Array.isArray(json.fbos)) return null;
  return {
    operators: json.operators.slice(0, 20000).map(cleanOperator).filter(Boolean),
    fbos: json.fbos.slice(0, 20000).map(cleanFbo).filter(Boolean),
    generatedAt: date(json.generatedAt), appVersion: str(json.appVersion, 20), source: 'online'
  };
}

// The bundled directory with the online one on top (an entry of the online file wins, by name).
export function combineDirectories(bundled, online) {
  if (!online) return bundled;
  const ops = new Map(bundled.operators.map(o => [norm(o.name), o]));
  for (const o of online.operators) ops.set(norm(o.name), o);
  const fbos = new Map(bundled.fbos.map(f => [fboKey(f), f]));
  for (const f of online.fbos) fbos.set(fboKey(f), f);
  return { operators: [...ops.values()], fbos: [...fbos.values()], source: 'online', generatedAt: online.generatedAt };
}

// ---- Merging ----
// Refreshes the fields of one existing directory record. Returns true when something changed.
function refresh(rec, entry, fields) {
  const seen = rec.seedValues || {};
  const untouched = k => isEmpty(rec[k]) || !rec.updatedAt || (k in seen && same(rec[k], seen[k])) || (k === 'notes' && STALE_NOTE.test(rec[k] || ''));
  let changed = false;
  const values = { ...seen };
  for (const k of fields) {
    if (!(k in entry)) continue;
    const v = entry[k];
    // An empty value only clears an outdated « à compléter » note, never real information.
    const apply = !isEmpty(v) || (k === 'notes' && STALE_NOTE.test(rec.notes || ''));
    if (apply && untouched(k) && !same(rec[k], v)) { rec[k] = Array.isArray(v) ? [...v] : (v && typeof v === 'object' ? structuredClone(v) : v); changed = true; }
    if (same(rec[k], v)) values[k] = Array.isArray(v) ? [...v] : (v && typeof v === 'object' ? structuredClone(v) : v);
  }
  const known = new Set((rec.sources || []).map(s => s.url));
  const extra = (entry.sources || []).filter(s => !known.has(s.url));
  if (extra.length) { rec.sources = [...(rec.sources || []), ...extra]; changed = true; }
  if (entry.checkedOn && entry.checkedOn !== rec.checkedOn) rec.checkedOn = entry.checkedOn;
  rec.seedValues = values;
  return changed;
}

// Seed record without its fleet, with the values the directory gave it remembered.
function fresh(entry, fields, now, id) {
  const { aircraft, ...rest } = entry;
  const seedValues = Object.fromEntries(fields.filter(k => k in rest).map(k => [k, rest[k]]));
  return { ...structuredClone(rest), seeded: true, seedValues, id: id(), createdAt: now };
}

function addFleet(opAircraft, op, aircraft = [], now, id) {
  const mine = opAircraft.filter(a => a.operatorId === op.id);
  const types = new Set(mine.map(a => a.typeKey));
  const regs = new Set(mine.map(a => norm(a.registration)).filter(Boolean));
  let added = 0;
  for (const [typeKey, registration = '', count = 1, notes = ''] of aircraft) {
    if (!TYPE_BY_KEY[typeKey]) continue;
    if (registration ? regs.has(norm(registration)) : types.has(typeKey)) continue;
    opAircraft.push({ id: id(), createdAt: now, operatorId: op.id, typeKey, registration, count: count ?? 1, notes, seeded: true });
    types.add(typeKey);
    if (registration) regs.add(norm(registration));
    added++;
  }
  return added;
}

// part: 'operators' | 'fleets' | 'fbos'. Returns { data, report: { added, updated, fleet } }.
export function updateDirectory(data, part, directory = bundledDirectory(), now = new Date().toISOString(), id = () => crypto.randomUUID()) {
  const report = { added: 0, updated: 0, fleet: 0 };
  let next = { ...data };
  if (part === 'operators' || part === 'fleets') {
    const operators = (data.operators || []).map(o => ({ ...o }));
    const opAircraft = [...(data.opAircraft || [])];
    const byName = new Map(operators.map(o => [norm(o.name), o]));
    for (const entry of directory.operators) {
      let op = byName.get(norm(entry.name));
      if (part === 'operators') {
        if (!op) {
          op = fresh(entry, OP_FIELDS, now, id);
          operators.push(op);
          byName.set(norm(op.name), op);
          report.added++;
          // A new operator comes with its fleet.
          report.fleet += addFleet(opAircraft, op, entry.aircraft, now, id);
        } else if (op.seeded && refresh(op, entry, OP_FIELDS)) report.updated++;
      } else if (op && entry.aircraft?.length) {
        const n = addFleet(opAircraft, op, entry.aircraft, now, id);
        if (n) { report.fleet += n; report.updated++; }
      }
    }
    next = { ...next, operators, opAircraft };
  } else if (part === 'fbos') {
    const fbos = (data.fbos || []).map(f => ({ ...f }));
    const byKey = new Map(fbos.map(f => [fboKey(f), f]));
    for (const entry of directory.fbos) {
      const f = byKey.get(fboKey(entry));
      if (!f) { const n = fresh(entry, FBO_FIELDS, now, id); fbos.push(n); byKey.set(fboKey(n), n); report.added++; }
      else if (f.seeded && refresh(f, entry, FBO_FIELDS)) report.updated++;
    }
    next = { ...next, fbos };
  } else throw new Error(`Partie inconnue : ${part}`);
  const log = { ...(data.settings?.directoryUpdates || {}), [part]: { at: now, source: directory.source || 'app', generatedAt: directory.generatedAt || '', ...report } };
  next.settings = { ...data.settings, directoryUpdates: log };
  return { data: next, report };
}

// Sentence shown after an update, e.g. « 12 opérateurs ajoutés (34 appareils), 40 complétés ».
export function describeReport(part, { added, updated, fleet }) {
  const n = (x, one, many) => `${x.toLocaleString('fr-FR')} ${x > 1 ? many : one}`;
  if (part === 'fleets') return fleet ? `${n(fleet, 'appareil ajouté', 'appareils ajoutés')} à ${n(updated, 'flotte', 'flottes')}` : 'Flottes déjà à jour';
  const what = part === 'operators' ? ['opérateur', 'opérateurs'] : ['FBO', 'FBO'];
  const bits = [];
  if (added) bits.push(`${n(added, `${what[0]} ajouté`, `${what[1]} ajoutés`)}${fleet ? ` (${n(fleet, 'appareil', 'appareils')})` : ''}`);
  if (updated) bits.push(n(updated, 'fiche complétée', 'fiches complétées'));
  return bits.length ? bits.join(', ') : `${part === 'operators' ? 'Opérateurs' : 'FBO'} déjà à jour`;
}
