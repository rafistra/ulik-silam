// Setelan tangan per proyek. Isinya dari proyek/<slug>/setelan.json (opsional; kunci sama dengan nama di bawah),
// dipasang lewat pasangSetelan(). Nilai di berkas ini adalah bawaan bila setelan.json tidak mengisinya.
import type { Gerak } from './adegan';
import type { KenBurnsKhusus } from '../komponen/Ilustrasi';
import type { EfekAdegan } from '../komponen/Efek';

/**
 * Timpa gerak Ken Burns, posisi teks layar, atau kata kunci subtitle (diwarnai pelita) per adegan.
 * `kenBurns`: gerak khusus (skala dan geser vertikal dalam % tinggi kanvas) yang mengalahkan `gerak`; geser negatif
 * menaikkan gambar. Jaga skala cukup besar agar tepi bawah gambar tidak terbuka.
 */
export let SETELAN_ADEGAN: Record<
  number,
  { gerak?: Gerak; posisiTeksLayar?: 'atas' | 'tengah'; kataKunci?: string[]; teksLayarAkhir?: number; kenBurns?: KenBurnsKhusus }
> = {};

/** Adegan yang gambarnya foto asli: tampil utuh tanpa dipotong, dengan latar foto yang sama diburamkan (lihat FOTO_UTUH di merek.ts). */
export let ADEGAN_FOTO_UTUH: number[] = [];

/** Layar `latar` penuh di awal adegan, dalam frame, lalu gambar memudar masuk: { nomor adegan: frame }. */
export let GELAP_AWAL: Record<number, number> = {};

/**
 * Momen hening berlayar gelap sesudah narasi adegan, dalam detik: { nomor adegan: detik }. Durasi adegan bertambah
 * sebesar itu; gambar memudar ke `latar` tepat sebelum celah, musik diturunkan seperti adegan hening.
 */
export let GELAP_SESUDAH: Record<number, number> = {};

/**
 * Kejutan (jumpscare) per adegan: { nomor adegan: { jeda, tampil } } dalam detik. Selama narasi adegan itu, ilustrasi
 * adegan sebelumnya tetap tampil; begitu narasi selesai layar langsung gelap selama `jeda`, lalu ilustrasi adegan ini
 * muncul mendadak tanpa crossfade dan bertahan `tampil` detik sebelum adegan berikutnya (atau kartu Ulikan).
 * `zoom` (opsional, mis. 1,6): gambar menyentak masuk ke skala itu dalam 0,15 dtk, berpusat di `fokusY` (% tinggi gambar,
 * bawaan 50), bergetar selama `getar` detik (`amplitudo` px, bawaan 18, mereda), lalu mundur pelan ke 1; `penuh` detik
 * terakhir `tampil` menahan gambar di skala 1.
 * Hantaman SFX diatur lewat SETELAN_SFX dan musik lewat SETELAN_MUSIK.sunyiMulaiAdegan.
 */
export let KEJUTAN: Record<number, { jeda: number; tampil: number; zoom?: number; fokusY?: number; getar?: number; amplitudo?: number; penuh?: number }> = {};

/**
 * Timpa detik mulai, volume, atau ulang per nomor SFX (lihat src/data/audio.ts). `durasi` (detik): lama SFX diputar;
 * `fadeKeluar` (detik): memudar sampai senyap di akhir durasi itu, untuk berkas yang berhenti mendadak. Tanpa `durasi`,
 * fade dihitung dari akhir jendela putar (akhir adegan + 3 dtk), jadi isi `durasi` ≤ panjang berkas agar fade terdengar.
 */
export let SETELAN_SFX: Record<number, { detik?: number; volume?: number; ulang?: boolean; durasi?: number; fadeKeluar?: number }> = {};

/**
 * Timpa perilaku per nomor cue musik: `ulang: false` agar cue tidak diulang bila lebih pendek dari rentangnya,
 * `sunyiMulaiAdegan` agar cue memudar habis (`fadeSunyi` detik, bawaan 1) tepat saat adegan itu mulai dan sesudahnya sunyi.
 * `dariGabungan` (detik, hanya mode gabungan): cue diputar mulai detik ini, agar bagian lagu yang penuh (bukan jedanya) jatuh di bawah kartu judul.
 */
export let SETELAN_MUSIK: Record<number, { ulang?: boolean; sunyiMulaiAdegan?: number; fadeSunyi?: number; dariGabungan?: number }> = {};

/**
 * Penyamaran kata di subtitle saja (tampilan), misalnya { memerkosamu: 'memerk*samu' }.
 * Narasi di KONSEP.md, bahan, dan adegan.ts tidak berubah. Kosong = subtitle apa adanya.
 */
export let SAMARKAN_SUBTITLE: Record<string, string> = {};

