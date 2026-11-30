#!/usr/bin/env node
// Ulik Malam: merakit narasi adegan berdialog (dijalankan lewat: npm run alat -- dialog <slug> [--pratinjau]).
// Untuk setiap adegan yang memuat dialog, public/narasi/potongan/adegan-NN.wav disusun dari potongan narator dan
// rekaman dialog public/narasi/dialog/adegan-NN-K.<ext> menurut urutan di kolom Narasi (dialog posisi awal, narator,
// dialog posisi akhir; adegan dialog saja tanpa narator), dengan jeda 0,3 dtk di antaranya.
// - Potongan narator: narasi pengganti public/narasi/adegan-NN.<ext> bila ada, selain itu potongan hasil `potong`.
//   Potongan asli disimpan dulu di public/narasi/dialog/narator/adegan-NN.wav; jalan berikutnya merakit dari cadangan
//   itu (dialog tidak menumpuk). Hasil rakitan dikenali dari sidiknya di waktu.json atau dari penanda di berkasnya
//   (cadangan bila waktu.json hilang). Bila `potong` dijalankan ulang, potongan barunya (tanpa penanda) dicadangkan lagi.
// - Hasil, cadangan, dan waktu.json ditulis atomik (berkas sementara lalu rename); waktu.json disimpan setiap adegan selesai.
// - Kenyaringan setiap bagian disamakan ke −24 LUFS (gain tetap, puncak sejati paling tinggi −1 dBTP), seperti potong-narasi.
// - Hening di tepi rekaman dialog dibuang, disisakan PAD detik (potongan narator tidak dipangkas lagi).
// - Rentang narator dan suara setiap dialog (detik, tanpa sisa hening di tepinya) di berkas hasil ditulis ke public/narasi/dialog/waktu.json untuk subtitle.
// - Adegan yang dialognya sudah dihapus dari naskah dipulihkan dari cadangan narator.
// --pratinjau: hanya menampilkan apa yang akan dirakit; tidak ada berkas yang ditulis.
import fs from 'node:fs';
import path from 'node:path';
import { p, dua, ffmpeg, bacaKonsep, EKST_AUDIO, cariBerkas } from './lib.mjs';
import { AKAR as AKAR_REPO, BERKAS_DIALOG, cariRekamanDialog, sidikBerkas, bacaWaktuDialog } from '../siapkan.mjs';

// Preset ruang suara tokoh (EFEK_DIALOG di proyek/<slug>/setelan.json, kunci "<adegan>-<k>", misalnya "2-1": "luar").
// Narator tetap kering dan dekat; tokoh diberi warna ruang tempat ia bicara agar terdengar "di dalam adegan".
// Rekaman asli tidak diubah: efek dipasang saat merakit, sebelum kenyaringan disamakan. `ekor` = detik gema yang
// dibiarkan berbunyi sesudah ucapan (tidak dihitung sebagai waktu dialog di subtitle); `turun` = dB di bawah target,
// agar suara terasa sedikit lebih jauh dari narator. Ubah preset atau EFEK_DIALOG lalu jalankan alat ini lagi.
export const EFEK_DIALOG = {
  // Luar ruangan (pemakaman, jalan, halaman): pantulan jarang dan pendek, bawah ditipiskan.
  luar: { saring: 'highpass=f=140,lowpass=f=9000,aecho=0.8:0.55:70|130:0.22|0.12', ekor: 0.25, turun: 1.5 },
  // Ruangan kecil (kamar, ruang tamu kayu): pantulan rapat.
  dalam: { saring: 'highpass=f=120,aecho=0.8:0.6:22|41:0.28|0.16', ekor: 0.15, turun: 1 },
  // Dari balik pintu atau dinding: teredam, frekuensi tinggi dipotong.
  'balik-pintu': { saring: 'highpass=f=160,lowpass=f=1100,aecho=0.8:0.45:14:0.25', ekor: 0.1, turun: 3 },
  // Bisikan dekat: kering, hanya dengung bawah dibuang.
  bisik: { saring: 'highpass=f=180', ekor: 0, turun: 0 },
};

