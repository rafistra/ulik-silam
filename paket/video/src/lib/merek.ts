// Token identitas per gaya video, diselaraskan dengan sistem desain kanal yang memakainya. Kanal memilih gaya lewat
// `komponen.video` di kanal/<id>/kanal.json (siapkan.mjs mengisinya ke data.proyek.gaya):
// - "pelita" (tema Malam): https://claude.ai/artifact/VAzJGVmAGbxEvFpyD7jt6W (merek/<kanal>/tokens.json, Oktober 2026).
// - "nyala-pucat" (tema Pekat): https://claude.ai/artifact/Wzc74inS8u33Kv3hJMNnJf.
// Satu-satunya sumber warna, huruf, dan ukuran di proyek ini. Kedua set berbentuk sama; pasangMerek(gaya) (dipanggil
// pertama di pasangData) mengganti ekspor `let` di bawah. Komponen membaca token saat render (WARNA.tinta di dalam
// komponen atau fungsi); jangan menyalinnya ke konstanta tingkat modul, karena salinan itu tidak ikut berganti akun.
import type { CSSProperties } from 'react';

export type Gaya = 'pelita' | 'nyala-pucat';

type NamaTipe = 'judulSampul' | 'kutipan' | 'subtitle' | 'isi' | 'label' | 'labelSeri' | 'keterangan';
type Tipe = CSSProperties & { fontFamily: string; fontSize: number; lineHeight: string };

export interface Merek {
  /**
   * Warna. Peran yang namanya berbeda antar akun dipetakan ke kunci yang sama:
   * - `pelita`: warna nyala dan aksen umum yang dipakai komponen lama (kedip-pelita, debu-cahaya, label Ulikan, label Part,
   *   rute peta). Silam: pelita. Malam: tinta (putih tulang = nyala pucat), BUKAN merah: Ulik Malam tidak punya pelita, dan
   *   merah hanya boleh lewat `bara`/`aksenTeks` (satu merah per layar).
   * - `bara`: tanda grafis merek (mata, garis penanda kartu, lingkaran cadangan Tanda). Silam: pelita. Malam: bara.
   * - `aksenTeks`: aksen sebagai teks, termasuk kata kunci subtitle. Silam: pelita-teks (= pelita). Malam: bara-teks.
   * - `tanah`: warna suasana (pusat adegan pengganti gambar, blok sampul). Silam: tanah. Malam: kelam.
   */
  WARNA: { latar: string; latarNaik: string; garis: string; tinta: string; tintaRedup: string; pelita: string; bara: string; aksenTeks: string; tanah: string; bayang: string };
  /** Pendar di sekitar tanda logo (Silam: token `cahaya`; Malam: `pendar-mata`). */
  CAHAYA: string;
  /** Pendar yang sama sebagai filter, agar mengikuti bentuk tanda (box-shadow mengikuti kotak). */
  CAHAYA_FILTER: string;
  BAYANGAN_TEKS: string;
  /** Keluarga huruf. `judul` = huruf judul sampul (Silam: serif yang sama; Malam: Oswald). */
  HURUF: { serif: string; judul: string; sans: string };
  TIPE: Record<NamaTipe, Tipe>;
  /** Zona aman kanvas 1080 × 1920 (antarmuka TikTok dan Shorts); sama untuk kedua akun. */
  ZONA: { atas: number; bawah: number; kiri: number; kanan: number };
  ADEGAN: {
    /** Jeda sebelum dan sesudah narasi, detik. */
    jedaAwal: number;
    jedaAkhir: number;
    jedaHening: number;
    crossfade: number;
    pudarBabak: number;
    zoomMaks: number;
    tinggiGradasi: number;
    tinggiGradasiAtas: number;
  };
  /** Kartu akhir (Silam: kartu Ulikan; Malam: kartu penutup Jejak/Bersambung). Naikkan `peredup` bila ilustrasi terakhir terlalu terang. */
  KARTU: {
    durasi: number;
    peredup: number;
    blur: number;
    framePeredup: number;
    frameMasuk: number;
    naik: number;
    pudarAkhir: number;
    atas: number;
    padding: number;
    sudut: number;
    tebalGaris: number;
    /** Garis penanda di atas isi kartu (Malam: garis bara 96 × 4, lalu jarakGaris tambahan sebelum label). Silam: 0 (tidak dipakai). */
    lebarGaris: number;
    jarakGaris: number;
    jarak: number;
    tanda: number;
    tinggiWordmark: number;
    jarakLogo: number;
    logoDariBawah: number;
  };
  /**
   * Bawaan efek per akun, dipasang di bawah setelan.json (kunci yang diisi setelan proyek selalu menang).
   * `BUTIRAN_FILM`: kekuatan ButiranFilm; `TEPI_GELAP`: kepekatan vinyet tepi yang selalu menyala (0 = mati).
   */
  EFEK: { BUTIRAN_FILM: number; TEPI_GELAP: number };
}