/** Adegan yang teks layarnya (dipisah " / " di KONSEP.md) tampil bersama sebagai satu bait, bukan bergantian. */
export let TEKS_LAYAR_BAIT: number[] = [];

/**
 * Pemecahan subtitle manual per adegan (tampilan saja): potongan digabung dengan spasi harus sama persis dengan
 * narasi adegan itu, kalau tidak setelan diabaikan. Dipakai agar batas potongan jatuh di jeda napas narator,
 * bukan di tengah frasa. Batas tanpa tanda baca ditarik ke jeda rekaman bila ada dalam ± 0,4 dtk.
 */
export let POTONG_SUBTITLE: Record<number, string[]> = {};

/**
 * Peta frasa narasi per adegan: narasi dipecah persis di setiap jeda rekaman (src/generated/jeda.json), satu frasa
 * = satu rentang ucapan. Dengan peta ini subtitle berganti tepat saat narator mulai frasa baru, dan batas di tengah
 * frasa dihitung di dalam frasa itu saja. Peta yang tidak cocok (teks atau jumlah jeda berbeda, mis. sesudah narasi
 * diganti) diabaikan otomatis. Disusun saat pemeriksaan aset (Tahap 3); buat ulang bila rekaman diganti.
 */
export let FRASA_NARASI: Record<number, string[]> = {};

/**
 * Jeda sisipan di tengah narasi: narator berhenti `lama` detik di titik `pada` (detik rekaman narasi adegan itu,
 * taruh di tengah jeda napas) dan SFX `sfx` diputar sendirian di celah itu, mulai dari detik `dariSfx` berkasnya,
 * dengan fade pendek. Durasi adegan bertambah sebesar `lama`; subtitle ikut bergeser dan kosong selama jeda.
 * SFX yang dipakai di sini tidak diputar lagi di jadwal biasanya untuk adegan itu.
 */
export let SISIP_JEDA: Record<number, { pada: number; lama: number; sfx: number; dariSfx: number }[]> = {};

/**
 * Efek suasana per adegan (lihat src/komponen/Efek.tsx): kedip-pelita, debu-cahaya, kabut, vinyet-hening.
 * { nomor adegan: [{ efek, x?, y?, lebar?, tinggi?, kuat? }] }; posisi dan ukuran dalam % kanvas. Kosong = tanpa efek.
 */
export let EFEK_ADEGAN: Record<number, EfekAdegan[]> = {};

/** Butiran film abu-abu di seluruh video sampai kartu Ulikan, kekuatan 0–2 (0 = mati). Bawaan per akun dari merek (Ulik Silam 0, Ulik Malam 1). Lihat ButiranFilm di Efek.tsx. */
export let BUTIRAN_FILM = 0;

/**
 * Vinyet tepi gelap yang selalu menyala di seluruh video, kepekatan 0–1 (0 = mati). Bawaan per akun dari merek
 * (Ulik Silam 0; Ulik Malam 0,85 = token tepi-gelap); isi di setelan.json untuk menimpanya. Lihat TepiGelap di Efek.tsx.
 */
export let TEPI_GELAP = 0;

/**
 * Jeda di sekitar narasi setiap adegan (detik), menimpa nilai merek per proyek: `jedaAwal` sebelum narator mulai,
 * `jedaAkhir` sesudah narator selesai, `jedaHening` tambahan di adegan hening. Kosong = nilai merek (0,3; 0,6; 1,5).
 * Dipakai bila video sedikit melewati batas durasi tanpa perlu merekam ulang.
 */
export let JEDA_ADEGAN: { jedaAwal?: number; jedaAkhir?: number; jedaHening?: number } = {};

/**
 * Kartu judul (bawaan 2 dtk, atau `durasi` detik) sesudah hook (adegan 1) di video lepasan, sama dengan bagian pertama video gabungan. Judulnya dari
 * KONSEP.md; `keterangan` baris kecil di bawahnya. Dibaca siapkan.mjs (menjadi GABUNGAN.kartu); null = tanpa kartu.
 * Awal lagu di bawah kartu bisa dimajukan dengan SETELAN_MUSIK.<cue>.dariGabungan. `gabung` mengabaikan setelan ini.
 */
export let KARTU_JUDUL: { keterangan?: string; penanda?: string; durasi?: number } | null = null;

/** Nomor adegan yang ilustrasinya dipakai di sampul (bawaan skill: 1). */
export let SAMPUL_ADEGAN = 1;

/**
 * Peta animasi: gerak kamera per adegan peta. `otomatis` memilih menurut lebar rute di layar
 * (> ± 55% lebar = bingkai tetap dengan Ken Burns pelan; selain itu kamera mengikuti kepala rute).
 */
