// Tombol Cek di cue musik (tab Audio): unduhan Suno yang Rafi beri awalan c1, cue2, Cue-3, ... di musik/ proyek
// diganti namanya ke nama baku cue-N-<nama-cue>.<ekst>, supaya terbaca katalog dan render (paket/video/siapkan.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { kebab } from '../../../paket/video/siapkan.mjs';

const AUDIO = /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i;

/** Nama dasar baku satu cue (tanpa ekstensi), sama dengan siapkan.mjs dan jjcore. */
export const namaBaku = (c) => `cue-${c.nomor}-${kebab(c.nama)}`;

/** Apakah nama berkas memakai awalan nomor cue: c1, c01, cue1, Cue-1, cue_1, "Cue1The ...". Nama baku tidak dihitung. */
export function awalanCue(nama, nomor) {
  if (!AUDIO.test(nama)) return false;
  if (new RegExp(`^cue-0*${nomor}-`, 'i').test(nama)) return false;
  return new RegExp(`^c(?:ue)?[\\s_-]*0*${nomor}(?!\\d)`, 'i').test(nama);
}

/**
 * Periksa satu cue. Bila ada unduhan berawalan nomor cue, yang terbaru dipasang sebagai nama baku; berkas baku lama
 * dipindah ke musik/_lama/ lewat `cadangkan`, begitu juga unduhan lain
 * untuk cue yang sama. Mengembalikan { status, berkas, dari, lain, dicadangkan }.
 */
export function cekCue({ akar, k, nomor, cadangkan }) {
  const c = (k?.cueMusik || []).find((x) => String(x.nomor) === String(nomor));
  if (!c) throw Object.assign(new Error(`Cue ${nomor} tidak ada di KONSEP.md.`), { status: 400 });
  const dir = path.join(akar, 'musik');
  const isi = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile()) : [];
  const dasar = namaBaku(c);
  const baku = isi.find((f) => f.toLowerCase().startsWith(`${dasar}.`) && AUDIO.test(f)) || null;
  const calon = isi
    .filter((f) => awalanCue(f, c.nomor))
    .map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
    .map((x) => x.f);
  if (!calon.length) return { status: baku ? 'sudah' : 'belum', berkas: baku ? `musik/${baku}` : null, dari: null, lain: [], dicadangkan: [] };

  const [pilih, ...lain] = calon;
  const dicadangkan = cadangkan(akar, `musik/${dasar}`);
  // Unduhan lain untuk cue yang sama ikut ke _lama/, supaya Cek berikutnya tidak memasangnya diam-diam.
  for (const f of lain) dicadangkan.push(...cadangkan(akar, `musik/${f.replace(AUDIO, '')}`));
  const tujuan = `musik/${dasar}${path.extname(pilih).toLowerCase()}`;
  fs.renameSync(path.join(dir, pilih), path.join(akar, tujuan));
  return { status: 'dipasang', berkas: tujuan, dari: `musik/${pilih}`, lain: lain.map((f) => `musik/${f}`), dicadangkan };
}
