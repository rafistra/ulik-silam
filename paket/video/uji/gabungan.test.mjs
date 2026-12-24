import test from 'node:test';
import assert from 'node:assert/strict';
import {
  uraiGabungan,
  detikKlipJudul,
  kartuJudul,
  rencanaBagian,
  teksPenanda,
  periksaGabungan,
  segmenMutakhir,
  perluNormalUlang,
  versiBerikut,
  lapisanSampul,
} from '../gabungan.mjs';

const CONTOH = `# Gabungan: Sehelai Sarung

## Ringkasan

| Kolom | Isi |
| --- | --- |
| Judul sampul | Sehelai Sarung |
| Latar sampul | Surabaya |
| Kata kunci sampul | - |

## Kartu bab

| Bagian | Judul | Keterangan |
| --- | --- | --- |
| 1 | 3600 detik | Surabaya, 1978 |
| 2 | Tujuh Hari | Surabaya, 1979 |

## Judul, caption, dan hashtag
teks bebas | tidak diurai
`;

test('uraiGabungan membaca ringkasan dan kartu bab', () => {
  const r = uraiGabungan(CONTOH);
  assert.equal(r.judulSampul, 'Sehelai Sarung');
  assert.equal(r.latarSampul, 'Surabaya');
  assert.equal(r.kataKunciSampul, null);
  assert.equal(r.bab.length, 2);
  assert.deepEqual(r.bab[1], { nomor: 2, judul: 'Tujuh Hari', keterangan: 'Surabaya, 1979' });
});

test('uraiGabungan tahan CRLF', () => {
  assert.deepEqual(uraiGabungan(CONTOH.replace(/\n/g, '\r\n')), uraiGabungan(CONTOH));
});

test('rencanaBagian: posisi dan label', () => {
  const r = rencanaBagian([1, 2, 3].map((i) => ({ slug: 's' + i, lapisan: ['Rekaan'] })));
  assert.deepEqual(r.map((x) => x.posisi), ['awal', 'tengah', 'akhir']);
  assert.deepEqual(r.map((x) => x.label), [true, false, false]);
  const b = rencanaBagian([['Sejarah'], ['Rekaan'], ['Rekaan']].map((l, i) => ({ slug: 's' + i, lapisan: l })));
  assert.deepEqual(b.map((x) => x.label), [true, true, false]);
  const c = rencanaBagian([['Rekaan', 'Sejarah'], ['Rekaan', 'Sejarah']].map((l, i) => ({ slug: 's' + i, lapisan: l })));
  assert.deepEqual(c.map((x) => x.label), [true, false]);
});

test('teksPenanda', () => {
  assert.equal(teksPenanda('Bagian', 'bab', 2, 5), 'Bagian 2 dari 5');
  assert.equal(teksPenanda('Episode', 'bab', 2, 3), 'Episode 2 dari 3');
  assert.equal(teksPenanda('Bagian', 'sampul', 0, 5), 'Seri lengkap');
});

test('kartuJudul: judul seri sesudah hook di bagian 1, judul bab di depan bagian berikutnya', () => {
  const u = uraiGabungan(CONTOH);
  assert.deepEqual(kartuJudul(u, 0), { tempat: 'sesudahHook', penanda: 'Seri lengkap', judul: 'Sehelai Sarung', keterangan: 'Surabaya' });
  assert.deepEqual(kartuJudul(u, 1), { tempat: 'depan', penanda: '', judul: 'Tujuh Hari', keterangan: 'Surabaya, 1979' });
  const k = uraiGabungan(CONTOH.replace('| Kata kunci sampul | - |', '| Kata kunci sampul | - |\n| Keterangan judul | Surabaya, 1978–1998 |'));
  assert.equal(kartuJudul(k, 0).keterangan, 'Surabaya, 1978–1998');
});