export let SETELAN_PETA: Record<number, { kamera?: 'otomatis' | 'tetap' | 'ikuti' }> = {};

export let SETELAN_AUDIO = {
  /** Potongan narasi sudah disamakan ke ± −24 LUFS per babak oleh `npm run potong`; puncaknya ± −1 dBTP, jadi jangan dinaikkan di atas 1. */
  narasi: 1,
  /** Cue Suno ± −15 LUFS; 0,1 (−20 dB) menaruh musik ± −35 LUFS, ± 11 dB di bawah narasi (dikalibrasi di pov-jan-oherne, 2026-10-18). */
  musik: 0.1,
  /** Volume musik di adegan hening (ducking): ± 8 dB di bawah musik biasa. */
  musikHening: 0.04,
  /** Ulik Malam: volume musik selama kalimat dialog tokoh (± 3 dB di bawah musik biasa), agar kalimat pendek dan datar tidak tertutup. */
  musikDialog: 0.07,
  /** Mode gabungan: volume musik di bawah kartu judul (narator diam; ± 7 dB di atas musik biasa), agar musik jelas terus berjalan. */
  musikJudul: 0.22,
  /** Crossfade musik di pergantian babak, detik. */
  crossfadeMusik: 1.5,
  /** Pengali semua SFX adegan. */
  sfx: 1,
};

const BAWAAN = structuredClone({ SETELAN_ADEGAN, ADEGAN_FOTO_UTUH, GELAP_AWAL, GELAP_SESUDAH, KEJUTAN, SETELAN_SFX, SETELAN_MUSIK, SAMARKAN_SUBTITLE, TEKS_LAYAR_BAIT, POTONG_SUBTITLE, FRASA_NARASI, SISIP_JEDA, SAMPUL_ADEGAN, SETELAN_PETA, SETELAN_AUDIO, EFEK_ADEGAN, BUTIRAN_FILM, TEPI_GELAP, JEDA_ADEGAN, KARTU_JUDUL });
export type Setelan = Partial<{ [K in keyof typeof BAWAAN]: (typeof BAWAAN)[K] }>;

/** Pasang setelan proyek; kunci yang tidak diisi kembali ke bawaan. */
export function pasangSetelan(d: Setelan = {}) {
  SETELAN_ADEGAN = d.SETELAN_ADEGAN ?? BAWAAN.SETELAN_ADEGAN;
  ADEGAN_FOTO_UTUH = d.ADEGAN_FOTO_UTUH ?? BAWAAN.ADEGAN_FOTO_UTUH;
  GELAP_AWAL = d.GELAP_AWAL ?? BAWAAN.GELAP_AWAL;
  GELAP_SESUDAH = d.GELAP_SESUDAH ?? BAWAAN.GELAP_SESUDAH;
  KEJUTAN = d.KEJUTAN ?? BAWAAN.KEJUTAN;
  SETELAN_SFX = d.SETELAN_SFX ?? BAWAAN.SETELAN_SFX;
  SETELAN_MUSIK = d.SETELAN_MUSIK ?? BAWAAN.SETELAN_MUSIK;
  SAMARKAN_SUBTITLE = d.SAMARKAN_SUBTITLE ?? BAWAAN.SAMARKAN_SUBTITLE;
  TEKS_LAYAR_BAIT = d.TEKS_LAYAR_BAIT ?? BAWAAN.TEKS_LAYAR_BAIT;
  POTONG_SUBTITLE = d.POTONG_SUBTITLE ?? BAWAAN.POTONG_SUBTITLE;
  FRASA_NARASI = d.FRASA_NARASI ?? BAWAAN.FRASA_NARASI;
  SISIP_JEDA = d.SISIP_JEDA ?? BAWAAN.SISIP_JEDA;
  SAMPUL_ADEGAN = d.SAMPUL_ADEGAN ?? BAWAAN.SAMPUL_ADEGAN;
  EFEK_ADEGAN = d.EFEK_ADEGAN ?? BAWAAN.EFEK_ADEGAN;
  BUTIRAN_FILM = d.BUTIRAN_FILM ?? BAWAAN.BUTIRAN_FILM;
  TEPI_GELAP = d.TEPI_GELAP ?? BAWAAN.TEPI_GELAP;
  JEDA_ADEGAN = d.JEDA_ADEGAN ?? BAWAAN.JEDA_ADEGAN;
  KARTU_JUDUL = d.KARTU_JUDUL ?? BAWAAN.KARTU_JUDUL;
  SETELAN_PETA = d.SETELAN_PETA ?? BAWAAN.SETELAN_PETA;
  SETELAN_AUDIO = { ...BAWAAN.SETELAN_AUDIO, ...(d.SETELAN_AUDIO || {}) };
}
