import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AKAR } from '../data.mjs';
import { uraiKonsep } from '../../../../paket/urai-konsep/index.mjs';
import { daftarSlot } from '../cocok.mjs';
import { pindaiFolder, rencanakan, terapkan, urungkan, abaikan } from '../rapikan.mjs';

const k = uraiKonsep(fs.readFileSync(path.join(AKAR, 'proyek', 'pov-7-hari', 'KONSEP.md'), 'utf8'), { sumber: 'pov-7-hari' });
const slot = daftarSlot(k);
const hari = new Date().toISOString().slice(0, 10);
const tanpaDurasi = { bacaDurasi: () => null };

let akar;
const tulis = (rel, isi = '') => {
  const f = path.join(akar, ...rel.split('/'));
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, isi);
};
const foto = (dir = akar) => {
  const h = {};
  const jalan = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) jalan(p);
      else h[path.relative(akar, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
    }
  };
  jalan(dir);
  return h;
};
const ada = (rel) => fs.existsSync(path.join(akar, ...rel.split('/')));
const babak = slot.find((s) => s.jenis === 'babak' && s.adeganBabak?.length);

beforeEach(() => {
  akar = fs.mkdtempSync(path.join(os.tmpdir(), 'rapikan-'));
});
afterEach(() => fs.rmSync(akar, { recursive: true, force: true }));

describe('pindaiFolder', () => {
  it('memisahkan berkas liar, baku, dan yang diabaikan', () => {
    tulis('ilustrasi/adegan-01.jpg', 'a');
    tulis('ilustrasi/Gemini_Generated_Image_k2x8.png');
    tulis('ilustrasi/IMG.PNG');
    tulis('ilustrasi/lembar/sumirah.png');
    tulis('narasi/babak-1.waktu.json', '{}');
    tulis('narasi/vo_02_x.mp3');
    tulis('narasi/manifest.json', JSON.stringify({ assets: [{ path: 'vo_02_x.mp3', prompt: 'Halo dunia semua orang' }] }));
    tulis('musik/Becak Bercat Baru (1).mp3');
    const r = pindaiFolder(akar, slot, tanpaDurasi);
    assert.deepEqual(r.berkas.map((b) => b.rel).sort(), ['ilustrasi/Gemini_Generated_Image_k2x8.png', 'ilustrasi/IMG.PNG', 'musik/Becak Bercat Baru (1).mp3', 'narasi/vo_02_x.mp3']);
    assert.deepEqual(r.terisi['adegan-01'], ['ilustrasi/adegan-01.jpg']);
    const vo = r.berkas.find((b) => b.nama === 'vo_02_x.mp3');
    assert.equal(vo.petunjukTeks, 'Halo dunia semua orang');
    assert.equal(vo.durasi, null);
    assert.equal(vo.folder, 'narasi');
  });

  it('petunjuk teks juga dari narasi/elevenlabs/manifest.json dan durasi dibaca lewat pembaca', () => {
    tulis('narasi/vo_03.mp3');
    tulis('narasi/elevenlabs/manifest.json', JSON.stringify({ assets: [{ path: 'elevenlabs/vo_03.mp3', prompt: 'Teks dari elevenlabs' }] }));
    let n = 0;
    const baca = () => (n++, 12.5);
    const r = pindaiFolder(akar, slot, { bacaDurasi: baca });
    assert.equal(r.berkas[0].petunjukTeks, 'Teks dari elevenlabs');
    assert.equal(r.berkas[0].durasi, 12.5);
    pindaiFolder(akar, slot, { bacaDurasi: baca });
    assert.equal(n, 1, 'durasi tidak dibaca ulang');
    assert.ok(ada('_rapikan/durasi.json'));
    assert.ok(!pindaiFolder(akar, slot, tanpaDurasi).berkas.some((b) => b.rel.startsWith('_rapikan')));
  });

  it('berkas yang diabaikan hilang dari pindai dan muncul lagi bila isinya berubah', () => {
    tulis('ilustrasi/IMG.PNG', 'x');
    abaikan(akar, ['ilustrasi/IMG.PNG']);
    let r = pindaiFolder(akar, slot, tanpaDurasi);
    assert.equal(r.berkas.length, 0);
    assert.deepEqual(r.abaikan, ['ilustrasi/IMG.PNG']);
    const f = path.join(akar, 'ilustrasi', 'IMG.PNG');
    const t = new Date(Date.now() + 60000);
    fs.utimesSync(f, t, t);
    r = pindaiFolder(akar, slot, tanpaDurasi);
    assert.equal(r.berkas.length, 1);
  });
});

