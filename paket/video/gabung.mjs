#!/usr/bin/env node
// Gabungkan beberapa video bagian satu seri menjadi satu video (kartu bab di antaranya), atau render sampul gabungan.
//
//   node paket/video/gabung.mjs <slug-gabungan>            semua bagian → kartu bab → sambung → normalisasi
//   node paket/video/gabung.mjs <slug-gabungan> --cek      hanya pemeriksaan (bagian, posisi, label, kartu bab)
//   node paket/video/gabung.mjs <slug-gabungan> --sampul   sampul TikTok gabungan
//   opsi: --lanjut (lewati segmen yang masih mutakhir), --bagian=N (render segmen bagian N saja),
//         --json (progres sebagai baris JSON), --browser=<path Chrome>
import fs from 'node:fs';
import path from 'node:path';
import { siapkan, bacaYaml, jepitPosisi, asetDir, AKAR } from './siapkan.mjs';
import { kanal, AKUN_BAWAAN } from './merek.mjs';
import { jalankanRemotion } from './remotion.mjs';
import { normalkan, ukurKenyaringan } from './kenyaringan.mjs';
import { ffmpeg } from './ffmpeg.mjs';
import { lapisanSampul, uraiGabungan, rencanaBagian, teksPenanda, periksaGabungan, segmenMutakhir, perluNormalUlang, versiBerikut } from './gabungan.mjs';

const arg = process.argv.slice(2);
const slug = arg.find((a) => !a.startsWith('--'));
const opsi = Object.fromEntries(arg.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')).map(([k, v]) => [k, v ?? true]));
const json = !!opsi.json;
const lapor = (jenis, isi) => (json ? console.log(JSON.stringify({ jenis, ...isi })) : console.log(isi.pesan ?? JSON.stringify(isi)));
const gagal = (pesan, kode = 1) => {
  lapor('gagal', { pesan });
  process.exit(kode);
};

const folder = slug ? path.join(AKAR, 'proyek', slug) : null;
const fileYaml = folder && path.join(folder, 'proyek.yaml');
const fileMd = folder && path.join(folder, 'GABUNGAN.md');
if (!slug || !fs.existsSync(fileYaml)) {
  console.error('Pemakaian: node paket/video/gabung.mjs <slug-gabungan> [--cek] [--lanjut] [--bagian=N] [--sampul] [--json] [--browser=path]');
  process.exit(1);
}

// ---------- Langkah 1: pemeriksaan ----------
const meta = bacaYaml(fileYaml);
const akun = meta.akun || AKUN_BAWAAN;
const kn = kanal(akun);
const satuan = kn.video?.satuanGabungan;
const daftarSlug = Array.isArray(meta.bagian) ? meta.bagian : [];
const masalah = [];
if (meta.format !== 'Gabungan') masalah.push('proyek.yaml: format harus Gabungan.');
if (!Array.isArray(meta.bagian)) masalah.push('proyek.yaml: bagian harus berupa array JSON slug, mis. ["a","b"].');
if (!fs.existsSync(fileMd)) masalah.push('GABUNGAN.md tidak ada.');
const urai = uraiGabungan(fs.existsSync(fileMd) ? fs.readFileSync(fileMd, 'utf8') : '');
const ada = (s) => fs.existsSync(path.join(AKAR, 'proyek', s, 'KONSEP.md'));
const bagianAda = daftarSlug.map((s) => {
  const y = ada(s) ? bacaYaml(path.join(AKAR, 'proyek', s, 'proyek.yaml')) : {};
  return { slug: s, ada: ada(s), akun: y.akun || undefined };
});
masalah.push(...periksaGabungan({ akun }, bagianAda, urai, AKUN_BAWAAN));

const siap = [];
for (const b of bagianAda.filter((x) => x.ada)) {
  try {
    const s = siapkan(b.slug);
    siap.push({ slug: b.slug, ...s });
    for (const p of s.peringatan) lapor('peringatan', { pesan: `PERINGATAN (${b.slug}): ${p}` });
    for (const [j, d] of Object.entries(s.kurang).filter(([, d]) => d.length)) masalah.push(`Bagian ${b.slug}: belum ada ${j}: ${d.slice(0, 6).join(', ')}${d.length > 6 ? ` (+${d.length - 6})` : ''}`);
  } catch (e) {
    masalah.push(`Bagian ${b.slug}: siapkan gagal: ${e.message}`);
  }
}
if (masalah.length) {
  for (const m of masalah) lapor('masalah', { pesan: `MASALAH: ${m}` });
  gagal(`Gabungan ${slug} belum bisa dirakit (${masalah.length} masalah).`);
}

const n = siap.length;
const rencana = rencanaBagian(siap.map((s) => ({ slug: s.slug, lapisan: s.data.proyek.lapisan })));
const nn = (i) => String(i + 1).padStart(2, '0');
const kerja = path.join(asetDir(), 'proyek', slug, 'render', 'bagian');
const cache = path.join(asetDir(), '_cache', slug);
const hasilDir = path.join(asetDir(), 'proyek', slug, 'render');
const browser = opsi.browser || process.env.REMOTION_BROWSER;
const jalankan = (args) => jalankanRemotion(args, { json, lapor, browser });
const mtime = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
const terbaru = (dir) => {
  let m = 0;
  if (!fs.existsSync(dir)) return m;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) m = Math.max(m, e.isDirectory() ? terbaru(path.join(dir, e.name)) : mtime(path.join(dir, e.name)));
  return m;
};
const srcMtime = terbaru(path.join(AKAR, 'paket', 'video', 'src'));
const tanggal = new Date().toISOString().slice(0, 10);
const durasi = (f) => {
  const m = ffmpeg(['-hide_banner', '-i', f]).stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
};
const mdt = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
const sumberBab = [mtime(fileMd)];
const segmen = rencana.map((r, i) => path.join(kerja, `${nn(i)}-${r.slug}.mkv`));
const sidecar = (i) => segmen[i].replace(/\.mkv$/, '.json');
const rencanaI = (i) => ({ slug: rencana[i].slug, posisi: rencana[i].posisi, label: rencana[i].label });
/** Segmen mutakhir: sidecar {slug,posisi,label} cocok dengan rencana DAN tidak lebih tua dari sumbernya (bagian: KONSEP/setelan/proyek.yaml, src, aset). */
const segmenMasihMutakhir = (i) => {
  let sc = null;
  try { sc = JSON.parse(fs.readFileSync(sidecar(i), 'utf8')); } catch { /* tanpa sidecar = basi */ }
  if (!sc || JSON.stringify(sc) !== JSON.stringify(rencanaI(i))) return false;
  const dirP = path.join(AKAR, 'proyek', rencana[i].slug);
  const sumber = [
    mtime(path.join(dirP, 'KONSEP.md')), mtime(path.join(dirP, 'setelan.json')), mtime(path.join(dirP, 'proyek.yaml')),
    srcMtime,
    ...['ilustrasi', 'narasi', 'musik', 'sfx'].map((d) => terbaru(path.join(siap[i].lokasi.aset, d))),
  ];
  return segmenMutakhir(fs.existsSync(segmen[i]) ? mtime(segmen[i]) : null, sumber);
};

