// Rapikan aset: pindai folder aset, rencanakan pemindahan, terapkan, urungkan (tanpa menghapus apa pun).
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from '../../../paket/video/ffmpeg.mjs';
import { polaBaku, JENIS_GAMBAR, JENIS_KLIP, JENIS_AUDIO } from './cocok.mjs';

const FOLDER = ['ilustrasi', 'narasi', 'narasi/dialog', 'musik', 'sfx'];
const MEDIA = (n) => JENIS_GAMBAR.test(n) || JENIS_KLIP.test(n) || JENIS_AUDIO.test(n);
const DIR_CATATAN = '_rapikan';
const dua = (n) => String(n).padStart(2, '0');
/** Path absolut di dalam akar; melempar galat bila keluar dari akar. */
const abs = (akar, rel) => {
  const dasar = path.resolve(akar);
  const r = path.resolve(dasar, ...String(rel).split('/'));
  if (r !== dasar && !r.startsWith(dasar + path.sep)) throw new Error(`Path di luar folder aset: ${rel}`);
  return r;
};
const catatan = (akar) => path.join(akar, DIR_CATATAN);
const kunci = (rel) => rel.toLowerCase();
const GALAT_BERUBAH = 'Folder berubah sejak dipindai; pindai ulang.';

function bacaJson(file, bawaan) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return bawaan;
  }
}
function tulisJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------- durasi ----------
const cacheDurasi = new Map(); // path+mtime -> detik|null (sementara per proses)