describe('rencanakan', () => {
  it('mengganti gambar adegan 1: lama ke asli/, baru ke nama baku, klip tidak tersentuh', () => {
    tulis('ilustrasi/adegan-01.jpg', 'lama');
    tulis('ilustrasi/adegan-01.mp4', 'klip');
    tulis('ilustrasi/Baru.png', 'baru');
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    const l = rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'Baru.png', slot: 'adegan-01', tindakan: 'pakai' }], terisi);
    assert.deepEqual(l, [
      { dari: 'ilustrasi/adegan-01.jpg', ke: `ilustrasi/asli/adegan-01-lama-${hari}.jpg`, alasan: 'lama' },
      { dari: 'ilustrasi/Baru.png', ke: 'ilustrasi/adegan-01.png', alasan: 'baku' },
    ]);
  });

  it('pakai ke slot dari folder lain ditolak', () => {
    tulis('ilustrasi/x.png');
    const narasi = slot.find((s) => s.folder === 'narasi' && s.jenis === 'narasiAdegan');
    assert.ok(narasi);
    assert.throws(() => rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'x.png', slot: narasi.id, tindakan: 'pakai' }], {}), new RegExp(`Slot ${narasi.id} bukan untuk folder ilustrasi\\.`));
    assert.deepEqual(foto().hasOwnProperty('ilustrasi/x.png'), true);
  });

  it('varian asli ke asli/, bentrok diberi akhiran (2)', () => {
    tulis('ilustrasi/X.png');
    tulis('ilustrasi/asli/X.png');
    const l = rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'X.png', slot: null, tindakan: 'asli' }], {});
    assert.deepEqual(l, [{ dari: 'ilustrasi/X.png', ke: 'ilustrasi/asli/X (2).png', alasan: 'varian' }]);
  });

  it('narasi babak diganti: turunan ikut pindah', () => {
    const n = babak.id.replace('babak-', '');
    tulis(`narasi/babak-${n}.mp3`, 'lama');
    tulis(`narasi/babak-${n}.waktu.json`, '{}');
    tulis(`narasi/babak-${n}.words.json`, '{}');
    tulis(`narasi/potongan/adegan-${String(babak.adeganBabak[0]).padStart(2, '0')}.wav`, 'w');
    tulis('narasi/baru.mp3', 'baru');
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    const l = rencanakan(akar, slot, [{ folder: 'narasi', nama: 'baru.mp3', slot: babak.id, tindakan: 'pakai' }], terisi);
    const turunan = l.filter((x) => x.alasan === 'turunan').map((x) => x.dari).sort();
    assert.deepEqual(turunan, [`narasi/babak-${n}.waktu.json`, `narasi/babak-${n}.words.json`, `narasi/potongan/adegan-${String(babak.adeganBabak[0]).padStart(2, '0')}.wav`].sort());
    assert.ok(l.every((x) => x.ke.includes('/asli/') || x.alasan === 'baku'));
    assert.equal(l.at(-1).ke, `narasi/${babak.id}.mp3`);
  });

  it('dialog diganti: waktu.json ikut pindah', () => {
    const km = uraiKonsep(fs.readFileSync(path.join(AKAR, 'proyek', 'malam-tali-pocong-1-makam', 'KONSEP.md'), 'utf8'), { sumber: 'm' });
    const slotM = daftarSlot(km);
    const d = slotM.find((s) => s.jenis === 'dialog');
    assert.ok(d);
    tulis('narasi/dialog/waktu.json', '{}');
    tulis('narasi/dialog/baru.mp3');
    const l = rencanakan(akar, slotM, [{ folder: 'narasi/dialog', nama: 'baru.mp3', slot: d.id, tindakan: 'pakai' }], {});
    assert.ok(l.some((x) => x.alasan === 'turunan' && x.dari === 'narasi/dialog/waktu.json'));
  });

  it('menolak sumber hilang, dua pakai satu slot; biarkan tanpa langkah', () => {
    tulis('ilustrasi/A.png');
    tulis('ilustrasi/B.png');
    assert.throws(() => rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'Hilang.png', slot: 'adegan-01', tindakan: 'pakai' }], {}), /Folder berubah sejak dipindai; pindai ulang\./);
    assert.throws(
      () =>
        rencanakan(akar, slot, [
          { folder: 'ilustrasi', nama: 'A.png', slot: 'adegan-01', tindakan: 'pakai' },
          { folder: 'ilustrasi', nama: 'B.png', slot: 'adegan-01', tindakan: 'pakai' },
        ], {}),
      /Dua berkas dipakai untuk adegan-01\./,
    );
    assert.deepEqual(rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'A.png', slot: null, tindakan: 'biarkan' }], {}), []);
  });

  it('menolak tujuan yang bentrok', () => {
    tulis('ilustrasi/A.png');
    tulis('ilustrasi/adegan-02.png');
    assert.throws(() => rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'A.png', slot: 'adegan-02', tindakan: 'pakai' }], {}), /Folder berubah/);
  });
});

