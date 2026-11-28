// Lancer avec : node --import ./tests/alias.mjs tests/access.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = mkdtempSync(join(tmpdir(), 'gala-test-'));
process.env.GALA_DATA_DIR = dir;
process.env.GALA_EDITOR_PASSWORD = 'mot-de-passe-de-test-assez-long-0123456789';
process.env.GALA_ORIGIN = 'https://gala.test';
const seed = new DatabaseSync(join(dir, 'gala.sqlite'));
seed.exec('CREATE TABLE gala_state (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, revision INTEGER NOT NULL)');
const sale = { id: 's1', name: 'Crêpes', category: 'Restauration', unit: 'crêpe', quantity: 100, remaining: null, loss: 0, cost: 20, price: 2, notes: '' };
seed.prepare('INSERT INTO gala_state VALUES (1, ?, 46)').run(JSON.stringify({ name: 'Gala', tasks: [{ id: 'one' }], volunteers: [{ name: 'Private' }], sales: [sale] }));
seed.close();

const { GET, PUT } = await import('../app/api/state/route.ts');
const { sessionToken, sessionCookie } = await import('../lib/editor-auth.ts');
const cookie = sessionCookie + '=' + sessionToken(Date.now() + 3600_000);
const stored = () => { const db = new DatabaseSync(join(dir, 'gala.sqlite')); const r = db.prepare('SELECT data, revision FROM gala_state').get(); db.close(); return { data: JSON.parse(r.data), revision: r.revision }; };
const getRaw = (headers = {}) => GET(new Request('https://gala.test/coulisses/api/state', { headers }));
const get = () => getRaw({ cookie }).then(r => r.json());
function put(data, { revision = stored().revision, signed = true, origin = 'https://gala.test' } = {}) {
  return PUT(new Request('https://gala.test/coulisses/api/state', { method: 'PUT', headers: { ...(signed ? { cookie } : {}), origin, 'content-type': 'application/json' }, body: JSON.stringify({ data, revision }) }));
}
const base = { name: 'Gala', tasks: [{ id: 'two' }], volunteers: [] };

assert.equal((await getRaw()).status, 401, 'rien n’est lisible sans connexion');
assert.equal((await getRaw({ cookie: sessionCookie + '=' + sessionToken(Date.now() - 1000) })).status, 401, 'session expirée');
assert.equal((await getRaw({ cookie: sessionCookie + '=123.faux' })).status, 401, 'cookie falsifié');
assert.deepEqual((await get()).data.sales, [sale]);
assert.equal((await put(base, { signed: false })).status, 401);
assert.equal((await put(base, { origin: 'https://evil.test' })).status, 403);
assert.equal(stored().revision, 46);
assert.equal((await get()).canEdit, true);
assert.equal((await put(base)).status, 200);
assert.equal((await put(base, { revision: 46 })).status, 409);
assert.deepEqual(stored().data.sales, [sale], 'les ventes sont conservées quand une page ne les envoie pas');
console.log('PASS : site fermé sans connexion, connexion du bureau, origine contrôlée, conflits refusés, ventes conservées');

assert.equal((await put({ ...base, sales: [{ ...sale, remaining: 200 }] })).status, 400);
assert.equal((await put({ ...base, sales: [{ ...sale, price: -1 }] })).status, 400);
assert.equal((await put({ ...base, sales: [] })).status, 200);
assert.deepEqual(stored().data.sales, []);
console.log('PASS : produits validés et supprimables');

const lead = { Bar: 'Marie D.', Mambos: 'Karim B.' };
const volunteers = [{ id: 'v1', name: 'Léa', role: '', start: '', end: '', notes: '', pole: 'Bar' }];
assert.equal((await put({ ...base, volunteers, poleLeads: ['Marie'] })).status, 400);
assert.equal((await put({ ...base, volunteers, poleLeads: { Bar: 42 } })).status, 400);
assert.equal((await put({ ...base, volunteers, poleLeads: lead })).status, 200);
assert.equal((await put(base)).status, 200);
assert.deepEqual(stored().data.poleLeads, lead, 'les responsables sont conservés pour une ancienne page');
assert.deepEqual((await get()).data.poleLeads, lead);
console.log('PASS : responsables de pôle validés et conservés');

const tom = v => ({ ...base, volunteers: [{ id: 'v2', name: 'Tom', role: '', start: '', end: '', notes: '', pole: 'Mambos', ...v }] });
assert.equal((await put(tom({ phone: '06 12 34 56 78', email: 'tom@example.com', consent: true }))).status, 200);
assert.equal((await put(tom({ phone: '<script>' }))).status, 400);
assert.equal((await put(tom({ email: 'pas-un-mail' }))).status, 400);
assert.equal((await put(tom({ consent: 'oui' }))).status, 400);
assert.equal((await get()).data.volunteers[0].phone, '06 12 34 56 78');
console.log('PASS : coordonnées des bénévoles validées');

const doc = { id: 'd1', title: 'Programme', url: 'https://example.com/p.pdf', category: 'Organisation', notes: '' };
assert.equal((await put({ ...base, documents: [{ ...doc, url: 'javascript:alert(1)' }] })).status, 400);
assert.equal((await put({ ...base, documents: [doc] })).status, 200);
assert.equal((await put(base)).status, 200);
assert.deepEqual(stored().data.documents, [doc]);
console.log('PASS : documents validés et conservés');
rmSync(dir, { recursive: true, force: true });
