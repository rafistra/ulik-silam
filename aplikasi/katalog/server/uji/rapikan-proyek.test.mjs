import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as data from '../data.mjs';
import { adaUrungkan } from '../rapikan.mjs';

const { AKAR } = data;
const meta = (s) => data.bacaYaml(path.join(AKAR, 'proyek', s, 'proyek.yaml'));
const semua = data.slugProyek();
const sudahAda = (s) => fs.existsSync(path.join(data.asetDir(), 'proyek', s));
const arsip = semua.find((s) => {
  const m = meta(s);
  if (!m.arsip_lama || sudahAda(s) || fs.existsSync(path.join(AKAR, 'proyek', s, 'CAROUSEL.md')) || m.format === 'Gabungan') return false;
  const r = data.rapikanProyek(s);
  return r.akarAset && !r.tulis;
});

describe('rapikanProyek (hanya baca)', () => {
  it('pov-7-hari didukung dan bisa ditulis', () => {
    const r = data.rapikanProyek('pov-7-hari');
    assert.equal(r.didukung, true);
    assert.equal(r.tulis, true);
    assert.equal(r.k.adegan.length, 17);
    assert.equal(r.akun, 'ulik-silam');
  });
  it('carousel tidak didukung', () => {
    const c = semua.find((s) => meta(s).format === 'Carousel' || fs.existsSync(path.join(AKAR, 'proyek', s, 'CAROUSEL.md')));
    if (!c) return;
    const r = data.rapikanProyek(c);
    assert.equal(r.didukung, false);
    assert.match(data.pindaiRapikan(c).pesan, /Rapikan belum mendukung jenis proyek ini/);
  });
  it('proyek arsip: tulis false', { skip: !arsip }, () => {
    const r = data.rapikanProyek(arsip);
    assert.equal(r.tulis, false);
    assert.equal(data.pindaiRapikan(arsip).tulis, false);
  });
});

describe('simpanRapikan', () => {
  it('ditolak untuk proyek arsip', { skip: !arsip }, () => {
    assert.throws(() => data.simpanRapikan(arsip, []), /Folder aset proyek ini hanya bisa dibaca/);
    assert.throws(() => data.urungkanRapikan(arsip), /hanya bisa dibaca/);
    assert.throws(() => data.abaikanRapikan(arsip, ['ilustrasi/x.png']), /hanya bisa dibaca/);
  });
});

describe('alur tulis di folder sementara', () => {
  const lama = process.env.ASET_DIR;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rapikan-proyek-'));
  const slug = 'pov-7-hari';
  const dir = path.join(tmp, 'proyek', slug);
  fs.mkdirSync(path.join(dir, 'ilustrasi'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'narasi'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'ilustrasi', 'liar.png'), 'x');
  process.env.ASET_DIR = tmp;
  after(() => {
    if (lama === undefined) delete process.env.ASET_DIR;
    else process.env.ASET_DIR = lama;
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('pindai memberi url dan usulan, simpan, urungkan', () => {
    const p = data.pindaiRapikan(slug);
    assert.equal(p.didukung, true);
    assert.equal(p.tulis, true);
    assert.equal(p.konsepTerbaca, true);
    assert.equal(p.bisaUrungkan, false);
    assert.equal(p.berkas.length, 1);
    assert.equal(p.berkas[0].url, `/media/aset/proyek/${slug}/ilustrasi/liar.png`);
    assert.equal(p.usulan.length, 1);
    const adegan = p.slot.find((s) => s.jenis === 'adegan');
    const r = data.simpanRapikan(slug, [{ folder: 'ilustrasi', nama: 'liar.png', tindakan: 'pakai', slot: adegan.id }]);
    assert.equal(r.ok, true);
    assert.equal(r.jumlah, 1);
    assert.deepEqual(r.turunan, { narasi: false, dialog: false });
    assert.ok(fs.existsSync(path.join(dir, 'ilustrasi', `${adegan.dasarNama}.png`)));
    assert.equal(adaUrungkan(dir), true);
    assert.equal(data.pindaiRapikan(slug).bisaUrungkan, true);
    assert.equal(data.urungkanRapikan(slug).jumlah, 1);
    assert.ok(fs.existsSync(path.join(dir, 'ilustrasi', 'liar.png')));
    assert.equal(data.pindaiRapikan(slug).bisaUrungkan, false);
  });
  it('lembarLama mendaftar gambar ilustrasi/lembar/ tanpa menulis apa pun', () => {
    fs.mkdirSync(path.join(dir, 'ilustrasi', 'lembar'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'ilustrasi', 'lembar', 'Sumirah Lama.png'), 'x');
    fs.writeFileSync(path.join(dir, 'ilustrasi', 'lembar', 'bukan.txt'), 'x');
    const p = data.pindaiRapikan(slug);
    assert.deepEqual(p.lembarLama, [{ nama: 'Sumirah Lama', url: `/media/aset/proyek/${slug}/ilustrasi/lembar/Sumirah%20Lama.png` }]);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'ilustrasi', 'lembar')).sort(), ['Sumirah Lama.png', 'bukan.txt']);
  });
  it('narasi atau dialog yang baru terisi memunculkan pengingat alat', () => {
    const babak = data.pindaiRapikan(slug).slot.find((s) => s.jenis === 'babak');
    fs.writeFileSync(path.join(dir, 'narasi', 'vo-baru.mp3'), 'x');
    const r = data.simpanRapikan(slug, [{ folder: 'narasi', nama: 'vo-baru.mp3', tindakan: 'pakai', slot: babak.id }]);
    assert.deepEqual(r.turunan, { narasi: true, dialog: false });
    data.urungkanRapikan(slug);
    fs.rmSync(path.join(dir, 'narasi', 'vo-baru.mp3'));
  });
  it('abaikan menyembunyikan berkas', () => {
    data.abaikanRapikan(slug, ['ilustrasi/liar.png']);
    assert.equal(data.pindaiRapikan(slug).berkas.length, 0);
  });
  it('slug tidak dikenal: null (404 di rute)', () => {
    const r = data.pindaiRapikan('pov-7-hari-tidak-ada-xyz');
    assert.equal(r, null);
  });
});

describe('adaUrungkan', () => {
  it('false bila tanpa catatan', () => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'rapikan-ada-'));
    assert.equal(adaUrungkan(t), false);
    fs.rmSync(t, { recursive: true, force: true });
  });
});
