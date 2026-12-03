// Local data file: one JSON document saved in the user's app-data folder.
// Writes go to a temp file first, then replace the real file, so a crash never leaves it half-written.
// A dated backup is kept each day (last 14 days).
const fs = require('fs');
const path = require('path');

const COLLECTIONS = ['clients', 'operators', 'aircraft', 'deals', 'flights', 'crew', 'quotes', 'invoices', 'opAircraft', 'fbos'];

function emptyData() {
  const data = {
    version: 1,
    settings: {
      displayCurrency: 'EUR',
      activities: ['broker'],
      rates: { EUR: 1, USD: 1.16, XOF: 655.957 },
      company: { name: 'One Sky', address: '', email: '', phone: '', footer: 'Devis valable 7 jours. Acompte de 50 % à la confirmation, solde avant le départ.' },
      counters: { quote: 0, invoice: 0 }
    }
  };
  for (const c of COLLECTIONS) data[c] = [];
  return data;
}

class Store {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'aerodesk-data.json');
    this.backupDir = path.join(dir, 'sauvegardes');
    fs.mkdirSync(this.backupDir, { recursive: true });
    this.data = this.load();
  }

  load() {
    if (!fs.existsSync(this.file)) return emptyData();
    const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    const base = emptyData();
    // Keep any collection or setting added in a later version.
    return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings, rates: { ...base.settings.rates, ...(parsed.settings || {}).rates }, company: { ...base.settings.company, ...(parsed.settings || {}).company } } };
  }

  save() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
    this.backup();
  }

  backup() {
    const day = new Date().toISOString().slice(0, 10);
    const target = path.join(this.backupDir, `aerodesk-${day}.json`);
    fs.copyFileSync(this.file, target);
    const old = fs.readdirSync(this.backupDir).filter(f => f.startsWith('aerodesk-')).sort().slice(0, -14);
    for (const f of old) fs.unlinkSync(path.join(this.backupDir, f));
  }

  all() { return this.data; }

  upsert(collection, item) {
    if (!COLLECTIONS.includes(collection)) throw new Error('Collection inconnue : ' + collection);
    const list = this.data[collection];
    const now = new Date().toISOString();
    if (item.id) {
      const i = list.findIndex(x => x.id === item.id);
      if (i >= 0) list[i] = { ...list[i], ...item, updatedAt: now };
      else list.push({ ...item, createdAt: now });
    } else {
      item = { ...item, id: require('crypto').randomUUID(), createdAt: now };
      list.push(item);
    }
    this.save();
    return this.data;
  }

  remove(collection, id) {
    if (!COLLECTIONS.includes(collection)) throw new Error('Collection inconnue : ' + collection);
    this.data[collection] = this.data[collection].filter(x => x.id !== id);
    this.save();
    return this.data;
  }

  setSettings(patch) {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.data;
  }

  // Next quote or invoice number, e.g. D-2026-0001.
  nextNumber(kind) {
    const c = this.data.settings.counters;
    c[kind] = (c[kind] || 0) + 1;
    this.save();
    const prefix = kind === 'quote' ? 'D' : 'F';
    return `${prefix}-${new Date().getFullYear()}-${String(c[kind]).padStart(4, '0')}`;
  }

  replaceAll(data) {
    const base = emptyData();
    if (!data || typeof data !== 'object' || !Array.isArray(data.clients)) throw new Error('Fichier de sauvegarde One Sky CRM invalide.');
    for (const c of COLLECTIONS) if (!Array.isArray(data[c])) data[c] = [];
    this.data = { ...base, ...data, settings: { ...base.settings, ...data.settings } };
    this.save();
    return this.data;
  }
}

module.exports = { Store, emptyData, COLLECTIONS };
