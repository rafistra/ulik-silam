// Lini waktu video: adegan (durasi dari rekaman narasi), kartu akhir (Ulik Silam: kartu Ulikan; Ulik Malam: kartu penutup).
import { ADEGAN as ADEGAN_MEREK, KANVAS, KARTU } from './merek';
import { ADEGAN_TERPAKAI, type AdeganTerpakai } from './data';
import { GABUNGAN } from '../data/proyek';
import { lamaKartuJudul, masukPelan, PUDAR_GABUNGAN, ujungGabungan } from './gabungan';
import { GELAP_SESUDAH, JEDA_ADEGAN, KEJUTAN, SISIP_JEDA } from '../data/setelan';

/** Jeda sisipan dalam frame: `pada` dihitung dari awal rekaman narasi adegan (tanpa geseran jeda sebelumnya). */
export interface Sisip {
  pada: number;
  lama: number;
  sfx: number;
  dariSfx: number;
}

/**
 * Ubah posisi frame sejak narasi mulai (waktu video) menjadi posisi di rekaman narasi.
 * Mengembalikan null selama jeda sisipan (narator diam).
 */
export function keWaktuNarasi(sisip: Sisip[], r: number): number | null {
  let geser = 0;
  for (const g of sisip) {
    if (r < g.pada + geser) return r - geser;
    if (r < g.pada + geser + g.lama) return null;
    geser += g.lama;
  }
  return r - geser;
}

/** Titik `pada` (frame rekaman) jeda sisipan terakhir yang sudah lewat di posisi video r; -1 bila belum ada. */
export function jedaTerakhir(sisip: Sisip[], r: number): number {
  let geser = 0;
  let pada = -1;
  for (const g of sisip) {
    if (r < g.pada + geser + g.lama) break;
    pada = g.pada;
    geser += g.lama;
  }
  return pada;
}

export interface AdeganLini extends AdeganTerpakai {
  indeks: number;
  /** Frame awal adegan (narasi, subtitle, SFX). */
  mulai: number;
  durasi: number;
  akhir: number;
  /**
   * Frame narasi mulai dan panjangnya (null bila belum ada rekaman). Adegan bunyi kunci: frame bunyi kunci mulai
   * (setengah jedaHening sesudah awal adegan), narasiDurasi null.
   */
  narasiMulai: number;
  narasiDurasi: number | null;
  /** Jeda sisipan (SISIP_JEDA) dalam frame, urut; kosong bila tidak ada atau belum ada rekaman. */
  sisip: Sisip[];
  /** Layar gelap hening di akhir adegan (GELAP_SESUDAH), frame; 0 bila tidak ada. */
  gelapSesudah: number;
  /** Adegan KEJUTAN: frame global saat ilustrasinya muncul mendadak; null untuk adegan biasa. */
  muncul: number | null;
  /** Rentang ilustrasi tampil (lebih panjang dari adegan saat crossfade). */
  vMulai: number;
  vAkhir: number;
  /** Rentang yang dipakai untuk menghitung Ken Burns. */
  kbAkhir: number;
  /** `langsung` = adegan pertama: tampil penuh sejak frame 0 (tanpa pembuka, sejak Oktober 2026). */
  masuk: 'langsung' | 'crossfade' | 'latar';
  keluar: 'crossfade' | 'latar' | 'kartu';
  /** Mode gabungan tanpa kartu: frame pudar keluar ke latar pada adegan terakhir. */
  pudarKeluar?: number;
}

export interface Lini {
  adegan: AdeganLini[];
  kartuMulai: number;
  total: number;
  /** false di mode gabungan awal/tengah: tidak ada kartu akhir. */
  adaKartu: boolean;
  /** Mode gabungan: frame mulai kartu judul; null bila tidak ada. */
  judulMulai: number | null;
}

const f = (detik: number) => Math.round(detik * KANVAS.fps);

