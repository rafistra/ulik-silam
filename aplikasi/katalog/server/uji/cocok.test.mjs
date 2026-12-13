import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AKAR } from '../data.mjs';
import { uraiKonsep } from '../../../../paket/urai-konsep/index.mjs';
import { daftarSlot, polaBaku, cocokkan, JENIS_GAMBAR, JENIS_KLIP, JENIS_AUDIO } from '../cocok.mjs';

const konsep = (slug) => uraiKonsep(fs.readFileSync(path.join(AKAR, 'proyek', slug, 'KONSEP.md'), 'utf8'), { sumber: slug });
const k = konsep('pov-7-hari');
const slot = daftarSlot(k);
const ada = (id) => slot.find((s) => s.id === id);
const b = (folder, nama, o = {}) => ({ folder, nama, mtimeMs: 0, durasi: null, petunjukTeks: null, ...o });
const satu = (berkas, terisi = {}) => cocokkan([berkas], slot, terisi)[0];

describe('daftarSlot', () => {
  it('17 slot adegan, adegan-09 berlabel dan berteks visual', () => {
    assert.equal(slot.filter((s) => s.jenis === 'adegan').length, 17);
    const s = ada('adegan-09');
    assert.match(s.label, /^Adegan 9 · /);
    assert.equal(s.folder, 'ilustrasi');
    assert.ok(s.teks.includes(k.adegan.find((a) => a.nomor === 9).visual));
  });
  it('cue-2 dan sfx-06', () => {
    assert.equal(ada('cue-2').dasarNama, 'cue-2-becak-bercat-baru');
    assert.equal(ada('cue-2').durasiPerkiraan, 85);
    assert.equal(ada('sfx-06').dasarNama, 'sfx-06-tangis-bayi-lemah');
    assert.ok(ada('sfx-06').teks.includes('A baby crying weakly'));
  });
  it('lembar dan sampul', () => {
    assert.ok(ada('lembar-sumirah'));
    assert.ok(ada('sampul'));
  });
  it('narasi per babak dengan durasi dari jumlah kata', () => {
    for (let n = 1; n <= 6; n++) {
      const kata = k.adegan.filter((a) => a.babak === n).reduce((s, a) => s + a.kata, 0);
      assert.equal(ada(`babak-${n}`).durasiPerkiraan, Math.round((kata / 132.5) * 60 * 10) / 10);
    }
    assert.ok(ada('babak-4').adeganBabak.includes(9));
    assert.equal(ada('adegan-09').adeganBabak, undefined);
  });
  it('adegan bunyi kunci atau tanpa narasi tidak punya slot narasi', () => {
    const m = daftarSlot(konsep('malam-tali-pocong-1-makam'));
    assert.ok(m.find((s) => s.id === 'narasi-01'));
    for (const a of konsep('malam-tali-pocong-1-makam').adegan.filter((a) => a.bunyiKunci || !a.narasi)) {
      assert.equal(m.find((s) => s.id === `narasi-${String(a.nomor).padStart(2, '0')}`), undefined);
    }
    assert.ok(m.find((s) => s.id === 'dialog-02-1' && s.folder === 'narasi/dialog' && s.dasarNama === 'adegan-02-1'));
  });
});

describe('polaBaku', () => {
  it('cocok dengan nama baku', () => {
    assert.ok(polaBaku('ilustrasi').test('adegan-07.PNG'));
    assert.ok(polaBaku('ilustrasi').test('adegan-07.mp4'));
    assert.ok(polaBaku('narasi').test('babak-2-a.mp3'));
    assert.ok(polaBaku('musik').test('cue-2-becak-bercat-baru.wav'));
    assert.ok(polaBaku('sfx').test('sfx-06-tangis-bayi-lemah.mp3'));
    assert.ok(polaBaku('ilustrasi').test('lembar-sumirah.jpg'));
    assert.ok(polaBaku('narasi/dialog').test('adegan-05-2.mp3'));
  });
  it('tidak cocok dengan nama liar', () => {
    assert.ok(!polaBaku('ilustrasi').test('Gemini_Generated_Image_k2x8.png'));
    assert.ok(!polaBaku('musik').test('Becak Bercat Baru (1).mp3'));
  });
  it('ekstensi', () => {
    assert.ok(JENIS_GAMBAR.test('A.PNG') && JENIS_KLIP.test('a.MP4') && JENIS_AUDIO.test('a.Mp3'));
    assert.ok(!JENIS_AUDIO.test('a.png'));
  });
});

