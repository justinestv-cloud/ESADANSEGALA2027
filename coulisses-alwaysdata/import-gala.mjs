import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const snapshot = JSON.parse(readFileSync(process.argv[2] || 'data/snapshot.json', 'utf8'));
const { data, revision } = snapshot;
if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(data?.tasks) || !Array.isArray(data?.volunteers)) {
  throw new Error('Export du gala incomplet ou invalide.');
}
const directory = resolve(process.env.GALA_DATA_DIR || 'data');
mkdirSync(directory, { mode: 0o700, recursive: true });
const db = new DatabaseSync(resolve(directory, 'gala.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS gala_state (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, revision INTEGER NOT NULL)');
db.prepare('INSERT INTO gala_state (id, data, revision) VALUES (1, ?, ?)').run(JSON.stringify(data), revision);
db.close();
console.log('Import effectué. Révision', revision, 'et', data.tasks.length, 'tâches.');