export function hitungLini(durasiNarasi: (number | null)[]): Lini {
  // Jeda adegan: nilai merek, ditimpa JEDA_ADEGAN di setelan.json proyek.
  const ADEGAN = { ...ADEGAN_MEREK, ...JEDA_ADEGAN };
  const tempatJudul = GABUNGAN?.kartu?.tempat ?? null;
  const lamaJudul = lamaKartuJudul(GABUNGAN);
  let judulMulai: number | null = tempatJudul === 'depan' ? 0 : null;
  let t = tempatJudul === 'depan' ? lamaJudul : 0;
  const adegan: AdeganLini[] = ADEGAN_TERPAKAI.map((a, i) => {
    const n = durasiNarasi[i] ?? null;
    const sisip: Sisip[] =
      n == null
        ? []
        : (SISIP_JEDA[a.nomor] ?? [])
            .map((g) => ({ pada: f(Math.min(g.pada, n)), lama: f(g.lama), sfx: g.sfx, dariSfx: f(g.dariSfx) }))
            .sort((x, y) => x.pada - y.pada);
    const tambah = sisip.reduce((s, g) => s + g.lama, 0);
    const gelapSesudah = f(GELAP_SESUDAH[a.nomor] ?? 0);
    const kejutan = KEJUTAN[a.nomor];
    // Adegan kejutan: narasi, celah gelap `jeda`, lalu ilustrasi tampil `tampil` detik (menggantikan jeda akhir biasa).
    // Adegan bunyi kunci (Ulik Malam, tanpa narasi): panjang bunyi kunci plus jedaHening, dibagi dua di sekitar bunyinya
    // (narasi berhenti ±1 dtk sebelum bunyi dan masuk lagi ±1 dtk sesudahnya bersama jedaAkhir/jedaAwal tetangganya).
    const bunyi = a.bunyiKunci ? f((a.durasiBunyi ?? a.durasiCadangan) + ADEGAN.jedaHening) : null;
    const narasiPenuh = n != null ? f(ADEGAN.jedaAwal + n) + tambah : bunyi;
    const durasi = kejutan
      ? (narasiPenuh ?? f(a.durasiCadangan)) + f(kejutan.jeda + kejutan.tampil) + gelapSesudah
      : (bunyi ?? (n != null ? f(ADEGAN.jedaAwal + n + ADEGAN.jedaAkhir + (a.hening ? ADEGAN.jedaHening : 0)) + tambah : f(a.durasiCadangan))) +
        gelapSesudah;
    const muncul = kejutan ? t + (narasiPenuh ?? f(a.durasiCadangan)) + f(kejutan.jeda) : null;
    const x = {
      ...a,
      indeks: i,
      mulai: t,
      durasi,
      akhir: t + durasi,
      narasiMulai: t + (bunyi != null ? f(ADEGAN.jedaHening / 2) : f(ADEGAN.jedaAwal)),
      narasiDurasi: n != null ? f(n) : null,
      sisip,
      gelapSesudah,
      muncul,
      vMulai: t,
      vAkhir: t + durasi,
      kbAkhir: t + durasi,
      masuk: 'latar' as AdeganLini['masuk'],
      keluar: 'latar' as AdeganLini['keluar'],
    };
    t += durasi;
    if (i === 0 && tempatJudul === 'sesudahHook') {
      judulMulai = t;
      t += lamaJudul;
    }
    return x;
  });
  const kartuMulai = t;
  const { total, adaKartu } = ujungGabungan(t, KARTU.durasi, GABUNGAN);
  adegan.forEach((a, i) => {
    const sebelum = adegan[i - 1];
    const sesudah = adegan[i + 1];
    if (!sebelum) a.masuk = masukPelan(GABUNGAN) ? 'latar' : 'langsung';
    else if (sebelum.babak === a.babak) a.masuk = 'crossfade';
    // Judul di depan: ilustrasi (dan klipnya) sudah berjalan di bawah kartu.
    if (i === 0 && tempatJudul === 'depan') a.vMulai = 0;
    if (!sesudah) {
      a.kbAkhir = total;
      if (adaKartu) a.keluar = 'kartu';
      else {
        a.keluar = 'latar';
        a.vAkhir = total;
        a.pudarKeluar = PUDAR_GABUNGAN;
      }
    } else if (sesudah.babak === a.babak) {
      a.keluar = 'crossfade';
      // ilustrasi ditahan di bawah adegan berikutnya selama crossfade
      a.vAkhir = a.akhir + ADEGAN.crossfade;
      a.kbAkhir = a.vAkhir;
    }
    // Judul sesudah hook: ilustrasi hook (dan klipnya) terus berjalan sebagai latar kartu.
    if (i === 0 && tempatJudul === 'sesudahHook') {
      a.vAkhir += lamaJudul;
      a.kbAkhir = a.vAkhir;
    }
  });
  // Kejutan: gambar adegan sebelumnya ditahan sampai narasi adegan ini selesai lalu dipotong ke gelap;
  // gambar adegan ini muncul mendadak (tanpa crossfade) di frame `muncul`.
  adegan.forEach((a, i) => {
    if (a.muncul == null) return;
    const sebelum = adegan[i - 1];
    if (sebelum) {
      sebelum.vAkhir = Math.max(sebelum.akhir, a.narasiDurasi != null ? a.narasiMulai + a.narasiDurasi : a.mulai);
      sebelum.kbAkhir = sebelum.vAkhir;
      sebelum.keluar = 'crossfade';
    }
    a.vMulai = a.muncul;
    a.masuk = 'langsung';
  });
  return { adegan, kartuMulai, total, adaKartu, judulMulai };
}
