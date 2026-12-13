import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { terbilang, teksUcapan, sukuKata, ukuranUcapan } from '../ucapan.mjs';
import { catat, baca, kecepatanSuara, perkiraanDurasi, DETIK_PER_SUKU_BAWAAN } from '../kecepatan.mjs';

test('angka dan tahun dibaca sebagai kata', () => {
  assert.equal(terbilang(1929), 'seribu sembilan ratus dua puluh sembilan');
  assert.equal(terbilang(11), 'sebelas');
  assert.equal(terbilang(2026), 'dua ribu dua puluh enam');
  assert.equal(teksUcapan('[tense] 29 Desember 1929... polisi'), '29 Desember 1929... polisi'.replace('29 Desember 1929', 'dua puluh sembilan Desember seribu sembilan ratus dua puluh sembilan'));
  assert.equal(teksUcapan('1,5 meter, 40%, abad ke-17'), 'satu koma lima meter, empat puluh persen, abad ketujuh belas');
});

test('suku kata: diftong satu, singkatan dieja', () => {
  assert.equal(sukuKata('Soekarno'), 3);
  assert.equal(sukuKata('pantai'), 2);
  assert.equal(sukuKata('PNI'), 3);
  // tahun jauh lebih panjang diucapkan daripada satu kata
  assert.ok(ukuranUcapan('Juli 1927').suku > ukuranUcapan('Juli lalu').suku * 3);
});

test('kecepatan terukur dipakai; suara baru memakai cadangan hati-hati', () => {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'kec-'));
  const sampel = [1, 2, 3].map((n) => ({ adegan: n, teks: '[calm] Inggit menunggu di depan gerbang penjara.', detik: 3.2 }));
  const r = catat(akar, { voiceId: 'v1', voiceNama: 'Uji', model: 'eleven_v4_turbo', slug: 'p', sampel });
  assert.ok(r.terukur && r.sampel === 3);
  const isi = baca(akar);
  assert.equal(kecepatanSuara(isi, 'v1', 'eleven_v4_turbo').sumber, 'terukur');
  const baru = kecepatanSuara(isi, 'lain', 'eleven_v4_turbo');
  assert.equal(baru.terukur, false);
  assert.ok(baru.detikPerSuku >= DETIK_PER_SUKU_BAWAAN);
  // menimpa sampel adegan yang sama, bukan menambah
  catat(akar, { voiceId: 'v1', model: 'eleven_v4_turbo', slug: 'p', sampel: [{ adegan: 1, teks: 'satu dua', detik: 1 }] });
  assert.equal(Object.keys(baca(akar).suara['v1|eleven_v4_turbo'].sampel).length, 3);
  const k = { adegan: [{ nomor: 1, narasiSuara: '[calm] Inggit menunggu.' }, { nomor: 2, narasiSuara: '[calm] Lama sekali...' }], adeganHening: [2] };
  const p = perkiraanDurasi(k, kecepatanSuara(isi, 'v1', 'eleven_v4_turbo'));
  assert.ok(p.detik > 0.9 * 2 + 1.5 + 3.5);
  assert.ok(perkiraanDurasi(k, kecepatanSuara(isi, 'v1'), { 1: '[calm] Inggit menunggu di depan gerbang penjara Banceuy.' }).detik > p.detik);
});
