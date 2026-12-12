// Web version server (web/api.php): password, session and data rules. Skipped when PHP is absent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const hasPhp = spawnSync('php', ['-v']).status === 0;

test('api.php : mot de passe, session et données', { skip: !hasPhp && 'PHP absent' }, async t => {
  const home = mkdtempSync(join(tmpdir(), 'onesky-'));
  const web = join(home, 'public_html', 'crm');
  mkdirSync(web, { recursive: true });
  copyFileSync(new URL('../web/api.php', import.meta.url), join(web, 'api.php'));
  const port = 18000 + Math.floor(Math.random() * 1000);
  const srv = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', web], { stdio: 'ignore' });
  t.after(() => srv.kill());
  let cookie = '';
  const call = async (action, body, headers = { 'X-OneSky': '1' }) => {
    const res = await fetch(`http://127.0.0.1:${port}/api.php?action=${action}`, body === undefined ? { headers: { cookie } }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', cookie, ...headers }, body: JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, json: await res.json() };
  };
  for (let i = 0; i < 40; i++) { try { await call('status'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }

  assert.deepEqual((await call('status')).json, { setup: true, logged: false });
  assert.equal((await call('all')).status, 401);
  assert.equal((await call('setup', { password: 'court' })).status, 400);
  assert.equal((await call('setup', { password: 'motdepasse123' }, {})).status, 403, 'sans en-tête X-OneSky');
  assert.equal((await call('setup', { password: 'motdepasse123' })).status, 200);
  const again = await call('setup', { password: 'autremotdepasse' });
  assert.equal(again.status, 409, 'le mot de passe ne se recrée pas');

  // Data folder sits above public_html, never under the web root.
  assert.ok(existsSync(join(home, 'onesky-crm-data', 'config.json')));
  assert.ok(!existsSync(join(web, 'data')));

  let d = (await call('upsert', { collection: 'clients', item: { name: 'Test', extra: {}, tags: [] } })).json;
  assert.equal(d.clients.length, 1);
  assert.deepEqual(d.clients[0].extra, {}, '{} reste un objet');
  const id = d.clients[0].id;
  d = (await call('upsert', { collection: 'clients', item: { id, name: 'Test 2' } })).json;
  assert.equal(d.clients[0].name, 'Test 2'); assert.ok(d.clients[0].updatedAt);
  assert.equal((await call('upsert', { collection: 'pirate', item: {} })).status, 400);
  assert.match((await call('nextNumber', { kind: 'quote' })).json.number, /^D-\d{4}-0001$/);
  // Live traffic proxy: only the ADS-B networks' v2 API, never another address.
  for (const bad of ['https://evil.example/v2/point/1/2/3', 'http://api.airplanes.live/v2/point/1/2/3', 'https://api.airplanes.live/admin', 'https://api.airplanes.live/v2/point/1/2/3?x=1', 'file:///etc/passwd'])
    assert.equal((await call('traffic&url=' + encodeURIComponent(bad))).status, 400, bad);
  d = (await call('settings', { patch: { displayCurrency: 'USD' } })).json;
  assert.equal(d.settings.displayCurrency, 'USD'); assert.equal(d.settings.counters.quote, 1);
  d = (await call('remove', { collection: 'clients', id })).json;
  assert.equal(d.clients.length, 0);
  assert.equal((await call('replaceAll', { data: { nope: 1 } })).status, 400);
  d = (await call('replaceAll', { data: { clients: [{ id: 'a', name: 'A' }], settings: { displayCurrency: 'XOF' } } })).json;
  assert.equal(d.clients.length, 1); assert.deepEqual(d.deals, []); assert.equal(d.settings.rates.USD, 1.16);

  assert.equal((await call('password', { current: 'faux', next: 'nouveaumotdepasse' })).status, 403);
  assert.equal((await call('password', { current: 'motdepasse123', next: 'nouveaumotdepasse' })).status, 200);
  await call('logout', {});
  assert.equal((await call('all')).status, 401);
  assert.equal((await call('login', { password: 'motdepasse123' })).status, 401);
  assert.equal((await call('login', { password: 'nouveaumotdepasse' })).status, 200);
  assert.equal((await call('all')).json.clients[0].name, 'A');
});
