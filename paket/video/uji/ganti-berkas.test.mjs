import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gantiBerkas } from '../ganti-berkas.mjs';

test('mengganti berkas lama yang sedang dibuka program lain', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ganti-berkas-'));
  const lama = path.join(dir, 'video.mp4');
  const baru = path.join(dir, 'baru.mp4');
  fs.writeFileSync(lama, 'lama');
  fs.writeFileSync(baru, 'baru');
  const fd = fs.openSync(lama, 'r');
  try {
    gantiBerkas(baru, lama);
    assert.equal(fs.readFileSync(lama, 'utf8'), 'baru');
    assert.equal(fs.existsSync(baru), false);
  } finally {
    fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
