import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { originSah, jenisPeristiwa } from '../plugin.mjs';
import { statusGit } from '../git.mjs';
import { bacaPengaturan, ubahPengaturan } from '../pengaturan.mjs';
import { buatRegistriTugas } from '../tugas.mjs';
import { tulisKunciBerkas, versiBerkas, bacaYaml } from '../data.mjs';

test('originSah: hanya halaman katalog sendiri', () => {
  assert.equal(originSah({ headers: { host: '127.0.0.1:4174', origin: 'http://127.0.0.1:4174' } }), true);
  assert.equal(originSah({ headers: { host: '127.0.0.1:4174' } }), true);
  assert.equal(originSah({ headers: { host: '127.0.0.1:4174', origin: 'http://jahat.example' } }), false);
  assert.equal(originSah({ headers: { host: 'jahat.example', origin: 'http://jahat.example' } }), false);
});

test('jenisPeristiwa memetakan folder ke jenis dan slug', () => {
  assert.deepEqual(jenisPeristiwa('proyek/pov-a/proyek.yaml'), { jenis: 'proyek', slug: 'pov-a' });
  assert.deepEqual(jenisPeristiwa('seri/kos-putri/seri.yaml'), { jenis: 'seri', slug: 'kos-putri' });
  assert.deepEqual(jenisPeristiwa('merek/ulik-silam/tokens.json'), { jenis: 'kanal', slug: 'ulik-silam' });
  assert.equal(jenisPeristiwa('aset/proyek/x/ilustrasi/a.png').jenis, 'aset');
});

test('statusGit mengurai porcelain -z, termasuk rename; tanpa git = tidak ada', () => {
  const palsu = () => ({ status: 0, stdout: ' M proyek/a/proyek.yaml\0?? baru.txt\0R  lama.md\0asal.md\0' });
  assert.deepEqual(statusGit('/x', palsu).berkas, [
    { status: 'M', path: 'proyek/a/proyek.yaml' },
    { status: '??', path: 'baru.txt' },
    { status: 'R', path: 'lama.md' },
  ]);
  assert.deepEqual(statusGit('/x', () => ({ error: new Error('ENOENT') })), { ada: false, berkas: [] });
});

test('pengaturan: bawaan Gelap, nilai tidak sah ditolak, penulisan tersimpan', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pgt-')), 'pengaturan.local.json');
  assert.equal(bacaPengaturan(f).mode, 'gelap');
  assert.throws(() => ubahPengaturan({ mode: 'ungu' }, f), /tidak sah/);
  ubahPengaturan({ mode: 'terang', kanalTerakhir: 'semua' }, f);
  assert.equal(bacaPengaturan(f).mode, 'terang');
  assert.equal(bacaPengaturan(f).kanalTerakhir, 'semua');
});

test('registri tugas: daftar, perbarui, batalkan, akhiri', () => {
  const kabar = [];
  const r = buatRegistriTugas({ siarkan: (e, x) => kabar.push([e, x.status]) });
  let dibatal = false;
  const h = r.daftarkan({ jenis: 'render', nama: 'Render video', slug: 'a', kunci: 'render:a', batal: () => (dibatal = true) });
  h.perbarui({ log: 'baris 1', pesan: 'jalan' });
  assert.equal(r.berjalan('render:a').id, h.t.id);
  assert.equal(r.batalkan(h.t.id), true);
  assert.equal(dibatal, true);
  h.akhiri('dibatalkan', 'Dibatalkan.');
  assert.equal(r.semua()[0].status, 'dibatalkan');
  assert.equal(r.berjalan('render:a'), null);
  assert.ok(kabar.every(([e]) => e === 'tugas'));
});

test('tulisKunciBerkas: atomik, baris lain utuh, konflik versi ditolak', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yaml-')), 'proyek.yaml');
  fs.writeFileSync(f, 'judul: "A: B"\ntahap: Brief\ncatatan: lama\n');
  const v = versiBerkas(f);
  tulisKunciBerkas(f, { tahap: 'Aset', prioritas: 2 }, { versi: v });
  assert.equal(fs.readFileSync(f, 'utf8'), 'judul: "A: B"\ntahap: Aset\ncatatan: lama\nprioritas: 2\n');
  fs.utimesSync(f, new Date(), new Date(Date.now() + 5000));
  assert.throws(() => tulisKunciBerkas(f, { tahap: 'Brief' }, { versi: v }), (e) => e.status === 409);
  tulisKunciBerkas(f, { catatan: '42' });
  assert.equal(bacaYaml(f).catatan, '42');
});

test('tugas menunggu lalu berjalan, bisa dibatalkan saat menunggu', async () => {
  const { buatRegistriTugas } = await import('../tugas.mjs');
  const kabar = [];
  const r = buatRegistriTugas({ siarkan: (_, t) => kabar.push(t.status) });
  let batal = false;
  const h = r.daftarkan({ jenis: 'render', nama: 'Render', kunci: 'render:x', menunggu: true, batal: () => (batal = true) });
  assert.equal(h.t.status, 'menunggu');
  assert.ok(r.berjalan('render:x'));
  h.mulaikan();
  assert.equal(h.t.status, 'berjalan');
  assert.equal(r.batalkan(h.t.id), true);
  assert.equal(batal, true);
  h.akhiri('dibatalkan');
  assert.deepEqual(kabar, ['menunggu', 'berjalan', 'dibatalkan']);
});
