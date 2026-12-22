// Membaca repo: proyek.yaml, KONSEP.md (lewat urai-konsep), CAROUSEL.md (lewat urai-carousel), kartu pustaka, dan berkas aset.
// Katalog hanya menulis proyek.yaml (tahap, prioritas, catatan) dan status kartu pustaka.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { uraiKonsep } from '../../../paket/urai-konsep/index.mjs';
import { uraiCarousel } from '../../../paket/urai-carousel/index.mjs';
import { rinciValidasi } from '../../../paket/urai-konsep/rincian.mjs';
import { baca as bacaKecepatan, catat as catatKecepatan, kecepatanSuara, perkiraanDurasi } from '../../../paket/urai-konsep/kecepatan.mjs';
import { siapkanCarousel, merekCarousel } from '../../../paket/carousel/siapkan.mjs';
import { cariKanal, kanalBawaan } from './kanal.mjs';
import { daftarSlot, cocokkan } from './cocok.mjs';
import { pindaiFolder, rencanakan, terapkan, urungkan, abaikan, adaUrungkan } from './rapikan.mjs';

export const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const TAHAP = ['Bank ide', 'Brief', 'Naskah terverifikasi', 'Aset', 'Rakit & render', 'Tayang', 'Evaluasi'];
export const BATAS = { Aset: 2, 'Rakit & render': 2 };
const GAMBAR = /\.(png|jpe?g|webp)$/i;
const AUDIO = /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i;
const VIDEO = /\.(mp4|mov|webm)$/i;

// ---------- .env dan folder aset ----------
function bacaEnv() {
  const f = path.join(AKAR, '.env');
  const hasil = {};
  if (!fs.existsSync(f)) return hasil;
  for (const b of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = b.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) hasil[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return hasil;
}
const env = () => ({ ...bacaEnv(), ...process.env });
/** Nilai .env digabung process.env (process.env menang). */
export const nilaiEnv = env;
export function asetDir() {
  const a = env().ASET_DIR || 'aset';
  return path.isAbsolute(a) ? a : path.join(AKAR, a);
}
export function arsipDir(meta) {
  if (!meta.arsip_lama) return null;
  const kandidat = [path.join(path.dirname(AKAR), meta.arsip_lama)];
  if (env().ARSIP_DIR) kandidat.push(path.join(env().ARSIP_DIR, path.basename(meta.arsip_lama)));
  return kandidat.find((k) => fs.existsSync(k)) || null;
}

// ---------- proyek.yaml ----------
export function bacaYaml(file) {
  const data = {};
  if (!fs.existsSync(file)) return data;
  for (const b of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    // Kunci proyek.yaml huruf kecil; seri.yaml memakai camelCase (sudutPandang, motifBunyi, tokohBaku).
    const m = b.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!m) continue;
    let [, k, v] = m;
    if (/^[\["{]/.test(v)) {
      try {
        data[k] = JSON.parse(v);
        continue;
      } catch {
        // nilai flow gaya YAML sederhana (misalnya {ilustrasi: 16, tiktok: null}): kunci diberi tanda kutip lalu dicoba lagi
        try {
          data[k] = JSON.parse(v.replace(/([{,]\s*)([A-Za-z_][\w-]*)\s*:/g, '$1"$2":'));
          continue;
        } catch {
          // biarkan sebagai teks
        }
      }
    }
    data[k] = v === 'null' ? null : /^-?\d+$/.test(v) ? Number(v) : v;
  }
  return data;
}

/** Ubah satu kunci di proyek.yaml tanpa menyentuh baris lain. */
export function tulisKunci(slug, kunci, nilai, opsi) {
  tulisKunciBerkas(path.join(AKAR, 'proyek', slug, 'proyek.yaml'), { [kunci]: nilai }, opsi);
}

/** Versi berkas untuk deteksi konflik: mtime dalam milidetik (teks). */
export const versiBerkas = (file) => (fs.existsSync(file) ? String(Math.floor(fs.statSync(file).mtimeMs)) : null);

/** Galat 409: berkas berubah di disk sejak dibaca katalog (NFR-003). */
export const galatKonflik = () => Object.assign(new Error('Berkas berubah di luar katalog. Muat ulang lalu coba lagi.'), { status: 409, konflik: true });

/**
 * Ubah beberapa kunci di berkas YAML satu-kunci-per-baris tanpa menyentuh baris lain.
 * Penulisan atomik (berkas sementara lalu rename). Bila `versi` diberikan dan berkas sudah berubah → galat 409.
 */
export function tulisKunciBerkas(file, isi, { versi } = {}) {
  if (versi != null && versiBerkas(file) !== String(versi)) throw galatKonflik();
  let teks = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  for (const [kunci, nilai] of Object.entries(isi)) {
    const baris = `${kunci}: ${typeof nilai === 'string' && !/[:#\[\]{}"]|^\s|\s$|^(null|true|false|-?\d+)$/.test(nilai) && nilai !== '' ? nilai : JSON.stringify(nilai)}`;
    const re = new RegExp(`^${kunci}:.*$`, 'm');
    teks = re.test(teks) ? teks.replace(re, () => baris) : (teks ? teks.replace(/\n?$/, '\n') : '') + baris + '\n';
  }
  const sementara = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(sementara, teks);
  fs.renameSync(sementara, file);
}

/** Jalankan scripts/buat-status.py bila Python tersedia. */
export function perbaruiStatus() {
  for (const py of ['python3', 'python', 'py']) {
    const r = spawnSync(py, [path.join(AKAR, 'scripts', 'buat-status.py')], { cwd: AKAR, encoding: 'utf8' });
    if (r.status === 0) return { ok: true, pesan: r.stdout.trim() };
  }
  return { ok: false, pesan: 'Python tidak ditemukan; jalankan python3 scripts/buat-status.py secara manual.' };
}

// ---------- Teks narasi suara yang diubah di tab Audio ----------
// proyek/<slug>/narasi-suara.json: { "<nomor adegan>": "<teks dengan tag>" }. KONSEP.md tidak diubah;
// berkas ini hanya menggantikan narasiSuara untuk rekaman (jjcore dan teks salin ElevenLabs).
export const fileNarasiSuara = (slug) => path.join(AKAR, 'proyek', slug, 'narasi-suara.json');
export function narasiSuara(slug) {
  try {
    const o = JSON.parse(fs.readFileSync(fileNarasiSuara(slug), 'utf8'));
    return o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'string' && v.trim())) : {};
  } catch {
    return {};
  }
}
/** Simpan (teks) atau hapus (teks null/kosong) teks pengganti satu adegan. */
export function simpanNarasiSuara(slug, nomor, teks, { versi } = {}) {
  const k = konsep(slug)?.hasil;
  const a = k?.adegan?.find((x) => String(x.nomor) === String(nomor));
  if (!a) throw Object.assign(new Error(`Adegan ${nomor} tidak ada di KONSEP.md.`), { status: 400 });
  const t = typeof teks === 'string' ? teks.replace(/\r\n?/g, '\n').trim() : '';
  if (t.length > 5000) throw Object.assign(new Error('Teks narasi satu adegan paling panjang 5.000 karakter.'), { status: 400 });
  const file = fileNarasiSuara(slug);
  if (versi != null && versiBerkas(file) !== (versi === '' ? null : String(versi))) throw galatKonflik();
  const isi = narasiSuara(slug);
  if (!t || t === a.narasiSuara?.trim()) delete isi[a.nomor];
  else isi[a.nomor] = t;
  const urut = Object.fromEntries(Object.entries(isi).sort(([x], [y]) => Number(x) - Number(y)));
  if (!Object.keys(urut).length) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  } else {
    const sementara = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(sementara, JSON.stringify(urut, null, 2) + '\n');
    fs.renameSync(sementara, file);
  }
  return { ok: true, berkas: [`proyek/${slug}/narasi-suara.json`], narasiSuara: urut, versiNarasi: versiBerkas(file) };
}

