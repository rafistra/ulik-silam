import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { token, kartuSfx, urutkan, cocokSemua, pakai } from '../sfx-pustaka.mjs';
import { cadangkan } from '../jjcore.mjs';

const kartu = (id, judul, deskripsi, prompt, lain = {}) => ({ id, jenis: 'sfx', status: 'disetujui', judul, deskripsi, prompt, berkas: [{ nama: `${id}.mp3`, url: `/x/${id}.mp3`, ada: true }], dipakai_di: [], ...lain });
const pustaka = [
  kartu('jangkrik-desis-lampu-minyak', 'Jangkrik, desis lampu minyak', 'night crickets, oil lamp hiss', 'Night crickets and the soft hiss of an oil lamp'),
  kartu('ketukan-pintu-kayu', 'Ketukan pintu kayu', 'knock wooden door', 'Three knocks on a wooden door'),
  kartu('ombak-pantai', 'Ombak pantai', 'waves beach', 'Waves on a sandy beach'),
  kartu('draf-jangkrik', 'Jangkrik malam', 'night crickets', 'Night crickets', { status: 'draf' }),
  kartu('tanpa-berkas', 'Jangkrik', 'night crickets', 'Night crickets', { berkas: [{ nama: 'a.mp3', url: '/a', ada: false }] }),
];

test('token membuang kata umum dan memangkas jamak', () => {
  assert.deepEqual(token('The night crickets, and a faint oil lamp'), ['night', 'cricket', 'oil', 'lamp']);
});

test('kartuSfx hanya kartu disetujui yang berkasnya ada', () => {
  assert.deepEqual(kartuSfx(pustaka).map((k) => k.id), ['jangkrik-desis-lampu-minyak', 'ketukan-pintu-kayu', 'ombak-pantai']);
});

test('urutkan menaruh kartu paling mirip di atas dan membuang yang tak cocok', () => {
  const h = urutkan([['night crickets, oil lamp flame', 2], ['Jangkrik malam dan desis lampu minyak', 2]], kartuSfx(pustaka));
  assert.equal(h[0].id, 'jangkrik-desis-lampu-minyak');
  assert.ok(!h.some((x) => x.id === 'ombak-pantai'));
  assert.deepEqual(h[0].berkas, [{ nama: 'jangkrik-desis-lampu-minyak.mp3', url: '/x/jangkrik-desis-lampu-minyak.mp3' }]);
});

test('cocokSemua memberi hasil per nomor SFX', () => {
  const k = { sfx: [{ nomor: 1, bunyi: 'Ketukan keras di pintu kayu', kataKunci: 'loud knock wooden door', prompt: 'Three heavy fist pounds on an old wooden door' }] };
  assert.equal(cocokSemua(k, pustaka)[1][0].id, 'ketukan-pintu-kayu');
});

test('pakai menyalin berkas dengan nama baku, mencadangkan yang lama, dan mencatat dipakai_di', () => {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'sfx-pustaka-'));
  const repo = path.join(akar, 'repo');
  const aset = path.join(akar, 'aset');
  fs.mkdirSync(path.join(repo, 'pustaka', 'sfx', 'ketukan-pintu-kayu'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'pustaka', 'sfx', 'ketukan-pintu-kayu', 'aset.json'), JSON.stringify({ id: 'ketukan-pintu-kayu', jenis: 'sfx', status: 'disetujui', file: ['ketuk.mp3'], dipakai_di: ['lain'] }));
  fs.mkdirSync(path.join(aset, 'pustaka', 'sfx', 'ketukan-pintu-kayu'), { recursive: true });
  fs.writeFileSync(path.join(aset, 'pustaka', 'sfx', 'ketukan-pintu-kayu', 'ketuk.mp3'), 'BARU');
  fs.mkdirSync(path.join(aset, 'proyek', 'p', 'sfx'), { recursive: true });
  fs.writeFileSync(path.join(aset, 'proyek', 'p', 'sfx', 'sfx-06-ketukan-keras-di-pintu-kayu.mp3'), 'LAMA');
  const k = { sfx: [{ nomor: 6, bunyi: 'Ketukan keras di pintu kayu' }] };

  const r = pakai({ slug: 'p', k, nomor: 6, id: 'ketukan-pintu-kayu', nama: 'ketuk.mp3', akarRepo: repo, asetDir: aset, cadangkan });
  assert.equal(r.berkas, 'sfx/sfx-06-ketukan-keras-di-pintu-kayu.mp3');
  assert.equal(fs.readFileSync(path.join(aset, 'proyek', 'p', r.berkas), 'utf8'), 'BARU');
  assert.equal(r.dicadangkan.length, 1);
  assert.equal(fs.readFileSync(path.join(aset, 'proyek', 'p', r.dicadangkan[0]), 'utf8'), 'LAMA');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(repo, 'pustaka', 'sfx', 'ketukan-pintu-kayu', 'aset.json'), 'utf8')).dipakai_di, ['lain', 'p']);

  assert.throws(() => pakai({ slug: 'p', k, nomor: 9, id: 'ketukan-pintu-kayu', akarRepo: repo, asetDir: aset, cadangkan }), /SFX 9/);
  assert.throws(() => pakai({ slug: 'p', k, nomor: 6, id: '../x', akarRepo: repo, asetDir: aset, cadangkan }), /tidak sah/);
  assert.throws(() => pakai({ slug: 'p', k, nomor: 6, id: 'ketukan-pintu-kayu', nama: 'lain.mp3', akarRepo: repo, asetDir: aset, cadangkan }), /bukan milik/);
  fs.rmSync(akar, { recursive: true, force: true });
});