const pilihan = opsi.bagian === undefined ? null : opsi.bagian === true || opsi.bagian === '' ? NaN : Number(opsi.bagian);
if (pilihan !== null && !(Number.isInteger(pilihan) && pilihan >= 1 && pilihan <= n)) gagal(`--bagian butuh nomor bulat 1..${n}: --bagian=N.`);
const sy = meta.sampul || {};
if (sy.bagian && !daftarSlug.includes(sy.bagian)) gagal(`sampul.bagian (${sy.bagian}) harus salah satu bagian gabungan: ${daftarSlug.join(', ')}.`);

if (opsi.cek) {
  lapor('lengkap', { pesan: `Gabungan ${slug} (${akun}) lengkap: ${n} bagian.` });
  rencana.forEach((r, i) => lapor('bagian', { pesan: `  ${nn(i)} ${r.slug}: posisi ${r.posisi}, label ${r.label ? 'tampil' : 'sembunyi'}${i ? `, kartu bab "${urai.bab[i].judul}" (${teksPenanda(satuan, 'bab', i + 1, n)})` : ''}` }));
  if (opsi.lanjut) rencana.forEach((r, i) => lapor('bagian', { pesan: `  ${nn(i)} ${r.slug}: --lanjut ${segmenMasihMutakhir(i) ? 'akan dilewati' : 'akan dirender'}` }));
  process.exit(0);
}

fs.mkdirSync(kerja, { recursive: true });
fs.mkdirSync(cache, { recursive: true });

