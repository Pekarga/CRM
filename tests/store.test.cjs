const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Store } = require('../electron/store.cjs');

test('enregistre, relit, numérote et sauvegarde', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aerodesk-'));
  const s = new Store(dir);
  s.upsert('clients', { name: 'Groupe Valmont' });
  const id = s.all().clients[0].id;
  s.upsert('clients', { id, city: 'Paris' });
  assert.equal(s.nextNumber('quote'), `D-${new Date().getFullYear()}-0001`);
  const again = new Store(dir);
  assert.equal(again.all().clients[0].name, 'Groupe Valmont');
  assert.equal(again.all().clients[0].city, 'Paris');
  assert.equal(fs.readdirSync(path.join(dir, 'sauvegardes')).length, 1);
  again.remove('clients', id);
  assert.equal(new Store(dir).all().clients.length, 0);
  assert.throws(() => s.upsert('inconnu', {}));
});
