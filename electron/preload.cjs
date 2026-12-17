const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aerodesk', {
  all: () => ipcRenderer.invoke('db:all'),
  upsert: (collection, item) => ipcRenderer.invoke('db:upsert', collection, item),
  remove: (collection, id) => ipcRenderer.invoke('db:remove', collection, id),
  settings: patch => ipcRenderer.invoke('db:settings', patch),
  nextNumber: kind => ipcRenderer.invoke('db:nextNumber', kind),
  replaceAll: data => ipcRenderer.invoke('db:replaceAll', data),
  exportData: () => ipcRenderer.invoke('db:export'),
  importData: () => ipcRenderer.invoke('db:import'),
  openDataFolder: () => ipcRenderer.invoke('app:dataFolder'),
  openExternal: url => ipcRenderer.invoke('app:openExternal', url),
  savePdf: (html, fileName, opts) => ipcRenderer.invoke('pdf:save', html, fileName, opts),
  traffic: url => ipcRenderer.invoke('net:traffic', url),
  // Latest directory published with the releases (Réglages, « Mise à jour de l'annuaire »).
  directory: () => ipcRenderer.invoke('net:directory'),
  // Menu bar commands (Réglages…, modules ⌘1 to ⌘9). Returns a function that stops listening.
  onNavigate: cb => { const h = (_e, tab) => cb(String(tab)); ipcRenderer.on('menu:navigate', h); return () => ipcRenderer.removeListener('menu:navigate', h); }
});
