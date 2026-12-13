// Kecepatan bicara per suara dan model, diukur dari rekaman narasi yang sudah dibuat (detik per suku kata ucapan).
// Disimpan di data/kecepatan-suara.json; satu sampel per adegan proyek, ditimpa saat adegan itu direkam ulang.
// Perkiraan durasi video memakai kecepatan suara yang dipilih proyek (jjcore_voice_id + jjcore_model di proyek.yaml).
import fs from 'node:fs';
import path from 'node:path';
import { ukuranUcapan } from './ucapan.mjs';

export const BERKAS = path.join('data', 'kecepatan-suara.json');
/** Tambahan per jeda (elipsis, tag bunyi), sama dengan hitungan lama pengurai. */
export const DETIK_JEDA = 0.5;
/** Suara yang belum terukur: dipakai yang paling lambat di antara suara terukur, atau angka hati-hati ini (±100 kata per menit). */
export const DETIK_PER_SUKU_BAWAAN = 0.24;
/** Minimal sampel (adegan) agar kecepatan suara dianggap terukur. */
export const SAMPEL_MIN = 3;
/** Jeda dan elemen merek yang ditambahkan komposisi (paket/video). */
const JEDA_ADEGAN = 0.9, JEDA_HENING = 1.5, KARTU = 3.5;

export const kunciSuara = (voiceId, model) => `${voiceId}|${model || 'eleven_v4_turbo'}`;

export function baca(akar) {
  const f = path.join(akar, BERKAS);
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return { suara: {} };
  }
}

function tulis(akar, isi) {
  const f = path.join(akar, BERKAS);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const sementara = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(sementara, JSON.stringify(isi, null, 2) + '\n');
  fs.renameSync(sementara, f);
}

/** Ringkasan satu suara dari sampelnya: detik per suku, jumlah sampel, dan kata per menit untuk dibaca manusia. */
export function ringkasSuara(s) {
  const daftar = Object.values(s?.sampel || {});
  const suku = daftar.reduce((n, x) => n + x.suku, 0);
  const kata = daftar.reduce((n, x) => n + x.kata, 0);
  const detik = daftar.reduce((n, x) => n + x.detik, 0);
  const jeda = daftar.reduce((n, x) => n + x.jeda, 0);
  if (!suku) return null;
  const dps = Math.max(0.05, (detik - DETIK_JEDA * jeda) / suku);
  return { detikPerSuku: +dps.toFixed(4), sampel: daftar.length, kpm: Math.round((kata / detik) * 60), terukur: daftar.length >= SAMPEL_MIN };
}

/**
 * Catat sampel rekaman: teks yang dibacakan (boleh bertag) dan durasinya.
 * sampel: [{ adegan, teks, detik }]. Sampel lama proyek dan adegan yang sama ditimpa.
 */
export function catat(akar, { voiceId, voiceNama, model, slug, sampel }) {
  if (!voiceId || !sampel?.length) return null;
  const isi = baca(akar);
  const k = kunciSuara(voiceId, model);
  const s = (isi.suara[k] ||= { voiceId, nama: voiceNama || voiceId, model: model || 'eleven_v4_turbo', sampel: {} });
  if (voiceNama) s.nama = voiceNama;
  for (const x of sampel) {
    if (!(x.detik > 0)) continue;
    const u = ukuranUcapan(x.teks);
    if (!u.suku) continue;
    s.sampel[`${slug}#${String(x.adegan).padStart(2, '0')}`] = { ...u, detik: +x.detik.toFixed(2), dicatat: new Date().toISOString().slice(0, 10) };
  }
  s.ringkasan = ringkasSuara(s);
  tulis(akar, isi);
  return s.ringkasan;
}

/** Kecepatan yang dipakai untuk satu suara: terukur, atau cadangan (paling lambat yang terukur, atau angka bawaan). */
export function kecepatanSuara(isi, voiceId, model) {
  const s = voiceId ? isi?.suara?.[kunciSuara(voiceId, model)] : null;
  const r = s ? ringkasSuara(s) : null;
  if (r?.terukur) return { ...r, nama: s.nama, model: s.model, sumber: 'terukur' };
  const terukur = Object.values(isi?.suara || {}).map(ringkasSuara).filter((x) => x?.terukur);
  const lambat = terukur.length ? Math.max(...terukur.map((x) => x.detikPerSuku)) : DETIK_PER_SUKU_BAWAAN;
  return {
    detikPerSuku: Math.max(lambat, DETIK_PER_SUKU_BAWAAN),
    sampel: r?.sampel || 0,
    kpm: null,
    terukur: false,
    nama: s?.nama || null,
    model: model || null,
    sumber: voiceId ? 'belum terukur' : 'belum ada suara',
  };
}

/**
 * Perkiraan durasi video (detik, termasuk kartu Ulikan) dari naskah hasil uraiKonsep dan kecepatan suara.
 * ubahan: teks narasi yang diubah di tab Audio (narasi-suara.json), per nomor adegan.
 * Ulik Malam (dialog, bunyi kunci) tidak dihitung di sini: kembalikan null.
 */
export function perkiraanDurasi(k, kec, ubahan = {}) {
  if (!k?.adegan?.length || 'seri' in k) return null;
  const hening = new Set((k.adeganHening || []).map(Number));
  let narasi = 0;
  const perAdegan = {};
  for (const a of k.adegan) {
    const u = ukuranUcapan(ubahan[a.nomor] || a.narasiSuara || a.narasi);
    const d = u.suku * kec.detikPerSuku + u.jeda * DETIK_JEDA;
    perAdegan[a.nomor] = +d.toFixed(1);
    narasi += d + JEDA_ADEGAN + (hening.has(+a.nomor) ? JEDA_HENING : 0);
  }
  return { detik: +(narasi + KARTU).toFixed(1), perAdegan, kecepatan: kec };
}

/** Satu baris ringkasan untuk CLI dan log: perkiraan, suara, dan dasar kecepatannya. */
export function ringkasPerkiraan(p, maks) {
  if (!p) return null;
  const mmss = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
  const k = p.kecepatan;
  const dasar = k.terukur ? `terukur dari ${k.sampel} adegan, ±${k.kpm} kata per menit` : `${k.sumber}, memakai kecepatan hati-hati`;
  const lebih = maks && p.detik > maks ? `, LEBIH ${(p.detik - maks).toFixed(1)} dtk dari maks. ${mmss(maks)}` : maks ? `, sisa ${(maks - p.detik).toFixed(1)} dtk` : '';
  return `Perkiraan dengan suara ${k.nama || '-'}${k.model ? ` (${k.model})` : ''}: ${mmss(p.detik)} termasuk kartu (${dasar}${lebih})`;
}

/** Kunci jjcore suara dari proyek.yaml (teks), untuk CLI yang tidak memakai pembaca YAML katalog. */
export function suaraDariYaml(teks) {
  const ambil = (k) => (String(teks).match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1] || '').trim().replace(/^["']|["']$/g, '') || null;
  return { voiceId: ambil('jjcore_voice_id'), voiceNama: ambil('jjcore_voice'), model: ambil('jjcore_model') };
}
