// Lancer avec : node --import ./tests/alias.mjs tests/access.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = mkdtempSync(join(tmpdir(), 'gala-test-'));
process.env.GALA_DATA_DIR = dir;
process.env.GALA_EDITOR_PASSWORD = 'Danse2027';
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

// Mot de passe court accepté, clé de session indépendante, sessions fermées si le mot de passe change.
const auth = await import('../lib/editor-auth.ts');
assert.equal(auth.passwordMatches('Danse2027'), true);
assert.equal(auth.passwordMatches('danse2027'), false);
assert.equal(auth.passwordMatches(''), false);
const { readFileSync, statSync } = await import('node:fs');
assert.match(readFileSync(join(dir, 'session-secret'), 'utf8'), /^[0-9a-f]{64}$/);
assert.equal(statSync(join(dir, 'session-secret')).mode & 0o777, 0o600);
const token = auth.sessionToken(Date.now() + 3600_000);
assert.ok(!token.includes('Danse2027'));
assert.equal(auth.validSession(token), true);
process.env.GALA_EDITOR_PASSWORD = 'NouveauMotDePasse';
assert.equal(auth.validSession(token), false, 'changer le mot de passe ferme les sessions');
process.env.GALA_EDITOR_PASSWORD = 'court';
assert.equal(auth.passwordMatches('court'), false, 'moins de 8 caractères : refusé');
assert.equal(auth.sessionToken(Date.now() + 1000), '');
process.env.GALA_EDITOR_PASSWORD = 'Opéra@2027'.normalize('NFC');
assert.equal(auth.passwordMatches('Opéra@2027'.normalize('NFD')), true, 'é composé ou décomposé');
assert.equal(auth.passwordMatches('Opera@2027'), false);
console.log('PASS : mot de passe court, clé de session séparée, sessions fermées au changement');

// Blocage après 5 mots de passe faux depuis la même adresse.
process.env.GALA_EDITOR_PASSWORD = 'Danse2027';
const login = await import('../app/connexion/route.ts');
const attempt = (password, ip = '203.0.113.7') => login.POST(new Request('https://gala.test/coulisses/connexion', { method: 'POST',
  headers: { origin: 'https://gala.test', 'x-forwarded-for': ip, 'content-type': 'application/x-www-form-urlencoded' }, body: 'password=' + encodeURIComponent(password) }));
const ok = await attempt('Danse2027');
assert.equal(ok.headers.get('location'), '/coulisses/'); assert.match(ok.headers.get('set-cookie'), /gala_session=/);
for (let i = 0; i < 4; i++) assert.equal((await attempt('faux')).headers.get('location'), '/coulisses/connexion?erreur');
assert.equal((await attempt('faux')).headers.get('location'), '/coulisses/connexion?bloque');
assert.equal((await attempt('Danse2027')).headers.get('location'), '/coulisses/connexion?bloque', 'même le bon mot de passe attend 15 minutes');
assert.equal((await attempt('Danse2027', '198.51.100.1')).headers.get('location'), '/coulisses/', 'une autre adresse n’est pas bloquée');
console.log('PASS : connexion, blocage après 5 essais pendant 15 minutes');
rmSync(dir, { recursive: true, force: true });
