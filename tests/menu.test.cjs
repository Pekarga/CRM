const test = require('node:test');
const assert = require('node:assert');
const { menuTemplate, MODULES } = require('../electron/menu.cjs');

const build = (isMac, isDev = false) => {
  const calls = [];
  const t = menuTemplate({ appName: 'One Sky CRM', isMac, isDev, navigate: tab => calls.push(tab), exportData() {}, openSite() {} });
  return { t, calls };
};
const items = t => t.flatMap(m => m.submenu);

test('macOS: app menu first, with Réglages… on ⌘,', () => {
  const { t, calls } = build(true);
  assert.equal(t[0].label, 'One Sky CRM');
  const s = t[0].submenu.find(i => i.accelerator === 'CmdOrCtrl+,');
  assert.equal(s.label, 'Réglages…');
  s.click();
  assert.deepEqual(calls, ['settings']);
  assert.ok(t[0].submenu.some(i => i.role === 'quit'));
});

test('Windows: no app menu, Réglages and Quitter under Fichier', () => {
  const { t } = build(false);
  assert.equal(t[0].label, 'Fichier');
  assert.ok(t[0].submenu.some(i => i.accelerator === 'CmdOrCtrl+,'));
  assert.ok(t[0].submenu.some(i => i.role === 'quit'));
});

test('modules ⌘1 to ⌘9 match the app tabs, in order', () => {
  const { t, calls } = build(true);
  const mods = items(t).filter(i => /^CmdOrCtrl\+[1-9]$/.test(i.accelerator || ''));
  assert.equal(mods.length, 9);
  mods.forEach((m, i) => { assert.equal(m.accelerator, `CmdOrCtrl+${i + 1}`); assert.equal(m.label, MODULES[i][1]); m.click(); });
  assert.deepEqual(calls, MODULES.slice(0, 9).map(m => m[0]));
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/App.jsx'), 'utf8');
  for (const [k, label] of MODULES) assert.match(app, new RegExp(`\\['${k}', ['"]${label}['"]`), `${k} missing in App.jsx TABS`);
});

test('developer tools only in development', () => {
  assert.ok(!items(build(true).t).some(i => i.role === 'toggleDevTools'));
  assert.ok(items(build(true, true).t).some(i => i.role === 'toggleDevTools'));
});

test('no shortcut is used twice', () => {
  for (const mac of [true, false]) {
    const acc = items(build(mac).t).map(i => i.accelerator).filter(Boolean);
    assert.equal(new Set(acc).size, acc.length);
  }
});
