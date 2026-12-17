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

// Web version (npm run build:web, hosted on Hostinger): the data lives on the server, behind
// a password, through api.php next to index.html.
export const isWeb = import.meta.env.VITE_TARGET === 'web';

export async function server(action, body) {
  const res = await fetch(`api.php?action=${action}`, body === undefined
    ? { credentials: 'same-origin', cache: 'no-store' }
    : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-OneSky': '1' }, body: JSON.stringify(body) });
  let json = null;
  try { json = await res.json(); } catch { /* not JSON: PHP missing or server error */ }
  if (res.status === 401 && action !== 'login') window.dispatchEvent(new Event('onesky-logout'));
  if (!res.ok || !json) throw new Error(json?.error || `Le serveur ne répond pas (erreur ${res.status}). Vérifiez que PHP est actif sur l'hébergement.`);
  return json;
}

// Prints an HTML document from a hidden frame: the browser's print window offers « Enregistrer en PDF ».
// Desktop-only header and footer templates are not available here; the page margins are kept.
function printHtml(html, fileName, opts) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  const m = opts?.margins;
  const page = `<style>@page{size:A4;${m ? `margin:${+m.top || 0}in ${+m.right || 0}in ${+m.bottom || 0}in ${+m.left || 0}in` : ''}}</style>`;
  const title = `<title>${String(fileName || 'devis').replace(/\.pdf$/i, '').replace(/[<&]/g, '')}</title>${page}`;
  frame.srcdoc = /<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, `<head$1>${title}`) : title + html;
  frame.onload = () => {
    const w = frame.contentWindow;
    w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500));
    setTimeout(() => { w.focus(); w.print(); }, 300);
  };
  document.body.appendChild(frame);
  return 'fenêtre d\'impression (choisissez « Enregistrer au format PDF »)';
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function pickJson() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      f.text().then(t => { try { resolve(JSON.parse(t)); } catch { reject(new Error('Fichier de sauvegarde One Sky CRM invalide.')); } }, reject);
    };
    input.click();
  });
}

function webApi() {
  return {
    all: () => server('all'),
    upsert: (collection, item) => server('upsert', { collection, item }),
    remove: (collection, id) => server('remove', { collection, id }),
    settings: patch => server('settings', { patch }),
    nextNumber: async kind => (await server('nextNumber', { kind })).number,
    replaceAll: data => server('replaceAll', { data }),
    exportData: async () => {
      const name = `onesky-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      download(name, JSON.stringify(await server('all'), null, 2));
      return name + ' (dossier Téléchargements)';
    },
    importData: async () => { const d = await pickJson(); return d ? server('replaceAll', { data: d }) : null; },
    openDataFolder: async () => null,
    openExternal: async url => { if (/^(https?:|mailto:|tel:)/i.test(String(url))) window.open(url, /^https?:/i.test(url) ? '_blank' : '_self', 'noopener'); },
    savePdf: async (html, fileName, opts) => printHtml(html, fileName, opts),
    logout: () => server('logout', {}),
    changePassword: (current, next) => server('password', { current, next })
  };
}

export const api = window.aerodesk ?? (isWeb ? webApi() : browserStandIn());
export const isDesktop = !!window.aerodesk;
// Export and restore work in the desktop app and in the web version.
export const canBackup = isDesktop || isWeb;

// Live ADS-B positions (« Jet autour de moi »). The desktop app fetches them in the main process,
// the web version through api.php: the networks do not allow calls straight from a page.
// Resolves to the parsed JSON; rejects with an error whose `status` is 429 when rate-limited.
export async function getTraffic(url) {
  const fail = status => Object.assign(new Error(`ADS-B ${status}`), { status });
  if (window.aerodesk?.traffic) {
    const r = await window.aerodesk.traffic(url);
    if (r?.status !== 200) throw fail(r?.status || 0);
    return r.json;
  }
  const res = await fetch(isWeb ? `api.php?action=traffic&url=${encodeURIComponent(url)}` : url, { credentials: 'same-origin', cache: 'no-store' });
  if (res.status === 401 && isWeb) window.dispatchEvent(new Event('onesky-logout'));
  if (!res.ok) throw fail(res.status);
  return res.json();
}

// « Mise à jour de l'annuaire » (Réglages): the directory published with the latest release
// (directory.json on GitHub). The desktop app downloads it in the main process, the web version
// through api.php. Resolves to the parsed JSON, or null when offline or not reachable.
export async function getLatestDirectory() {
  try {
    if (window.aerodesk?.directory) {
      const r = await window.aerodesk.directory();
      return r?.status === 200 ? r.json : null;
    }
    if (!isWeb) return null;
    const res = await fetch('api.php?action=directory', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 401) window.dispatchEvent(new Event('onesky-logout'));
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