test('periksaGabungan', () => {
  const meta = { akun: 'ulik-silam' };
  const ada = (s, akun = 'ulik-silam') => ({ slug: s, ada: true, akun });
  const urai = { judulSampul: 'X', bab: [{ nomor: 1 }, { nomor: 2 }] };
  assert.deepEqual(periksaGabungan(meta, [ada('a'), ada('b')], urai), []);
  assert.ok(periksaGabungan(meta, [ada('a')], { bab: [{ nomor: 1 }] }).join().includes('minimal 2'));
  const m = periksaGabungan(meta, [ada('a'), { slug: 'zzz', ada: false, akun: 'ulik-silam' }], urai).join();
  assert.ok(m.includes('tidak ada') && m.includes('zzz'));
  assert.ok(periksaGabungan(meta, [ada('a'), ada('b', 'ulik-malam')], urai).join().includes('akun'));
  assert.ok(periksaGabungan(meta, [ada('a', 'ulik-malam'), ada('b', 'ulik-malam')], urai).join().includes('akun'));
  assert.ok(periksaGabungan(meta, [ada('a'), ada('b')], { bab: [{ nomor: 1 }] }).join().includes('Kartu bab'));
  assert.ok(periksaGabungan(meta, [ada('a'), ada('b')], { bab: [{ nomor: 1 }, { nomor: 3 }] }).join().includes('Kartu bab'));
});

test('detikKlipJudul: adegan, kartu judul, crossfade, dan jeda setelan', () => {
  assert.equal(detikKlipJudul(10).toFixed(2), '13.50');
  assert.equal(detikKlipJudul(10, { jedaAkhir: 0.5 }, true).toFixed(2), '14.90');
  assert.equal(detikKlipJudul(10, {}, false, 3.5).toFixed(2), '15.00');
});

test('segmenMutakhir', () => {
  assert.equal(segmenMutakhir(null, [1]), false);
  assert.equal(segmenMutakhir(10, [5, 9]), true);
  assert.equal(segmenMutakhir(10, [5, 11]), false);
});

test('perluNormalUlang', () => {
  assert.equal(perluNormalUlang({ input_i: '-16.4', input_tp: '-2.0' }), false);
  assert.equal(perluNormalUlang({ input_i: '-17.2', input_tp: '-2' }), true);
  assert.equal(perluNormalUlang({ input_i: '-16', input_tp: '-1.2' }), true);
});

test('perluNormalUlang: ukuran tak terbaca (-inf) berarti normalisasi ulang', () => {
  assert.equal(perluNormalUlang({ input_i: '-inf', input_tp: '-inf' }), true);
});

test('periksaGabungan: akun kosong dianggap ulik-silam', () => {
  const urai = { judulSampul: 'X', bab: [{ nomor: 1 }, { nomor: 2 }] };
  const dua = (akun) => [{ slug: 'a', ada: true, akun }, { slug: 'b', ada: true, akun }];
  assert.deepEqual(periksaGabungan({}, dua('ulik-silam'), urai, 'ulik-silam'), []);
  assert.deepEqual(periksaGabungan({}, dua(undefined), urai), []);
});

test('versiBerikut', () => {
  assert.equal(versiBerikut([], 'g'), 'v1');
  assert.equal(versiBerikut(['g-2026-12-10-v1.mp4', 'g-2026-12-11-v3-mentah.mp4', 'lain-v9.mp4'], 'g'), 'v4');
});

test('lapisanSampul: gabungan unik maks. 2, Rekaan selalu ikut dan pertama', () => {
  assert.deepEqual(lapisanSampul([['Rekaan'], ['Rekaan']]), ['Rekaan']);
  assert.deepEqual(lapisanSampul([['Sejarah'], ['Rekaan', 'Sejarah']]), ['Rekaan', 'Sejarah']);
  assert.deepEqual(lapisanSampul([['Sejarah'], ['Legenda'], ['Rekaan']]), ['Rekaan', 'Sejarah']);
  assert.deepEqual(lapisanSampul([['Sejarah'], ['Legenda'], ['Mitos']]), ['Sejarah', 'Legenda']);
});
