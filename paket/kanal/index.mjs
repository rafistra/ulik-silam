// Registri kanal: membaca kanal/<id>/kanal.json dan merek/<id>/tokens.json, memeriksa isinya,
// dan menyusun CSS tema (token semantik --color-*, --font-*) untuk katalog.
// Modul tanpa efek samping; semua fungsi menerima `akar` supaya bisa diuji dengan folder contoh.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ULIK_AKAR menimpa akar repo (dipakai uji kanal baru dengan folder sementara berisi kanal/ dan merek/).
export const AKAR = process.env.ULIK_AKAR ? path.resolve(process.env.ULIK_AKAR) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const WAJIB = ['id', 'nama', 'urutan', 'tema', 'taksonomi', 'sebutanBagian', 'seri', 'skill'];
const POLA_ID = /^[a-z0-9-]+$/;
const ATURAN_BAWAAN = { labelTaksonomi: 'wajib', aksenTunggal: false, logoDiSampul: true };
const TOKEN_WAJIB = ['primary', 'on-primary', 'accent', 'success', 'warning', 'danger', 'info', 'bg', 'surface', 'border', 'text', 'text-muted'];
const RADIUS_BAWAAN = { sm: '6px', md: '10px', lg: '14px' };

const bacaJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** Periksa satu kanal.json; kembalikan daftar masalah "<kunci> <masalah>". */
export function periksaKanal(k, idFolder, tokens) {
  const m = [];
  if (!k || typeof k !== 'object' || Array.isArray(k)) return ['(akar) harus objek JSON'];
  for (const kunci of WAJIB) if (k[kunci] == null) m.push(`${kunci} wajib ada`);
  if (k.id != null && !POLA_ID.test(k.id)) m.push('id harus huruf kecil, angka, atau tanda hubung');
  if (k.id != null && k.id !== idFolder) m.push(`id "${k.id}" harus sama dengan nama folder "${idFolder}"`);
  if (k.urutan != null && typeof k.urutan !== 'number') m.push('urutan harus angka');
  if (k.sebutanBagian != null && typeof k.sebutanBagian !== 'string') m.push('sebutanBagian harus teks');
  const t = k.taksonomi;
  if (t) {
    if (typeof t.nama !== 'string') m.push('taksonomi.nama wajib teks');
    if (typeof t.kunci !== 'string') m.push('taksonomi.kunci wajib teks');
    if (!Array.isArray(t.nilai) || !t.nilai.length) m.push('taksonomi.nilai wajib daftar berisi');
    else t.nilai.forEach((v, i) => (!v?.id || !v?.label) && m.push(`taksonomi.nilai[${i}] wajib punya id dan label`));
  }
  const tema = k.tema;
  if (tema) {
    if (!tema.mode?.gelap || !tema.mode?.terang) m.push('tema.mode wajib punya gelap dan terang');
    if (!tema.warna || typeof tema.warna !== 'object') m.push('tema.warna wajib objek');
    if (tema.spasiKata != null && !/^-?\d*\.?\d+(em|px)$/.test(String(tema.spasiKata))) m.push('tema.spasiKata harus ukuran em atau px, misalnya "0.07em"');
    else for (const w of TOKEN_WAJIB) if (tema.warna[w] == null) m.push(`tema.warna.${w} wajib ada`);
    if (tokens && tema.mode) {
      const ada = (tokens.color?.themes || []).map((x) => x.id);
      for (const mode of ['gelap', 'terang']) if (tema.mode[mode] && !ada.includes(tema.mode[mode])) m.push(`tema.mode.${mode} "${tema.mode[mode]}" tidak ada di tokens.json (${ada.join(', ')})`);
    }
    if (tokens && tema.warna && tema.mode) {
      for (const [nama, nilai] of Object.entries(tema.warna))
        for (const mode of ['gelap', 'terang']) {
          try {
            nilaiWarna(nilai, tokens, tema.mode[mode], mode);
          } catch (e) {
            m.push(`tema.warna.${nama} ${e.message}`);
          }
        }
    }
  }
  if (k.seri && (typeof k.seri.minBagian !== 'number' || typeof k.seri.maksBagian !== 'number')) m.push('seri.minBagian dan seri.maksBagian wajib angka');
  if (k.aturan?.labelTaksonomi && !['wajib', 'tanpa'].includes(k.aturan.labelTaksonomi)) m.push('aturan.labelTaksonomi harus "wajib" atau "tanpa"');
  return m;
}

