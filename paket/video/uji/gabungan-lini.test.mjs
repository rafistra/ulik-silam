import test from 'node:test';
import assert from 'node:assert/strict';
import { ujungGabungan, tampilLabel, sembunyikanSebelumnya, masukPelan, PUDAR_GABUNGAN, MASUK_GABUNGAN } from '../src/lib/gabungan.ts';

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
