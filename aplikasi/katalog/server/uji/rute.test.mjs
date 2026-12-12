import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cocokRute, alihkanHash, menuAktif } from '../../src/rute-dasar.js';

test('cocokRute mengenali semua route PRD §1.7', () => {
  assert.equal(cocokRute('/').halaman, 'beranda');
  assert.equal(cocokRute('/proyek').halaman, 'proyek');
  assert.deepEqual(cocokRute('/proyek/pov-a').param, { slug: 'pov-a', bagian: null, agen: false });
  assert.deepEqual(cocokRute('/proyek/pov-a/naskah').param, { slug: 'pov-a', bagian: 'naskah', agen: false });
  assert.deepEqual(cocokRute('/proyek/pov-a/agen').param, { slug: 'pov-a', bagian: null, agen: true });
  assert.equal(cocokRute('/seri/baru').halaman, 'seri-baru');
  assert.equal(cocokRute('/proyek/baru').halaman, 'proyek-baru');
  assert.equal(menuAktif('proyek-baru'), 'proyek');
  assert.deepEqual(cocokRute('/seri/kos-putri').param, { slug: 'kos-putri', agen: false });
  assert.deepEqual(cocokRute('/seri/kos-putri/agen').param, { slug: 'kos-putri', agen: true });
  assert.equal(cocokRute('/kanal/ulik-malam').param.id, 'ulik-malam');
  assert.equal(cocokRute('/entah/apa').halaman, 'tidak-ada');
  assert.equal(menuAktif('seri-detail'), 'seri');
  assert.equal(menuAktif('kanal'), 'pengaturan');
});

test('alihkanHash memetakan alamat lama (FR-KRG-006)', () => {
  assert.equal(alihkanHash(''), null);
  assert.equal(alihkanHash('#/papan').ke, '/proyek?tampilan=papan');
  assert.equal(alihkanHash('#/katalog').ke, '/proyek?tampilan=kisi');
  assert.equal(alihkanHash('#/konsep/pov-a').ke, '/proyek/pov-a');
  assert.equal(alihkanHash('#/konsep/pov-a/ulikan').ke, '/proyek/pov-a/penutup');
  assert.equal(alihkanHash('#/konsep/pov-a/naskah').ke, '/proyek/pov-a/naskah');
  assert.equal(alihkanHash('#/seri').ke, '/seri');
  assert.equal(alihkanHash('#/seri/kos-putri').ke, '/seri/kos-putri');
  assert.equal(alihkanHash('#/pustaka/tokoh').ke, '/pustaka?jenis=tokoh');
  assert.equal(alihkanHash('#/alat').ke, '/alat');
  assert.equal(alihkanHash('#/alat/impor-metrik').ke, '/alat?alat=impor-metrik');
  assert.equal(alihkanHash('#/alat/potong/pov-a').ke, '/proyek/pov-a/aset');
  assert.equal(alihkanHash('#/identitas', 'ulik-malam', 'ulik-silam').ke, '/kanal/ulik-malam');
  assert.equal(alihkanHash('#/identitas', 'semua', 'ulik-silam').ke, '/kanal/ulik-silam');
  assert.deepEqual(alihkanHash('#/apa-ini'), { ke: '/', pesan: 'Alamat lama tidak dikenali, dibuka Beranda' });
});
