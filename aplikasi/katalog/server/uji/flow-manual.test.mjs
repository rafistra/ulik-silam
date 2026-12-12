import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buatFlow } from '../flow.mjs';
import { buatSesiFlow } from '../flow-manual.mjs';
import { buatRegistriTugas } from '../tugas.mjs';
import { slugNama } from '../data.mjs';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const konsep = {
  adegan: [
    { nomor: 1, babak: 1 },
    { nomor: 2, babak: 1 },
    { nomor: 3, babak: 2 },
  ],
  lembarKarakter: [{ nama: 'Wallace' }],
  promptAdegan: {
    1: { prompt: 'The viewer is Wallace: hands match the Wallace reference image. A hut.' },
    2: { prompt: 'A forest path.' },
    3: { prompt: 'An empty harbour at dawn.' },
  },
};

/** Folder aset sementara dengan dua proyek dan jam yang bisa dimajukan. */
function siapkan() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-manual-'));
  for (const s of ['uji', 'lain']) fs.mkdirSync(path.join(tmp, 'proyek', s, 'ilustrasi'), { recursive: true });
  const data = {
    AKAR: path.join(tmp, 'repo'),
    asetDir: () => tmp,
    konsep: () => ({ hasil: konsep }),
    bacaYaml: () => ({}),
    pustaka: () => [],
    slugNama,
    sumberBerkas: (slug) => [{ akar: path.join(tmp, 'proyek', slug), url: `/media/aset/proyek/${slug}` }],
    bersihkanSimpanan() {},
  };
  let jam = Date.UTC(2026, 11, 12, 8, 0, 0);
  const flow = buatFlow({ bacaEnv: () => ({}), data, registri: buatRegistriTugas({ siarkan() {} }), folderAset: (slug) => path.join(tmp, 'proyek', slug) });
  const sesi = buatSesiFlow({ data, flow, bacaEnv: () => ({}), sekarang: () => jam });
  const unduh = (nama, isi = PNG) => {
    const f = path.join(tmp, '_unduhan', nama);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, isi);
    const t = new Date(jam);
    fs.utimesSync(f, t, t);
    return f;
  };
  const maju = (ms) => (jam += ms);
  const variasi = (slug, n) => {
    const d = path.join(tmp, 'proyek', slug, 'ilustrasi', '_variasi', `adegan-0${n}`);
    return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /-v\d+\./.test(f)).sort() : [];
  };
  return { tmp, sesi, flow, unduh, maju, variasi };
}

test('sesi: unduhan baru masuk ke adegan aktif, lalu pindah ke adegan berikutnya', () => {
  const u = siapkan();
  u.unduh('lama.png');
  u.maju(60_000);
  u.sesi.mulai('uji', { nomor: [1, 3] });
  u.maju(5_000);
  const a = u.unduh('image (1).png');
  const b = u.unduh('image (2).jpeg');
  // Belum tenang: berkas yang baru ditulis menunggu.
  assert.equal(u.sesi.pindai().tunggu, 2);
  u.maju(2_000);
  const k = u.sesi.keadaan('uji');
  assert.equal(k.sesi.aktif, 1);
  assert.equal(k.sesi.masuk[1].length, 2);
  assert.deepEqual(u.variasi('uji', 1).map((f) => f.replace(/^\d{8}-\d{6}/, 'P')), ['P-v1.png', 'P-v2.jpg']);
  assert.ok(!fs.existsSync(a) && !fs.existsSync(b), 'berkas dipindah dari folder unduhan');
  // Unduhan sebelum sesi tidak ikut; tersisa untuk impor.
  assert.deepEqual(u.sesi.unduhan().berkas.map((x) => x.nama), ['lama.png']);
  // Variasi bisa dipilih lewat alur Flow yang sudah ada.
  const info = u.flow.proyek('uji').adegan.find((x) => x.nomor === 1);
  assert.equal(info.variasi.length, 2);
  const meta = JSON.parse(fs.readFileSync(path.join(u.tmp, 'proyek', 'uji', 'ilustrasi', '_variasi', 'adegan-01', `${info.variasi[0].putaran}.json`), 'utf8'));
  assert.equal(meta.sumber, 'flow-manual');
  assert.match(meta.prompt, /@Wallace/);

  assert.equal(u.sesi.lanjut('uji').aktif, 3);
  u.maju(1_000);
  u.unduh('image (3).webp');
  u.maju(2_000);
  u.sesi.pindai();
  assert.equal(u.variasi('uji', 3).length, 1);
  assert.equal(u.sesi.lanjut('uji').aktif, null, 'adegan terakhir menutup antrean');
  assert.equal(u.sesi.keadaan('uji').sesi.aktif, null);
});

