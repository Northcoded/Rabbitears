import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../lib/db.js';

test('a recording survives removal from one of its channels', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rabbit-library-'));
  const db = openDb(dir);
  try {
    const tape = { url: 'https://archive.org/download/example/video.mp4', title: 'Cartoons', duration: 1800 };
    db.library.syncChannel('ytv', [tape]);
    db.library.syncChannel('cartoons', [tape]);
    assert.equal(db.library.total(), 1);
    assert.equal(db.library.byChannel('ytv').length, 1);
    assert.equal(db.library.byChannel('cartoons').length, 1);
    assert.deepEqual(db.library.counts(), { cartoons: 1, ytv: 1 });
    db.library.syncChannel('cartoons', []);
    assert.equal(db.library.byChannel('ytv').length, 1);
    assert.equal(db.library.byChannel('cartoons').length, 0);
    db.library.syncChannel('ytv', []);
    assert.equal(db.library.total(), 0);
  } finally {
    db.raw.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
