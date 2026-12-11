import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slugBagian, rencanakanSeri } from '../seri.mjs';

test('slug bagian memakai sebutan kanal', () => {
  assert.equal(slugBagian('kisah-x', 'Part', 2), 'kisah-x-part-2');
  assert.equal(slugBagian('malam-kos', 'Episode', 1), 'malam-kos-episode-1');
});

test('rencana seri memeriksa isian tanpa menulis', () => {
  const r = rencanakanSeri({ kanal: 'ulik-malam', nama: '', slug: 'kos', jumlah: 9 });
  assert.equal(r.galat.nama, 'Nama seri wajib diisi.');
  assert.equal(r.galat.slug, 'Slug diawali malam-');
  assert.match(r.galat.jumlah, /antara 3 dan 7/);
  const ok = rencanakanSeri({ kanal: 'ulik-silam', nama: 'Uji', slug: 'zz-uji-tak-ditulis', skill: 'pov-sejarah', jumlah: 2 });
  assert.equal(ok.galat, null);
  assert.deepEqual(ok.bagian.map((b) => b.slug), ['zz-uji-tak-ditulis-part-1', 'zz-uji-tak-ditulis-part-2']);
});