/** EFEK_DIALOG dari setelan.json proyek: { "<adegan>-<k>": "<preset>" }. Preset tak dikenal dilaporkan dan diabaikan. */
function bacaEfekDialog() {
  const f = path.join(AKAR_REPO, 'proyek', process.env.ULIK_SLUG, 'setelan.json');
  if (!fs.existsSync(f)) return {};
  const s = JSON.parse(fs.readFileSync(f, 'utf8')).EFEK_DIALOG || {};
  for (const [k, v] of Object.entries(s)) if (!EFEK_DIALOG[v]) console.warn(`PERINGATAN: EFEK_DIALOG "${k}": preset "${v}" tidak dikenal (pilihan: ${Object.keys(EFEK_DIALOG).join(', ')}); diabaikan.`);
  return s;
}
const efekProyek = bacaEfekDialog();
const efekUntuk = (nomor, k) => {
  const nama = efekProyek[`${nomor}-${k}`];
  return EFEK_DIALOG[nama] ? { nama, ...EFEK_DIALOG[nama] } : null;
};

const JEDA = 0.3;
const PAD = 0.12;
const TARGET_LUFS = -24;
const PUNCAK_MAKS = -1;
const SR = 48000;
const HENING_DB = -45;

const pratinjau = process.argv.includes('--pratinjau');
const AKAR = p('public');
const abs = (rel) => path.join(AKAR, rel);
const SEMENTARA = p('dialog-sementara');

const konsep = bacaKonsep();
const berdialog = konsep.adegan.filter((a) => a.dialog?.length);
// Penanda di berkas hasil (chunk LIST/INFO ICMT): hasil rakitan tetap dikenali walau waktu.json hilang, rusak, atau
// belum sempat ditulis (alat dihentikan di tengah jalan), sehingga tidak pernah dicadangkan sebagai potongan narator.
const PENANDA = 'ulik-silam:rakit-dialog';
function adaPenanda(file) {
  if (!fs.existsSync(file)) return false;
  const fd = fs.openSync(file, 'r');
  try {
    const b = Buffer.alloc(4096);
    const n = fs.readSync(fd, b, 0, b.length, 0);
    return b.subarray(0, n).includes(PENANDA);
  } finally {
    fs.closeSync(fd);
  }
}

/** Tulis berkas lewat berkas sementara di folder yang sama lalu rename (tidak pernah setengah tertulis). */
function tulisAtomik(file, tulis) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    tulis(tmp);
    try {
      fs.renameSync(tmp, file);
    } catch (e) {
      // Windows menolak rename ke berkas yang sedang dibuka (katalog atau Remotion Studio sedang menyajikannya):
      // isi berkas ditimpa di tempat; Node dan Vite membuka berkas dengan izin berbagi tulis, jadi ini tetap bisa.
      if (e.code !== 'EPERM' && e.code !== 'EBUSY' && e.code !== 'EACCES') throw e;
      fs.copyFileSync(tmp, file);
    }
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// waktu.json yang rusak tidak diam-diam dianggap kosong: berhenti dan minta diperiksa.
const fileWaktu = abs(BERKAS_DIALOG.waktu);
if (fs.existsSync(fileWaktu)) {
  try {
    JSON.parse(fs.readFileSync(fileWaktu, 'utf8'));
  } catch (e) {
    console.error(`GAGAL ${BERKAS_DIALOG.waktu} tidak bisa dibaca (${e.message}). Perbaiki atau hapus berkas itu lalu jalankan ulang; hasil rakitan dikenali dari penandanya, jadi dialog tidak akan tergandakan.`);
    process.exit(1);
  }
}
const waktuLama = bacaWaktuDialog(AKAR);

function durasiBerkas(file) {
  const r = ffmpeg(['-hide_banner', '-i', file]);
  const m = (r.stdout + r.stderr).match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null;
}

/** Durasi tepat WAV PCM dari jumlah sampel di chunk data. */
function durasiWav(file) {
  const b = fs.readFileSync(file);
  let o = 12;
  let kanal = 1, laju = SR, bit = 16;
  while (o + 8 <= b.length) {
    const id = b.toString('ascii', o, o + 4);
    const n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') {
      kanal = b.readUInt16LE(o + 10);
      laju = b.readUInt32LE(o + 12);
      bit = b.readUInt16LE(o + 22);
    } else if (id === 'data') return Math.min(n, b.length - o - 8) / (kanal * (bit / 8) * laju);
    o += 8 + n + (n % 2);
  }
  throw new Error('Chunk data WAV tidak ditemukan: ' + file);
}

function ukurKeras(file, saring = '') {
  const r = ffmpeg(['-hide_banner', '-i', file, '-af', `${saring}${saring ? ',' : ''}loudnorm=print_format=json`, '-f', 'null', '-']);
  const j = JSON.parse(r.stderr.slice(r.stderr.lastIndexOf('{'), r.stderr.lastIndexOf('}') + 1));
  return { i: +j.input_i, tp: +j.input_tp };
}