describe('terapkan dan urungkan', () => {
  const siapkan = () => {
    tulis('ilustrasi/adegan-01.jpg', 'lama');
    tulis('ilustrasi/Baru.png', 'baru');
    tulis('ilustrasi/V.png', 'v');
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    return rencanakan(akar, slot, [
      { folder: 'ilustrasi', nama: 'Baru.png', slot: 'adegan-01', tindakan: 'pakai' },
      { folder: 'ilustrasi', nama: 'V.png', slot: null, tindakan: 'asli' },
    ], terisi);
  };

  it('terapkan lalu urungkan mengembalikan isi persis', () => {
    const l = siapkan();
    const sebelum = foto();
    const { log } = terapkan(akar, l);
    assert.ok(ada(`_rapikan/${log}`));
    assert.equal(fs.readFileSync(path.join(akar, 'ilustrasi/adegan-01.png'), 'utf8'), 'baru');
    assert.equal(foto()['ilustrasi/asli/V.png'], 'v');
    const r = urungkan(akar);
    assert.equal(r.jumlah, 3);
    const sesudah = foto();
    for (const k of Object.keys(sesudah)) if (k.startsWith('_rapikan/')) delete sesudah[k];
    assert.deepEqual(sesudah, sebelum);
    assert.equal(ada('ilustrasi/asli'), false);
    assert.equal(JSON.parse(fs.readFileSync(path.join(akar, '_rapikan', log), 'utf8')).diurungkan, true);
    assert.equal(urungkan(akar).jumlah, 0);
  });

  it('gagal di pemindahan ke-3: dua pertama dibalik dan galat menyebut path', () => {
    const l = siapkan();
    const sebelum = foto();
    let n = 0;
    const pindah = (a, b) => {
      if (++n === 3) throw new Error('disk penuh');
      fs.renameSync(a, b);
    };
    assert.throws(() => terapkan(akar, l, { pindah }), (e) => e.message.includes(l[2].dari) && e.message.includes('disk penuh'));
    assert.deepEqual(foto(), sebelum);
  });

  it('urungkan menolak bila berkas tujuan berubah dan tidak memindah apa pun', () => {
    terapkan(akar, siapkan());
    const f = path.join(akar, 'ilustrasi', 'adegan-01.png');
    const t = new Date(Date.now() + 60000);
    fs.utimesSync(f, t, t);
    const sebelum = foto();
    assert.throws(() => urungkan(akar), /adegan-01\.png/);
    assert.deepEqual(foto(), sebelum);
  });
});

