// SFX pustaka di tab Audio: cari kartu pustaka/sfx yang cocok dengan baris Efek suara, lalu salin berkasnya ke proyek.
import fs from 'node:fs';
import path from 'node:path';
import { namaBerkasSfx } from '../../../paket/video/siapkan.mjs';

const BUANG = new Set(
  (
    'the and with for from into onto over under that this then than very soft low light faint distant close quiet slow small ' +
    'single few some one two three a an of in on at to by as is are its it no not ' +
    'dan di ke dari yang dengan untuk pada atau ini itu jauh pelan samar kecil'
  ).split(' '),
);

/** Kata bermakna dari teks campuran Indonesia dan Inggris (huruf kecil, tanpa kata umum, bentuk jamak -s dipangkas). */
export function token(teks) {
  return [
    ...new Set(
      String(teks || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !BUANG.has(w))
        .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)),
    ),
  ];
}

/** Kartu SFX yang boleh dipakai: disetujui dan berkasnya ada. */
export const kartuSfx = (pustaka) => (pustaka || []).filter((k) => k.jenis === 'sfx' && k.status === 'disetujui' && (k.berkas || []).some((b) => b.ada));

/**
 * Urutkan kartu menurut kecocokan dengan sebuah kueri. Kueri berupa daftar [teks, bobot]; skor = bobot kata yang
 * ditemukan di kartu dibagi bobot seluruh kata kueri. Hasil di bawah `ambang` dibuang.
 */
export function urutkan(kueri, kartu, { batas = 6, ambang = 0.2 } = {}) {
  const bobot = new Map();
  for (const [teks, b] of kueri) for (const w of token(teks)) bobot.set(w, Math.max(bobot.get(w) || 0, b));
  const total = [...bobot.values()].reduce((a, b) => a + b, 0);
  if (!total) return [];
  return kartu
    .map((k) => {
      const kata = new Set(token(`${k.judul} ${k.id.replace(/-/g, ' ')} ${k.deskripsi || ''} ${k.prompt || ''}`));
      const cocok = [...bobot.keys()].filter((w) => kata.has(w));
      return { k, cocok, skor: cocok.reduce((a, w) => a + bobot.get(w), 0) / total };
    })
    .filter((x) => x.skor >= ambang)
    .sort((a, b) => b.skor - a.skor || a.k.id.localeCompare(b.k.id))
    .slice(0, batas)
    .map(({ k, cocok, skor }) => ({
      id: k.id,
      judul: k.judul,
      wilayah: k.wilayah || null,
      deskripsi: k.deskripsi || '',
      prompt: k.prompt || '',
      berkas: (k.berkas || []).filter((b) => b.ada).map(({ nama, url }) => ({ nama, url })),
      dipakai_di: k.dipakai_di || [],
      skor: Math.round(skor * 100) / 100,
      cocok,
    }));
}

/** Kueri bawaan satu baris Efek suara: kata kunci dan bunyi lebih berat daripada prompt. */
export const kueriBaris = (x) => [
  [x.kataKunci, 2],
  [x.bunyi, 2],
  [x.prompt, 1],
];

/** Kecocokan pustaka untuk setiap baris Efek suara (kunci = nomor SFX). */
export function cocokSemua(k, pustaka, opsi) {
  const kartu = kartuSfx(pustaka);
  const hasil = {};
  for (const x of k?.sfx || []) hasil[x.nomor] = urutkan(kueriBaris(x), kartu, opsi);
  return hasil;
}

/**
 * Salin berkas kartu pustaka ke $ASET_DIR/proyek/<slug>/sfx/ dengan nama baku SFX itu. Berkas lama bernama dasar
 * sama dipindah ke sfx/_lama/ (sama seperti jjcore), lalu slug proyek dicatat di `dipakai_di` kartu.
 */
export function pakai({ slug, k, nomor, id, nama, akarRepo, asetDir, cadangkan }) {
  const x = (k?.sfx || []).find((s) => String(s.nomor) === String(nomor));
  if (!x) throw Object.assign(new Error(`SFX ${nomor} tidak ada di KONSEP.md.`), { status: 400 });
  if (!/^[a-z0-9-]+$/.test(id || '')) throw Object.assign(new Error('Id kartu tidak sah.'), { status: 400 });
  const kartuF = path.join(akarRepo, 'pustaka', 'sfx', id, 'aset.json');
  if (!fs.existsSync(kartuF)) throw Object.assign(new Error(`Kartu pustaka sfx/${id} tidak ada.`), { status: 404 });
  const kartu = JSON.parse(fs.readFileSync(kartuF, 'utf8'));
  if (kartu.status !== 'disetujui') throw Object.assign(new Error(`Kartu sfx/${id} belum disetujui.`), { status: 400 });
  const namaBerkas = nama || (kartu.file || [])[0];
  if (!(kartu.file || []).includes(namaBerkas)) throw Object.assign(new Error(`Berkas ${namaBerkas} bukan milik kartu sfx/${id}.`), { status: 400 });
  const sumber = path.join(asetDir, 'pustaka', 'sfx', id, namaBerkas);
  if (!fs.existsSync(sumber)) throw Object.assign(new Error(`Berkas pustaka belum ada: pustaka/sfx/${id}/${namaBerkas}`), { status: 404 });

  // SFX berbunyi sama memakai satu berkas (nama dari baris pertamanya), seperti jjcore dan siapkan.mjs.
  const pertama = (k.sfx || []).find((s) => s.bunyi === x.bunyi) || x;
  const akar = path.join(asetDir, 'proyek', slug);
  const relDasar = `sfx/${namaBerkasSfx(pertama)}`;
  const dicadangkan = cadangkan(akar, relDasar);
  const rel = `${relDasar}${path.extname(namaBerkas).toLowerCase() || '.mp3'}`;
  fs.mkdirSync(path.join(akar, 'sfx'), { recursive: true });
  fs.copyFileSync(sumber, path.join(akar, rel));

  if (!(kartu.dipakai_di || []).includes(slug)) {
    kartu.dipakai_di = [...(kartu.dipakai_di || []), slug];
    fs.writeFileSync(kartuF, JSON.stringify(kartu, null, 2) + '\n');
  }
  return { ok: true, berkas: rel, dicadangkan, kartu: `pustaka/sfx/${id}/aset.json` };
}
