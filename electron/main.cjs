const { app, BrowserWindow, ipcMain, dialog, shell, net, session, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const { Store } = require('./store.cjs');
const { menuTemplate } = require('./menu.cjs');

// French date pickers and number formats whatever the system language.
app.commandLine.appendSwitch('lang', 'fr-FR');

// The app was called AeroDesk before 0.3.0. Keep reading and writing the same data folder,
// so renaming the app to One Sky CRM does not lose any client, deal or operator.
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'AeroDesk'));

const TRAFFIC_HOSTS = ['api.airplanes.live', 'opendata.adsb.fi', 'api.adsb.lol'];
// Today's trajectory of one aircraft (readsb trace files on the same networks' map sites).
const DIRECTORY_URL = 'https://github.com/Pekarga/CRM/releases/latest/download/directory.json';
const TRACE_HOSTS = ['globe.adsb.lol', 'globe.airplanes.live', 'globe.adsb.fi'];
// Map tiles (OpenStreetMap France, names in French): OpenStreetMap asks apps to identify themselves with their own User-Agent.
const TILE_URLS = ['https://*.tile.openstreetmap.fr/*'];

let store;
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 980,
    minHeight: 640,
    title: 'One Sky CRM',
    backgroundColor: '#ffffff',
    // Windows: the menu stays out of the way and appears with Alt; its shortcuts work either way.
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  if (process.env.VITE_DEV_SERVER_URL) win.loadURL(process.env.VITE_DEV_SERVER_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  // Links open in the normal browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(() => {
  store = new Store(app.getPath('userData'));

  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: TILE_URLS }, (details, cb) => {
    cb({ requestHeaders: { ...details.requestHeaders, 'User-Agent': `OneSkyCRM/${app.getVersion()} (+https://github.com/Pekarga/CRM)` } });
  });
  ipcMain.handle('db:all', () => store.all());
  ipcMain.handle('db:upsert', (_e, collection, item) => store.upsert(collection, item));
  ipcMain.handle('db:remove', (_e, collection, id) => store.remove(collection, id));
  ipcMain.handle('db:settings', (_e, patch) => store.setSettings(patch));
  ipcMain.handle('db:nextNumber', (_e, kind) => store.nextNumber(kind));
  ipcMain.handle('db:replaceAll', (_e, data) => store.replaceAll(data));
  // Only web pages, e-mail and phone links leave the app.
  ipcMain.handle('app:openExternal', (_e, url) => { if (/^(https?:|mailto:|tel:)/i.test(String(url))) shell.openExternal(url); });
  // « Jet autour de moi » : live positions from the public ADS-B networks (only these hosts, only their v2 API).
  ipcMain.handle('net:traffic', async (_e, url) => {
    let u;
    try { u = new URL(String(url)); } catch { return { status: 400 }; }
    const api = TRAFFIC_HOSTS.includes(u.hostname) && /^\/(api\/)?v2\/[A-Za-z0-9/.,_%-]+$/.test(u.pathname);
    const trace = TRACE_HOSTS.includes(u.hostname) && /^\/data\/traces\/[0-9a-f]{2}\/trace_(full|recent)_[0-9a-f]{6}\.json$/.test(u.pathname);
    if (u.protocol !== 'https:' || !(api || trace) || u.port || u.username || u.search) return { status: 400 };
    try {
      const res = await net.fetch(u.href, { headers: { 'User-Agent': `OneSkyCRM/${app.getVersion()}`, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) return { status: res.status };
      let buf = Buffer.from(await res.arrayBuffer());
      // Trace files are stored gzipped; some servers send them without saying so.
      if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf);
      return { status: 200, json: JSON.parse(buf.toString('utf8')) };
    } catch { return { status: 0 }; }
  });
  // « Mise à jour de l'annuaire » : the directory file published with the latest release, from this
  // one fixed address only (GitHub redirects it to its download host).
  ipcMain.handle('net:directory', async () => {
    try {
      const res = await net.fetch(DIRECTORY_URL, { headers: { 'User-Agent': `OneSkyCRM/${app.getVersion()}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) return { status: res.status };
      const text = await res.text();
      if (text.length > 30000000) return { status: 413 };
      return { status: 200, json: JSON.parse(text) };
    } catch { return { status: 0 }; }
  });
  ipcMain.handle('app:dataFolder', () => { shell.openPath(store.dir); return store.dir; });

  const exportData = async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Exporter une sauvegarde',
      defaultPath: `onesky-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'Sauvegarde One Sky CRM', extensions: ['json'] }]
    });
    if (canceled || !filePath) return null;
    fs.writeFileSync(filePath, JSON.stringify(store.all(), null, 2));
    return filePath;
  };
  ipcMain.handle('db:export', exportData);

  app.setAboutPanelOptions({ applicationName: 'One Sky CRM', applicationVersion: app.getVersion(), credits: 'One Sky, Many Worlds' });
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate({
    appName: 'One Sky CRM',
    isMac: process.platform === 'darwin',
    isDev: !app.isPackaged,
    navigate: tab => { if (!win || win.isDestroyed()) return; win.show(); win.webContents.send('menu:navigate', tab); },
    exportData: () => { exportData().catch(() => {}); },
    openSite: () => shell.openExternal('https://oneskyworld.com')
  })));

  ipcMain.handle('db:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Restaurer une sauvegarde',
      filters: [{ name: 'Sauvegarde One Sky CRM', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (canceled || !filePaths.length) return null;
    return store.replaceAll(JSON.parse(fs.readFileSync(filePaths[0], 'utf8')));
  });

  // Renders the quote HTML in a hidden window and saves it as a PDF.
  // opts (validated quotation): repeated header and footer with page numbers, custom margins in inches.
  ipcMain.handle('pdf:save', async (_e, html, fileName, opts = {}) => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Enregistrer le devis en PDF',
      defaultPath: fileName,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (canceled || !filePath) return null;
    const pdfWin = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    try {
      await pdfWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
      const o = opts && typeof opts === 'object' ? opts : {};
      const m = o.margins || {};
      const num = v => Math.min(3, Math.max(0, Number(v) || 0));
      const pdf = await pdfWin.webContents.printToPDF({
        pageSize: 'A4', printBackground: true,
        margins: o.margins ? { top: num(m.top), bottom: num(m.bottom), left: num(m.left), right: num(m.right) } : { marginType: 'default' },
        ...(o.displayHeaderFooter ? { displayHeaderFooter: true, headerTemplate: String(o.headerTemplate || ''), footerTemplate: String(o.footerTemplate || '') } : {})
      });
      fs.writeFileSync(filePath, pdf);
    } finally {
      pdfWin.destroy();
    }
    shell.openPath(filePath);
    return filePath;
  });

  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
