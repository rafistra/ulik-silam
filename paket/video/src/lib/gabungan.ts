// Mode gabungan: satu bagian dirender untuk disambung dengan bagian lain di video gabungan seri.
// Murni (hanya `import type`) agar bisa diuji `node --test`.

/** Kartu judul 2 detik di atas ilustrasi pembuka bagian. */
export interface KartuJudulGabungan {
  /** `sesudahHook` = sesudah adegan pertama (bagian pembuka, judul seri); `depan` = sebelum adegan pertama (bagian 2 dst.). */
  tempat: 'sesudahHook' | 'depan';
  /** Baris kecil di atas judul; kosong = tidak ditampilkan. */
  penanda: string;
  judul: string;
  keterangan: string;
  /** Lama kartu dalam frame; tidak ada = DURASI_KARTU_JUDUL. */
  durasi?: number;
}

export interface Gabungan {
  /** `lepas` = video satu bagian yang memakai kartu judul (setelan KARTU_JUDUL); selain kartu itu sama dengan render normal. */
  posisi: 'awal' | 'tengah' | 'akhir' | 'lepas';
  /** Tampilkan label lapisan/seri di video ini. */
  label: boolean;
  kartu?: KartuJudulGabungan | null;
}

/** Frame pudar keluar ke latar pada ujung bagian yang tidak memakai kartu akhir. */
export const PUDAR_GABUNGAN = 30;
/** Frame pudar masuk ilustrasi pertama pada bagian yang bukan pembuka. */
export const MASUK_GABUNGAN = 12;

/** Total frame bagian: kartu akhir hanya ada di render normal dan bagian akhir. */
export function ujungGabungan(kartuMulai: number, kartuDurasi: number, g: Gabungan | null): { total: number; adaKartu: boolean } {
  const adaKartu = !g || g.posisi === 'akhir' || g.posisi === 'lepas';
  return { total: adaKartu ? kartuMulai + kartuDurasi : kartuMulai + PUDAR_GABUNGAN, adaKartu };
}

export const tampilLabel = (g: Gabungan | null): boolean => !g || g.label;

export const sembunyikanSebelumnya = (g: Gabungan | null): boolean => g?.posisi === 'tengah' || g?.posisi === 'akhir';

/**
 * Teks layar yang hanya masuk akal di video lepasan dibuang di video gabungan: "Bersambung ke Part 2" di setiap bagian,
 * dan penanda "Part 2: <judul>" (judulnya dibawa kartu judul). Render normal tidak berubah.
 */
export const saringTeksLayar = (teks: string[], g: Gabungan | null): string[] =>
  !g || g.posisi === 'lepas' ? teks : teks.filter((t) => !/^Bersambung ke (Part|Bagian)\b/i.test(t) && !/^(Part|Bagian) \d+\s*[:·]/i.test(t));

export const masukPelan = (g: Gabungan | null): boolean => sembunyikanSebelumnya(g);

/** Kartu judul: bawaan 2 detik (frame), dan frame pudar masuk/keluar tulisannya. */
export const DURASI_KARTU_JUDUL = 60;
export const PUDAR_JUDUL = 9;

/** Lama kartu judul video ini (frame): setelan KARTU_JUDUL.durasi bila diisi, selain itu bawaan. */
export const lamaKartuJudul = (g: Gabungan | null): number => g?.kartu?.durasi ?? DURASI_KARTU_JUDUL;
