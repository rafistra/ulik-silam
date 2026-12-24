// Menyiapkan data satu proyek untuk komposisi VideoUlikSilam (props `data`).
// Pengganti scripts/dari-konsep.mjs dan scripts/cek-aset.mjs di proyek Remotion lama: tidak menulis kode,
// hanya mengembalikan objek data. Yang ditulis hanya simpanan jeda di $ASET_DIR/_cache/<slug>/.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uraiKonsep } from '../urai-konsep/index.mjs';
import { ffmpeg } from './ffmpeg.mjs';
import { dirMerek, kanal, AKUN_BAWAAN } from './merek.mjs';

/** Tiga tulisan sampul: nilai tersimpan mengalahkan bawaan. Penanda dan latar boleh dikosongkan (tidak tampil); judul tidak. */
export function teksSampul(simpan, bawaan) {
  const ambil = (k) => (typeof simpan?.[k] === 'string' ? simpan[k].trim() : bawaan[k]);
  return { penanda: ambil('penanda'), latar: ambil('latar'), judul: ambil('judul') || bawaan.judul };
}

/** Posisi gambar sampul sah: x, y −50…50 (% kanvas), skala 1–1,5. Sama dengan jepitPosisi di src/lib/sampul.ts. */
export function jepitPosisi(p) {
  const o = p && typeof p === 'object' ? p : {};
  const j = (v, min, maks, b) => Math.min(maks, Math.max(min, typeof v === 'number' && Number.isFinite(v) ? v : b));
  return { x: Math.round(j(o.x, -50, 50, 0) * 10) / 10, y: Math.round(j(o.y, -50, 50, 0) * 10) / 10, skala: Math.round(j(o.skala, 1, 1.5, 1) * 100) / 100 };
}