/** Rentang ucapan rekaman dialog: hening di tepi dibuang, disisakan PAD. */
function tepiUcapan(file) {
  const r = ffmpeg(['-hide_banner', '-i', file, '-af', `silencedetect=noise=${HENING_DB}dB:d=0.1`, '-f', 'null', '-']);
  const out = r.stderr;
  const dm = out.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  const durasi = dm ? +dm[1] * 3600 + +dm[2] * 60 + +dm[3] : null;
  if (!durasi) throw new Error('Durasi tidak terbaca: ' + file);
  const hening = [];
  let mulai = null;
  for (const l of out.split(/\r?\n/)) {
    let m = l.match(/silence_start:\s*(-?[\d.]+)/);
    if (m) mulai = Math.max(0, +m[1]);
    m = l.match(/silence_end:\s*([\d.]+)/);
    if (m && mulai != null) {
      hening.push({ s: mulai, e: +m[1] });
      mulai = null;
    }
  }
  if (mulai != null) hening.push({ s: mulai, e: durasi });
  const awal = hening.find((h) => h.s <= 0.05);
  const akhir = hening.find((h) => h.e >= durasi - 0.05 && h !== awal);
  let a = awal ? Math.max(0, awal.e - PAD) : 0;
  let z = akhir ? Math.min(durasi, akhir.s + PAD) : durasi;
  if (z - a < 0.2) [a, z] = [0, durasi]; // rekaman nyaris hening: dipakai utuh
  // padAwal/padAkhir: hening yang disisakan di tepi; waktu dialog di waktu.json = rentang suaranya (tanpa sisa hening).
  const padAwal = awal && a > 0 ? Math.min(PAD, awal.e - a) : 0;
  const padAkhir = akhir && z < durasi ? Math.min(PAD, z - akhir.s) : 0;
  return { a, z, durasi, padAwal, padAkhir };
}

const fmt = (x) => x.toFixed(2);

/** Susunan bagian adegan: dialog awal, narator, dialog akhir (adegan dialog saja: dialognya saja). */
function rencana(a) {
  const n = dua(a.nomor);
  const kurang = [];
  const dialog = a.dialog.map((d, i) => {
    const rel = cariRekamanDialog(AKAR, a.nomor, i + 1);
    if (!rel) kurang.push(`${BERKAS_DIALOG.rekaman(a.nomor, i + 1)}.mp3 (${d.tokoh}: "${d.teks}")`);
    return { ...d, k: i + 1, rel, efek: efekUntuk(a.nomor, i + 1) };
  });
  const adaNarator = a.dialog.some((d) => d.posisi !== 'penuh');
  let narator = null;
  let cadangkan = false;
  const hasil = BERKAS_DIALOG.hasil(a.nomor);
  const cadangan = BERKAS_DIALOG.cadangan(a.nomor);
  const lama = waktuLama[String(a.nomor)];
  const sidikHasil = sidikBerkas(abs(hasil));
  // Hasil rakitan sebelumnya dikenali dari sidiknya; selain itu berkas di potongan/ adalah potongan narator baru.
  const milikAlat = !!(sidikHasil && (lama?.sidik === sidikHasil || adaPenanda(abs(hasil))));
  if (sidikHasil && !milikAlat) cadangkan = true;
  if (adaNarator) {
    const pengganti = cariBerkas(abs('narasi'), new RegExp(`^adegan-${n}\\.(${EKST_AUDIO.join('|')})$`, 'i')).sort()[0];
    if (pengganti) narator = `narasi/${pengganti}`;
    else if (cadangkan || fs.existsSync(abs(cadangan))) narator = cadangan;
    else kurang.push(`potongan narator ${hasil} (jalankan potong dulu, atau isi narasi/adegan-${n}.<ext>)`);
  }
  const awal = dialog.filter((d) => d.posisi === 'awal');
  const akhir = dialog.filter((d) => d.posisi !== 'awal');
  const bagian = [...awal.map((d) => ({ jenis: 'dialog', ...d })), ...(narator ? [{ jenis: 'narator', rel: narator }] : []), ...akhir.map((d) => ({ jenis: 'dialog', ...d }))];
  return { nomor: a.nomor, n, bagian, kurang, hasil, cadangan, cadangkan, milikAlat };
}