/** Nilai satu token merek untuk satu tema; rujukan {nama} diurai. */
function tokenMerek(tokens, nama, tema, jejak = []) {
  const daftar = [...(tokens.color?.tokens || []), ...(tokens.shadow?.tokens || []), ...(tokens.radius?.tokens || [])];
  const t = daftar.find((x) => x.name === nama);
  if (!t) throw new Error(`merujuk token "${nama}" yang tidak ada di tokens.json`);
  let v = typeof t.value === 'object' ? t.value[tema] : t.value;
  if (v == null) throw new Error(`token "${nama}" tidak punya nilai tema "${tema}"`);
  const ruj = /^\{([a-z0-9-]+)\}$/.exec(v);
  if (ruj) {
    if (jejak.includes(ruj[1])) throw new Error(`rujukan melingkar di token "${nama}"`);
    v = tokenMerek(tokens, ruj[1], tema, [...jejak, nama]);
  }
  return v;
}

/** Nilai satu entri tema.warna: nama token merek, warna literal (#...), atau objek {gelap, terang}. */
function nilaiWarna(nilai, tokens, tema, mode) {
  const v = nilai && typeof nilai === 'object' ? nilai[mode] : nilai;
  if (v == null) throw new Error(`tidak punya nilai mode ${mode}`);
  if (/^#[0-9a-f]{3,8}$/i.test(v)) return v;
  return tokenMerek(tokens, v, tema);
}

/** Daftar huruf di merek/<id>/font: nama berkas <keluarga>-latin-<bobot>-<gaya>.woff2. */
function hurufMerek(akar, id, tokens) {
  const dir = path.join(akar, 'merek', id, 'font');
  if (!fs.existsSync(dir)) return [];
  const keluarga = Object.values(tokens.type?.families || {}).map((f) => /^"?([^",]+)"?/.exec(f)?.[1]).filter(Boolean);
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const hasil = [];
  for (const f of fs.readdirSync(dir).sort()) {
    const m = /^(.+)-latin-(\d{3})-(normal|italic)\.woff2$/.exec(f);
    if (!m) continue;
    const nama = keluarga.find((k) => slug(k) === m[1]);
    if (nama) hasil.push({ keluarga: nama, bobot: +m[2], gaya: m[3], url: `/media/merek/${id}/font/${f}` });
  }
  return hasil;
}

/** Muat semua kanal. Kembalikan { kanal: [...valid, berurutan], galat: [{id, berkas, pesan}] }. */
export function muatRegistri({ akar = AKAR } = {}) {
  const dir = path.join(akar, 'kanal');
  const kanal = [];
  const galat = [];
  const folder = fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  for (const id of folder.sort()) {
    const berkas = `kanal/${id}/kanal.json`;
    const f = path.join(akar, berkas);
    if (!fs.existsSync(f)) continue;
    let k;
    try {
      k = bacaJson(f);
    } catch (e) {
      galat.push({ id, berkas, pesan: `${berkas} tidak valid: JSON rusak (${e.message})` });
      continue;
    }
    const fTokens = path.join(akar, 'merek', id, 'tokens.json');
    if (!fs.existsSync(fTokens)) {
      galat.push({ id, berkas: `merek/${id}/tokens.json`, pesan: `merek/${id}/tokens.json tidak ditemukan` });
      continue;
    }
    let tokens;
    try {
      tokens = bacaJson(fTokens);
    } catch (e) {
      galat.push({ id, berkas: `merek/${id}/tokens.json`, pesan: `merek/${id}/tokens.json tidak valid: ${e.message}` });
      continue;
    }
    const masalah = periksaKanal(k, id, tokens);
    if (masalah.length) {
      galat.push({ id, berkas, pesan: `${berkas} tidak valid: ${masalah[0]}`, masalah });
      continue;
    }
    kanal.push(lengkapi(k, tokens, akar));
  }
  kanal.sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, 'id'));
  if (kanal.length && !kanal.some((k) => k.bawaan)) {
    galat.push({ id: null, berkas: 'kanal/', pesan: 'Tidak ada kanal bawaan ("bawaan": true); kanal pertama dipakai sebagai bawaan.' });
    kanal[0].bawaan = true;
  }
  return { kanal, galat };
}