export const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EKST_AUDIO = ['wav', 'mp3', 'm4a', 'aac', 'ogg', 'flac', 'opus'];
const EKST_GAMBAR = ['png', 'jpg', 'jpeg', 'webp'];
/** Klip video pengganti ilustrasi adegan (tanpa suara; frame terakhir ditahan bila adegan lebih panjang dari klip). */
const EKST_VIDEO = ['mp4', 'webm', 'mov', 'm4v'];
const dua = (n) => String(n).padStart(2, '0');
export const kebab = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const lepas = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- lokasi ----------
function bacaEnv() {
  const f = path.join(AKAR, '.env');
  const h = {};
  if (fs.existsSync(f)) for (const b of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = b.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) h[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return { ...h, ...process.env };
}
export function asetDir() {
  const a = bacaEnv().ASET_DIR || 'aset';
  return path.isAbsolute(a) ? a : path.join(AKAR, a);
}
export function bacaYaml(file) {
  const d = {};
  if (!fs.existsSync(file)) return d;
  for (const b of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = b.match(/^([a-z_]+):\s*(.*)$/);
    if (!m) continue;
    try {
      d[m[1]] = /^[\["{]/.test(m[2]) ? JSON.parse(m[2]) : m[2];
    } catch {
      d[m[1]] = m[2];
    }
  }
  return d;
}

/**
 * Folder aset sebuah proyek (setara public/ di proyek Remotion lama) dan folder proyek lama bila ada.
 * Urutan: $ASET_DIR/proyek/<slug>/, lalu <arsip_lama>/public.
 */
export function folderProyek(slug) {
  const meta = bacaYaml(path.join(AKAR, 'proyek', slug, 'proyek.yaml'));
  const baru = path.join(asetDir(), 'proyek', slug);
  let lama = null;
  if (meta.arsip_lama) {
    const env = bacaEnv();
    lama = [path.join(path.dirname(AKAR), meta.arsip_lama), env.ARSIP_DIR && path.join(env.ARSIP_DIR, path.basename(meta.arsip_lama))].find((d) => d && fs.existsSync(d)) || null;
  }
  // Folder baru dipakai bila sudah berisi aset; folder render/ saja tidak dihitung (proyek lama tetap memakai public/ lamanya).
  const adaIsi = ['ilustrasi', 'narasi', 'musik'].some((d) => fs.existsSync(path.join(baru, d)));
  const aset = adaIsi || !lama ? baru : path.join(lama, 'public');
  return { aset, lama, meta, cache: path.join(asetDir(), '_cache', slug), render: path.join(baru, 'render') };
}

// ---------- data dari KONSEP.md (bagian data dari scripts/dari-konsep.mjs) ----------
const GERAK = ['zoom-masuk', 'geser-atas', 'zoom-keluar', 'geser-bawah'];
const judulSingkat = (v) => {
  const kal = v.replace(/\b(drg|dr|Dr|Jl|No|St)\./g, '$1․').split(/[.;:]/)[0].replace(/․/g, '.').trim().split(/\s+/);
  return kal.slice(0, 6).join(' ') + (kal.length > 6 ? '…' : '');
};
// \bhutan: "bersahutan" (lolong, genderang, kentongan bersahutan) bukan suara hutan.
/** Nama dasar berkas SFX (tanpa ekstensi); baris dengan bunyi sama memakai nomor baris pertamanya. */
export const namaBerkasSfx = (s) => `sfx-${dua(s.nomor)}-${kebab(s.bunyi.replace(/\(.*?\)/g, '').split(':')[0])}`;
export const SUASANA = /angin|gemericik|jangkrik|bisik|suasana|ambience|hujan|gerimis|ombak|keramaian|murmur|room tone|ticking|detak|sungai|aliran|serangga|tonggeret|\bhutan|ruang|nyala|berderak|dayung|riak/i;

function bagianMentah(md, judul, level) {
  const b = md.split('\n');
  const pref = '#'.repeat(level) + ' ';
  const i = b.findIndex((x) => x.trim() === pref + judul);
  if (i < 0) return '';
  let j = i + 1;
  while (j < b.length) {
    const m = b[j].match(/^(#+) /);
    if (m && m[1].length <= level) break;
    j++;
  }
  return b.slice(i + 1, j).join('\n').trim();
}

/**
 * Data komposisi dari hasil uraiKonsep. `akun` = kanal proyek (proyek.yaml `akun`, cadangan hasil urai, kanal bawaan);
 * gaya video kanal (`komponen.video` di kanal.json) menentukan merek (pasangMerek) di komposisi.
 */
export function dataKonsep(k, konsepMd, peringatan = [], akun = k.akun || AKUN_BAWAAN) {
  const kn = kanal(akun);
  const reUtuh = (s) => new RegExp(`(?<![\\p{L}\\p{N}])${lepas(s)}(?![\\p{L}\\p{N}])`, 'iu');
  const kataKunciKonsep = ((bagianMentah(konsepMd, 'Teks dan subtitle', 3).match(/[Kk]ata [Kk]unci[^:\n]*:\s*(.+?)\.?(?=(?<!(?:^|[^\p{L}])\p{Lu})\.\s|\n|$)/u) || [])[1] || '')
    .split(/,\s*(?![^()]*\))/)
    .map((s) => s.replace(/[*_"“”]/g, '').trim())
    .filter(Boolean)
    .map((s) => {
      const m = s.match(/\(([^)]*)\)/);
      const batas = m && /^adegan\s/i.test(m[1].trim()) ? (m[1].match(/\d+/g) || []).map(Number) : null;
      return { kata: s.replace(/\s*\([^)]*\)/g, '').trim(), batas };
    });
  const kataKunciAdegan = (narasi, nomor) => kataKunciKonsep.filter((kk) => (!kk.batas || kk.batas.includes(nomor)) && reUtuh(kk.kata).test(narasi)).map((kk) => kk.kata);
  for (const kk of kataKunciKonsep)
    if (!k.adegan.some((a) => (!kk.batas || kk.batas.includes(a.nomor)) && reUtuh(kk.kata).test(a.narasi)))
      peringatan.push(`kata kunci "${kk.kata}" tidak ditemukan di narasi ${kk.batas ? 'adegan ' + kk.batas.join(', ') : 'mana pun'}`);

  const adegan = k.adegan.map((a, i) => ({
    nomor: a.nomor,
    babak: a.babak,
    judulSingkat: judulSingkat(a.visual),
    durasiCadangan: a.durasiCadangan,
    bidikan: a.bidikan,
    gerak: GERAK[i % GERAK.length],
    narasi: a.narasi,
    narasiSuara: a.narasiSuara,
    teksLayar: a.teksLayar,
    posisiTeksLayar: 'atas',
    visual: a.visual,
    hening: a.hening,
    epilog: a.epilog,
    peta: !!a.petaAnimasi,
    kataKunci: kataKunciAdegan(a.narasi, a.nomor),
    // Ulik Malam: adegan bunyi kunci (Narasi "-") tanpa rekaman narasi; durasinya dari SFX (durasiBunyi, diisi siapkan()).
    ...(a.bunyiKunci ? { bunyiKunci: true } : {}),
    // Ulik Malam: dialog tokoh adegan ini ({ tokoh, teks, posisi }); hanya adegan yang punya dialog.
    ...(kn.kontrak?.varian === 'episode' && a.dialog?.length ? { dialog: a.dialog.map(({ tokoh, teks, posisi }) => ({ tokoh, teks, posisi })) } : {}),
  }));

  const berkasBunyi = new Map();
  const sfx = k.sfx.map((s) => {
    if (!berkasBunyi.has(s.bunyi)) berkasBunyi.set(s.bunyi, namaBerkasSfx(s));
    const suasana = SUASANA.test(s.bunyi + ' ' + s.kataKunci);
    // SFX pertama adegan bunyi kunci = bunyi kuncinya: diputar sekali (tidak diulang walau terbaca sebagai suasana).
    const kunci = adegan.find((a) => a.nomor === s.adegan)?.bunyiKunci && !k.sfx.some((y) => y.adegan === s.adegan && y.nomor < s.nomor);
    return { nomor: s.nomor, adegan: s.adegan, bunyi: s.bunyi, berkas: berkasBunyi.get(s.bunyi), detik: /penutup/i.test(s.bunyi) ? -2.5 : 0, volume: suasana ? 0.3 : 0.5, ulang: suasana && !kunci, opsional: /opsional/i.test(s.bunyi) };
  });
  // Adegan bunyi kunci: nomor SFX kuncinya (dipakai lini.ts dan Audio.tsx).
  for (const a of adegan) if (a.bunyiKunci) {
    const x = sfx.find((y) => y.adegan === a.nomor);
    if (x) a.sfxKunci = x.nomor;
  }
  const cue = k.cueMusik.map((c) => ({ nomor: c.nomor, nama: c.nama, berkas: `cue-${c.nomor}-${kebab(c.nama)}`, babakAwal: c.babakAwal, babakAkhir: c.babakAkhir }));

  const bagianSeri = [k.ringkasan.Seri, k.ringkasan.Format, k.judul].map((s) => (s || '').match(/\bPart\s*(\d+)/i)).find(Boolean);
  const judulSampul =
    k.caption.map((c) => ((c.catatan || '').match(/\*\*Judul di layar sampul:\*\*\s*(.+)/) || [])[1]).find(Boolean)?.trim() ||
    (bagianSeri ? k.judul.replace(/\s*\(Part\s*\d+\)/i, '') : k.judul).replace(/\s*\(judul kerja\)/i, '').trim();
  const proyek = {
    akun,
    gaya: kn.komponen?.video || 'pelita',
    judul: k.judul,
    judulSampul,
    slug: k.slug,
    versi: k.versi,
    rasio: k.rasio,
    durasiMaksDetik: k.durasiMaksDetik,
    durasiTargetDetik: k.durasiTargetDetik ?? null,
    lapisan: k.lapisan,
    latar: k.latar,
    bagianSeri: bagianSeri ? `Part ${bagianSeri[1]}` : '',
    ulikan: { teks: k.ulikan?.teks || '', sumber: k.ulikan?.sumber || '' },
    seri: k.seri ?? null,
    jenisCerita: k.jenisCerita ?? null,
    kataKunci: k.kataKunci ?? null,
    kartuPenutup: k.kartuPenutup ?? null,
    suara: { model: k.suara?.model || 'Eleven v3', voice: k.suara?.voice || '', stability: k.suara?.stability || '', arahanBabak: k.suara?.arahanBabak || {} },
  };
  const peta = Object.fromEntries(
    Object.entries(k.peta || {}).map(([n, d]) => [n, { ...d, catatan: undefined, ikonKhusus: d.ikonKhusus.map(({ slug, keterangan }) => ({ slug, keterangan })) }]),
  );
  return { proyek, namaBabak: k.namaBabak, adegan, cue, sfx, adeganHening: k.adeganHening, peta };
}

// ---------- berkas aset (bagian pindai dari scripts/cek-aset.mjs) ----------
/** Logo yang dipakai video (kanal.json `video.logo`: nama berkas di merek/<kanal>/logo dan di folder merek/ aset proyek, tanpa ekstensi). */
const logoVideo = (akun) => kanal(akun || AKUN_BAWAAN).video?.logo || {};
const daftar = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir) : []);
function cari1(akar, dir, dasar, eks) {
  const re = new RegExp(`^${lepas(dasar)}\\.(${eks.join('|')})$`, 'i');
  const f = daftar(path.join(akar, dir)).filter((x) => re.test(x)).sort()[0];
  return f ? `${dir}/${f}` : null;
}

/** Durasi klip video dalam detik dari keluaran ffmpeg; null bila tidak terbaca. */
function durasiKlip(berkas) {
  const r = ffmpeg(['-hide_banner', '-i', berkas]);
  const m = (r.stdout + r.stderr).match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null;
}

export function pindaiAset(akar, d) {
  const aset = { ilustrasi: {}, klip: {}, narasi: {}, musik: {}, sfx: {}, merek: {}, sampul: {}, peta: {} };
  const kurang = { ilustrasi: [], narasi: [], musik: [], sfx: [], merek: [], peta: [] };
  const s = cari1(akar, 'ilustrasi', 'sampul', EKST_GAMBAR);
  if (s) aset.sampul.gambar = s;
  for (const a of d.adegan) {
    const n = dua(a.nomor);
    // Klip video didahulukan bila ada bersama gambar dengan nama yang sama.
    const klip = cari1(akar, 'ilustrasi', `adegan-${n}`, EKST_VIDEO);
    const il = klip || cari1(akar, 'ilustrasi', `adegan-${n}`, EKST_GAMBAR);
    if (il) aset.ilustrasi[a.nomor] = il;
    else kurang.ilustrasi.push(`ilustrasi/adegan-${n}.png`);
    if (klip) {
      const detik = durasiKlip(path.join(akar, klip));
      if (detik) aset.klip[a.nomor] = detik;
      else kurang.ilustrasi.push(`${klip} (durasi klip tidak terbaca)`);
    }
    // Adegan bunyi kunci (Narasi "-") tidak punya rekaman narasi: tidak dicari dan tidak dihitung kurang.
    if (a.bunyiKunci) continue;
    const na = cari1(akar, 'narasi', `adegan-${n}`, EKST_AUDIO) || cari1(akar, 'narasi/potongan', `adegan-${n}`, ['wav']);
    if (na) aset.narasi[a.nomor] = na;
    else kurang.narasi.push(`adegan ${a.nomor}`);
  }
  for (const c of d.cue) {
    const f = cari1(akar, 'musik', c.berkas, EKST_AUDIO) || (daftar(path.join(akar, 'musik')).find((x) => new RegExp(`^cue-0*${c.nomor}[-.]`, 'i').test(x)) ? `musik/${daftar(path.join(akar, 'musik')).find((x) => new RegExp(`^cue-0*${c.nomor}[-.]`, 'i').test(x))}` : null);
    if (f) aset.musik[c.nomor] = f;
    else kurang.musik.push(`musik/${c.berkas}.mp3`);
  }
  for (const x of d.sfx) {
    const f = cari1(akar, 'sfx', x.berkas, EKST_AUDIO) || (() => {
      const g = daftar(path.join(akar, 'sfx')).find((y) => new RegExp(`^sfx-0*${x.nomor}-.*\\.(${EKST_AUDIO.join('|')})$`, 'i').test(y));
      return g ? `sfx/${g}` : null;
    })();
    if (f) aset.sfx[x.nomor] = f;
    else {
      const nama = `sfx/${x.berkas}.mp3${x.opsional ? ' (opsional)' : ''}`;
      if (!kurang.sfx.includes(nama)) kurang.sfx.push(nama);
    }
  }
  for (const [kunci, berkas] of Object.entries(logoVideo(d.proyek.akun))) {
    const f = cari1(akar, 'merek', berkas, ['svg', 'png']);
    if (f) aset.merek[kunci] = f;
    else kurang.merek.push(`merek/${berkas}.svg`);
  }
  for (const [nomor, p] of Object.entries(d.peta)) {
    const n = dua(nomor);
    const ada = (rel) => (fs.existsSync(path.join(akar, rel)) ? rel : null);
    const e = { dasar: ada(`peta/dasar/adegan-${n}.json`), kata: ada(`peta/adegan-${n}.kata.json`), waktu: ada(`peta/adegan-${n}.waktu.json`), panggung: cari1(akar, 'peta', `panggung-${n}`, EKST_GAMBAR), ikon: {} };
    if (!e.dasar) kurang.peta.push(`peta/dasar/adegan-${n}.json (node paket/video/alat.mjs peta-dasar)`);
    for (const g of p.geojson) if (!fs.existsSync(path.join(akar, 'peta', g))) kurang.peta.push(`peta/${g}`);
    for (const sl of p.ikonKhusus.map((x) => x.slug)) {
      const f = cari1(akar, 'peta/ikon', `${sl}.selaras`, ['png']);
      if (f) e.ikon[sl] = f;
      else kurang.peta.push(`peta/ikon/${sl}.png`);
    }
    aset.peta[nomor] = e;
  }
  return { aset, kurang };
}

/** Batas durasi adegan bunyi kunci (detik), sama dengan perkiraan durasi di urai-konsep. */
export const BUNYI_KUNCI = { min: 1.5, maks: 4 };

/**
 * Durasi adegan bunyi kunci (detik, tanpa jedaHening): panjang berkas SFX kuncinya, dibatasi 1,5–4 detik;
 * cadangan rentang kolom Waktu (dibatasi sama) bila SFX belum ada atau panjangnya tidak terbaca.
 * Mengisi a.durasiBunyi; mengembalikan peringatan.
 */
export function pasangDurasiBunyi(akar, d) {
  const peringatan = [];
  const jepit = (x) => +Math.min(BUNYI_KUNCI.maks, Math.max(BUNYI_KUNCI.min, x)).toFixed(3);
  for (const a of d.adegan.filter((x) => x.bunyiKunci)) {
    const rel = a.sfxKunci != null ? d.aset.sfx[a.sfxKunci] : null;
    const detik = rel ? durasiKlip(path.join(akar, rel)) : null;
    if (detik) {
      a.durasiBunyi = jepit(detik);
      if (a.durasiBunyi !== +detik.toFixed(3)) peringatan.push(`adegan ${a.nomor}: SFX bunyi kunci ${detik.toFixed(2)} dtk, durasi adegan dibatasi ${a.durasiBunyi} dtk`);
    } else {
      a.durasiBunyi = jepit(a.durasiCadangan ?? 2);
      peringatan.push(`adegan ${a.nomor}: ${a.sfxKunci == null ? 'adegan bunyi kunci tanpa SFX di tabel Efek suara' : rel ? 'panjang SFX bunyi kunci tidak terbaca' : 'SFX bunyi kunci belum ada'}; durasi dari kolom Waktu (${a.durasiBunyi} dtk)`);
    }
  }
  return peringatan;
}

// ---------- dialog tokoh (Ulik Malam) ----------
/**
 * Berkas dialog satu adegan (path relatif terhadap folder aset proyek):
 * - rekaman: narasi/dialog/adegan-NN-K.<ext> (K = urutan dialog di adegan, mulai 1), direkam dengan voice tokohnya
 * - hasil: narasi/potongan/adegan-NN.wav (narator + dialog, dirakit `npm run alat -- dialog <slug>`)
 * - cadangan: narasi/dialog/narator/adegan-NN.wav (potongan narator asli sebelum dirakit; alat merakit ulang dari sini)
 * - waktu: narasi/dialog/waktu.json, per nomor adegan: sidik hasil, rentang narator dan setiap dialog (detik) di berkas hasil
 */
export const BERKAS_DIALOG = {
  rekaman: (nomor, k) => `narasi/dialog/adegan-${dua(nomor)}-${k}`,
  hasil: (nomor) => `narasi/potongan/adegan-${dua(nomor)}.wav`,
  cadangan: (nomor) => `narasi/dialog/narator/adegan-${dua(nomor)}.wav`,
  waktu: 'narasi/dialog/waktu.json',
};
export const EKST_REKAMAN = EKST_AUDIO;

/** Rekaman dialog ke-k adegan (path relatif) atau null. */
export function cariRekamanDialog(akar, nomor, k) {
  const rel = BERKAS_DIALOG.rekaman(nomor, k);
  return cari1(akar, path.dirname(rel), path.basename(rel), EKST_AUDIO);
}

/** Sidik isi berkas (sha1 heksadesimal); null bila berkas tidak ada. */
export function sidikBerkas(file) {
  if (!fs.existsSync(file)) return null;
  return crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
}

export function bacaWaktuDialog(akar) {
  const f = path.join(akar, BERKAS_DIALOG.waktu);
  if (!fs.existsSync(f)) return {};
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return {};
  }
}

/**
 * Adegan berdialog: rekaman yang belum ada masuk kurang.narasi dengan nama berkas yang diharapkan; hasil rakitan alat
 * dialog dipakai sebagai narasi adegan bila masih cocok (berkas hasil tidak berubah, dialognya sama dengan naskah),
 * dan waktunya dipasang di aset.dialog untuk subtitle. Adegan tanpa dialog dan proyek Ulik Silam tidak tersentuh.
 * Mengembalikan peringatan.
 */
export function pasangDialog(akar, d, aset, kurang, slug) {
  const peringatan = [];
  const berdialog = d.adegan.filter((a) => a.dialog?.length);
  if (!berdialog.length) return peringatan;
  const waktu = bacaWaktuDialog(akar);
  const fileSetelan = path.join(AKAR, 'proyek', slug, 'setelan.json');
  const efek = (fs.existsSync(fileSetelan) && JSON.parse(fs.readFileSync(fileSetelan, 'utf8')).EFEK_DIALOG) || {};
  aset.dialog = {};
  for (const a of berdialog) {
    const rekaman = a.dialog.map((_, i) => cariRekamanDialog(akar, a.nomor, i + 1));
    a.dialog.forEach((x, i) => {
      if (!rekaman[i]) kurang.narasi.push(`${BERKAS_DIALOG.rekaman(a.nomor, i + 1)}.mp3 (${x.tokoh}: "${x.teks}")`);
    });
    const e = waktu[String(a.nomor)];
    const hasil = BERKAS_DIALOG.hasil(a.nomor);
    const cocokNaskah = e && e.dialog?.length === a.dialog.length && e.dialog.every((x, i) => x.tokoh === a.dialog[i].tokoh && x.teks === a.dialog[i].teks && x.posisi === a.dialog[i].posisi);
    const utuh = cocokNaskah && e.sidik && sidikBerkas(path.join(akar, hasil)) === e.sidik;
    if (utuh) {
      aset.narasi[a.nomor] = hasil;
      // Adegan dialog saja (tanpa narator) yang tadinya tercatat kurang narasi sekarang sudah punya rekaman.
      const i = kurang.narasi.indexOf(`adegan ${a.nomor}`);
      if (i >= 0) kurang.narasi.splice(i, 1);
      aset.dialog[a.nomor] = {
        narator: e.narator ? { mulai: e.narator.mulai, akhir: e.narator.akhir } : null,
        dialog: e.dialog.map(({ tokoh, teks, mulai, akhir }) => ({ tokoh, teks, mulai, akhir })),
      };
      // Rekaman dialog atau narasi pengganti (narasi/adegan-NN.*) yang diganti sesudah dirakit: hasil lama masih dipakai, tetapi diingatkan.
      const berubah = (x) => {
        const s = x?.sumber && x.sidikSumber ? sidikBerkas(path.join(akar, x.sumber)) : null;
        return !!s && s !== x.sidikSumber; // rekaman yang hilang sudah tercatat di kurang.narasi
      };
      if (e.dialog.some(berubah) || berubah(e.narator))
        peringatan.push(`adegan ${a.nomor}: rekaman berubah sejak dialog dirakit; jalankan ulang npm run alat -- dialog ${slug}`);
      // Preset ruang (EFEK_DIALOG di setelan.json) yang diubah sesudah dirakit.
      else if (e.dialog.some((x) => (x.efek || null) !== (efek[`${a.nomor}-${x.k}`] || null)))
        peringatan.push(`adegan ${a.nomor}: EFEK_DIALOG berubah sejak dialog dirakit; jalankan ulang npm run alat -- dialog ${slug}`);
    } else if (rekaman.every(Boolean))
      peringatan.push(`adegan ${a.nomor}: rekaman dialog ${e && !cocokNaskah ? 'tidak cocok lagi dengan naskah' : 'belum dirakit ke narasi adegan'}; jalankan npm run alat -- dialog ${slug}`);
  }
  return peringatan;
}

// ---------- waktu kata rekaman jjcore (narasi/kata/adegan-NN.words.json) ----------
const normKata = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/**
 * Waktu tiap kata [mulai, akhir] (detik) untuk adegan yang rekamannya `narasi/adegan-NN.*` punya words.json dari jjcore
 * dan kata-katanya sama dengan narasi KONSEP.md; dipakai untuk pewaktuan subtitle. Rekaman yang kata-katanya berbeda
 * (teks diubah sesudah direkam) dilewati dan dilaporkan, sehingga subtitle kembali ke perkiraan suku kata.
 */
export function bacaKataNarasi(akar, narasi, adegan, peringatan = []) {
  const hasil = {};
  for (const a of adegan) {
    const rel = narasi[a.nomor];
    if (!rel || !/^narasi\/adegan-\d+\./.test(rel)) continue;
    const f = path.join(akar, 'narasi', 'kata', `adegan-${dua(a.nomor)}.words.json`);
    if (!fs.existsSync(f)) continue;
    let w;
    try {
      w = JSON.parse(fs.readFileSync(f, 'utf8'));
    } catch {
      continue;
    }
    const kata = (w.words || []).filter((x) => !/^\s*\[.*\]\s*$/.test(x.text || '') && normKata(x.text || ''));
    const naskah = (a.narasi || '').split(/\s+/).map(normKata).filter(Boolean);
    if (kata.map((x) => normKata(x.text)).join(' ') !== naskah.join(' ')) {
      peringatan.push(`Adegan ${a.nomor}: kata di rekaman jjcore berbeda dari naskah; subtitle memakai perkiraan waktu`);
      continue;
    }
    hasil[a.nomor] = kata.map((x) => [x.start_ms / 1000, x.end_ms / 1000]);
  }
  return hasil;
}

// ---------- jeda di rekaman narasi (ffmpeg silencedetect), disimpan menurut ukuran dan waktu ubah berkas ----------
const JEDA_DB = -35;
const JEDA_MIN = 0.18;
export function hitungJeda(akar, narasi, cacheDir, simpananLama = {}) {
  const fileJeda = path.join(cacheDir, 'jeda.json');
  const lama = { ...simpananLama, ...(fs.existsSync(fileJeda) ? JSON.parse(fs.readFileSync(fileJeda, 'utf8')) : {}) };
  const jeda = {};
  let gagal = false;
  for (const [nomor, rel] of Object.entries(narasi)) {
    const st = fs.statSync(path.join(akar, rel));
    const kunci = `${rel}|${st.size}|${Math.round(st.mtimeMs)}`;
    if (lama[nomor]?.kunci === kunci) {
      jeda[nomor] = lama[nomor];
      continue;
    }
    if (gagal) continue;
    const r = ffmpeg(['-hide_banner', '-nostats', '-i', path.join(akar, rel), '-vn', '-af', `silencedetect=noise=${JEDA_DB}dB:d=${JEDA_MIN}`, '-f', 'null', '-']);
    if (r.kode !== 0) {
      gagal = true;
      continue;
    }
    const teks = r.stdout + r.stderr;
    const mulai = [...teks.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
    const akhir = [...teks.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
    jeda[nomor] = { kunci, jeda: mulai.map((s, i) => [+s.toFixed(3), +(akhir[i] ?? s).toFixed(3)]).filter(([s, e]) => e > s) };
  }
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(fileJeda, JSON.stringify(jeda, null, 2) + '\n');
  return { jeda, tanpaFfmpeg: gagal };
}

/**
 * Font dan logo akun dari merek/<akun>/ untuk proyek baru di $ASET_DIR (proyek lama sudah punya di public/).
 * Hanya menyalin yang belum ada.
 */
function salinMerek(lokasi, akun = AKUN_BAWAAN) {
  if (lokasi.lama && !lokasi.aset.startsWith(asetDir())) return;
  const salin = (dari, ke) => {
    if (fs.existsSync(dari) && !fs.existsSync(ke)) {
      fs.mkdirSync(path.dirname(ke), { recursive: true });
      fs.copyFileSync(dari, ke);
    }
  };
  const merek = dirMerek(akun);
  const font = path.join(merek, 'font');
  for (const f of daftar(font).filter((f) => f.endsWith('.woff2'))) salin(path.join(font, f), path.join(lokasi.aset, 'font', f));
  for (const f of Object.values(logoVideo(akun)).map((b) => `${b}.svg`)) salin(path.join(merek, 'logo', f), path.join(lokasi.aset, 'merek', f));
}

const WARNA_BAWAAN = {
  garis: '#0b0908', laut: '#0e1418', darat: '#261d16', tepiTerang: '#5a4632',
  bahanGelap: '#3b2a1e', bahan: '#8c6a44', bahanTerang: '#c9a06a',
  sungai: '#4f7f9b', sungaiBawah: '#141c21', labelSungai: '#a9c3d3',
  pohonGelap: '#1f3320', pohon: '#3d5c33', pohonTerang: '#6f8f4f',
  medan: '#4a3a2a', medanTerang: '#7d6448', batas: '#6e6a66',
  palet: [], ronaDominan: null, ronaAir: 205, bawaan: true,
};

/**
 * Siapkan props `data` untuk satu proyek.
 * @param {string} slug
 * @param {{ basis?: string|null, basisFont?: string|null, gabungan?: {posisi: 'awal'|'tengah'|'akhir', label: boolean}|null }} opsi  basis = awalan URL aset (katalog); kosong = staticFile. gabungan = mode video gabungan seri.
 */
export function siapkan(slug, { basis = null, basisFont = null, gabungan = null } = {}) {
  const folder = path.join(AKAR, 'proyek', slug);
  const konsepMd = fs.readFileSync(path.join(folder, 'KONSEP.md'), 'utf8').replace(/\r\n/g, '\n');
  const k = uraiKonsep(konsepMd);
  const peringatan = [];
  const lokasi = folderProyek(slug);
  // Kanal: proyek.yaml lebih dulu, cadangan baris Akun di KONSEP.md (hasil urai), lalu kanal bawaan.
  const akun = lokasi.meta.akun || k.akun || AKUN_BAWAAN;
  dirMerek(akun); // galat bila akun tidak dikenal
  if (!lokasi.meta.akun && k.akun && k.akun !== AKUN_BAWAAN) peringatan.push(`akun tidak ada di proyek.yaml; dipakai KONSEP.md (${k.akun}) — tambahkan \`akun: ${k.akun}\``);
  if (lokasi.meta.akun && k.akun && lokasi.meta.akun !== k.akun) peringatan.push(`akun di proyek.yaml (${lokasi.meta.akun}) berbeda dari KONSEP.md (${k.akun}); dipakai proyek.yaml`);
  const d = dataKonsep(k, konsepMd, peringatan, akun);
  salinMerek(lokasi, akun);
  const { aset, kurang } = pindaiAset(lokasi.aset, d);
  peringatan.push(...pasangDurasiBunyi(lokasi.aset, { adegan: d.adegan, aset }));
  peringatan.push(...pasangDialog(lokasi.aset, d, aset, kurang, slug));

  // Simpanan lama dari proyek Remotion sebelum repo (src/generated, src/data) dipakai bila ada.
  const bacaLama = (rel) => (lokasi.lama && fs.existsSync(path.join(lokasi.lama, rel)) ? JSON.parse(fs.readFileSync(path.join(lokasi.lama, rel), 'utf8')) : null);
  const { jeda, tanpaFfmpeg } = hitungJeda(lokasi.aset, aset.narasi, lokasi.cache, bacaLama('src/generated/jeda.json') || {});
  if (tanpaFfmpeg) peringatan.push('ffmpeg gagal dijalankan: jeda narasi tidak dihitung, pewaktuan subtitle memakai perkiraan');
  const kataNarasi = bacaKataNarasi(lokasi.aset, aset.narasi, d.adegan, peringatan);

  const baca = (rel) => (rel && fs.existsSync(path.join(lokasi.aset, rel)) ? JSON.parse(fs.readFileSync(path.join(lokasi.aset, rel), 'utf8')) : null);
  const petaTerbangun = Object.fromEntries(Object.entries(aset.peta).map(([n, e]) => [n, { dasar: baca(e.dasar), kata: baca(e.kata), waktu: baca(e.waktu) }]));

  let warnaPeta = {};
  for (const f of [path.join(lokasi.cache, 'peta-warna.json'), path.join(lokasi.aset, 'peta', 'warna.json')]) if (fs.existsSync(f)) warnaPeta = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (!Object.keys(warnaPeta).length) warnaPeta = bacaLama('src/data/peta-warna.json') || {};
  for (const n of Object.keys(d.peta)) if (!warnaPeta[n]) warnaPeta[n] = WARNA_BAWAAN;

  const fileSetelan = path.join(folder, 'setelan.json');
  const setelan = fs.existsSync(fileSetelan) ? JSON.parse(fs.readFileSync(fileSetelan, 'utf8')) : {};

  // Pilihan sampul dari katalog (proyek.yaml `sampul: {"adegan": n|"khusus", "penanda", "latar", "judul"}`) mengalahkan bawaan.
  // Bawaan: ilustrasi/sampul.* bila ada, selain itu SAMPUL_ADEGAN di setelan.json (atau adegan 1); tulisan dari KONSEP.md.
  const bawaan = { adegan: aset.sampul.gambar ? 'khusus' : setelan.SAMPUL_ADEGAN ?? 1, judul: d.proyek.judulSampul };
  const pilih = bacaYaml(path.join(folder, 'proyek.yaml')).sampul || {};
  const adeganSampul = pilih.adegan === 'khusus' && !aset.sampul.gambar ? bawaan.adegan : pilih.adegan ?? bawaan.adegan;
  // Varian kontrak episode: penanda = label seri, tanpa baris latar. `seri` tidak diubah karena juga dipakai di dalam video.
  const episode = kanal(d.proyek.akun).kontrak?.varian === 'episode';
  const seri = d.proyek.seri;
  const labelSeri = seri?.nama ? (seri.episode != null ? `${seri.nama} - Episode ${seri.episode}` : seri.nama) : '';
  const teksBawaan = { penanda: episode ? labelSeri : d.proyek.bagianSeri, latar: d.proyek.latar || '', judul: bawaan.judul };
  const teks = teksSampul(pilih, teksBawaan);
  if (adeganSampul !== 'khusus') {
    setelan.SAMPUL_ADEGAN = adeganSampul;
    aset.sampul = {};
  }
  d.proyek.judulSampul = teks.judul;
  d.proyek.latar = teks.latar;
  if (episode) d.proyek.labelSampul = teks.penanda;
  else d.proyek.bagianSeri = teks.penanda;
  // Kartu judul sesudah hook di video lepasan (setelan KARTU_JUDUL); mode gabungan membawa kartunya sendiri.
  const kj = setelan.KARTU_JUDUL;
  d.proyek.gabungan = gabungan ?? (kj ? { posisi: 'lepas', label: true, kartu: { tempat: 'sesudahHook', penanda: kj.penanda ?? '', judul: bawaan.judul, keterangan: kj.keterangan ?? '', ...(kj.durasi ? { durasi: Math.round(kj.durasi * 30) } : {}) } } : null);
  // Posisi gambar per platform (`sampul.tiktok`, `sampul.youtube`: {x, y, skala}); tidak ada = bawaan. Dijepit sama dengan src/lib/sampul.ts.
  const posisi = Object.fromEntries(['tiktok', 'youtube'].map((pl) => [pl, jepitPosisi(pilih[pl])]));
  const sampul = { adegan: adeganSampul, judul: teks.judul, teks, teksBawaan, adaLatar: !episode, bawaan, adaKhusus: bawaan.adegan === 'khusus', posisi };

  const data = { ...d, warnaPeta, setelan, aset, jeda, kataNarasi, petaTerbangun, basis, basisFont, sampul };
  return { data, kurang, peringatan, lokasi, konsep: k };
}