// ---------- Langkah 6: --sampul ----------
if (opsi.sampul) {
  const asal = sy.bagian ?? daftarSlug[0];
  const { data, lokasi } = siapkan(asal);
  const lapisan = lapisanSampul(siap.map((s) => s.data.proyek.lapisan));
  Object.assign(data.proyek, { judulSampul: urai.judulSampul, latar: urai.latarSampul, kataKunci: urai.kataKunciSampul, lapisan });
  // Varian kontrak episode menampilkan label seri dari proyek.seri; varian lain dari bagianSeri.
  if (kn.kontrak?.varian === 'episode') data.proyek.seri = { nama: teksPenanda(satuan, 'sampul', 0, n), episode: null, total: n };
  else data.proyek.bagianSeri = teksPenanda(satuan, 'sampul', 0, n);
  if (sy.adegan != null) {
    if (sy.adegan === 'khusus') {
      if (!data.aset.sampul.gambar) gagal(`Bagian ${asal} tidak punya ilustrasi/sampul.* untuk adegan "khusus".`);
    } else {
      data.setelan.SAMPUL_ADEGAN = sy.adegan;
      data.aset.sampul = {};
    }
  }
  const posisi = sy.tiktok ? jepitPosisi(sy.tiktok) : data.sampul.posisi.tiktok;
  fs.mkdirSync(hasilDir, { recursive: true });
  const v = versiBerikut(fs.readdirSync(hasilDir), slug);
  const vSampul = v === 'v1' ? 'v1' : `v${Number(v.slice(1)) - 1}`;
  const keluar = path.join(hasilDir, `${slug}-${tanggal}-${vSampul}-sampul-tiktok.png`);
  const fileProps = path.join(cache, 'props-sampul.json');
  fs.writeFileSync(fileProps, JSON.stringify({ data, platform: 'tiktok', posisi }));
  lapor('mulai', { keluar, pesan: `Render sampul gabungan ${slug} (adegan dari ${asal}) → ${keluar}` });
  const kode = await jalankan(['still', 'src/index.ts', 'Sampul', keluar, `--props=${fileProps}`, `--public-dir=${lokasi.aset}`]);
  if (kode !== 0) gagal(`Render sampul gagal (kode ${kode}).`, kode || 1);
  lapor('selesai', { keluar, pesan: `Selesai: ${keluar}` });
  process.exit(0);
}

// ---------- Langkah 2: segmen bagian ----------
for (let i = 0; i < n; i++) {
  if (pilihan != null && pilihan !== i + 1) continue; // --bagian=N: hanya bagian N dirender ulang; lainnya dipakai apa adanya
  const r = rencana[i];
  if (pilihan == null && opsi.lanjut && segmenMasihMutakhir(i)) {
    lapor('info', { pesan: `Bagian ${nn(i)} ${r.slug}: dilewati (masih mutakhir).` });
    continue;
  }
  fs.rmSync(sidecar(i), { force: true }); // segmen sedang dirender ulang: sidecar lama tak boleh menemani .mkv setengah jadi
  const { data, lokasi } = siapkan(r.slug, { gabungan: { posisi: r.posisi, label: r.label } });
  const fileProps = path.join(cache, `props-${nn(i)}.json`);
  fs.writeFileSync(fileProps, JSON.stringify({ data, durasiNarasi: [] }));
  const mentah = path.join(kerja, `${nn(i)}-${r.slug}-mentah.mp4`);
  lapor('mulai', { keluar: mentah, pesan: `Render bagian ${nn(i)}/${n} ${r.slug} (${r.posisi}, label ${r.label ? 'tampil' : 'sembunyi'})` });
  const kode = await jalankan(['render', 'src/index.ts', 'VideoUlikSilam', mentah, `--props=${fileProps}`, `--public-dir=${lokasi.aset}`, '--codec=h264', '--crf=18']);
  if (kode !== 0) gagal(`Render bagian ${r.slug} gagal (kode ${kode}).`, kode || 1);
  const nr = normalkan(mentah, segmen[i], { tp: -2.0, audio: 'pcm' });
  if (nr.kode !== 0) gagal(`Normalisasi bagian ${r.slug} gagal:\n${nr.stderr.slice(-800)}`);
  fs.writeFileSync(sidecar(i), JSON.stringify(rencanaI(i)));
}

// ---------- Langkah 3: kartu bab ----------
const kartu = [];
for (let i = 1; i < n; i++) {
  const akhirBab = path.join(kerja, `bab-${nn(i)}.mkv`);
  kartu[i] = akhirBab;
  if (opsi.lanjut && segmenMutakhir(fs.existsSync(akhirBab) ? mtime(akhirBab) : null, [...sumberBab, srcMtime])) {
    lapor('info', { pesan: `Kartu bab ${nn(i)}: dilewati (masih mutakhir).` });
    continue;
  }
  const bab = urai.bab[i];
  const props = { gaya: kn.komponen?.video || 'pelita', penanda: teksPenanda(satuan, 'bab', i + 1, n), judul: bab.judul, keterangan: bab.keterangan, basisFont: null };
  const fileProps = path.join(cache, `props-bab-${nn(i)}.json`);
  fs.writeFileSync(fileProps, JSON.stringify(props));
  const bisu = path.join(kerja, `bab-${nn(i)}-bisu.mp4`);
  lapor('mulai', { keluar: bisu, pesan: `Render kartu bab ${nn(i)}: ${props.penanda}` });
  const kode = await jalankan(['render', 'src/index.ts', 'KartuBab', bisu, `--props=${fileProps}`, `--public-dir=${siap[0].lokasi.aset}`, '--codec=h264', '--crf=18']);
  if (kode !== 0) gagal(`Render kartu bab ${nn(i)} gagal (kode ${kode}).`, kode || 1);
  const r = ffmpeg(['-hide_banner', '-y', '-i', bisu, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'copy', '-c:a', 'pcm_s16le', '-ar', '48000', akhirBab]);
  if (r.kode !== 0) gagal(`Menambah audio hening ke kartu bab ${nn(i)} gagal:\n${r.stderr.slice(-800)}`);
}

