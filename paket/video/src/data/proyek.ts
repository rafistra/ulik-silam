// Data proyek yang sedang dirender. Diisi saat render lewat pasangData() (src/data/pasang.ts) dari props;
// isinya disiapkan paket/video/siapkan.mjs dari KONSEP.md, setelan.json, dan berkas aset.
import type { Gaya, NamaLapisan } from '../lib/merek';
import type { Gabungan } from '../lib/gabungan';

export type JenisCerita = 'Legenda' | 'Urban Legend' | 'Kisah Nyata' | 'Rekaan';

export interface DataProyek {
  /** Kanal pemilik (`akun` di proyek.yaml, cadangan baris Akun di KONSEP.md). */
  akun: string;
  /** Gaya video kanal (`komponen.video` di kanal.json); menentukan merek lewat pasangMerek(). */
  gaya: Gaya;
  judul: string;
  /** Judul di sampul: baris "Judul di layar sampul" di bagian caption KONSEP.md bila ada, selain itu judul. */
  judulSampul: string;
  slug: string;
  versi: string;
  rasio: string;
  durasiMaksDetik: number;
  durasiTargetDetik: number | null;
  /** Satu atau dua lapisan; yang utama lebih dulu. */
  lapisan: NamaLapisan[];
  /** Tempat untuk sampul; kosong = baris tempat tidak ditampilkan. */
  latar: string;
  /** Bagian seri (mis. "Part 1"); kosong = bukan seri. Tampil di sampul. */
  bagianSeri: string;
  ulikan: { teks: string; sumber: string };
  /** Ulik Malam: seri dan episode (label `NAMA SERI - EPISODE N`); null = bukan seri atau Ulik Silam. */
  seri: { nama: string; episode: number | null; total: number | null } | null;
  /** Ulik Malam: label di atas judul sampul (bisa diedit di katalog); kosong = tidak tampil, tidak ada = label seri. */
  labelSampul?: string;
  /** Ulik Malam: jenis cerita (pengganti lapisan); null di Ulik Silam. */
  jenisCerita: JenisCerita | null;
  /** Ulik Malam: satu kata kunci judul (diwarnai bara-teks di sampul); null di Ulik Silam. */
  kataKunci: string | null;
  /** Ulik Malam: kartu penutup Bersambung atau Jejak; null di Ulik Silam (memakai `ulikan`). */
  kartuPenutup: { jenis: 'Bersambung' | 'Jejak'; teks: string; sumber: string } | null;
  suara: { model: string; voice: string; stability: string; arahanBabak: Record<string, string> };
  /** Mode gabungan seri (bagian dirender untuk disambung); null/tidak ada = render normal. */
  gabungan?: Gabungan | null;
}

export let JUDUL = '';
export let JUDUL_SAMPUL = '';
export let SLUG = '';
export let VERSI = '';
export let RASIO = '9:16';
export let DURASI_MAKS_DETIK = 180;
export let DURASI_TARGET_DETIK: number | null = null;
export let LAPISAN: NamaLapisan[] = [];
export let LATAR = '';
export let BAGIAN_SERI = '';
export let ULIKAN = { teks: '', sumber: '' };
export let SERI: DataProyek['seri'] = null;
export let LABEL_SAMPUL: string | undefined;
export let JENIS_CERITA: DataProyek['jenisCerita'] = null;
export let KATA_KUNCI: DataProyek['kataKunci'] = null;
export let KARTU_PENUTUP: DataProyek['kartuPenutup'] = null;
export let GABUNGAN: Gabungan | null = null;
export let SUARA: DataProyek['suara'] = { model: 'Eleven v3', voice: '', stability: '', arahanBabak: {} };

export function pasangProyek(d: DataProyek) {
  JUDUL = d.judul;
  JUDUL_SAMPUL = d.judulSampul;
  SLUG = d.slug;
  VERSI = d.versi;
  RASIO = d.rasio;
  DURASI_MAKS_DETIK = d.durasiMaksDetik;
  DURASI_TARGET_DETIK = d.durasiTargetDetik;
  LAPISAN = d.lapisan;
  LATAR = d.latar;
  BAGIAN_SERI = d.bagianSeri;
  ULIKAN = d.ulikan;
  SERI = d.seri ?? null;
  LABEL_SAMPUL = d.labelSampul;
  JENIS_CERITA = d.jenisCerita ?? null;
  KATA_KUNCI = d.kataKunci ?? null;
  KARTU_PENUTUP = d.kartuPenutup ?? null;
  SUARA = d.suara;
  GABUNGAN = d.gabungan ?? null;
}
