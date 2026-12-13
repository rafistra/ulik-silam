import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { awalanCue, cekCue, namaBaku } from '../musik-cek.mjs';
import { cadangkan } from '../jjcore.mjs';

test('awalanCue mengenali c1, cue2, Cue-3, dan Cue1The tanpa tertukar nomor', () => {
  assert.ok(awalanCue('c1-MAP-hope-in-the-mist.m4a', 1));
  assert.ok(awalanCue('cue2-MAP-the-weight-of-silence.m4a', 2));
  assert.ok(awalanCue('Cue-3 watchful.mp3', 3));
  assert.ok(awalanCue('Cue1The Last Workday - usesuno.com.mp3', 1));
  assert.ok(awalanCue('C01 judul.wav', 1));
  assert.ok(!awalanCue('c10-judul.mp3', 1));
  assert.ok(!awalanCue('c1-judul.txt', 1));
  assert.ok(!awalanCue('cue-1-telur-dan-ibu-kos.m4a', 1));
  assert.ok(!awalanCue('cerita.mp3', 1));
});

test('cekCue memasang unduhan terbaru dengan nama baku dan mencadangkan yang lain', () => {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'musik-cek-'));
  const dir = path.join(akar, 'musik');
  fs.mkdirSync(dir);
  const k = { cueMusik: [{ nomor: 1, nama: 'Telur dan Ibu Kos' }, { nomor: 2, nama: 'Firasat dan Kebaya' }] };
  assert.equal(namaBaku(k.cueMusik[0]), 'cue-1-telur-dan-ibu-kos');

  assert.equal(cekCue({ akar, k, nomor: 1, cadangkan }).status, 'belum');

  fs.writeFileSync(path.join(dir, 'c1-lama.mp3'), 'LAMA');
  fs.utimesSync(path.join(dir, 'c1-lama.mp3'), new Date(2026, 0, 1), new Date(2026, 0, 1));
  fs.writeFileSync(path.join(dir, 'c1-baru.m4a'), 'BARU');
  fs.writeFileSync(path.join(dir, 'cue2-lain.m4a'), 'DUA');
  const r = cekCue({ akar, k, nomor: 1, cadangkan });
  assert.equal(r.status, 'dipasang');
  assert.equal(r.berkas, 'musik/cue-1-telur-dan-ibu-kos.m4a');
  assert.equal(r.dari, 'musik/c1-baru.m4a');
  assert.equal(fs.readFileSync(path.join(akar, r.berkas), 'utf8'), 'BARU');
  assert.deepEqual(r.lain, ['musik/c1-lama.mp3']);
  assert.ok(!fs.existsSync(path.join(dir, 'c1-lama.mp3')));
  assert.ok(fs.existsSync(path.join(dir, 'cue2-lain.m4a')), 'cue lain tidak tersentuh');

  assert.deepEqual(cekCue({ akar, k, nomor: 1, cadangkan }), { status: 'sudah', berkas: 'musik/cue-1-telur-dan-ibu-kos.m4a', dari: null, lain: [], dicadangkan: [] });

  fs.writeFileSync(path.join(dir, 'c1-ganti.mp3'), 'GANTI');
  const r2 = cekCue({ akar, k, nomor: 1, cadangkan });
  assert.equal(r2.berkas, 'musik/cue-1-telur-dan-ibu-kos.mp3');
  assert.equal(r2.dicadangkan.length, 1, 'berkas baku lama (.m4a) dipindah ke _lama');
  assert.ok(!fs.existsSync(path.join(dir, 'cue-1-telur-dan-ibu-kos.m4a')));

  assert.throws(() => cekCue({ akar, k, nomor: 9, cadangkan }), /Cue 9/);
  fs.rmSync(akar, { recursive: true, force: true });
});
