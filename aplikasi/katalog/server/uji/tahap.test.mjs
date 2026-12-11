import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nilaiGerbang, periksaTautan } from '../tahap.mjs';

const TAHAP = ['Bank ide', 'Brief', 'Naskah terverifikasi', 'Aset', 'Rakit & render', 'Tayang', 'Evaluasi'];
const p = (slug, tahap, extra = {}) => ({ slug, judul: slug.toUpperCase(), tahap, format: 'POV', ...extra });
const g = (o) => nilaiGerbang({ tahap: TAHAP, semua: [], ...o });

test('slot penuh selalu menolak, Gabungan tidak dihitung', () => {
  const semua = [p('a', 'Aset'), p('b', 'Rakit & render'), p('c', 'Rakit & render', { format: 'Gabungan' })];
  const r = g({ proyek: p('x', 'Naskah terverifikasi'), ke: 'Aset', semua });
  assert.equal(r.tolak.kode, 'slot-penuh');
  assert.equal(r.tolak.pesan, 'Slot kerja penuh: A dan B. Kembalikan salah satunya dulu.');
  assert.deepEqual(g({ proyek: p('x', 'Naskah terverifikasi'), ke: 'Aset', semua: semua.slice(1) }), {});
  assert.deepEqual(g({ proyek: p('g', 'Bank ide', { format: 'Gabungan' }), ke: 'Rakit & render', semua }), {});
});

test('masalah kontrak menolak masuk Aset dengan tautan', () => {
  const r = g({ proyek: p('x', 'Naskah terverifikasi'), ke: 'Aset', masalah: 3 });
  assert.equal(r.tolak.pesan, 'KONSEP.md punya 3 masalah kontrak. Perbaiki dulu sebelum produksi.');
  assert.equal(r.tolak.tautan, '/proyek/x#kontrak');
});

test('aset kurang, tayang, evaluasi, dan mundur minta konfirmasi', () => {
  assert.equal(g({ proyek: p('x', 'Aset'), ke: 'Rakit & render', asetKurang: 4 }).konfirmasi.kode, 'aset-kurang');
  assert.equal(g({ proyek: p('x', 'Rakit & render'), ke: 'Tayang' }).konfirmasi.kode, 'tayang-belum-siap');
  assert.deepEqual(g({ proyek: p('x', 'Rakit & render'), ke: 'Tayang', renderFinal: true, tautanTerisi: true }), {});
  assert.equal(g({ proyek: p('x', 'Tayang'), ke: 'Evaluasi' }).konfirmasi.label, 'Pindah tanpa metrik');
  assert.equal(g({ proyek: p('x', 'Aset'), ke: 'Brief' }).konfirmasi.pesan, 'Pindahkan ke Brief? Slot kerja proyek ini dilepas.');
  assert.equal(g({ proyek: p('x', 'Brief'), ke: 'Brief' }).tolak.kode, 'sama');
});

test('periksaTautan', () => {
  assert.equal(periksaTautan({}), 'Isi minimal satu tautan.');
  assert.equal(periksaTautan({ tiktok: 'tiktok.com/x' }), 'Tautan harus diawali https://');
  assert.equal(periksaTautan({ tiktok: 'https://tiktok.com/x', shorts: '' }), null);
});
