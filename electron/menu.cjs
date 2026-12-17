// Native application menu. On macOS every command lives in the menu bar (Apple's rule for Mac
// apps): app menu with Réglages… (⌘,), Édition, Présentation with the modules (⌘1 to ⌘9), Fenêtre, Aide.
// On Windows the same menu stays hidden until Alt is pressed, and its shortcuts (Ctrl+1…) still work.

// Same order and labels as TABS in src/App.jsx. The first nine get ⌘1 to ⌘9.
const MODULES = [
  ['overview', "Vue d'ensemble"], ['pipeline', 'Devis'], ['finance', 'Suivi des devis'], ['clients', 'Clients'],
  ['operators', 'Opérateurs'], ['fleet', 'Flotte'], ['fbo', 'FBO'],
  ['planning', 'Planning'], ['crew', 'Équipages'], ['jets', 'Jet autour de moi'], ['growth', 'Croissance']
];

/**
 * @param {{ appName: string, isMac: boolean, isDev: boolean, navigate: (tab: string) => void, exportData: () => void, openSite: () => void }} o
 */
function menuTemplate({ appName, isMac, isDev, navigate, exportData, openSite }) {
  const go = tab => () => navigate(tab);
  const settings = { label: isMac ? 'Réglages…' : 'Réglages', accelerator: 'CmdOrCtrl+,', click: go('settings') };
  const appMenu = {
    label: appName,
    submenu: [
      { role: 'about', label: `À propos de ${appName}` },
      { type: 'separator' },
      settings,
      { type: 'separator' },
      { role: 'services', label: 'Services' },
      { type: 'separator' },
      { role: 'hide', label: `Masquer ${appName}` },
      { role: 'hideOthers', label: 'Masquer les autres' },
      { role: 'unhide', label: 'Tout afficher' },
      { type: 'separator' },
      { role: 'quit', label: `Quitter ${appName}` }
    ]
  };
  const file = {
    label: 'Fichier',
    submenu: [
      { label: 'Nouvelle demande de devis', accelerator: 'CmdOrCtrl+N', click: go('pipeline') },
      { type: 'separator' },
      { label: 'Exporter une sauvegarde…', accelerator: 'CmdOrCtrl+Shift+E', click: exportData },
      ...(isMac ? [] : [{ type: 'separator' }, settings]),
      { type: 'separator' },
      isMac ? { role: 'close', label: 'Fermer la fenêtre' } : { role: 'quit', label: 'Quitter' }
    ]
  };
  const edit = {
    label: 'Édition',
    submenu: [
      { role: 'undo', label: 'Annuler' },
      { role: 'redo', label: 'Rétablir' },
      { type: 'separator' },
      { role: 'cut', label: 'Couper' },
      { role: 'copy', label: 'Copier' },
      { role: 'paste', label: 'Coller' },
      { role: 'selectAll', label: 'Tout sélectionner' }
    ]
  };
  const view = {
    label: isMac ? 'Présentation' : 'Affichage',
    submenu: [
      ...MODULES.map(([tab, label], i) => ({ label, click: go(tab), ...(i < 9 ? { accelerator: `CmdOrCtrl+${i + 1}` } : {}) })),
      { type: 'separator' },
      { role: 'resetZoom', label: 'Taille réelle' },
      { role: 'zoomIn', label: 'Agrandir' },
      { role: 'zoomOut', label: 'Réduire' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Plein écran' },
      // Developer tools only while developing, never in the installed app.
      ...(isDev ? [{ type: 'separator' }, { role: 'reload', label: 'Recharger' }, { role: 'toggleDevTools', label: 'Outils de développement' }] : [])
    ]
  };
  const windowMenu = {
    label: 'Fenêtre',
    ...(isMac ? { role: 'windowMenu' } : {}),
    submenu: isMac
      ? [{ role: 'minimize', label: 'Placer dans le Dock' }, { role: 'zoom', label: 'Zoom' }, { type: 'separator' }, { role: 'front', label: 'Tout ramener au premier plan' }]
      : [{ role: 'minimize', label: 'Réduire' }]
  };
  const help = {
    label: 'Aide',
    ...(isMac ? { role: 'help' } : {}),
    submenu: [{ label: 'Site One Sky', click: openSite }]
  };
  return [...(isMac ? [appMenu] : []), file, edit, view, windowMenu, help];
}

module.exports = { menuTemplate, MODULES };
