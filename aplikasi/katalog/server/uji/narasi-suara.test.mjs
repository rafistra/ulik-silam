import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as data from '../data.mjs';

// Memakai proyek nyata yang punya KONSEP.md; berkas narasi-suara.json dicadangkan dan dikembalikan.
const slug = data.slugProyek().find((s) => data.konsep(s)?.hasil?.adegan?.some((a) => a.narasiSuara?.trim() && a.narasiSuara.trim() !== '-'));

test('simpanNarasiSuara menyimpan, membaca, dan menghapus teks pengganti', { skip: !slug && 'tidak ada proyek dengan narasi' }, () => {
  const file = data.fileNarasiSuara(slug);
  const cadangan = fs.existsSync(file) ? fs.readFileSync(file) : null;
  try {
    if (fs.existsSync(file)) fs.unlinkSync(file);
    const a = data.konsep(slug).hasil.adegan.find((x) => x.narasiSuara?.trim() && x.narasiSuara.trim() !== '-');
    const r = data.simpanNarasiSuara(slug, a.nomor, '[whispers] Uji teks.\r\n', { versi: '' });
    assert.equal(r.narasiSuara[a.nomor], '[whispers] Uji teks.');
    assert.deepEqual(data.narasiSuara(slug), { [a.nomor]: '[whispers] Uji teks.' });
    // Versi lama → konflik.
    assert.throws(() => data.simpanNarasiSuara(slug, a.nomor, 'x', { versi: '' }), (e) => e.konflik);
    // Sama dengan naskah → dihapus; berkas kosong dibuang.
    data.simpanNarasiSuara(slug, a.nomor, a.narasiSuara, { versi: r.versiNarasi });
    assert.equal(fs.existsSync(file), false);
    assert.throws(() => data.simpanNarasiSuara(slug, 99999, 'x'), /tidak ada/);
    assert.throws(() => data.simpanNarasiSuara(slug, a.nomor, 'x'.repeat(5001)), /5\.000/);
  } finally {
    if (cadangan) fs.writeFileSync(file, cadangan);
    else if (fs.existsSync(file)) fs.unlinkSync(file);
  }
});
