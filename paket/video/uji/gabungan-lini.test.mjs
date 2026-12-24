import test from 'node:test';
import assert from 'node:assert/strict';
import { ujungGabungan, tampilLabel, sembunyikanSebelumnya, masukPelan, saringTeksLayar, PUDAR_GABUNGAN, MASUK_GABUNGAN, lamaKartuJudul } from '../src/lib/gabungan.ts';

const g = (posisi, label = true) => ({ posisi, label });

test('konstanta', () => {
  assert.equal(PUDAR_GABUNGAN, 30);
  assert.equal(MASUK_GABUNGAN, 12);
});

test('ujungGabungan: normal dan akhir memakai kartu penuh', () => {
  assert.deepEqual(ujungGabungan(1000, 105, null), { total: 1105, adaKartu: true });
  assert.deepEqual(ujungGabungan(1000, 105, g('akhir')), { total: 1105, adaKartu: true });
});

test('ujungGabungan: awal dan tengah tanpa kartu, pudar saja', () => {
  assert.deepEqual(ujungGabungan(1000, 105, g('tengah')), { total: 1030, adaKartu: false });
  assert.deepEqual(ujungGabungan(1000, 105, g('awal')), { total: 1030, adaKartu: false });
});

test('lamaKartuJudul: bawaan 2 dtk, bisa diatur per video', () => {
  const kartu = { tempat: 'sesudahHook', penanda: '', judul: 'J', keterangan: '' };
  assert.equal(lamaKartuJudul(null), 60);
  assert.equal(lamaKartuJudul({ ...g('lepas'), kartu }), 60);
  assert.equal(lamaKartuJudul({ ...g('lepas'), kartu: { ...kartu, durasi: 105 } }), 105);
});

test('tampilLabel', () => {
  assert.equal(tampilLabel(null), true);
  assert.equal(tampilLabel(g('awal', true)), true);
  assert.equal(tampilLabel(g('tengah', false)), false);
});

test('sembunyikanSebelumnya dan masukPelan', () => {
  for (const fn of [sembunyikanSebelumnya, masukPelan]) {
    assert.equal(fn(null), false);
    assert.equal(fn(g('awal')), false);
    assert.equal(fn(g('tengah')), true);
    assert.equal(fn(g('akhir')), true);
  }
});

test('saringTeksLayar: teks Bersambung dan penanda Part hanya untuk video lepasan', () => {
  const buka = ['Part 2: Makam di Ende', 'Ende, Flores, 1934'];
  const tutup = ['Bersambung ke Part 3'];
  assert.deepEqual(saringTeksLayar(buka, null), buka);
  assert.deepEqual(saringTeksLayar(tutup, null), tutup);
  assert.deepEqual(saringTeksLayar(buka, g('tengah')), ['Ende, Flores, 1934']);
  assert.deepEqual(saringTeksLayar(['Part 1: Telur'], g('awal')), []);
  for (const p of ['awal', 'tengah']) assert.deepEqual(saringTeksLayar(tutup, g(p)), []);
});