test('sesi: lewati, jeda, lanjutkan, dan hanya satu sesi aktif di semua proyek', () => {
  const u = siapkan();
  u.sesi.mulai('uji', { nomor: [1, 2, 3] });
  assert.equal(u.sesi.lanjut('uji', { lewati: true }).aktif, 2);
  assert.deepEqual(u.sesi.keadaan('uji').sesi.dilewati, [1]);
  u.sesi.jeda('uji');
  u.maju(5_000);
  u.unduh('saat-jeda.png');
  u.maju(5_000);
  assert.equal(u.sesi.pindai().masuk, 0, 'unduhan saat dijeda tidak masuk');
  assert.equal(u.sesi.lanjutkan('uji').aktif, 2);
  u.maju(5_000);
  assert.equal(u.sesi.pindai().masuk, 0, 'unduhan sebelum dilanjutkan tetap di folder');
  u.sesi.mulai('lain', { nomor: [2] });
  assert.equal(u.sesi.keadaan('uji').sesi.aktif, null, 'sesi proyek lain menjeda sesi ini');
  assert.equal(u.sesi.keadaan('uji').lain, 'lain');
  assert.throws(() => u.sesi.mulai('uji', { nomor: [9] }), /Adegan 9/);
});

test('sesi: salin bila tidak dipindah, variasi bisa dipindah, gambar seret masuk', () => {
  const u = siapkan();
  u.sesi.tandaiDiFlow('uji', { nama: 'Wallace' });
  u.sesi.mulai('uji', { nomor: [1, 2], pindah: false });
  assert.deepEqual(u.sesi.keadaan('uji').diFlow, { Wallace: true });
  u.maju(1_000);
  const f = u.unduh('salah.png');
  u.maju(2_000);
  u.sesi.pindai();
  assert.ok(fs.existsSync(f), 'berkas asli tetap ada bila disalin');
  assert.equal(u.sesi.pindai().masuk, 0, 'berkas yang sudah diproses tidak dimasukkan dua kali');
  const [salah] = u.variasi('uji', 1);
  u.sesi.pindahVariasi('uji', { dari: 1, berkas: salah, ke: 2 });
  assert.equal(u.variasi('uji', 1).length, 0);
  assert.equal(u.variasi('uji', 2).length, 1);
  assert.deepEqual(u.sesi.keadaan('uji').sesi.masuk[1], []);
  u.sesi.unggah('uji', { nomor: 1, nama: 'seret.png' }, PNG);
  assert.equal(u.variasi('uji', 1).length, 1);
  assert.throws(() => u.sesi.unggah('uji', { nomor: 1, nama: 'x.gif' }, PNG), /PNG, JPG/);
  assert.throws(() => u.sesi.pindahVariasi('uji', { dari: 1, berkas: '../x.png', ke: 2 }), /tidak sah/);
  u.sesi.tutup('uji');
  const k = u.sesi.keadaan('uji');
  assert.equal(k.sesi, null);
  assert.deepEqual(k.diFlow, { Wallace: true }, 'centang lembar bertahan setelah sesi ditutup');
});

test('impor banyak: berkas dimasukkan ke adegan pilihan, video jadi klip', () => {
  const u = siapkan();
  fs.writeFileSync(path.join(u.tmp, 'proyek', 'uji', 'ilustrasi', 'adegan-03.mp4'), 'lama');
  for (const n of ['a.png', 'b.png', 'c.png', 'klip.mp4', 'sisa.png']) {
    u.unduh(n);
    u.maju(1_000);
  }
  u.unduh('belum.png.part');
  const daftar = u.sesi.unduhan().berkas;
  assert.deepEqual(daftar.map((x) => x.nama), ['a.png', 'b.png', 'c.png', 'klip.mp4', 'sisa.png']);
  assert.match(daftar[0].url, /^\/media\/aset\/_unduhan\/a\.png$/);
  const r = u.sesi.impor('uji', {
    penugasan: [
      { nama: 'a.png', nomor: 1 },
      { nama: 'b.png', nomor: 1 },
      { nama: 'c.png', nomor: 2 },
      { nama: 'klip.mp4', nomor: 3 },
      { nama: 'sisa.png', nomor: null },
    ],
  });
  assert.equal(r.jumlah, 4);
  assert.equal(u.variasi('uji', 1).length, 2);
  assert.equal(u.variasi('uji', 2).length, 1);
  const il = path.join(u.tmp, 'proyek', 'uji', 'ilustrasi');
  assert.deepEqual(fs.readFileSync(path.join(il, 'adegan-03.mp4'), 'utf8'), String(PNG));
  assert.equal(fs.readdirSync(path.join(il, '_lama')).length, 1, 'klip lama dicadangkan');
  assert.deepEqual(u.sesi.unduhan().berkas.map((x) => x.nama), ['sisa.png']);
  assert.throws(() => u.sesi.impor('uji', { penugasan: [{ nama: 'a.png', nomor: 1 }] }), /tidak ada lagi/);
});