/** Rakit satu adegan; mengembalikan entri waktu.json. */
function rakit(r) {
  fs.mkdirSync(SEMENTARA, { recursive: true });
  if (r.cadangkan) {
    fs.mkdirSync(path.dirname(abs(r.cadangan)), { recursive: true });
    tulisAtomik(abs(r.cadangan), (tmp) => fs.copyFileSync(abs(r.hasil), tmp));
  }
  const bagian = [];
  r.bagian.forEach((b, i) => {
    const sumber = abs(b.rel);
    const tepi = b.jenis === 'dialog' ? tepiUcapan(sumber) : null;
    const efek = b.jenis === 'dialog' ? b.efek : null;
    // Preset ruang: ekor hening ditambahkan dulu agar gema tidak terpotong, lalu efek; kenyaringan diukur sesudah efek.
    const pangkas = [
      tepi ? `atrim=start=${tepi.a.toFixed(3)}:end=${tepi.z.toFixed(3)},asetpts=PTS-STARTPTS` : '',
      efek?.ekor ? `apad=pad_dur=${efek.ekor}` : '',
      efek ? efek.saring : '',
    ]
      .filter(Boolean)
      .join(',');
    const keras = ukurKeras(sumber, pangkas);
    const gain = Number.isFinite(keras.i) ? +(Math.min(TARGET_LUFS - keras.i, PUNCAK_MAKS - keras.tp) - (efek?.turun || 0)).toFixed(2) : 0;
    const keluar = path.join(SEMENTARA, `adegan-${r.n}-bagian-${i}.wav`);
    const saring = [pangkas, `volume=${gain}dB`, `aresample=${SR}`, 'aformat=sample_fmts=s16:channel_layouts=mono'].filter(Boolean).join(',');
    const x = ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-i', sumber, '-af', saring, '-c:a', 'pcm_s16le', '-ar', String(SR), '-ac', '1', keluar]);
    if (x.kode !== 0) throw new Error(`ffmpeg gagal untuk ${b.rel}: ${x.stderr.slice(-400)}`);
    const durasi = durasiWav(keluar);
    // Ekor efek (apad dan tunda aecho) dihitung sebagai sisa hening di akhir, bukan waktu ucapan.
    const ekor = efek && tepi ? Math.max(0, durasi - (tepi.z - tepi.a)) : 0;
    bagian.push({ ...b, berkas: keluar, durasi, keras, gain, sidikSumber: sidikBerkas(sumber), padAwal: tepi?.padAwal ?? 0, padAkhir: (tepi?.padAkhir ?? 0) + ekor });
  });
  // Gabung: bagian berselang jeda hening JEDA detik.
  const masuk = bagian.flatMap((b) => ['-i', b.berkas]);
  const rantai = [];
  const label = [];
  bagian.forEach((b, i) => {
    if (i > 0) {
      rantai.push(`anullsrc=r=${SR}:cl=mono,atrim=end_sample=${Math.round(JEDA * SR)}[j${i}]`);
      label.push(`[j${i}]`);
    }
    label.push(`[${i}:a]`);
  });
  rantai.push(`${label.join('')}concat=n=${label.length}:v=0:a=1[k]`);
  const hasil = abs(r.hasil);
  // Ditulis ke berkas sementara lalu di-rename: hasil tidak pernah setengah jadi. Penanda ikut ditulis (lihat adaPenanda).
  tulisAtomik(hasil, (tmp) => {
    const x = ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', ...masuk, '-filter_complex', rantai.join(';'), '-map', '[k]', '-c:a', 'pcm_s16le', '-ar', String(SR), '-ac', '1', '-metadata', `comment=${PENANDA}`, '-bitexact', '-f', 'wav', tmp]);
    if (x.kode !== 0) throw new Error(`ffmpeg gagal merakit ${r.hasil}: ${x.stderr.slice(-400)}`);
  });
  for (const b of bagian) fs.rmSync(b.berkas, { force: true });
  // Waktu tiap bagian dari jumlah sampel (jeda tepat JEDA * SR sampel).
  let t = 0;
  const entri = { berkas: r.hasil, durasi: 0, narator: null, dialog: [] };
  bagian.forEach((b, i) => {
    if (i > 0) t += JEDA;
    const rentang = { mulai: +(t + b.padAwal).toFixed(3), akhir: +(t + b.durasi - b.padAkhir).toFixed(3) };
    if (b.jenis === 'narator') entri.narator = { sumber: b.rel, sidikSumber: b.sidikSumber, ...rentang };
    else entri.dialog.push({ k: b.k, tokoh: b.tokoh, teks: b.teks, posisi: b.posisi, sumber: b.rel, sidikSumber: b.sidikSumber, ...(b.efek ? { efek: b.efek.nama } : {}), ...rentang });
    b.rentang = rentang;
    t += b.durasi;
  });
  // urutan dialog di waktu.json = urutan di kolom Narasi (k)
  entri.dialog.sort((x, y) => x.k - y.k);
  const durasiHasil = durasiWav(hasil);
  entri.durasi = +durasiHasil.toFixed(3);
  entri.sidik = sidikBerkas(hasil);
  return { entri, bagian, selisih: Math.abs(durasiHasil - t) };
}

