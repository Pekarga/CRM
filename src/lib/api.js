// Talks to the Electron main process. When the screens run in a plain browser
// (npm run dev), a stand-in keeps the data in localStorage so the UI can be tried without Electron.

function browserStandIn() {
  const KEY = 'aerodesk-dev-data';
  const COLLECTIONS = ['clients', 'operators', 'aircraft', 'deals', 'flights', 'crew', 'quotes', 'invoices', 'opAircraft', 'fbos'];
  const empty = () => ({
    version: 1,
    settings: {
      displayCurrency: 'EUR', activities: ['broker'], rates: { EUR: 1, USD: 1.16, XOF: 655.957 },
      company: { name: 'One Sky', address: '', email: '', phone: '', footer: 'Devis valable 7 jours. Acompte de 50 % à la confirmation, solde avant le départ.' },
      counters: { quote: 0, invoice: 0 }
    },
    ...Object.fromEntries(COLLECTIONS.map(c => [c, []]))
  });
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || empty(); } catch { data = empty(); }
  for (const c of COLLECTIONS) if (!Array.isArray(data[c])) data[c] = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: keep in memory */ } return structuredClone(data); };
  return {
    all: async () => structuredClone(data),
    upsert: async (c, item) => {
      const now = new Date().toISOString();
      const i = item.id ? data[c].findIndex(x => x.id === item.id) : -1;
      if (i >= 0) data[c][i] = { ...data[c][i], ...item, updatedAt: now };
      else data[c].push({ ...item, id: item.id || crypto.randomUUID(), createdAt: now });
      return save();
    },
    remove: async (c, id) => { data[c] = data[c].filter(x => x.id !== id); return save(); },
    settings: async patch => { data.settings = { ...data.settings, ...patch }; return save(); },
    nextNumber: async kind => {
      const n = (data.settings.counters[kind] || 0) + 1;
      data.settings.counters[kind] = n; save();
      return `${kind === 'quote' ? 'D' : 'F'}-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
    },
    replaceAll: async d => { data = d; return save(); },
    exportData: async () => null,
    importData: async () => null,
    openDataFolder: async () => null,
    openExternal: async url => { window.open(url, '_blank'); },
    savePdf: async html => { const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); } return 'aperçu navigateur'; }
  };
}

export const api = window.aerodesk ?? browserStandIn();
export const isDesktop = !!window.aerodesk;