// ---------- Perkiraan durasi per suara (data/kecepatan-suara.json) ----------
/** Perkiraan durasi video dengan kecepatan suara jjcore proyek ini (teks ubahan narasi-suara.json ikut dihitung). */
export function perkiraanSuaraProyek(slug, meta, k) {
  const kec = kecepatanSuara(bacaKecepatan(AKAR), meta.jjcore_voice_id, meta.jjcore_model);
  const p = perkiraanDurasi(k, kec, narasiSuara(slug) || {});
  return p ? { ...p, maks: k.durasiMaksDetik || 180 } : null;
}
/** Catat sampel rekaman narasi jjcore (teks yang dibacakan dan durasinya) ke kecepatan suara bersama. */
export const catatKecepatanSuara = (isi) => catatKecepatan(AKAR, isi);

// ---------- KONSEP.md (disimpan sementara per mtime) ----------
const simpanKonsep = new Map();
export function konsep(slug) {
  const file = path.join(AKAR, 'proyek', slug, 'KONSEP.md');
  if (!fs.existsSync(file)) return null;
  const mtime = fs.statSync(file).mtimeMs;
  const ada = simpanKonsep.get(slug);
  if (ada && ada.mtime === mtime) return ada;
  const teks = fs.readFileSync(file, 'utf8');
  let hasil;
  try {
    hasil = uraiKonsep(teks, { sumber: 'KONSEP.md' });
  } catch (e) {
    hasil = { galat: e.message, adegan: [], validasi: { masalah: [e.message], peringatan: [], penyesuaian: [] } };
  }
  hasil.validasi.rincian = rinciValidasi(hasil.validasi, teks);
  const nilai = { mtime, hasil, teks };
  simpanKonsep.set(slug, nilai);
  return nilai;
}

// ---------- CAROUSEL.md (disimpan sementara per mtime) ----------
const simpanCarousel = new Map();
function carousel(slug) {
  const file = path.join(AKAR, 'proyek', slug, 'CAROUSEL.md');
  if (!fs.existsSync(file)) return null;
  const mtime = fs.statSync(file).mtimeMs;
  const ada = simpanCarousel.get(slug);
  if (ada && ada.mtime === mtime) return ada;
  const teks = fs.readFileSync(file, 'utf8');
  let hasil;
  try {
    hasil = uraiCarousel(teks);
  } catch (e) {
    hasil = { galat: e.message, slide: [], validasi: { masalah: [e.message], peringatan: [] } };
  }
  hasil.validasi.rincian = rinciValidasi(hasil.validasi, teks);
  const nilai = { mtime, hasil, teks };
  simpanCarousel.set(slug, nilai);
  return nilai;
}
export const adalahCarousel = (slug, meta) => meta.format === 'Carousel' || fs.existsSync(path.join(AKAR, 'proyek', slug, 'CAROUSEL.md'));

/** Ambil isi mentah satu bagian `## <judul>` dari KONSEP.md. */
function bagianMentah(teks, judul) {
  const baris = teks.replace(/\r\n/g, '\n').split('\n');
  const i = baris.findIndex((b) => b.trim() === `## ${judul}`);
  if (i < 0) return '';
  let j = i + 1;
  while (j < baris.length && !/^## /.test(baris[j])) j++;
  return baris.slice(i + 1, j).join('\n').trim();
}

// ---------- berkas aset ----------
// Sumber berkas sebuah proyek, berurutan: $ASET_DIR/proyek/<slug>/ lalu folder proyek lama (public/ dan out/).
export function sumberBerkas(slug, meta) {
  const s = [];
  const a = path.join(asetDir(), 'proyek', slug);
  if (fs.existsSync(a)) s.push({ akar: a, url: `/media/aset/proyek/${enc(slug)}`, render: 'render' });
  const lama = arsipDir(meta);
  if (lama) s.push({ akar: path.join(lama, 'public'), url: `/media/arsip/${enc(slug)}/public`, renderAkar: path.join(lama, 'out'), renderUrl: `/media/arsip/${enc(slug)}/out` });
  return s;
}
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const daftar = (dir, re) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => re.test(f)).sort() : []);
const dua = (n) => String(n).padStart(2, '0');

/** Berkas hasil render proyek, terurut: bukan mentah dulu, video dulu, lalu yang terbaru. */
function daftarRender(sumber) {
  const render = [];
  for (const s of sumber) {
    const dir = s.renderAkar || path.join(s.akar, s.render || 'render');
    const url = s.renderUrl || `${s.url}/render`;
    for (const f of daftar(dir, new RegExp(`${VIDEO.source}|${GAMBAR.source}`, 'i'))) {
      const st = fs.statSync(path.join(dir, f));
      render.push({ nama: f, url: `${url}/${encodeURIComponent(f)}`, jenis: VIDEO.test(f) ? 'video' : 'gambar', ukuran: st.size, tanggal: new Date(st.mtimeMs).toISOString(), mentah: /mentah/i.test(f), draf: /-(draf|uji-[\d-]+)\.\w+$/i.test(f) });
    }
  }
  return render.sort((a, b) => (a.mentah - b.mentah) || (b.jenis === 'video') - (a.jenis === 'video') || b.tanggal.localeCompare(a.tanggal));
}