/** Isi nilai bawaan kunci opsional dan data turunan merek (huruf, warna terurai). */
function lengkapi(k, tokens, akar) {
  const warna = {};
  for (const mode of ['gelap', 'terang']) {
    warna[mode] = {};
    for (const [nama, nilai] of Object.entries(k.tema.warna)) warna[mode][nama] = nilaiWarna(nilai, tokens, k.tema.mode[mode], mode);
  }
  const keluarga = tokens.type?.families || {};
  const huruf = {};
  for (const [peran, kunci] of Object.entries(k.tema.huruf || {})) if (keluarga[kunci]) huruf[peran] = keluarga[kunci];
  const radius = { ...RADIUS_BAWAAN };
  for (const [ukuran, nama] of Object.entries(k.tema.radius || {})) radius[ukuran] = /^\d/.test(nama) ? nama : tokenMerek(tokens, nama, k.tema.mode.gelap);
  let cahaya = null;
  try {
    if (k.tema.cahaya) cahaya = tokenMerek(tokens, k.tema.cahaya, k.tema.mode.gelap);
  } catch {
    cahaya = null;
  }
  return {
    ...k,
    bawaan: !!k.bawaan,
    awalanSlug: k.awalanSlug || '',
    aturan: { ...ATURAN_BAWAAN, ...(k.aturan || {}) },
    komponen: k.komponen || {},
    bagianTambahan: k.bagianTambahan || [],
    kartuPenutup: k.kartuPenutup || null,
    logo: {
      gelap: k.logo?.gelap ? `/media/merek/${k.id}/logo/${k.logo.gelap}` : null,
      terang: k.logo?.terang ? `/media/merek/${k.id}/logo/${k.logo.terang}` : null,
    },
    turunan: { warna, huruf, radius, cahaya, spasiKata: k.tema.spasiKata || null, berkasHuruf: hurufMerek(akar, k.id, tokens), versiMerek: bacaVersi(akar, k.id) },
  };
}

function bacaVersi(akar, id) {
  const f = path.join(akar, 'merek', id, 'VERSION');
  if (!fs.existsSync(f)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(f, 'utf8')
      .split(/\r?\n/)
      .map((b) => b.split(':').map((s) => s.trim()))
      .filter((b) => b.length >= 2 && b[0]),
  );
}

/** CSS tema semua kanal: @font-face, lalu token per [data-kanal][data-mode]. */
export function cssTema(daftar) {
  const baris = [];
  const sudah = new Set();
  for (const k of daftar)
    for (const h of k.turunan.berkasHuruf) {
      const kunci = `${h.keluarga}|${h.bobot}|${h.gaya}`;
      if (sudah.has(kunci)) continue;
      sudah.add(kunci);
      baris.push(`@font-face { font-family: '${h.keluarga}'; font-weight: ${h.bobot}; font-style: ${h.gaya}; font-display: swap; src: url('${h.url}') format('woff2'); }`);
    }
  for (const k of daftar) {
    const umum = [
      `--font-display: ${k.turunan.huruf.display || 'Georgia, serif'};`,
      `--font-sans: ${k.turunan.huruf.sans || 'system-ui, sans-serif'};`,
      `--font-karakter: ${k.turunan.huruf.karakter || k.turunan.huruf.display || 'Georgia, serif'};`,
      `--radius-sm: ${k.turunan.radius.sm}; --radius-md: ${k.turunan.radius.md}; --radius-lg: ${k.turunan.radius.lg};`,
      `--cahaya: ${k.turunan.cahaya || 'none'};`,
      `--spasi-kata: ${k.turunan.spasiKata || 'normal'};`,
    ];
    baris.push(`[data-kanal='${k.id}'] { ${umum.join(' ')} }`);
    for (const mode of ['gelap', 'terang']) {
      const w = k.turunan.warna[mode];
      const isi = Object.entries(w).map(([n, v]) => `--color-${n}: ${v};`);
      if (!w['primary-hover']) isi.push(`--color-primary-hover: ${w.primary};`);
      isi.push(`color-scheme: ${mode === 'gelap' ? 'dark' : 'light'};`);
      baris.push(`[data-kanal='${k.id}'][data-mode='${mode}'], [data-mode='${mode}'] [data-kanal='${k.id}'] { ${isi.join(' ')} }`);
    }
  }
  return baris.join('\n') + '\n';
}

/** Ringkasan kanal untuk browser (tanpa data mentah merek). */
export function ringkasKanal(k) {
  const { turunan, ...sisa } = k;
  return { ...sisa, versiMerek: turunan.versiMerek };
}

/** Kanal sebuah proyek: kolom akun di proyek.yaml; kosong = kanal bawaan. */
export function kanalProyek(meta, daftar) {
  const bawaan = daftar.find((k) => k.bawaan) || daftar[0];
  const id = meta?.akun || bawaan?.id;
  return daftar.find((k) => k.id === id) || null;
}
