import { OPERATOR_SEED } from './operators-seed.js';
import { FBO_SEED } from './fbo-seed.js';

// Bump when the starting directory gains operators, contacts or fleets.
export const DIRECTORY_VERSION = 4;

const FILLABLE = ['country', 'city', 'airports', 'aocCountry', 'aocNumber', 'fleet', 'specialties', 'regions', 'phone', 'email', 'website', 'notes'];
const STALE_NOTE = /(à compléter|réservés aux abonnés)/;
const norm = s => String(s || '').trim().toLowerCase();

// Pure function so it can be tested: returns the data with the seed merged in.
export function mergeDirectory(data, seed = OPERATOR_SEED, now = new Date().toISOString(), id = () => crypto.randomUUID(), fboSeed = FBO_SEED) {
  const operators = data.operators.map(o => ({ ...o }));
  const opAircraft = [...(data.opAircraft || [])];
  const byName = new Map(operators.map(o => [norm(o.name), o]));
  const withFleet = new Set(opAircraft.map(a => a.operatorId));

  for (const { aircraft = [], ...entry } of seed) {
    let op = byName.get(norm(entry.name));
    if (!op) {
      op = { ...entry, id: id(), createdAt: now };
      operators.push(op);
      byName.set(norm(op.name), op);
    } else if (op.seeded) {
      for (const k of FILLABLE) if (!op[k] && entry[k]) op[k] = entry[k];
      // A placeholder note of an earlier seed (« … à compléter ») gives way once the contact is known.
      if (STALE_NOTE.test(op.notes || '') && entry.phone && op.phone === entry.phone && entry.notes !== undefined) op.notes = entry.notes;
      if (!op.categories?.length) op.categories = entry.categories;
      const known = new Set((op.sources || []).map(s => s.url));
      op.sources = [...(op.sources || []), ...(entry.sources || []).filter(s => !known.has(s.url))];
      op.checkedOn = entry.checkedOn;
    }
    if (!withFleet.has(op.id)) {
      for (const [typeKey, registration = '', count = 1, notes = ''] of aircraft) {
        opAircraft.push({ id: id(), createdAt: now, operatorId: op.id, typeKey, registration, count, notes, seeded: true });
      }
      if (aircraft.length) withFleet.add(op.id);
    }
  }
  const fbos = (data.fbos || []).map(f => ({ ...f }));
  const fboKey = f => `${norm(f.name)}|${norm(f.airport)}`;
  const fboByKey = new Map(fbos.map(f => [fboKey(f), f]));
  for (const entry of fboSeed) {
    const f = fboByKey.get(fboKey(entry));
    if (!f) fbos.push({ ...entry, id: id(), createdAt: now });
    else if (f.seeded) {
      for (const k of ['phone', 'email', 'website', 'services', 'fees', 'address', 'hours', 'feeGrid']) if (!f[k] && entry[k]) f[k] = entry[k];
      if (STALE_NOTE.test(f.notes || '') && entry.phone && f.phone === entry.phone && entry.notes !== undefined) f.notes = entry.notes;
      const known = new Set((f.sources || []).map(s => s.url));
      f.sources = [...(f.sources || []), ...(entry.sources || []).filter(s => !known.has(s.url))];
    }
  }
  const company = data.settings.company?.name === 'AeroDesk' ? { ...data.settings.company, name: 'One Sky' } : data.settings.company;
  return { ...data, operators, opAircraft, fbos, settings: { ...data.settings, company, operatorsSeeded: true, directoryVersion: DIRECTORY_VERSION } };
}