function bacaDurasiFfmpeg(file) {
  try {
    const r = ffmpeg(['-hide_banner', '-i', file]);
    const m = /Duration:\s*(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/.exec(`${r.stderr}\n${r.stdout}`);
    return m ? Math.round((Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 100) / 100 : null;
  } catch {
    return null;
  }
}

// ---------- slot dari nama baku ----------
/** Slot id yang diisi berkas bernama baku, atau null. */
function slotBaku(folder, nama, slot) {
  const dasar = nama.replace(/\.[A-Za-z0-9]+$/, '').toLowerCase();
  const ada = (id) => (slot.some((s) => s.id === id) ? id : null);
  let m;
  if (folder === 'ilustrasi') return ada(dasar);
  if (folder === 'narasi') {
    if ((m = /^babak-(\d+)/.exec(dasar))) return ada(`babak-${Number(m[1])}`);
    if ((m = /^adegan-(\d{2})$/.exec(dasar))) return ada(`narasi-${m[1]}`);
    return null;
  }
  if (folder === 'narasi/dialog') return (m = /^adegan-(\d{2})-(\d+)$/.exec(dasar)) ? ada(`dialog-${m[1]}-${m[2]}`) : null;
  if (folder === 'musik') return (m = /^cue-(\d+)/.exec(dasar)) ? ada(`cue-${m[1]}`) : null;
  if (folder === 'sfx') return (m = /^sfx-(\d{2})/.exec(dasar)) ? ada(`sfx-${m[1]}`) : null;
  return null;
}

function bacaPrompt(akar, folder) {
  const peta = new Map();
  const sumber = [`${folder}/manifest.json`];
  if (folder === 'narasi') sumber.push('narasi/elevenlabs/manifest.json');
  for (const rel of sumber) {
    const m = bacaJson(abs(akar, rel), null);
    for (const a of m?.assets || []) {
      if (a?.path && a.prompt && !peta.has(path.basename(String(a.path)).toLowerCase())) peta.set(path.basename(String(a.path)).toLowerCase(), a.prompt);
    }
  }
  return peta;
}

/**
 * Pindai folder aset proyek. `berkas` = berkas liar (belum bernama baku, media, tingkat teratas);
 * `terisi` = berkas baku per slot; `abaikan` = berkas liar yang sengaja dibiarkan (tidak masuk `berkas`).
 */
export function pindaiFolder(akar, slot, { bacaDurasi = bacaDurasiFfmpeg } = {}) {
  const diabaikan = bacaJson(path.join(catatan(akar), 'abaikan.json'), {});
  const durasiDisk = bacaJson(path.join(catatan(akar), 'durasi.json'), {});
  let durasiBerubah = false;
  const berkas = [];
  const terisi = {};
  const abaikan = [];
  for (const folder of FOLDER) {
    const dir = abs(akar, folder);
    let isi;
    try {
      isi = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    const baku = polaBaku(folder);
    let prompt = null;
    for (const e of isi.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!e.isFile() || !MEDIA(e.name)) continue;
      const rel = `${folder}/${e.name}`;
      if (baku.test(e.name)) {
        const id = slotBaku(folder, e.name, slot);
        if (id) (terisi[id] ||= []).push(rel);
        continue;
      }
      const st = fs.statSync(path.join(dir, e.name));
      if (diabaikan[rel] === st.mtimeMs) {
        abaikan.push(rel);
        continue;
      }
      let durasi = null;
      if (JENIS_AUDIO.test(e.name)) {
        const k = `${rel}|${st.mtimeMs}`;
        const simpan = durasiDisk[rel];
        if (cacheDurasi.has(`${akar}|${k}`)) durasi = cacheDurasi.get(`${akar}|${k}`);
        else if (simpan && simpan.mtimeMs === st.mtimeMs) durasi = simpan.durasi;
        else {
          durasi = bacaDurasi(path.join(dir, e.name)) ?? null;
          if (durasi !== null) {
            durasiDisk[rel] = { mtimeMs: st.mtimeMs, durasi };
            durasiBerubah = true;
          }
        }
        cacheDurasi.set(`${akar}|${k}`, durasi);
      }
      prompt ||= bacaPrompt(akar, folder);
      berkas.push({ folder, nama: e.name, rel, ukuran: st.size, mtimeMs: st.mtimeMs, durasi, petunjukTeks: prompt.get(e.name.toLowerCase()) || null });
    }
  }
  if (durasiBerubah) tulisJson(path.join(catatan(akar), 'durasi.json'), durasiDisk);
  return { berkas, terisi, abaikan };
}

// ---------- rencana ----------
const tanggal = () => new Date().toISOString().slice(0, 10);
const ekstensi = (n) => path.posix.extname(n);
const jenisBerkas = (n) => (JENIS_KLIP.test(n) ? 'klip' : JENIS_GAMBAR.test(n) ? 'gambar' : 'audio');

export function rencanakan(akar, slot, keputusan, terisi = {}) {
  const langkah = [];
  const rencanaKe = new Set(); // tujuan yang sudah dipakai rencana ini
  const dipindah = new Set(); // sumber yang sudah dipindah rencana ini
  const ada = (rel) => fs.existsSync(abs(akar, rel));
  const bentrok = (rel) => ada(rel) || rencanaKe.has(kunci(rel));
  const tambah = (dari, ke, alasan) => {
    if (dipindah.has(kunci(dari))) return;
    if (!ada(dari)) throw new Error(GALAT_BERUBAH);
    dipindah.add(kunci(dari));
    rencanaKe.add(kunci(ke));
    langkah.push({ dari, ke, alasan });
  };
  // Nama unik di folder tujuan: "nama.ext", lalu "nama (2).ext", dst.
  const unik = (dir, nama) => {
    const ext = path.posix.extname(nama);
    const dasar = nama.slice(0, nama.length - ext.length);
    let n = 1;
    let calon = `${dir}/${nama}`;
    while (bentrok(calon)) calon = `${dir}/${dasar} (${++n})${ext}`;
    return calon;
  };

  for (const k of keputusan) {
    if (!FOLDER.includes(k.folder) || typeof k.nama !== 'string' || !k.nama || /[\\/]/.test(k.nama) || k.nama === '..' || k.nama === '.') throw new Error(`Berkas tidak valid: ${k.folder}/${k.nama}`);
  }
  const pakai = keputusan.filter((k) => k.tindakan === 'pakai');
  const perSlot = new Map();
  for (const k of pakai) {
    if (!k.slot) throw new Error(`Tidak ada slot untuk ${k.nama}.`);
    if (perSlot.has(k.slot)) throw new Error(`Dua berkas dipakai untuk ${k.slot}.`);
    perSlot.set(k.slot, k);
  }
  for (const k of keputusan) if (k.tindakan !== 'biarkan' && !ada(`${k.folder}/${k.nama}`)) throw new Error(GALAT_BERUBAH);

  // Sumber pemakaian lebih dulu direservasi supaya tidak dianggap bentrok oleh tujuan lain.
  for (const k of pakai) {
    const s = slot.find((x) => x.id === k.slot);
    if (!s) throw new Error(`Slot ${k.slot} tidak dikenal.`);
    if (s.folder !== k.folder) throw new Error(`Slot ${s.id} bukan untuk folder ${k.folder}.`);
    const sumber = `${k.folder}/${k.nama}`;
    const jenis = jenisBerkas(k.nama);
    // 1. Berkas baku lama di slot itu ke asli/ (ilustrasi: hanya sejenis).
    const lama = (terisi[s.id] || []).filter((r) => s.folder !== 'ilustrasi' || jenisBerkas(r) === jenis);
    for (const r of lama) {
      if (!ada(r)) throw new Error(GALAT_BERUBAH);
      const nama = path.posix.basename(r);
      const e = ekstensi(nama);
      tambah(r, unik(`${s.folder}/asli`, `${nama.slice(0, nama.length - e.length)}-lama-${tanggal()}${e}`), 'lama');
    }
    // 2. Berkas turunan ikut pindah.
    for (const r of turunan(akar, s)) tambah(r.dari, unik(r.keDir, path.posix.basename(r.dari)), 'turunan');
    // 3. Berkas baru ke nama baku.
    const tujuan = `${s.folder}/${s.dasarNama}${ekstensi(k.nama).toLowerCase()}`;
    if (sumber.toLowerCase() === tujuan.toLowerCase()) continue;
    const dilepas = langkah.some((l) => kunci(l.dari) === kunci(tujuan));
    if (!dilepas && ada(tujuan)) throw new Error(GALAT_BERUBAH);
    if (rencanaKe.has(kunci(tujuan))) throw new Error(GALAT_BERUBAH);
    tambah(sumber, tujuan, 'baku');
  }
  // Varian yang tidak dipilih ke asli/ dengan nama aslinya.
  for (const k of keputusan.filter((x) => x.tindakan === 'asli')) {
    const sumber = `${k.folder}/${k.nama}`;
    tambah(sumber, unik(`${k.folder}/asli`, k.nama), 'varian');
  }
  return langkah;
}

/** Berkas turunan yang ikut pindah bila narasi babak atau dialog diganti. */
function turunan(akar, s) {
  const hasil = [];
  const ada = (rel) => fs.existsSync(abs(akar, rel));
  if (s.jenis === 'babak') {
    const n = s.id.replace(/^babak-/, '');
    for (const sufiks of ['', '-a', '-b']) for (const ext of ['waktu', 'words']) {
      const rel = `narasi/babak-${n}${sufiks}.${ext}.json`;
      if (ada(rel)) hasil.push({ dari: rel, keDir: 'narasi/asli' });
    }
    for (const a of s.adeganBabak || []) {
      const rel = `narasi/potongan/adegan-${dua(a)}.wav`;
      if (ada(rel)) hasil.push({ dari: rel, keDir: 'narasi/potongan/asli' });
    }
  } else if (s.jenis === 'dialog') {
    if (ada('narasi/dialog/waktu.json')) hasil.push({ dari: 'narasi/dialog/waktu.json', keDir: 'narasi/dialog/asli' });
  }
  return hasil;
}

// ---------- terapkan dan urungkan ----------
const bersihkanKosong = (akar, rels) => {
  for (const r of rels) {
    const dir = path.dirname(abs(akar, r));
    if (path.basename(dir) !== 'asli') continue;
    try {
      fs.rmdirSync(dir); // hanya berhasil bila kosong
    } catch {}
  }
};

const gagalPulih = (akar, jadi, pindah) => {
  const gagal = [];
  for (const j of [...jadi].reverse()) {
    try {
      pindah(abs(akar, j.ke), abs(akar, j.dari));
    } catch (e) {
      gagal.push(`${j.ke} -> ${j.dari}: ${e.message}`);
    }
  }
  return gagal.length ? `; pemulihan gagal: ${gagal.join('; ')}` : '';
};

export function terapkan(akar, langkah, { pindah = fs.renameSync } = {}) {
  for (const l of langkah) {
    abs(akar, l.dari);
    abs(akar, l.ke);
  }
  const jadi = [];
  for (const l of langkah) {
    try {
      fs.mkdirSync(path.dirname(abs(akar, l.ke)), { recursive: true });
      if (fs.existsSync(abs(akar, l.ke))) throw new Error('tujuan sudah ada');
      pindah(abs(akar, l.dari), abs(akar, l.ke));
      const j = { ...l, mtimeMs: null };
      jadi.push(j);
      j.mtimeMs = fs.statSync(abs(akar, l.ke)).mtimeMs;
    } catch (e) {
      const pulih = gagalPulih(akar, jadi, pindah);
      bersihkanKosong(akar, [...jadi.map((j) => j.ke), l.ke]);
      throw new Error(`Gagal memindah ${l.dari} ke ${l.ke}: ${e.message}${pulih}`);
    }
  }
  const waktu = new Date().toISOString();
  const nama = `${waktu.replace(/[:.]/g, '-')}.json`;
  try {
    tulisJson(path.join(catatan(akar), nama), { waktu, langkah: jadi, diurungkan: false });
  } catch (e) {
    const pulih = gagalPulih(akar, jadi, pindah);
    bersihkanKosong(akar, jadi.map((j) => j.ke));
    throw new Error(`Gagal menulis catatan rapikan: ${e.message}${pulih}`);
  }
  return { log: nama };
}

const POLA_LOG = /^\d{4}-\d{2}-\d{2}T[\d-]+Z\.json$/;

/** Catatan terbaru yang belum diurungkan, atau null. */
function logTerakhir(akar) {
  try {
    const semua = fs.readdirSync(catatan(akar)).filter((n) => POLA_LOG.test(n)).sort().reverse();
    for (const n of semua) {
      const l = bacaJson(path.join(catatan(akar), n), null);
      if (l && l.diurungkan === false) return { nama: n, log: l };
    }
  } catch {}
  return null;
}

export const adaUrungkan = (akar) => logTerakhir(akar) !== null;

export function urungkan(akar, { pindah = fs.renameSync } = {}) {
  const { nama, log } = logTerakhir(akar) || {};
  if (!log) return { jumlah: 0 };
  // Validasi sebelum memindah, dalam urutan pembalikan: tujuan yang dikosongkan langkah berikutnya dianggap kosong.
  const kosong = new Set();
  const terisiLagi = new Set();
  for (const l of [...log.langkah].reverse()) {
    const ke = abs(akar, l.ke);
    const dari = abs(akar, l.dari);
    if (!terisiLagi.has(kunci(ke))) {
      let st;
      try {
        st = fs.statSync(ke);
      } catch {
        throw new Error(`Tidak bisa diurungkan: ${l.ke} sudah tidak ada.`);
      }
      if (l.mtimeMs != null && st.mtimeMs !== l.mtimeMs) throw new Error(`Tidak bisa diurungkan: ${l.ke} sudah berubah.`);
    }
    if (terisiLagi.has(kunci(dari)) || (fs.existsSync(dari) && !kosong.has(kunci(dari)))) throw new Error(`Tidak bisa diurungkan: ${l.dari} sudah terisi lagi.`);
    kosong.add(kunci(ke));
    terisiLagi.delete(kunci(ke));
    terisiLagi.add(kunci(dari));
    kosong.delete(kunci(dari));
  }
  const jadi = [];
  for (const l of [...log.langkah].reverse()) {
    try {
      fs.mkdirSync(path.dirname(abs(akar, l.dari)), { recursive: true });
      pindah(abs(akar, l.ke), abs(akar, l.dari));
      jadi.push({ dari: l.ke, ke: l.dari });
    } catch (e) {
      const pulih = gagalPulih(akar, jadi, pindah);
      throw new Error(`Gagal mengurungkan ${l.ke} ke ${l.dari}: ${e.message}${pulih}`);
    }
  }
  bersihkanKosong(akar, log.langkah.map((l) => l.ke));
  tulisJson(path.join(catatan(akar), nama), { ...log, diurungkan: true });
  return { jumlah: log.langkah.length };
}

/** Catat berkas liar yang sengaja dibiarkan; muncul lagi hanya bila mtime berubah. */
export function abaikan(akar, berkasRel) {
  const file = path.join(catatan(akar), 'abaikan.json');
  const data = bacaJson(file, {});
  for (const rel of berkasRel) {
    try {
      data[rel] = fs.statSync(abs(akar, rel)).mtimeMs;
    } catch {}
  }
  tulisJson(file, data);
}
