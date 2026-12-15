// Mode gabungan: satu bagian dirender untuk disambung dengan bagian lain di video gabungan seri.
// Murni (hanya `import type`) agar bisa diuji `node --test`.

export interface Gabungan {
  posisi: 'awal' | 'tengah' | 'akhir';
  /** Tampilkan label lapisan/seri di video ini. */
  label: boolean;
}

/** Frame pudar keluar ke latar pada ujung bagian yang tidak memakai kartu akhir. */
export const PUDAR_GABUNGAN = 30;
/** Frame pudar masuk ilustrasi pertama pada bagian yang bukan pembuka. */
export const MASUK_GABUNGAN = 12;

/** Total frame bagian: kartu akhir hanya ada di render normal dan bagian akhir. */
export function ujungGabungan(kartuMulai: number, kartuDurasi: number, g: Gabungan | null): { total: number; adaKartu: boolean } {
  const adaKartu = !g || g.posisi === 'akhir';
  return { total: adaKartu ? kartuMulai + kartuDurasi : kartuMulai + PUDAR_GABUNGAN, adaKartu };
}

export const tampilLabel = (g: Gabungan | null): boolean => !g || g.label;

export const sembunyikanSebelumnya = (g: Gabungan | null): boolean => g?.posisi === 'tengah' || g?.posisi === 'akhir';

/**
 * Teks layar yang hanya masuk akal di video lepasan dibuang di video gabungan: "Bersambung ke Part 2" di setiap bagian,
 * dan penanda "Part 2: <judul>" di bagian tengah/akhir (sudah ada di kartu bab). Render normal tidak berubah.
 */
export const saringTeksLayar = (teks: string[], g: Gabungan | null): string[] =>
  !g ? teks : teks.filter((t) => !/^Bersambung ke (Part|Bagian)\b/i.test(t) && !(g.posisi !== 'awal' && /^(Part|Bagian) \d+\s*[:·]/i.test(t)));

export const masukPelan = (g: Gabungan | null): boolean => sembunyikanSebelumnya(g);

/** Kartu bab antarbagian: 2 detik (frame) dan frame pudar masuk/keluar. */
export const DURASI_BAB = 60;
export const PUDAR_BAB = 9;