describe('cocokkan', () => {
  it('nomor di nama', () => {
    const u = satu(b('ilustrasi', 'scene 7.png'));
    assert.equal(u.slot, 'adegan-07');
    assert.equal(u.keyakinan, 'yakin');
    assert.equal(u.sumber, 'aturan');
  });
  it('angka di nama: hanya kata kunci atau nama polos yang yakin', () => {
    const tgl = satu(b('ilustrasi', 'ChatGPT Image Dec 11, 2026, 10_30_15 AM.png'));
    assert.equal(tgl.keyakinan, 'cek');
    assert.equal(tgl.slot, null);
    const u = satu(b('ilustrasi', 'untitled 3.png'));
    assert.equal(u.keyakinan, 'tebakan');
    assert.equal(u.slot, 'adegan-03');
    assert.match(u.alasan, /3/);
    const p = satu(b('ilustrasi', '07.png'));
    assert.equal(p.slot, 'adegan-07');
    assert.equal(p.keyakinan, 'yakin');
    assert.equal(satu(b('ilustrasi', 'scene 7.png')).keyakinan, 'yakin');
    assert.equal(satu(b('ilustrasi', 'Screenshot 2026-12-11.png')).keyakinan, 'cek');
  });
  it('shot di dalam kata screenshot bukan kata kunci', () => {
    const u = satu(b('ilustrasi', 'Screenshot 3.png'));
    assert.equal(u.keyakinan, 'tebakan');
    assert.equal(u.slot, 'adegan-03');
  });
  it('angka tebakan ke slot terisi menjadi cek', () => {
    const u = satu(b('ilustrasi', 'untitled 3.png'), { 'adegan-03': ['adegan-03.png'] });
    assert.equal(u.slot, 'adegan-03');
    assert.equal(u.keyakinan, 'cek');
    assert.match(u.alasan, /slot sudah terisi/);
  });
  it('awalan vo_NN hanya tebakan', () => {
    const u = satu(b('narasi', 'vo_07_calm_hari_keempat.mp3'));
    assert.equal(u.slot, 'narasi-07');
    assert.equal(u.keyakinan, 'tebakan');
    assert.match(u.alasan, /nomor 7/);
  });
  it('petunjukTeks manifest mengalahkan awalan nomor', () => {
    const a9 = k.adegan.find((a) => a.nomor === 9);
    const u = satu(b('narasi', 'vo_07_calm_hari_keempat.mp3', { petunjukTeks: `[calm] ${a9.narasi}` }));
    assert.equal(u.slot, 'narasi-09');
    assert.equal(u.keyakinan, 'yakin');
  });
  it('urutan pembuatan', () => {
    const terisi = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`adegan-0${n}`, [`adegan-0${n}.png`]]));
    const r = cocokkan([1, 2, 3].map((i) => b('ilustrasi', `Gemini_Generated_Image_${i}abc.png`, { mtimeMs: i * 1000 })), slot, terisi);
    assert.deepEqual(r.map((x) => x.slot), ['adegan-07', 'adegan-08', 'adegan-09']);
    for (const x of r) {
      assert.equal(x.keyakinan, 'tebakan');
      assert.match(x.alasan, /urutan dibuat/);
    }
  });
  it('bentrok urutan ditandai cek', () => {
    const r = cocokkan(
      [b('ilustrasi', 'adegan 3.png', { mtimeMs: 5000 }), b('ilustrasi', 'Gemini_Generated_Image_old.png', { mtimeMs: 1000 })],
      slot,
      { 'adegan-01': ['x.png'], 'adegan-02': ['x.png'] },
    );
    assert.equal(r[0].keyakinan, 'yakin');
    assert.equal(r[1].slot, 'adegan-04');
    assert.equal(r[1].keyakinan, 'cek');
  });
  it('judul lagu dan varian', () => {
    const r = cocokkan([b('musik', 'Becak Bercat Baru.mp3'), b('musik', 'Becak Bercat Baru (1).mp3')], slot, {});
    for (const x of r) {
      assert.equal(x.slot, 'cue-2');
      assert.equal(x.keyakinan, 'cek');
      assert.equal(x.alasan, 'beberapa berkas cocok; pilih satu');
    }
  });
  it('satu berkas ke slot kosong tetap yakin; varian ke slot terisi sudah cek karena terisi', () => {
    assert.equal(satu(b('musik', 'Becak Bercat Baru.mp3')).keyakinan, 'yakin');
    const r = cocokkan([b('musik', 'Becak Bercat Baru.mp3'), b('musik', 'Becak Bercat Baru (1).mp3')], slot, { 'cue-2': ['musik/cue-2-becak-bercat-baru.mp3'] });
    for (const x of r) assert.match(x.alasan, /slot sudah terisi/);
  });
  it('teks prompt SFX', () => {
    const u = satu(b('sfx', 'A baby crying weakly and briefly in hot midday heat.mp3'));
    assert.equal(u.slot, 'sfx-06');
    assert.equal(u.keyakinan, 'yakin');
    assert.match(u.alasan, /teks prompt/);
  });
  it('tanpa petunjuk', () => {
    const u = satu(b('sfx', 'untitled (3).mp3'));
    assert.equal(u.slot, null);
    assert.equal(u.keyakinan, 'cek');
  });
  it('petunjuk teks dari manifest', () => {
    const a9 = k.adegan.find((a) => a.nomor === 9);
    const u = satu(b('narasi', 'audio.mp3', { petunjukTeks: a9.narasi }));
    assert.equal(u.slot, 'narasi-09');
    assert.equal(u.keyakinan, 'yakin');
  });
  it('durasi menyimpang', () => {
    const r = cocokkan([b('narasi', 'rekaman-a.mp3', { durasi: 5 })], slot, {});
    assert.equal(r[0].slot, 'babak-1');
    assert.equal(r[0].keyakinan, 'cek');
    assert.match(r[0].alasan, /durasi menyimpang/);
    const ok = cocokkan([b('narasi', 'rekaman-a.mp3', { durasi: ada('babak-1').durasiPerkiraan })], slot, {});
    assert.equal(ok[0].keyakinan, 'tebakan');
  });
  it('nama tokoh', () => {
    const u = satu(b('ilustrasi', 'sumirah-baru.png'));
    assert.equal(u.slot, 'lembar-sumirah');
    assert.equal(u.keyakinan, 'yakin');
  });
  it('sampul', () => {
    assert.equal(satu(b('ilustrasi', 'cover final.png')).slot, 'sampul');
  });
  it('slot sudah terisi', () => {
    const u = satu(b('ilustrasi', 'scene 7.png'), { 'adegan-07': ['adegan-07.png'] });
    assert.equal(u.slot, 'adegan-07');
    assert.equal(u.keyakinan, 'cek');
    assert.match(u.alasan, /slot sudah terisi/);
  });
});