if (!berdialog.length) {
  console.log('Tidak ada adegan berdialog di KONSEP.md; tidak ada yang dirakit.');
  process.exit(0);
}

const waktuBaru = { ...waktuLama };
const simpanWaktu = () => tulisAtomik(fileWaktu, (tmp) => fs.writeFileSync(tmp, JSON.stringify(waktuBaru, null, 2) + '\n'));
let gagal = 0;
console.log(pratinjau ? 'Pratinjau (tidak ada berkas yang ditulis):' : 'Merakit dialog:');
for (const a of berdialog) {
  const r = rencana(a);
  const susunan = r.bagian.map((b) => (b.jenis === 'narator' ? `narator (${b.rel})` : `${b.tokoh}: "${b.teks}" (${b.rel ?? 'belum ada'}${b.efek ? `; ruang ${b.efek.nama}` : ''})`)).join(`  + ${JEDA} dtk +  `);
  console.log(`\nadegan-${r.n} → ${r.hasil}`);
  console.log(`  ${susunan}`);
  if (r.cadangkan) console.log(`  potongan narator yang ada ${pratinjau ? 'akan dicadangkan' : 'dicadangkan'} ke ${r.cadangan}`);
  else if (r.milikAlat) console.log(`  hasil rakitan sebelumnya dikenali; ${pratinjau ? 'akan dirakit' : 'dirakit'} ulang dari sumber`);
  if (r.kurang.length) {
    gagal++;
    console.log(`  KURANG: ${r.kurang.join('; ')}`);
    continue;
  }
  if (pratinjau) {
    for (const b of r.bagian) {
      const d = durasiBerkas(abs(b.rel));
      console.log(`    ${b.jenis === 'narator' ? 'narator' : `dialog ${b.k}`}: ${d != null ? fmt(d) + ' dtk' : 'durasi tidak terbaca'}`);
    }
    continue;
  }
  try {
    const { entri, bagian, selisih } = rakit(r);
    waktuBaru[String(a.nomor)] = entri;
    simpanWaktu(); // segera, per adegan: alat yang dihentikan di tengah tidak meninggalkan hasil tanpa catatan
    for (const b of bagian)
      console.log(
        `    ${fmt(b.rentang.mulai)}–${fmt(b.rentang.akhir)}  ${b.jenis === 'narator' ? 'narator' : `${b.tokoh}`}  (${fmt(b.keras.i)} LUFS → gain ${b.gain >= 0 ? '+' : ''}${b.gain} dB)`,
      );
    console.log(`  total ${fmt(entri.durasi)} dtk${selisih > 0.01 ? `  << selisih ${fmt(selisih)} dtk dengan jumlah bagian` : ''}`);
  } catch (e) {
    gagal++;
    console.error(`  GAGAL ${e.message}`);
  }
}

// Adegan yang tidak berdialog lagi: hasil rakitan lama dikembalikan ke potongan narator asli.
for (const [nomor, e] of Object.entries(waktuLama)) {
  if (berdialog.some((a) => String(a.nomor) === nomor)) continue;
  const hasil = abs(e.berkas || BERKAS_DIALOG.hasil(+nomor));
  const cadangan = abs(BERKAS_DIALOG.cadangan(+nomor));
  const milikAlat = fs.existsSync(hasil) && (sidikBerkas(hasil) === e.sidik || adaPenanda(hasil));
  console.log(`\nadegan-${dua(+nomor)}: tidak berdialog lagi; ${milikAlat ? (fs.existsSync(cadangan) ? `potongan narator ${pratinjau ? 'akan dipulihkan' : 'dipulihkan'} dari cadangan` : `hasil rakitan ${pratinjau ? 'akan dihapus' : 'dihapus'} (tanpa cadangan narator)`) : 'catatan waktu dihapus'}`);
  if (pratinjau) continue;
  if (milikAlat) {
    if (fs.existsSync(cadangan)) tulisAtomik(hasil, (tmp) => fs.copyFileSync(cadangan, tmp));
    else fs.rmSync(hasil, { force: true });
  }
  delete waktuBaru[nomor];
}

if (!pratinjau) {
  simpanWaktu();
  console.log(`\nWaktu dialog: ${BERKAS_DIALOG.waktu}`);
}
process.exit(gagal ? 1 : 0);