describe('perbaikan ronde 1', () => {
  it('ganti dengan ekstensi sama (png ke png) bisa diurungkan', () => {
    tulis('ilustrasi/adegan-01.png', 'lama');
    tulis('ilustrasi/Baru.png', 'baru');
    const sebelum = foto();
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    terapkan(akar, rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'Baru.png', slot: 'adegan-01', tindakan: 'pakai' }], terisi));
    assert.equal(foto()['ilustrasi/adegan-01.png'], 'baru');
    assert.equal(urungkan(akar).jumlah, 2);
    const sesudah = foto();
    for (const k of Object.keys(sesudah)) if (k.startsWith('_rapikan/')) delete sesudah[k];
    assert.deepEqual(sesudah, sebelum);
  });

  it('ganti narasi babak mp3 ke mp3 dengan turunan bisa diurungkan', () => {
    const n = babak.id.replace('babak-', '');
    const nn = String(babak.adeganBabak[0]).padStart(2, '0');
    tulis(`narasi/babak-${n}.mp3`, 'lama');
    tulis(`narasi/babak-${n}.waktu.json`, '{}');
    tulis(`narasi/potongan/adegan-${nn}.wav`, 'w');
    tulis('narasi/baru.mp3', 'baru');
    const sebelum = foto();
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    terapkan(akar, rencanakan(akar, slot, [{ folder: 'narasi', nama: 'baru.mp3', slot: babak.id, tindakan: 'pakai' }], terisi));
    assert.equal(foto()[`narasi/babak-${n}.mp3`], 'baru');
    urungkan(akar);
    const sesudah = foto();
    for (const k of Object.keys(sesudah)) if (k.startsWith('_rapikan/')) delete sesudah[k];
    assert.deepEqual(sesudah, sebelum);
  });

  it('urungkan yang gagal di tengah dibalik dan galat menyebut path; bisa diulang', () => {
    tulis('ilustrasi/adegan-01.jpg', 'lama');
    tulis('ilustrasi/Baru.png', 'baru');
    const { terisi } = pindaiFolder(akar, slot, tanpaDurasi);
    terapkan(akar, rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'Baru.png', slot: 'adegan-01', tindakan: 'pakai' }], terisi));
    const sesudahTerapkan = foto();
    let n = 0;
    const pindah = (a, b) => {
      if (++n === 2) throw new Error('EPERM');
      fs.renameSync(a, b);
    };
    assert.throws(() => urungkan(akar, { pindah }), (e) => e.message.includes('adegan-01') && e.message.includes('EPERM'));
    assert.deepEqual(foto(), sesudahTerapkan);
    assert.equal(urungkan(akar).jumlah, 2);
  });

  it('terapkan: bila menulis catatan gagal, pemindahan dibalik', () => {
    tulis('ilustrasi/A.png', 'a');
    tulis('_rapikan', 'bukan folder');
    const sebelum = foto();
    assert.throws(() => terapkan(akar, [{ dari: 'ilustrasi/A.png', ke: 'ilustrasi/asli/A.png', alasan: 'varian' }]), /catatan/);
    assert.deepEqual(foto(), sebelum);
  });

  it('terapkan: galat pemulihan ikut dilaporkan', () => {
    tulis('ilustrasi/A.png', 'a');
    tulis('ilustrasi/B.png', 'b');
    tulis('ilustrasi/C.png', 'c');
    let n = 0;
    const pindah = (a, b) => {
      n++;
      if (n >= 2) throw new Error(n === 2 ? 'gagal dua' : 'gagal pulih');
      fs.renameSync(a, b);
    };
    assert.throws(
      () => terapkan(akar, [
        { dari: 'ilustrasi/A.png', ke: 'ilustrasi/asli/A.png', alasan: 'varian' },
        { dari: 'ilustrasi/B.png', ke: 'ilustrasi/asli/B.png', alasan: 'varian' },
      ], { pindah }),
      (e) => e.message.includes('gagal dua') && e.message.includes('pemulihan gagal') && e.message.includes('gagal pulih'),
    );
  });

  it('menolak path di luar folder aset', () => {
    tulis('ilustrasi/A.png', 'a');
    assert.throws(() => rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: '../x.png', slot: 'adegan-01', tindakan: 'pakai' }], {}), /tidak valid/);
    assert.throws(() => rencanakan(akar, slot, [{ folder: '..', nama: 'A.png', slot: null, tindakan: 'asli' }], {}), /tidak valid/);
    assert.throws(() => rencanakan(akar, slot, [{ folder: 'ilustrasi', nama: 'a\\b.png', slot: null, tindakan: 'asli' }], {}), /tidak valid/);
    const luar = path.join(path.dirname(akar), `luar-${path.basename(akar)}.png`);
    const sebelum = foto();
    assert.throws(() => terapkan(akar, [{ dari: 'ilustrasi/A.png', ke: `../${path.basename(luar)}`, alasan: 'varian' }]), /luar folder aset/);
    assert.throws(() => terapkan(akar, [{ dari: '../etc.txt', ke: 'ilustrasi/asli/A.png', alasan: 'varian' }]), /luar folder aset/);
    assert.equal(fs.existsSync(luar), false);
    assert.deepEqual(foto(), sebelum);
  });
});
