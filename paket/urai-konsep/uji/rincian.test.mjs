import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uraiKonsep } from '../index.mjs';
import { rinciValidasi, rinciPesan } from '../rincian.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const asli = fs.readFileSync(path.join(AKAR, 'proyek/pov-satu-malam/KONSEP.md'), 'utf8');

test('masalah kolom naskah dan waktu adegan menunjuk baris, bagian, dan saran', () => {
  const rusak = asli.replace('| Adegan | Waktu | Visual | Narasi | Teks layar | Suara |', '| Adegan | Waktu | Visual | Narasi | Suara |').replace('| 1 | 0:00–0:09 |', '| 1 | nol |');
  const v = uraiKonsep(rusak, { sumber: 'uji' }).validasi;
  const r = rinciValidasi(v, rusak);
  assert.ok(r.masalah.length > 0);
  for (const x of r.masalah) {
    assert.ok(x.kode && x.pesan && x.saran, JSON.stringify(x));
  }
  const kolom = r.masalah.find((x) => x.kode === 'kolom-naskah');
  if (kolom) {
    assert.equal(kolom.bagian, 'Naskah adegan');
    assert.match(rusak.split('\n')[kolom.baris - 1], /^### Babak 1/);
    assert.match(kolom.saran, /Adegan, Waktu, Visual, Narasi, Teks layar, Suara/);
  }
});

test('bagian wajib hilang dan pesan tak dikenal', () => {
  const b = rinciPesan('Bagian wajib "## Kartu Ulikan" tidak ada.', asli);
  assert.equal(b.kode, 'bagian-wajib');
  assert.equal(b.bagian, 'Kartu Ulikan');
  assert.equal(b.baris, null);
  const r = rinciPesan('Adegan 3: kolom visual tidak diawali A. atau B.', asli);
  assert.equal(r.kode, 'adegan-visual');
  assert.match(asli.split('\n')[r.baris - 1], /^\| 3 \|/);
  assert.equal(rinciPesan('sesuatu yang baru', asli).kode, 'lain');
});
