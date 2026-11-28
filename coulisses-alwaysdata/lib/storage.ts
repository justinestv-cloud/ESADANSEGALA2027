import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let connection: DatabaseSync | undefined;

export function database() {
  if (connection) return connection;
  const directory = resolve(process.env.GALA_DATA_DIR || 'data');
  mkdirSync(directory, { mode: 0o700, recursive: true });
  const db = new DatabaseSync(resolve(directory, 'gala.sqlite'));
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('CREATE TABLE IF NOT EXISTS gala_state (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, revision INTEGER NOT NULL)');
  connection = db;
  return db;
}