describe('foto rujukan tokoh nyata', () => {
  const ki = konsep('narasi-inggit-garnasih-part-1');
  const si = daftarSlot(ki);
  const berkas = (nama) => ({ folder: 'ilustrasi', nama, mtimeMs: 1 });
  const cocok = (nama) => cocokkan([berkas(nama)], si, {})[0];
  it('satu slot per baris Foto rujukan, nama baku dikenali', () => {
    const s = si.find((x) => x.id === 'rujukan-inggit-garnasih-1920-an');
    assert.ok(s && s.jenis === 'rujukan' && s.dasarNama === 'rujukan-inggit-garnasih-1920-an');
    assert.ok(si.find((x) => x.id === 'rujukan-soekarno-1920-an'));
    assert.equal(si.find((x) => x.id === 'rujukan-gerbang-sukamiskin'), undefined);
    assert.ok(polaBaku('ilustrasi').test('rujukan-soekarno-1920-an.jpg'));
  });
  it('unduhan Commons dicocokkan lewat judulnya', () => {
    const u = cocok('Koleksi_Foto_Inggit_Garnasih_(umur_25_&_70_tahun).jpg');
    assert.equal(u.slot, 'rujukan-inggit-garnasih-1920-an');
    assert.equal(u.keyakinan, 'yakin');
    assert.equal(cocok('Inggit_Garnasih,_Soekarno_dan_keluarga.jpg').slot, 'rujukan-soekarno-1920-an');
  });
  it('kata foto dan nama tokoh ke rujukan, nama tokoh saja tetap ke lembar', () => {
    assert.equal(cocok('foto soekarno.jpg').slot, 'rujukan-soekarno-1920-an');
    assert.equal(cocok('soekarno baru.png').slot, 'lembar-soekarno-1920-an');
  });
});