/** Opacity overlay ButiranFilm per satuan kekuatan BUTIRAN_FILM (Efek.tsx). */
export const BUTIRAN_PER_KUAT = 0.18;

const HURUF_SILAM = {
  serif: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  judul: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  sans: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
};

const ZONA_SAMA = { atas: 200, bawah: 460, kiri: 72, kanan: 180 };

const ADEGAN_SAMA = {
  jedaAwal: 0.3,
  jedaAkhir: 0.6,
  jedaHening: 1.5,
  crossfade: 15,
  pudarBabak: 12,
  zoomMaks: 1.14,
  tinggiGradasi: 900,
  tinggiGradasiAtas: 720,
};

const LABEL_SILAM: Tipe = { fontFamily: HURUF_SILAM.sans, fontSize: 30, lineHeight: '36px', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase' };

/** Ulik Silam: nilai sama persis dengan sebelum token dipisah per akun (render proyek lama harus identik). */
export const MEREK_SILAM: Merek = {
  WARNA: {
    latar: '#14110F',
    latarNaik: '#211913',
    garis: '#4A3828',
    tinta: '#EFE3C8',
    tintaRedup: '#B5A486',
    pelita: '#E8A33D',
    /** Silam tidak punya token bara; tanda grafisnya pelita. */
    bara: '#E8A33D',
    aksenTeks: '#E8A33D',
    tanah: '#3B2A1E',
    bayang: '#14110FB8',
  },
  CAHAYA: '0 0 64px 8px #E8A33D59',
  CAHAYA_FILTER: 'drop-shadow(0 0 24px #E8A33D59) drop-shadow(0 0 64px #E8A33D59)',
  BAYANGAN_TEKS: '0 2px 12px #14110FCC',
  HURUF: HURUF_SILAM,
  TIPE: {
    judulSampul: { fontFamily: HURUF_SILAM.judul, fontSize: 104, lineHeight: '104px', fontWeight: 600 },
    kutipan: { fontFamily: HURUF_SILAM.serif, fontSize: 52, lineHeight: '64px', fontWeight: 500, fontStyle: 'italic' },
    subtitle: { fontFamily: HURUF_SILAM.sans, fontSize: 56, lineHeight: '72px', fontWeight: 700 },
    isi: { fontFamily: HURUF_SILAM.sans, fontSize: 42, lineHeight: '58px', fontWeight: 500 },
    label: LABEL_SILAM,
    /** Ulik Silam tidak punya gaya label seri sendiri; "Part n" di sampul memakai `label`. */
    labelSeri: LABEL_SILAM,
    keterangan: { fontFamily: HURUF_SILAM.sans, fontSize: 30, lineHeight: '40px', fontWeight: 500 },
  },
  ZONA: ZONA_SAMA,
  ADEGAN: ADEGAN_SAMA,
  KARTU: {
    durasi: 105,
    peredup: 0.72,
    blur: 8,
    framePeredup: 15,
    frameMasuk: 12,
    naik: 24,
    pudarAkhir: 30,
    atas: 520,
    padding: 48,
    sudut: 20,
    tebalGaris: 2,
    lebarGaris: 0,
    jarakGaris: 0,
    jarak: 32,
    tanda: 88,
    tinggiWordmark: 96,
    jarakLogo: 14,
    logoDariBawah: 560,
  },
  EFEK: { BUTIRAN_FILM: 0, TEPI_GELAP: 0 },
};

const HURUF_MALAM = {
  serif: '"IM Fell English", Georgia, "Times New Roman", serif',
  judul: '"Oswald", "Arial Narrow", sans-serif',
  sans: '"Archivo", system-ui, -apple-system, "Segoe UI", sans-serif',
};

/** Gaya nyala-pucat (tema Pekat), dari tokens.json merek kanal yang memakainya. */
export const MEREK_MALAM: Merek = {
  WARNA: {
    latar: '#0C0D10',
    latarNaik: '#16181C',
    garis: '#2E3238',
    tinta: '#E4E1D9',
    tintaRedup: '#9C9A93',
    /** Tidak ada pelita di Ulik Malam: peran nyala/aksen umum dipetakan ke tinta (putih tulang, "nyala pucat"), bukan merah. */
    pelita: '#E4E1D9',
    /** bara: isian grafis (mata, garis penanda), bukan teks kecil. */
    bara: '#C8312B',
    /** bara-teks: satu kata kunci subtitle atau judul, penanda JEJAK dan BERSAMBUNG. */
    aksenTeks: '#E8574C',
    /** kelam. */
    tanah: '#1B1F26',
    bayang: '#0C0D10B8',
  },
  /** pendar-mata. */
  CAHAYA: '0 0 48px 6px #C8312B59',
  /** pendar-mata sebagai filter, persis kelas `.um-pendar` di components/bundle.css sistem desain Ulik Malam. */
  CAHAYA_FILTER: 'drop-shadow(0 0 18px #C8312B8C) drop-shadow(0 0 48px #C8312B59)',
  /**
   * Bayangan teks subtitle dan judul sampul, persis `.um-subtitle`/`.um-judul-sampul` di components/bundle.css sistem desain.
   * Bayangan teks gelap selalu menyala (README Subtitle sistem desain).
   */
  BAYANGAN_TEKS: '0 2px 16px #0C0D10E6',
  HURUF: HURUF_MALAM,
  TIPE: {
    judulSampul: { fontFamily: HURUF_MALAM.judul, fontSize: 124, lineHeight: '124px', fontWeight: 500, textTransform: 'uppercase' },
    kutipan: { fontFamily: HURUF_MALAM.serif, fontSize: 56, lineHeight: '66px', fontWeight: 400, fontStyle: 'italic' },
    subtitle: { fontFamily: HURUF_MALAM.sans, fontSize: 56, lineHeight: '72px', fontWeight: 700 },
    isi: { fontFamily: HURUF_MALAM.sans, fontSize: 42, lineHeight: '58px', fontWeight: 500 },
    label: { fontFamily: HURUF_MALAM.sans, fontSize: 28, lineHeight: '34px', fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase' },
    labelSeri: { fontFamily: HURUF_MALAM.sans, fontSize: 32, lineHeight: '38px', fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase' },
    keterangan: { fontFamily: HURUF_MALAM.sans, fontSize: 30, lineHeight: '40px', fontWeight: 500 },
  },
  ZONA: ZONA_SAMA,
  ADEGAN: ADEGAN_SAMA,
  // Kartu penutup Bersambung/Jejak 3,5 dtk (README KartuBersambung/KartuJejak dan `.um-jejak` di components/bundle.css):
  // tanpa kotak, isi mulai 600 px dari atas, garis bara 96 × 4 (+16 px), jarak antar blok space-3, peredup redup-jejak 0,8,
  // blur 8 px, tanda Nyala Pucat 120 px 520 px dari bawah, tanpa wordmark, memudar ke latar di 1 detik terakhir.
  // Pewaktuan masuk (peredup, naik) sama dengan kartu Ulik Silam.
  KARTU: {
    durasi: 105,
    peredup: 0.8,
    blur: 8,
    framePeredup: 15,
    frameMasuk: 12,
    naik: 24,
    pudarAkhir: 30,
    atas: 600,
    padding: 0,
    sudut: 0,
    tebalGaris: 4,
    lebarGaris: 96,
    jarakGaris: 16,
    jarak: 32,
    tanda: 120,
    tinggiWordmark: 0,
    jarakLogo: 0,
    logoDariBawah: 520,
  },
  /** tepi-gelap 0,85 selalu menyala; derau 0,06 = opacity ButiranFilm, jadi kekuatan 0,06 / BUTIRAN_PER_KUAT (= 1/3). */
  EFEK: { BUTIRAN_FILM: 0.06 / BUTIRAN_PER_KUAT, TEPI_GELAP: 0.85 },
};

const SEMUA_MEREK: Record<Gaya, Merek> = { pelita: MEREK_SILAM, 'nyala-pucat': MEREK_MALAM };
export const GAYA_BAWAAN: Gaya = 'pelita';

export let GAYA: Gaya = GAYA_BAWAAN;
export let WARNA = MEREK_SILAM.WARNA;
export let CAHAYA = MEREK_SILAM.CAHAYA;
export let CAHAYA_FILTER = MEREK_SILAM.CAHAYA_FILTER;
export let BAYANGAN_TEKS = MEREK_SILAM.BAYANGAN_TEKS;
export let HURUF = MEREK_SILAM.HURUF;
export let TIPE = MEREK_SILAM.TIPE;
export let ZONA = MEREK_SILAM.ZONA;
export let ADEGAN = MEREK_SILAM.ADEGAN;
export let KARTU = MEREK_SILAM.KARTU;
export let EFEK_MEREK = MEREK_SILAM.EFEK;

/** Token satu gaya tanpa memasangnya. */
export function merekGaya(gaya: string | null | undefined): Merek {
  const m = SEMUA_MEREK[(gaya || GAYA_BAWAAN) as Gaya];
  if (!m) throw new Error(`Gaya video tidak dikenal: ${gaya} (sah: ${Object.keys(SEMUA_MEREK).join(', ')})`);
  return m;
}

/** Pasang token gaya; tanpa gaya = gaya bawaan. Gaya tidak dikenal = galat, bukan diam-diam jatuh ke bawaan. */
export function pasangMerek(gaya?: string | null) {
  const m = merekGaya(gaya);
  GAYA = (gaya || GAYA_BAWAAN) as Gaya;
  WARNA = m.WARNA;
  CAHAYA = m.CAHAYA;
  CAHAYA_FILTER = m.CAHAYA_FILTER;
  BAYANGAN_TEKS = m.BAYANGAN_TEKS;
  HURUF = m.HURUF;
  TIPE = m.TIPE;
  ZONA = m.ZONA;
  ADEGAN = m.ADEGAN;
  KARTU = m.KARTU;
  EFEK_MEREK = m.EFEK;
}

// ---------- token khusus Ulik Silam (tidak berganti per akun) ----------
// Label lapisan dan peta animasi hanya dipakai video Ulik Silam; Ulik Malam tidak menampilkan label lapisan.

export type NamaLapisan = 'Sejarah' | 'Legenda' | 'Mitos' | 'Rekaan';

export const LAPISAN: Record<NamaLapisan, { warna: string; ikon: string }> = {
  Sejarah: {
    warna: '#E8A33D',
    ikon: '<path d="M8 4h10a2 2 0 0 1 0 4H8"/><path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8"/><path d="M9.5 12h6M9.5 15.5h4"/>',
  },
  Legenda: {
    warna: '#9DB57A',
    ikon: '<path d="M6 12.5a3.3 3.3 0 0 1 .4-6.5 4.6 4.6 0 0 1 8.6-1.4 3.6 3.6 0 0 1 4.6 3.6A2.6 2.6 0 0 1 18.5 12.5z"/><path d="M12 12.5V20M12 15.5l-2.2-3M12 15.5l2.2-3M7.5 12.5v4.5M16.5 12.5v4.5M9.5 20h5"/>',
  },
  Mitos: {
    warna: '#E07A60',
    ikon: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  },
  Rekaan: {
    warna: '#86A6C4',
    ikon: '<path d="M20 4C13 4 8 9 7 16l-2.5 4"/><path d="M20 4c0 6.5-4.5 11.5-12.5 12"/><path d="M10 14l5-5"/>',
  },
};

export const KANVAS = { lebar: 1080, tinggi: 1920, fps: 30 } as const;

/**
 * Foto asli yang tampil utuh (tidak dipotong): foto yang sama diburamkan dan diredupkan memenuhi kanvas,
 * foto utuh di atasnya. Skala berakhir di 1, jadi tepi foto tidak pernah terpotong selama Ken Burns.
 */
export const FOTO_UTUH = {
  peredup: 0.72,
  blur: 32,
  skala: [0.94, 1] as [number, number],
};

export const LABEL_LAPISAN = { durasi: 90, fade: 8, jarak: 16, tebalGaris: 3, sudut: 6, padding: '15px 32px 15px 26px', ukuranIkon: '1.33em', jarakIkon: 8 } as const;

/**
 * Peta animasi (skill pov-produksi 2.5a, acuan "Peta yang menyesuaikan warna ilustrasinya", November 2026).
 * Bentuk tetap di sini; warna per video dihitung `npm run peta-warna` dari ilustrasi ke src/data/peta-warna.json.
 */
export const PETA = {
  garisPantai: 3.5,
  tepiTerang: 1.4,
  sungai: 4,
  sungaiBawah: 7.5,
  rute: 7,
  pendarRute: 18,
  kepalaRute: 11,
  batas: { tebal: 2.4, putus: '12 10', opacity: 0.7 },
  jejak: { tebal: 3, putus: '3 9', opacity: 0.45 },
  butiran: 0.11,
  tekstur: 0.07,
  vinyet: 0.62,
  ikonUmum: 36,
  ikonKhusus: 80,
  gugusPohon: 110,
  /** Rentang rona yang dikunci (derajat) dan kejenuhannya; terang-gelap dari palet. */
  // Sungai disetel lebih menyatu dengan daratan atas permintaan Rafi (2026-11-21): lebih redup, dicampur warna darat,
  // rona tidak boleh bergeser jauh ke toska (geserMin −8). Semula: geserMin −22, terangSungai [0,40; 0,52], tanpa campurDarat.
  air: { rona: 205, geserMin: -8, geserMaks: 28, ronaMin: 180, ronaMaks: 235, terangSungai: [0.3, 0.36], campurDarat: 0.22, lautMaks: 0.085 },
  tumbuhan: { ronaMin: 78, ronaMaks: 135, jenuhMin: 0.24, jenuhMaks: 0.42 },
  darat: { terangMin: 0.08, terangMaks: 0.15 },
  batasJenuhMaks: 0.1,
  kayuBatu: '#8C6A44',
  /** Kamera: rute lebih lebar dari ini (bagian lebar layar) = bingkai tetap; selain itu mengikuti kepala rute. */
  ambangTetap: 0.55,
  zoomTetap: 1.06,
  zoomIkuti: [1.2, 1.4] as [number, number],
  /** Rute kecil (kamera ikuti): pandangan akhir membingkai rute dalam kotak ini (px) dengan perbesaran paling besar zoomAkhirMaks. */
  bingkaiAkhir: [520, 480] as [number, number],
  zoomAkhirMaks: 2.2,
  mundurAkhir: 0.15,
  /** Rute mulai sekian detik setelah adegan masuk. */
  mulaiRute: 0.3,
  labelFade: 8,
  ikonMuncul: 10,
} as const;