/** Slug nama tokoh untuk nama berkas (sama dengan slug() di scripts/panen-pustaka.py). */
export function slugNama(s) {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Semua berkas yang cocok di sumber pertama yang punya: [{ nama, url }]. */
function semuaDi(sumber, sub, re) {
  for (const s of sumber) {
    const f = daftar(path.join(s.akar, sub), re);
    if (f.length) return f.map((n) => ({ nama: n, url: `${s.url}/${enc(sub)}/${encodeURIComponent(n)}` }));
  }
  return [];
}

function cariDi(sumber, sub, re) {
  for (const s of sumber) {
    const f = daftar(path.join(s.akar, sub), re)[0];
    if (f) return `${s.url}/${enc(sub)}/${encodeURIComponent(f)}`;
  }
  return null;
}

/** Teks rekaman narasi satu adegan dari narasi/kata/adegan-NN.words.json (sumber pertama yang punya), atau null. */
function teksKata(sumber, n) {
  for (const s of sumber) {
    const f = path.join(s.akar, 'narasi', 'kata', `adegan-${n}.words.json`);
    if (!fs.existsSync(f)) continue;
    try {
      const t = JSON.parse(fs.readFileSync(f, 'utf8'))?.text;
      return typeof t === 'string' ? t.trim() : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function asetProyek(slug, meta, k) {
  const sumber = sumberBerkas(slug, meta);
  const adegan = {};
  for (const a of k?.adegan || []) {
    const n = dua(a.nomor);
    adegan[a.nomor] = {
      // Klip video didahulukan, sama dengan paket/video/siapkan.mjs.
      ilustrasi:
        cariDi(sumber, 'ilustrasi', new RegExp(`^adegan-${n}\\.(mp4|webm|mov|m4v)$`, 'i')) ||
        cariDi(sumber, 'ilustrasi', new RegExp(`^adegan-${n}\\.(png|jpe?g|webp)$`, 'i')),
      narasi: cariDi(sumber, 'narasi', new RegExp(`^adegan-${n}\\.`, 'i')) || cariDi(sumber, 'narasi/potongan', new RegExp(`^adegan-${n}\\.`, 'i')),
      // Teks yang dipakai saat rekaman dibuat (jjcore menulisnya di words.json); untuk menandai rekaman usang.
      teksRekaman: teksKata(sumber, n),
    };
  }
  const babak = {};
  for (const n of Object.keys(k?.namaBabak || {})) {
    babak[n] = cariDi(sumber, 'narasi', new RegExp(`^babak-${n}(-[ab])?\\.(mp3|wav|m4a)$`, 'i'));
  }
  const musik = {};
  for (const c of k?.cueMusik || []) musik[c.nomor] = cariDi(sumber, 'musik', new RegExp(`^cue-0*${c.nomor}[-.]`, 'i'));
  const sfx = {};
  for (const x of k?.sfx || []) sfx[x.nomor] = cariDi(sumber, 'sfx', new RegExp(`^sfx-0*${x.nomor}-.*${AUDIO.source}`, 'i'));
  const sampul = cariDi(sumber, 'ilustrasi', /^sampul\.(png|jpe?g|webp)$/i);
  // Varian kontrak episode: rekaman dialog per kalimat di narasi/dialog/adegan-NN-K.* (K = urutan dialog di adegan itu).
  const dialog = {};
  for (const a of k?.adegan || []) {
    (a.dialog || []).forEach((_, i) => {
      dialog[`${a.nomor}-${i + 1}`] = cariDi(sumber, 'narasi/dialog', new RegExp(`^adegan-${dua(a.nomor)}-${i + 1}\\.`, 'i'));
    });
  }
  const waktuDialog = cariDi(sumber, 'narasi/dialog', /^waktu\.json$/i);
  const lembar = {};
  const rujukan = {};
  for (const l of k?.lembarKarakter || []) {
    const n = slugNama(l.nama);
    lembar[`lembar-${n}`] = cariDi(sumber, 'ilustrasi', new RegExp(`^lembar-(karakter-)?${n}\\.(png|jpe?g|webp)$`, 'i'));
    // foto rujukan tokoh nyata: ilustrasi/rujukan-<nama-tokoh>.<ext>, berikutnya rujukan-<nama-tokoh>-2.<ext>, dst.
    rujukan[n] = semuaDi(sumber, 'ilustrasi', new RegExp(`^rujukan-${n}(-\\d+)?\\.(png|jpe?g|webp)$`, 'i'));
  }

  const render = daftarRender(sumber);

  const hitung = (o) => ({ ada: Object.values(o).filter(Boolean).length, total: Object.keys(o).length });
  const kelengkapan = {
    ilustrasi: hitung(Object.fromEntries(Object.entries(adegan).map(([n, v]) => [n, v.ilustrasi]))),
    narasi: hitung(Object.fromEntries(Object.entries(adegan).map(([n, v]) => [n, v.narasi || babak[(k.adegan.find((a) => a.nomor == n) || {}).babak]]))),
    musik: hitung(musik),
    sfx: hitung(sfx),
    ...(Object.keys(dialog).length ? { dialog: hitung(dialog) } : {}),
  };
  return { adegan, babak, musik, sfx, sampul, dialog, waktuDialog, lembar, rujukan, render, kelengkapan, adaFolder: sumber.length > 0 };
}

/** Merek carousel kanal dengan URL katalog (logo dari /media/merek/<kanal>/logo). */
function merekKatalog(akun) {
  const m = merekCarousel(akun);
  const url = (f) => `/media/merek/${m.kanal}/logo/${encodeURIComponent(f)}`;
  return { nama: m.nama, akar: m.akar, tanda: url(m.logo.tanda), wordmark: url(m.logo.wordmark) };
}

/** Berkas per slide carousel: ilustrasi/slide-XX, arsip/slide-XX, render/tiktok/NN.png, render/instagram/NN.png. */
export function asetCarousel(slug, meta, c) {
  const sumber = sumberBerkas(slug, meta);
  const ilustrasiSlide = (n) => cariDi(sumber, 'ilustrasi', new RegExp(`^slide-${dua(n)}\\.(png|jpe?g|webp)$`, 'i'));
  const slide = {};
  for (const s of c?.slide || []) {
    const src = s.sumber || {};
    let ilustrasi = null;
    let berkas = null;
    if (src.jenis === 'baru') {
      berkas = `ilustrasi/slide-${dua(s.nomor)}.png`;
      ilustrasi = ilustrasiSlide(s.nomor);
    } else if (src.jenis === 'pakai-ulang' && src.slide) {
      ilustrasi = ilustrasiSlide(s.nomor) || ilustrasiSlide(src.slide);
    } else if (src.jenis === 'pakai-ulang' && src.video) {
      berkas = `ilustrasi/slide-${dua(s.nomor)}.png`;
      const dir = path.join(asetDir(), 'proyek', src.video.slug, 'ilustrasi');
      const f = daftar(dir, new RegExp(`^adegan-${dua(src.video.adegan)}\\.(png|jpe?g|webp)$`, 'i'))[0];
      ilustrasi = ilustrasiSlide(s.nomor) || (f ? `/media/aset/proyek/${enc(src.video.slug)}/ilustrasi/${encodeURIComponent(f)}` : null);
    } else if (src.jenis === 'pustaka') {
      const kartu = pustaka().find((p) => p.jenis === src.pustaka.jenis && p.id === src.pustaka.id);
      ilustrasi = ilustrasiSlide(s.nomor) || kartu?.berkas.find((b) => b.ada && GAMBAR.test(b.nama))?.url || null;
    }
    const perluArsip = s.foto || src.jenis === 'arsip';
    // render final di render/<platform>/NN.png, draf di render/draf/<platform>/NN.png (paket/carousel/render.mjs)
    const hasilRender = (...sub) => {
      const o = {};
      for (const pl of ['tiktok', 'instagram']) {
        const dir = path.join(asetDir(), 'proyek', slug, 'render', ...sub, pl);
        const f = daftar(dir, new RegExp(`^${dua(s.nomor)}\\.png$`, 'i'))[0];
        o[pl] = f ? `/media/aset/proyek/${enc(slug)}/render/${[...sub, pl].join('/')}/${f}?v=${Math.round(fs.statSync(path.join(dir, f)).mtimeMs)}` : null;
      }
      return o;
    };
    const render = hasilRender();
    const draf = hasilRender('draf');
    slide[s.nomor] = {
      ilustrasi,
      berkasIlustrasi: berkas,
      arsip: perluArsip ? cariDi(sumber, 'arsip', new RegExp(`^slide-${dua(s.nomor)}\\.(png|jpe?g|webp)$`, 'i')) : null,
      berkasArsip: perluArsip ? `arsip/slide-${dua(s.nomor)}.png` : null,
      render,
      draf,
    };
  }
  const hitung = (pilih) => {
    const v = Object.values(slide).filter((x) => pilih(x) !== undefined).map(pilih);
    return { ada: v.filter(Boolean).length, total: v.length };
  };
  const kelengkapan = {
    ilustrasi: hitung((x) => (x.berkasIlustrasi ? x.ilustrasi : undefined)),
    foto: hitung((x) => (x.berkasArsip ? x.arsip : undefined)),
    tiktok: hitung((x) => x.render.tiktok),
    instagram: hitung((x) => x.render.instagram),
  };
  const lain = [];
  for (const s of sumber) {
    const dir = path.join(s.akar, 'render');
    for (const f of daftar(dir, GAMBAR)) {
      const st = fs.statSync(path.join(dir, f));
      lain.push({ nama: f, url: `${s.url}/render/${encodeURIComponent(f)}`, jenis: 'gambar', ukuran: st.size, tanggal: new Date(st.mtimeMs).toISOString() });
    }
  }
  const lembar = (...sub) =>
    Object.fromEntries(
      ['tiktok', 'instagram'].map((pl) => {
        const f = path.join(asetDir(), 'proyek', slug, 'render', ...sub, pl, 'lembar-kontak.png');
        return [pl, fs.existsSync(f) ? `/media/aset/proyek/${enc(slug)}/render/${[...sub, pl].join('/')}/lembar-kontak.png?v=${Math.round(fs.statSync(f).mtimeMs)}` : null];
      }),
    );
  // kesiapan render final, dengan aturan yang sama dengan paket/carousel/render.mjs
  let siapFinal = { ok: false, alasan: [] };
  try {
    const x = siapkanCarousel(slug, { salinBerkas: false });
    const alasan = [
      ...x.masalah.map((m) => `Kontrak: ${m}`),
      ...(x.kurang.ilustrasi.length ? [`Ilustrasi belum ada: ${x.kurang.ilustrasi.join(', ')}`] : []),
      ...(x.kurang.foto.length ? [`Foto arsip belum ada: ${x.kurang.foto.join(', ')}`] : []),
    ];
    siapFinal = { ok: !alasan.length, alasan };
  } catch (e) {
    siapFinal = { ok: false, alasan: [e.message] };
  }
  return { slide, kelengkapan, render: lain, adaFolder: sumber.length > 0, folder: path.join(asetDir(), 'proyek', slug), lembarKontak: lembar(), lembarKontakDraf: lembar('draf'), siapFinal };
}

// ---------- pustaka ----------
// Kartu pustaka disimpan sementara; dikosongkan saat ada berkas yang berubah (lihat bersihkanSimpanan).
let simpanPustaka = null;
export function bersihkanSimpanan() {
  simpanPustaka = null;
}
export function pustaka() {
  if (!simpanPustaka) simpanPustaka = bacaPustaka();
  return simpanPustaka;
}
function bacaPustaka() {
  const dir = path.join(AKAR, 'pustaka');
  const hasil = [];
  for (const jenis of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const dj = path.join(dir, jenis);
    if (!fs.statSync(dj).isDirectory()) continue;
    for (const id of fs.readdirSync(dj)) {
      const f = path.join(dj, id, 'aset.json');
      if (!fs.existsSync(f)) continue;
      let kartu;
      try {
        kartu = JSON.parse(fs.readFileSync(f, 'utf8'));
      } catch {
        continue;
      }
      const baca = (n) => (fs.existsSync(path.join(dj, id, n)) ? fs.readFileSync(path.join(dj, id, n), 'utf8').trim() : '');
      const berkas = (kartu.file || []).map((nama) => {
        const p = path.join(asetDir(), 'pustaka', jenis, id, nama);
        return { nama, url: `/media/aset/pustaka/${enc(jenis)}/${enc(id)}/${encodeURIComponent(nama)}`, ada: fs.existsSync(p) };
      });
      hasil.push({ ...kartu, prompt: baca('prompt.txt'), deskripsi: baca('deskripsi.txt'), berkas });
    }
  }
  return hasil.sort((a, b) => a.jenis.localeCompare(b.jenis) || a.id.localeCompare(b.id));
}

export function ubahStatusPustaka(jenis, id, status) {
  simpanPustaka = null;
  if (!['draf', 'disetujui', 'usang'].includes(status)) throw new Error('Status tidak dikenal');
  if (!/^[a-z0-9-]+$/.test(jenis) || !/^[a-z0-9-]+$/.test(id)) throw new Error('Id tidak sah');
  const f = path.join(AKAR, 'pustaka', jenis, id, 'aset.json');
  const kartu = JSON.parse(fs.readFileSync(f, 'utf8'));
  kartu.status = status;
  fs.writeFileSync(f, JSON.stringify(kartu, null, 2) + '\n');
}

// ---------- ringkasan dan detail proyek ----------
export function slugProyek() {
  const dir = path.join(AKAR, 'proyek');
  return fs.readdirSync(dir).filter((s) => fs.existsSync(path.join(dir, s, 'proyek.yaml'))).sort();
}

/**
 * Akun proyek: kolom akun di proyek.yaml lebih dulu, cadangan akun hasil urai KONSEP.md (sudah tersimpan per mtime),
 * lalu kanal bawaan. Aturannya sama dengan paket/video/siapkan.mjs. Hanya diubah di yaml, tidak lewat PATCH katalog.
 */
export function akunProyek(meta, k = null) {
  return meta.akun || k?.akun || kanalBawaan()?.id;
}

/** Waktu ubah terakhir proyek.yaml atau KONSEP.md/CAROUSEL.md (ISO). */
function waktuUbah(slug) {
  let t = 0;
  for (const f of ['proyek.yaml', 'KONSEP.md', 'CAROUSEL.md']) {
    const p = path.join(AKAR, 'proyek', slug, f);
    if (fs.existsSync(p)) t = Math.max(t, fs.statSync(p).mtimeMs);
  }
  return t ? new Date(t).toISOString() : null;
}

/** Berkas wajib (ilustrasi dan narasi per adegan): { ada, wajib, kurang }. */
export function asetWajib(slug, meta, k) {
  const a = asetProyek(slug, meta, k);
  const il = a.kelengkapan.ilustrasi;
  const na = a.kelengkapan.narasi;
  return { ada: il.ada + na.ada, wajib: il.total + na.total, kurang: il.total + na.total - il.ada - na.ada };
}

export function daftarProyek() {
  return slugProyek().map((slug) => {
    const meta = bacaYaml(path.join(AKAR, 'proyek', slug, 'proyek.yaml'));
    const k = konsep(slug)?.hasil;
    const c = adalahCarousel(slug, meta) ? carousel(slug)?.hasil : null;
    const sumber = sumberBerkas(slug, meta);
    const gabungan = meta.format === 'Gabungan';
    // Gabungan: sampul render gabungan bila ada, selain itu kartu bagian pertama (aturan sama dengan proyek biasa).
    const gambar = gabungan
      ? sampulRender(sumber) || gambarBagianPertama(meta)
      : c
      ? cariDi(sumber, 'ilustrasi', /^slide-01\.(png|jpe?g|webp)$/i)
      : gambarKartu(sumber, meta);
    const akun = akunProyek(meta, k);
    const kn = cariKanal(akun);
    const episode = kn?.kontrak?.varian === 'episode';
    const tax = kn?.taksonomi?.kunci;
    const nilaiTax = tax ? meta[tax] ?? k?.[tax] ?? c?.[tax] : null;
    const mt = meta.metrik_tiktok?.views || 0;
    const ms = meta.metrik_shorts?.views || 0;
    return {
      slug,
      akun,
      kanal: akun,
      kanalDikenal: !!kn,
      taksonomi: (Array.isArray(nilaiTax) ? nilaiTax : nilaiTax ? [nilaiTax] : []).filter(Boolean),
      part: meta.part ?? meta.episode ?? null,
      diubah: waktuUbah(slug),
      tanggalTayang: meta.tanggal_tayang || null,
      tautan: meta.tautan || null,
      views: meta.metrik_tiktok || meta.metrik_shorts ? mt + ms : null,
      bagian: Array.isArray(meta.bagian) ? meta.bagian : null,
      dariSeri: meta.dari_seri || null,
      ...(['Aset', 'Rakit & render'].includes(meta.tahap) && !c && k ? { asetWajib: asetWajib(slug, meta, k) } : {}),
      judul: meta.judul || k?.judul || c?.judul || slug,
      format: meta.format || '',
      lapisan: meta.lapisan || k?.lapisan || c?.lapisan || [],
      latar: meta.latar || k?.latar || c?.latar || '',
      seri: meta.seri || '',
      tahap: meta.tahap || 'Bank ide',
      prioritas: meta.prioritas ?? null,
      catatan: meta.catatan || '',
      tanggalRender: meta.tanggal_render || '',
      tayang: meta.tayang || null,
      metrikTiktok: meta.metrik_tiktok || null,
      metrikShorts: meta.metrik_shorts || null,
      adegan: k?.adegan?.length || 0,
      slide: c?.slide?.length || 0,
      tokoh: (k?.lembarKarakter || []).map((l) => l.nama),
      gambar,
      masalah: (c || k)?.validasi?.masalah?.length || 0,
      // Varian kontrak episode: seri, episode, jenis cerita, kata kunci, dan sampul render terakhir (untuk kartu proyek).
      ...(episode ? ringkasEpisode(slug, meta, k, sumber) : {}),
    };
  });
}

const TINGKAT_PENAMPAKAN = ['-', 'tanda', 'sekilas', 'jelas'];
/** Tingkat penampakan tertinggi di episode: dari penanda **Penampakan** di adegan; tanpa penanda = '-'. */
export function tingkatPenampakan(k) {
  let t = 0;
  for (const a of k?.adegan || []) if (a.penampakan) t = Math.max(t, TINGKAT_PENAMPAKAN.indexOf(a.penampakan));
  return TINGKAT_PENAMPAKAN[t] || '-';
}

/**
 * Gambar kartu proyek biasa, menurut urutan: sampul.*, adegan yang dipilih untuk sampul (proyek.yaml `sampul.adegan`),
 * adegan-01.*, sampul hasil render, lalu gambar adegan pertama yang ada. Adegan 1 bisa berupa klip tanpa gambar.
 */
function gambarKartu(sumber, meta) {
  const ilustrasi = (nama) => cariDi(sumber, 'ilustrasi', new RegExp(`^${nama}\\.(png|jpe?g|webp)$`, 'i'));
  const n = Number(meta.sampul?.adegan);
  const pilihan = Number.isInteger(n) && n > 0 ? ilustrasi(`adegan-${String(n).padStart(2, '0')}`) : null;
  return ilustrasi('sampul') || pilihan || ilustrasi('adegan-01') || sampulRender(sumber) || ilustrasi('adegan-\\d+');
}

function gambarBagianPertama(meta) {
  const bagian = Array.isArray(meta.bagian) ? meta.bagian[0] : null;
  if (!bagian || !slugProyek().includes(bagian)) return null;
  const m = bacaYaml(path.join(AKAR, 'proyek', bagian, 'proyek.yaml'));
  return gambarKartu(sumberBerkas(bagian, m), m);
}

/** Sampul render terakhir di folder render proyek: TikTok didahulukan (potongan 3:4 grid profil), lalu YouTube. */
function sampulRender(sumber) {
  for (const pl of ['tiktok', 'youtube']) {
    let terbaik = null;
    for (const s of sumber) {
      const dir = s.renderAkar || path.join(s.akar, s.render || 'render');
      const url = s.renderUrl || `${s.url}/render`;
      for (const f of daftar(dir, new RegExp(`-sampul-${pl}\\.png$`, 'i'))) {
        const mt = fs.statSync(path.join(dir, f)).mtimeMs;
        if (!terbaik || mt > terbaik.mt) terbaik = { mt, url: `${url}/${encodeURIComponent(f)}` };
      }
    }
    if (terbaik) return terbaik.url;
  }
  return null;
}

function ringkasEpisode(slug, meta, k, sumber) {
  // seri di proyek.yaml = slug folder seri/; nama seri (data lama) juga dikenali.
  const s = cariSeri(meta.seri || k?.seri?.nama);
  return {
    seri: s?.slug || meta.seri || '',
    episode: meta.episode ?? k?.seri?.episode ?? null,
    seriNama: s?.nama || k?.seri?.nama || meta.seri || '',
    seriTotal: s?.jumlah ?? k?.seri?.total ?? null,
    jenisCerita: k?.jenisCerita || '',
    kataKunci: k?.kataKunci || '',
    kartuPenutup: k?.kartuPenutup?.jenis || '',
    penampakan: tingkatPenampakan(k),
    sampulRender: sampulRender(sumber),
  };
}

export function detailProyek(slug) {
  if (!slugProyek().includes(slug)) return null;
  const meta = bacaYaml(path.join(AKAR, 'proyek', slug, 'proyek.yaml'));
  if (meta.format === 'Gabungan') {
    const md = path.join(AKAR, 'proyek', slug, 'GABUNGAN.md');
    return { slug, akun: akunProyek(meta), meta, versi: versiBerkas(path.join(AKAR, 'proyek', slug, 'proyek.yaml')), jenis: 'gabungan', konsep: null, render: daftarRender(sumberBerkas(slug, meta)), gabunganMd: fs.existsSync(md) ? fs.readFileSync(md, 'utf8') : '' };
  }
  if (adalahCarousel(slug, meta)) {
    const cc = carousel(slug);
    const c = cc?.hasil || null;
    return {
      slug,
      akun: akunProyek(meta),
      meta,
      versi: versiBerkas(path.join(AKAR, 'proyek', slug, 'proyek.yaml')),
      jenis: 'carousel',
      konsep: null,
      carousel: c,
      merekCarousel: merekKatalog(akunProyek(meta)),
      aset: asetCarousel(slug, meta, c),
      catatanGenre: cc ? bagianMentah(cc.teks, 'Catatan genre') : '',
      sumberMd: cc ? bagianMentah(cc.teks, 'Sumber') : '',
      gayaVisualMd: cc ? bagianMentah(cc.teks, 'Gaya visual') : '',
      pustakaDipakai: pustaka()
        .filter((p) => (p.dipakai_di || []).includes(slug))
        .map(({ id, jenis, judul, status }) => ({ id, jenis, judul, status })),
    };
  }
  const kk = konsep(slug);
  const k = kk?.hasil || null;
  const aset = asetProyek(slug, meta, k || {});
  const kartuTokoh = pustaka().filter((p) => p.jenis === 'tokoh' && (p.dipakai_di || []).includes(slug));
  const lembar = (k?.lembarKarakter || []).map((l) => {
    const kartu = kartuTokoh.find((p) => p.judul === l.nama);
    // gambar lembar karakter di folder aset proyek: ilustrasi/lembar-<nama-tokoh>.<png|jpg|webp>
    const berkasLembar = `lembar-${slugNama(l.nama)}`;
    const gambarProyek = aset.lembar?.[berkasLembar] || null;
    const nama = slugNama(l.nama);
    const fileRujukan = aset.rujukan?.[nama] || [];
    const dasar = (i) => `rujukan-${nama}${i ? `-${i + 1}` : ''}`;
    const tanpaExt = (f) => f.replace(/\.[^.]+$/, '').toLowerCase();
    // Setiap baris Foto rujukan mendapat berkas ke-i; berkas lebih yang tidak punya baris tetap ditampilkan.
    const rujukan = (l.rujukan || []).map((r, i) => {
      const f = fileRujukan.find((x) => tanpaExt(x.nama) === dasar(i));
      return { ...r, berkas: `ilustrasi/${f ? f.nama : `${dasar(i)}.jpg`}`, gambar: f?.url || null };
    });
    for (const f of fileRujukan) {
      if (!rujukan.some((r) => r.gambar === f.url)) rujukan.push({ judul: f.nama, url: null, lisensi: null, unsur: null, berkas: `ilustrasi/${f.nama}`, gambar: f.url });
    }
    return {
      ...l,
      rujukan,
      berkas: `ilustrasi/${berkasLembar}.png`,
      gambar: gambarProyek,
      kartu: kartu ? { id: kartu.id, status: kartu.status, gambar: kartu.berkas.find((b) => b.ada && GAMBAR.test(b.nama))?.url || null } : null,
    };
  });
  return {
    slug,
    akun: akunProyek(meta, k),
    narasiSuara: narasiSuara(slug),
    versiNarasi: versiBerkas(fileNarasiSuara(slug)) ?? '',
    meta,
    versi: versiBerkas(path.join(AKAR, 'proyek', slug, 'proyek.yaml')),
    jenis: 'video',
    konsep: k,
    perkiraanSuara: k ? perkiraanSuaraProyek(slug, meta, k) : null,
    lembar,
    aset,
    catatanGenre: kk ? bagianMentah(kk.teks, 'Catatan genre') : '',
    sumberMd: kk ? bagianMentah(kk.teks, 'Sumber') : '',
    petaKail: kk ? petaKail(kk.teks) : [],
    pustakaDipakai: pustaka()
      .filter((p) => (p.dipakai_di || []).includes(slug))
      .map(({ id, jenis, judul, status }) => ({ id, jenis, judul, status })),
  };
}

// ---------- seri (seri/<slug>/SERI.md dan seri.yaml) ----------
const DIR_SERI = () => path.join(AKAR, 'seri');
export function slugSeri() {
  const dir = DIR_SERI();
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((s) => fs.existsSync(path.join(dir, s, 'seri.yaml'))).sort() : [];
}
function metaSeri(slug) {
  const y = bacaYaml(path.join(DIR_SERI(), slug, 'seri.yaml'));
  return { ...y, slug, nama: y.nama || slug };
}
/** Seri dari slug atau nama seri; null bila tidak ada folder seri/. */
export function cariSeri(kunci) {
  if (!kunci) return null;
  const n = slugNama(String(kunci));
  for (const s of slugSeri()) {
    const m = metaSeri(s);
    if (s === kunci || s === n || slugNama(m.nama) === n) return m;
  }
  return null;
}

const TINGKAT_RENCANA = (t) => {
  const x = (t || '').toLowerCase();
  return /jelas/.test(x) ? 'jelas' : /sekilas/.test(x) ? 'sekilas' : /tanda/.test(x) ? 'tanda' : '-';
};

/** Urai SERI.md: blok templat Tahap S di "## Rencana seri", lalu "## Deskripsi playlist" dan baris Hashtag. */
export function uraiSeriMd(teks) {
  const hasil = { rencana: {}, petaEpisode: [], playlist: '', hashtag: '' };
  if (!teks) return hasil;
  const t = teks.replace(/\r\n/g, '\n');
  const blokRencana = (bagianMentah(t, 'Rencana seri').match(/```[^\n]*\n([\s\S]*?)```/) || [])[1] || '';
  for (const b of blokRencana.split('\n')) {
    const ep = b.match(/^\s*Episode\s+(\d+)\s*[\u00B7:]\s*(.*)$/);
    if (ep) {
      const bagian = ep[2].split(/\s+\u00B7\s+|;\s+/);
      const e = { nomor: +ep[1], judul: bagian.shift() || '', kataKunci: '', isi: '', cliffhanger: '', detail: '', penampakan: '-' };
      for (const x of bagian) {
        if (/^kata kunci\s+/i.test(x)) e.kataKunci = x.replace(/^kata kunci\s+/i, '');
        else if (/^cliffhanger\s+/i.test(x)) e.cliffhanger = x.replace(/^cliffhanger\s+/i, '');
        else if (/^penutup\b/i.test(x)) e.cliffhanger = x;
        else if (/^detail tersembunyi\s+/i.test(x)) e.detail = x.replace(/^detail tersembunyi\s+/i, '');
        else if (/^penampakan\s+/i.test(x)) e.penampakan = TINGKAT_RENCANA(x.replace(/^penampakan\s+/i, ''));
        else e.isi = e.isi ? `${e.isi}; ${x}` : x;
      }
      hasil.petaEpisode.push(e);
      continue;
    }
    // Baris "Kunci: nilai | Kunci: nilai"
    if (/^\s/.test(b) || !b.includes(':')) continue;
    for (const pasang of b.split(/\s+\|\s+/)) {
      const m = pasang.match(/^([^:]+):\s*(.*)$/);
      if (m && m[2]) hasil.rencana[m[1].trim()] = m[2].trim();
    }
  }
  const pl = bagianMentah(t, 'Deskripsi playlist');
  hasil.playlist = ((pl.match(/```[^\n]*\n([\s\S]*?)```/) || [])[1] || '').trim();
  hasil.hashtag = ((pl.match(/^Hashtag:\s*(.+)$/m) || [])[1] || '').trim();
  return hasil;
}

/** Deskripsi tokoh baku per nama dari bagian Gaya visual KONSEP.md ("Nama:" lalu blok kode). */
function tokohBakuKonsep(teks) {
  const hasil = {};
  if (!teks) return hasil;
  const t = teks.replace(/\r\n/g, '\n');
  const i = t.indexOf('**Deskripsi tokoh baku**');
  if (i < 0) return hasil;
  const sisa = t.slice(i + 24).split(/\n\*\*(?!Deskripsi)|\n## /)[0];
  for (const m of sisa.matchAll(/^([^\n:`*]+):\s*\n+```[^\n]*\n([\s\S]*?)```/gm)) hasil[m[1].trim()] = m[2].trim();
  return hasil;
}

const normTeks = (s) => (s || '').toString().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export function detailSeri(slug) {
  if (!slugSeri().includes(slug)) return null;
  const m = metaSeri(slug);
  const fileMd = path.join(DIR_SERI(), slug, 'SERI.md');
  const md = fs.existsSync(fileMd) ? fs.readFileSync(fileMd, 'utf8') : '';
  const seriMd = uraiSeriMd(md);
  const proyek = daftarProyek().filter((p) => p.seri === slug && p.format !== 'Gabungan');
  const episode = proyek
    .map((p) => {
      const kk = konsep(p.slug);
      const k = kk?.hasil;
      const meta = bacaYaml(path.join(AKAR, 'proyek', p.slug, 'proyek.yaml'));
      const st = k?.statistik;
      const perkiraan = st ? (st.perkiraanDetik125 || st.perkiraanDetik130)?.denganMerek : null;
      return {
        slug: p.slug,
        nomor: p.part ?? p.episode,
        judul: p.judul,
        kataKunci: p.kataKunci,
        tahap: p.tahap,
        durasiRender: meta.durasi_render ?? null,
        perkiraanDetik: perkiraan ?? null,
        penampakan: p.penampakan,
        kartuPenutup: p.kartuPenutup,
        tayanganTiktok: p.metrikTiktok?.views ?? null,
        sampul: p.sampulRender || p.gambar,
        adaRender: !!p.sampulRender,
        adaKonsep: !!k,
        totalKonsep: k?.seri?.total ?? null,
        episodeKonsep: k?.seri?.episode ?? null,
        motif: k?.ringkasan?.['Motif bunyi'] || '',
        warna: k?.ringkasan?.['Warna seri'] || '',
        sfxMotif: (k?.sfx || []).some((x) => /motif bunyi/i.test(x.bunyi)),
        tokoh: tokohBakuKonsep(kk?.teks),
      };
    })
    .sort((a, b) => (a.nomor ?? 99) - (b.nomor ?? 99));
  return { ...m, md, ...seriMd, episode, konsistensi: periksaSeri(m, seriMd, episode) };
}

/** Pemeriksaan konsistensi antarepisode; setiap butir { aturan, ok, rincian[] }. */
export function periksaSeri(m, seriMd, episode) {
  const hasil = [];
  const butir = (aturan, rincian, catatanOk) => hasil.push({ aturan, ok: rincian.length === 0, rincian: rincian.length ? rincian : catatanOk ? [catatanOk] : [] });
  const jumlah = m.jumlah || episode[0]?.totalKonsep;

  // Tokoh baku: deskripsi sama di setiap episode yang memuatnya.
  const beda = [];
  for (const nama of m.tokohBaku || []) {
    const versi = episode.filter((e) => e.tokoh[nama]).map((e) => ({ nomor: e.nomor, d: normTeks(e.tokoh[nama]) }));
    const acuan = versi[0];
    for (const v of versi.slice(1)) if (v.d !== acuan.d) beda.push(`${nama}: deskripsi episode ${v.nomor} berbeda dengan episode ${acuan.nomor}`);
  }
  butir('Deskripsi tokoh baku sama di setiap episode', beda, episode.length < 2 ? 'Baru satu episode; dibandingkan setelah episode berikutnya ada.' : '');

  // Motif bunyi ada di setiap episode.
  const motif = normTeks(m.motifBunyi);
  butir(
    'Motif bunyi ada di setiap episode',
    episode.filter((e) => !(e.sfxMotif || (motif && e.motif && (normTeks(e.motif).includes(motif) || motif.includes(normTeks(e.motif)))))).map((e) => `Episode ${e.nomor}: motif bunyi "${m.motifBunyi}" tidak ditemukan (Motif bunyi: ${e.motif || '-'})`),
  );

  // Penampakan sesuai rencana (peta episode di SERI.md).
  const rencana = Object.fromEntries(seriMd.petaEpisode.map((p) => [p.nomor, p.penampakan]));
  butir(
    'Penampakan sesuai rencana seri',
    episode
      .filter((e) => rencana[e.nomor])
      .filter((e) => {
        const r = rencana[e.nomor] === 'tanda' ? '-' : rencana[e.nomor];
        const a = e.penampakan === 'tanda' ? '-' : e.penampakan;
        return r !== a;
      })
      .map((e) => `Episode ${e.nomor}: rencana ${rencana[e.nomor]}, naskah ${e.penampakan === '-' ? 'tanpa penampakan' : e.penampakan}`),
  );

  // Kartu Bersambung di episode yang belum terakhir, Jejak di episode terakhir.
  butir(
    'Kartu Bersambung/Jejak sesuai urutan',
    episode
      .filter((e) => e.kartuPenutup && jumlah)
      .filter((e) => (e.nomor < jumlah ? e.kartuPenutup !== 'Bersambung' : e.kartuPenutup !== 'Jejak'))
      .map((e) => `Episode ${e.nomor} dari ${jumlah}: kartu ${e.kartuPenutup}, seharusnya ${e.nomor < jumlah ? 'Bersambung' : 'Jejak'}`),
  );

  // Warna suasana seragam (baris Warna seri di setiap KONSEP.md = warna seri.yaml).
  const warna = normTeks(m.warna?.nama || m.warna);
  butir(
    'Warna suasana seragam di setiap episode',
    episode.filter((e) => warna && normTeks(e.warna) !== warna).map((e) => `Episode ${e.nomor}: Warna seri "${e.warna || '-'}", rencana "${m.warna?.nama || m.warna}"`),
  );

  // Kata kunci berbeda antarepisode.
  const kk = {};
  episode.forEach((e) => e.kataKunci && (kk[normTeks(e.kataKunci)] ||= []).push(e.nomor));
  butir(
    'Kata kunci berbeda di setiap episode',
    Object.entries(kk)
      .filter(([, n]) => n.length > 1)
      .map(([k, n]) => `Kata kunci "${k}" dipakai episode ${n.join(', ')}`),
  );

  // Nomor episode proyek.yaml = KONSEP.md, dan jumlah episode sama.
  butir(
    'Nomor dan jumlah episode cocok dengan KONSEP.md',
    episode.flatMap((e) => [
      ...(e.episodeKonsep != null && e.nomor !== e.episodeKonsep ? [`${e.slug}: proyek.yaml episode ${e.nomor}, KONSEP.md episode ${e.episodeKonsep}`] : []),
      ...(e.totalKonsep != null && jumlah && e.totalKonsep !== jumlah ? [`${e.slug}: KONSEP.md menyebut ${e.totalKonsep} episode, seri.yaml ${jumlah}`] : []),
    ]),
  );
  return hasil;
}

/** Peta kail dari "### Peta kail" (tabel | Detik | Kail | Adegan | Isi |) di KONSEP.md varian episode. */
function petaKail(teks) {
  if (!teks) return [];
  const t = teks.replace(/\r\n/g, '\n');
  const i = t.search(/^### Peta kail\s*$/m);
  if (i < 0) return [];
  const bagian = t.slice(i).split('\n').slice(1);
  const hasil = [];
  for (const b of bagian) {
    if (/^#{2,3} /.test(b)) break;
    const sel = b.split('|').slice(1, -1).map((x) => x.trim());
    if (sel.length < 4 || /^-+$/.test(sel[0]) || /^detik$/i.test(sel[0])) continue;
    const m = sel[0].match(/(\d+(?:[.,]\d+)?)/);
    const akhir = /^akhir/i.test(sel[0]);
    hasil.push({ detik: m ? +m[1].replace(',', '.') : null, akhir, teksDetik: sel[0], kail: sel[1], adegan: sel[2], isi: sel[3] });
  }
  return hasil;
}

// ---------- identitas merek ----------
export function merek(akun = kanalBawaan()?.id) {
  if (!cariKanal(akun)) throw new Error(`Kanal tidak dikenal: ${akun}`);
  const dir = path.join(AKAR, 'merek', akun);
  const baca = (f, json = true) => {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) return null;
    const t = fs.readFileSync(p, 'utf8');
    return json ? JSON.parse(t) : t;
  };
  const versi = Object.fromEntries(
    (baca('VERSION', false) || '')
      .split(/\r?\n/)
      .map((b) => b.match(/^([\w-]+):\s*(.+)$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2].trim()]),
  );
  const logo = daftar(path.join(dir, 'logo'), /\.svg$/i).map((f) => ({ berkas: f, url: `/media/merek/${akun}/logo/${encodeURIComponent(f)}` }));
  return { akun, tokens: baca('tokens.json'), identitas: baca('identitas.json'), versi, logo };
}

// ---------- media ----------
/** Petakan URL /media/... ke path berkas, atau null bila tidak sah. */
export function pathMedia(urlPath) {
  const bagian = urlPath.replace(/^\/media\//, '').split('/').map(decodeURIComponent);
  if (bagian.some((b) => b === '..' || b.includes('\\') || b === '')) return null;
  if (bagian[0] === 'aset') return path.join(asetDir(), ...bagian.slice(1));
  if (bagian[0] === 'arsip') {
    const meta = bacaYaml(path.join(AKAR, 'proyek', bagian[1], 'proyek.yaml'));
    const dir = arsipDir(meta);
    if (!dir || !['public', 'out'].includes(bagian[2])) return null;
    return path.join(dir, ...bagian.slice(2));
  }
  // /media/merek/<kanal>/..., atau URL lama tanpa kanal (/media/merek/font/...) = merek kanal bawaan.
  if (bagian[0] === 'merek') {
    if (cariKanal(bagian[1])) return path.join(AKAR, 'merek', bagian[1], ...bagian.slice(2));
    const bawaan = kanalBawaan();
    return bawaan ? path.join(AKAR, 'merek', bawaan.id, ...bagian.slice(1)) : null;
  }
  return null;
}

/** Folder yang dipantau untuk pembaruan langsung. */
export function folderPantau() {
  return [path.join(AKAR, 'proyek'), path.join(AKAR, 'pustaka'), path.join(AKAR, 'merek'), path.join(AKAR, 'seri'), path.join(AKAR, 'kanal'), asetDir()].filter((d) => fs.existsSync(d));
}

// ---------- rapikan aset ----------
const PESAN_TIDAK_DIDUKUNG = 'Rapikan belum mendukung jenis proyek ini';
const GALAT_BACA_SAJA = 'Folder aset proyek ini hanya bisa dibaca; rapikan hanya untuk folder di $ASET_DIR.';
const GALAT_KONSEP = 'Konsep belum terbaca; perbaiki KONSEP.md dulu.';

/** Akar aset yang dirapikan. `tulis` hanya bila folder di $ASET_DIR ada; arsip pov/ dipindai baca-saja. Null bila slug tidak dikenal. */
export function rapikanProyek(slug) {
  const file = path.join(AKAR, 'proyek', slug, 'proyek.yaml');
  if (!/^[a-z0-9-]+$/.test(slug) || !fs.existsSync(file)) return null;
  const meta = bacaYaml(file);
  const kn = konsep(slug);
  const k = kn?.hasil || null;
  const akun = akunProyek(meta, k);
  const dasar = { akarAset: null, tulis: false, didukung: true, k, akun, slug, meta };
  if (adalahCarousel(slug, meta) || meta.format === 'Gabungan') return { ...dasar, didukung: false };
  const a = path.join(asetDir(), 'proyek', slug);
  if (fs.existsSync(a)) return { ...dasar, akarAset: a, tulis: true };
  const lama = arsipDir(meta);
  if (lama && fs.existsSync(path.join(lama, 'public'))) return { ...dasar, akarAset: path.join(lama, 'public') };
  return dasar;
}

const konsepTerbaca = (k) => !!k && !k.galat && Array.isArray(k.adegan) && k.adegan.length > 0;

/** Lembar lama di ilustrasi/lembar/ (hanya dibaca, tidak pernah ditulis): [{nama, url}]. */
export function lembarLama(akarAset, dasarUrl) {
  try {
    return fs
      .readdirSync(path.join(akarAset, 'ilustrasi', 'lembar'), { withFileTypes: true })
      .filter((e) => e.isFile() && /\.(png|jpe?g|webp)$/i.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => ({ nama: e.name.replace(/\.[^.]+$/, ''), url: `${dasarUrl}/${enc(`ilustrasi/lembar/${e.name}`)}` }));
  } catch {
    return [];
  }
}

/** Gabungan respons GET rapikan; null bila slug tidak dikenal. */
export function pindaiRapikan(slug) {
  const r = rapikanProyek(slug);
  if (!r) return null;
  const kosong = { didukung: true, tulis: false, konsepTerbaca: false, slot: [], berkas: [], terisi: {}, usulan: [], lembarLama: [], bisaUrungkan: false };
  if (!r.didukung) return { ...kosong, didukung: false, pesan: PESAN_TIDAK_DIDUKUNG };
  if (!r.akarAset) return kosong;
  const terbaca = konsepTerbaca(r.k);
  const slot = terbaca ? daftarSlot(r.k) : [];
  // Folder arsip hanya dibaca: jangan menulis cache durasi ke sana.
  const p = pindaiFolder(r.akarAset, slot, r.tulis ? undefined : { bacaDurasi: () => null });
  const dasarUrl = r.tulis ? `/media/aset/proyek/${enc(slug)}` : `/media/arsip/${enc(slug)}/public`;
  const berkas = p.berkas.map((b) => ({ ...b, url: `${dasarUrl}/${enc(`${b.folder}/${b.nama}`)}` }));
  const usulan = terbaca
    ? cocokkan(p.berkas, slot, p.terisi)
    : p.berkas.map((b) => ({ folder: b.folder, nama: b.nama, slot: null, keyakinan: 'cek', alasan: 'Konsep belum terbaca', sumber: 'aturan' }));
  return { didukung: true, tulis: r.tulis, konsepTerbaca: terbaca, slot, berkas, terisi: p.terisi, usulan, lembarLama: lembarLama(r.akarAset, dasarUrl), bisaUrungkan: r.tulis && adaUrungkan(r.akarAset) };
}

function akarTulis(slug) {
  const r = rapikanProyek(slug);
  if (!r) throw new Error('Proyek tidak ditemukan.');
  if (!r.didukung) throw new Error(PESAN_TIDAK_DIDUKUNG);
  if (!r.akarAset) throw new Error('Folder aset proyek ini tidak ditemukan.');
  if (!r.tulis) throw new Error(GALAT_BACA_SAJA);
  return r;
}

const dalam = (rel, dir) => rel === dir || rel.startsWith(`${dir}/`);

/** Pindai ulang di server, rencanakan dari keputusan klien, lalu terapkan. Langkah tidak pernah datang dari klien. */
export function simpanRapikan(slug, keputusan) {
  const r = akarTulis(slug);
  if (!Array.isArray(keputusan)) throw new Error('Keputusan tidak valid.');
  if (!konsepTerbaca(r.k)) throw new Error(GALAT_KONSEP);
  const slot = daftarSlot(r.k);
  const p = pindaiFolder(r.akarAset, slot);
  const langkah = rencanakan(r.akarAset, slot, keputusan, p.terisi);
  if (langkah.length) terapkan(r.akarAset, langkah);
  bersihkanSimpanan();
  const ganti = (l) => ['turunan', 'lama'].includes(l.alasan);
  // Berkas narasi atau dialog yang baru terisi (alasan 'baku') juga perlu diproses alatnya.
  const dialog = langkah.some((l) => (ganti(l) && dalam(l.dari, 'narasi/dialog')) || (l.alasan === 'baku' && dalam(l.ke, 'narasi/dialog')));
  const narasi = langkah.some((l) => (ganti(l) && dalam(l.dari, 'narasi') && !dalam(l.dari, 'narasi/dialog')) || (l.alasan === 'baku' && dalam(l.ke, 'narasi') && !dalam(l.ke, 'narasi/dialog')));
  return { ok: true, jumlah: langkah.length, turunan: { narasi, dialog } };
}

export function urungkanRapikan(slug) {
  const r = akarTulis(slug);
  const hasil = urungkan(r.akarAset);
  bersihkanSimpanan();
  return { ok: true, jumlah: hasil.jumlah };
}

export function abaikanRapikan(slug, berkas) {
  const r = akarTulis(slug);
  if (!Array.isArray(berkas) || berkas.some((b) => typeof b !== 'string')) throw new Error('Daftar berkas tidak valid.');
  abaikan(r.akarAset, berkas);
  return { ok: true };
}