// ---------- Langkah 4: sambung ----------
const urutan = [];
for (let i = 0; i < n; i++) {
  if (i) urutan.push(kartu[i]);
  urutan.push(segmen[i]);
}
for (const f of urutan) if (!fs.existsSync(f)) gagal(`Segmen belum ada: ${f}`);
fs.mkdirSync(hasilDir, { recursive: true });
const v = versiBerikut(fs.readdirSync(hasilDir), slug);
const mentah = path.join(hasilDir, `${slug}-${tanggal}-${v}-mentah.mp4`);
const akhir = path.join(hasilDir, `${slug}-${tanggal}-${v}.mp4`);
lapor('info', { pesan: `Menyambung ${urutan.length} segmen → ${mentah}` });
const masuk = urutan.flatMap((f) => ['-i', f]);
// Audio ujung bagian: bagian yang bukan terakhir dipudarkan keluar 1 dtk (= PUDAR_GABUNGAN 30 frame) agar SFX/bunyi yang masih jalan
// tidak terpotong di kartu bab; bagian 2.. dipudarkan masuk 0,4 dtk (= MASUK_GABUNGAN 12 frame). Bagian 1 tidak disentuh di awalnya.
const PUDAR_KELUAR = 1.0;
const PUDAR_MASUK = 0.4;
const rantai = urutan.map((f, k) => {
  const i = segmen.indexOf(f); // -1 = kartu bab (bisu)
  if (i < 0) return `[${k}:a]anull[a${k}]`;
  const fx = [];
  if (i > 0) fx.push(`afade=t=in:st=0:d=${PUDAR_MASUK}`);
  if (i < n - 1) fx.push(`afade=t=out:st=${Math.max(0, durasi(f) - PUDAR_KELUAR).toFixed(3)}:d=${PUDAR_KELUAR}`);
  return `[${k}:a]${fx.length ? fx.join(',') : 'anull'}[a${k}]`;
});
const filter = `${rantai.join(';')};${urutan.map((_, k) => `[${k}:v][a${k}]`).join('')}concat=n=${urutan.length}:v=1:a=1[v][a]`;
const sam = ffmpeg(['-hide_banner', '-y', ...masuk, '-filter_complex', filter, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', mentah]);
if (sam.kode !== 0) gagal(`Menyambung gagal:\n${sam.stderr.slice(-800)}`);
let ukur = ukurKenyaringan(mentah);
if (perluNormalUlang(ukur)) {
  lapor('info', { pesan: `Kenyaringan hasil sambung ${ukur.input_i} LUFS / ${ukur.input_tp} dBTP: menormalkan ulang.` });
  const nr = normalkan(mentah, akhir, { tp: -2.0 });
  if (nr.kode !== 0) gagal(`Normalisasi akhir gagal:\n${nr.stderr.slice(-800)}`);
  ukur = ukurKenyaringan(akhir);
} else fs.copyFileSync(mentah, akhir);
const luarSasaran = perluNormalUlang(ukur);
if (luarSasaran) lapor('peringatan', { pesan: `PERINGATAN: kenyaringan akhir ${ukur.input_i} LUFS / ${ukur.input_tp} dBTP di luar sasaran (-16 ± 1 LUFS, puncak maks -1,5 dBTP); periksa sebelum unggah.` });

// ---------- Langkah 5: ringkasan ----------
const total = durasi(akhir);
let t = 0;
const baris = [];
for (let i = 0; i < n; i++) {
  if (i) baris.push(`  ${mdt(t)}  Bab ${i + 1}: ${urai.bab[i].judul}`), (t += durasi(kartu[i]));
  else baris.push(`  0:00  Bab 1: ${urai.bab[0].judul}`);
  t += durasi(segmen[i]);
}
lapor('selesai', {
  keluar: akhir,
  durasi: total,
  pesan: [`Selesai: ${akhir}`, `Durasi ${mdt(total)} (${total.toFixed(2)} s), ${(fs.statSync(akhir).size / 1048576).toFixed(1)} MB, kenyaringan ${ukur.input_i} LUFS, puncak ${ukur.input_tp} dBTP${luarSasaran ? " (PERINGATAN: di luar sasaran)" : ""}`, 'Waktu mulai bab (untuk caption):', ...baris].join('\n'),
});
