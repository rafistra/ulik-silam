// Memecah narasi bersih menjadi potongan subtitle: per kalimat, dan setiap potongan dijamin muat dua baris
// pada lebar subtitle sebenarnya (diukur dengan tabel lebar huruf, bukan jumlah karakter).
import { LEBAR_HURUF, LEBAR_HURUF_ARCHIVO, LEBAR_LAIN, LEBAR_LAIN_ARCHIVO, UKURAN_UKUR } from './lebar-huruf';
import { GAYA, KANVAS, TIPE, ZONA, type Gaya } from './merek';

const IDEAL = 38;
/** Lebar kolom subtitle (kiri = kanan = zona kanan), disisakan 1,5% untuk kerning dan pembulatan. Dibaca saat dipakai (token per akun). */
const lebarBaris = () => (KANVAS.lebar - 2 * ZONA.kanan) * 0.985;
/** Tabel lebar huruf subtitle per gaya (pelita: Plus Jakarta Sans 700; nyala-pucat: Archivo 700). */
const TABEL_LEBAR: Record<Gaya, { huruf: Record<string, number>; lain: number }> = {
  pelita: { huruf: LEBAR_HURUF, lain: LEBAR_LAIN },
  'nyala-pucat': { huruf: LEBAR_HURUF_ARCHIVO, lain: LEBAR_LAIN_ARCHIVO },
};
const lebar = (s: string) => {
  const t = TABEL_LEBAR[GAYA];
  return [...s].reduce((n, c) => n + (t.huruf[c] ?? t.lain), 0) * (TIPE.subtitle.fontSize / UKURAN_UKUR);
};

/** Muat paling banyak dua baris bila dibungkus per kata seperti browser (bungkus serakah = jumlah baris minimum). */
export function muatDuaBaris(s: string): boolean {
  const LEBAR_BARIS = lebarBaris();
  let baris = 1;
  let kini = '';
  for (const k of s.split(' ')) {
    const coba = kini ? `${kini} ${k}` : k;
    if (lebar(coba) <= LEBAR_BARIS) kini = coba;
    else {
      baris++;
      kini = k;
      if (baris > 2 || lebar(k) > LEBAR_BARIS) return false;
    }
  }
  return true;
}
// Kata yang janggal di akhir potongan (harus menempel ke kata sesudahnya).
const SAMBUNG = new Set(
  'di ke dari dan yang untuk pada karena tapi tetapi dengan atau sebagai oleh akan adalah bahwa saat seorang sebuah para setiap tak tidak bukan lebih paling si sang'.split(' '),
);

/** Kalimat panjang dipecah di batas kata dengan biaya terkecil: sedikit potongan, panjang seimbang, utamakan setelah tanda baca. */
function pecahKalimat(k: string): string[] {
  const kata = k.split(' ');
  const n = kata.length;
  const biaya: number[] = Array(n + 1).fill(Infinity);
  const dari: number[] = Array(n + 1).fill(-1);
  biaya[0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let i = j - 1; i >= 0; i--) {
      const potong = kata.slice(i, j).join(' ');
      if (!muatDuaBaris(potong) && j - i > 1) break;
      const akhir = kata[j - 1];
      const c =
        400 +
        0.5 * (potong.length - IDEAL) ** 2 +
        (j < n && !/[,:;—–-]$/.test(akhir) ? 150 : 0) +
        (j < n && SAMBUNG.has(akhir.toLowerCase().replace(/[^\p{L}]/gu, '')) ? 800 : 0);
      if (biaya[i] + c < biaya[j]) {
        biaya[j] = biaya[i] + c;
        dari[j] = i;
      }
    }
  }
  const hasil: string[] = [];
  for (let j = n; j > 0; j = dari[j]) hasil.unshift(kata.slice(dari[j], j).join(' '));
  return hasil;
}

// Singkatan bertitik (K.H., R.A., Ir., Dr.) bukan akhir kalimat: titiknya disamarkan sementara saat memecah kalimat.
const SINGKATAN = /(?<![\p{L}\p{N}])((?:\p{Lu}\.){1,3}|(?:Ir|Dr|Drs|Prof|Hj|KH|Tn|Ny|Sdr|St)\.)(?=\s+\p{L})/gu;
const TITIK_SAMAR = '․';

export function pecahSubtitle(narasi: string): string[] {
  const samar = narasi.replace(SINGKATAN, (m) => m.replaceAll('.', TITIK_SAMAR));
  const kalimat = (samar.match(/[^.!?…]+(?:\.\.\.|[.!?…])+["”’)]*|[^.!?…]+$/g) || [samar]).map((s) => s.trim()).filter(Boolean);
  return kalimat.flatMap((k) => (muatDuaBaris(k) ? [k] : pecahKalimat(k))).map((s) => s.replaceAll(TITIK_SAMAR, '.'));
}

const lepas = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Kata atau frasa utuh (bukan bagian kata lain), tanpa membedakan huruf besar-kecil. */
export const reUtuh = (daftar: string[]) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(${daftar.map(lepas).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

/**
 * Kata kunci per potongan subtitle. Frasa kunci yang terbelah ke dua potongan (mis. "untuk siapa / sebenarnya kamu
 * mendayung") tetap diwarnai: tiap potongan mendapat bagian frasa yang jatuh di dalamnya. Potongan berasal dari
 * narasi yang dipecah di spasi, jadi bagian itu selalu kata utuh.
 */
export function kunciPerPotongan(potongan: string[], kataKunci: string[]): string[][] {
  if (!kataKunci.length) return potongan.map(() => []);
  const gabung = potongan.join(' ');
  const rentang: [number, number][] = [];
  let pos = 0;
  for (const p of potongan) {
    rentang.push([pos, pos + p.length]);
    pos += p.length + 1;
  }
  const hasil = potongan.map(() => [...kataKunci]);
  for (const m of gabung.matchAll(reUtuh(kataKunci))) {
    const a = m.index ?? 0, z = a + m[0].length;
    rentang.forEach(([pa, pz], i) => {
      const bagian = gabung.slice(Math.max(a, pa), Math.min(z, pz)).trim();
      if (bagian && bagian !== m[0] && !hasil[i].includes(bagian)) hasil[i].push(bagian);
    });
  }
  return hasil;
}

const kata = (s: string) => s.replace(/\s+/g, ' ').trim().split(' ');

/**
 * Pewaktuan dari peta frasa: `frasa` adalah narasi yang dipecah persis di setiap jeda rekaman (satu frasa = satu
 * rentang ucapan di antara dua jeda). Batas potongan yang jatuh di awal frasa diletakkan tepat di akhir jedanya;
 * batas di tengah frasa dihitung sebanding suku kata di dalam rentang ucapan frasa itu saja.
 * Mengembalikan null bila peta tidak cocok dengan potongan atau jumlah jeda, agar pemanggil memakai cara biasa.
 */
export function waktuDariFrasa(
  potongan: string[],
  frasa: string[],
  durasi: number,
  jeda: [number, number][],
): [number, number][] | null {
  const kp = potongan.flatMap(kata);
  const kf = frasa.map(kata);
  if (kf.flat().join(' ') !== kp.join(' ')) return null;
  const dalam = jeda.filter(([s, e]) => s > 0 && Math.round(e) < Math.round(durasi));
  if (dalam.length !== frasa.length - 1) return null;
  const rentang: [number, number][] = [];
  let t = 0;
  for (const [s, e] of dalam) {
    rentang.push([t, s]);
    t = e;
  }
  rentang.push([t, durasi]);
  // waktu mulai setiap kata
  const mulaiKata: number[] = [];
  kf.forEach((ks, i) => {
    const [a, z] = rentang[i];
    const b = ks.map(bobotUcapan);
    const total = b.reduce((x, y) => x + y, 0);
    let c = 0;
    ks.forEach((_, j) => {
      mulaiKata.push(j === 0 && i > 0 ? a : a + ((z - a) * c) / total);
      c += b[j];
    });
  });
  const hasil: [number, number][] = [];
  let w = 0;
  potongan.forEach((p, i) => {
    const m = i === 0 ? 0 : mulaiKata[w];
    w += kata(p).length;
    hasil.push([Math.round(m), 0]);
  });
  hasil.forEach((h, i) => (h[1] = i + 1 < hasil.length ? hasil[i + 1][0] : Math.round(durasi)));
  return hasil;
}

/** Waktu narasi adegan berdialog (Ulik Malam), dalam detik relatif awal berkas narasi; dari narasi/dialog/waktu.json. */
export type WaktuDialog = {
  /** Rentang potongan narator di berkas hasil; null untuk adegan dialog saja. */
  narator: { mulai: number; akhir: number } | null;
  dialog: { tokoh: string; teks: string; mulai: number; akhir: number }[];
};

/** Teks subtitle dialog: `Nama: "kalimat"` (dikenali komponen Subtitle; nama tampil tinta-redup). */
export const teksDialog = (d: { tokoh: string; teks: string }) => `${d.tokoh}: "${d.teks}"`;

/**
 * Potongan dan waktu subtitle adegan berdialog. Setiap dialog menjadi satu potongan utuh (tidak dipecah) yang tampil
 * sejak rekamannya mulai sampai bagian berikutnya mulai; potongan narator diwaktu di dalam rentang naratornya saja
 * oleh `waktuNarator` (durasi dan jeda dalam frame, relatif awal rentang narator), lalu digeser ke tempatnya.
 * Potongan narator terakhir bertahan sampai dialog sesudahnya mulai. Semua waktu dalam frame relatif awal narasi.
 */
export function susunDialog(
  potonganNarator: string[],
  wd: WaktuDialog,
  fps: number,
  durasi: number,
  jeda: [number, number][],
  waktuNarator: (durasi: number, jeda: [number, number][]) => [number, number][],
): { potongan: string[]; waktu: [number, number][] } {
  type Bagian = { mulai: number; potongan: string[]; waktu: [number, number][] };
  const bagian: Bagian[] = wd.dialog.map((d) => ({ mulai: Math.round(d.mulai * fps), potongan: [teksDialog(d)], waktu: [] }));
  if (wd.narator && potonganNarator.length) {
    const a = Math.round(wd.narator.mulai * fps);
    const z = Math.round(wd.narator.akhir * fps);
    const jedaDalam = jeda.filter(([s, e]) => s > a && e < z).map(([s, e]) => [s - a, e - a] as [number, number]);
    const w = waktuNarator(Math.max(1, z - a), jedaDalam).map(([m, e]) => [m + a, e + a] as [number, number]);
    bagian.push({ mulai: a, potongan: potonganNarator, waktu: w });
  }
  bagian.sort((x, y) => x.mulai - y.mulai);
  const potongan: string[] = [];
  const waktu: [number, number][] = [];
  bagian.forEach((b, i) => {
    const sampai = i + 1 < bagian.length ? bagian[i + 1].mulai : Math.max(durasi, b.mulai + 1);
    if (b.waktu.length) {
      b.waktu.forEach(([m, e], j) => waktu.push([m, j === b.waktu.length - 1 ? sampai : Math.min(e, sampai)]));
    } else waktu.push([b.mulai, sampai]);
    potongan.push(...b.potongan);
  });
  return { potongan, waktu };
}

/** Menyamarkan kata di teks subtitle yang tampil (setelan SAMARKAN_SUBTITLE); narasi sumber tidak berubah. */
export function samarkan(teks: string, peta: Record<string, string>): string {
  const kunci = Object.keys(peta);
  if (!kunci.length) return teks;
  const kecil = Object.fromEntries(Object.entries(peta).map(([k, v]) => [k.toLowerCase(), v]));
  return teks.replace(reUtuh(kunci), (m) => kecil[m.toLowerCase()] ?? m);
}

const normKata = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** Subtitle muncul sesaat sebelum kata pertamanya diucapkan (frame). */
const MENDAHULUI = 3;
/**
 * Pewaktuan dari waktu kata rekaman (jjcore words.json): setiap potongan mulai tepat sebelum kata pertamanya
 * diucapkan. `kata` dalam frame, relatif awal narasi, satu entri per kata naskah (tanpa tag). Mengembalikan null
 * bila jumlah kata potongan tidak sama dengan jumlah kata rekaman, agar pemanggil memakai cara lain.
 */
export function waktuDariKata(potongan: string[], kata: [number, number][], durasi: number): [number, number][] | null {
  const jumlah = potongan.map((p) => p.split(/\s+/).filter((k) => normKata(k)).length);
  if (jumlah.reduce((s, n) => s + n, 0) !== kata.length) return null;
  const batas: number[] = [0];
  let i = 0;
  for (let p = 0; p < potongan.length - 1; p++) {
    i += jumlah[p];
    batas.push(Math.min(durasi - 6, Math.max(batas[batas.length - 1] + 6, Math.round(kata[i][0]) - MENDAHULUI)));
  }
  batas.push(durasi);
  return potongan.map((_, k) => [batas[k], batas[k + 1]]);
}

/** Perkiraan panjang ucapan: jumlah suku kata (gugus vokal), angka dihitung ± 3 suku kata per digit. */
const bobotUcapan = (s: string) =>
  (s.toLowerCase().replace(/\d/g, '').match(/[aiueo]+/g) || []).length + 3 * (s.match(/\d/g) || []).length || 1;

/** Jeda yang boleh dipakai sebagai batas potongan berada paling jauh sejauh ini (frame) dari perkiraannya. */
const JANGKAU_JEDA = 36;

/**
 * Waktu tiap potongan: [mulai, akhir] dalam frame relatif terhadap awal narasi.
 * Waktu ucapan (di luar jeda rekaman) dibagi sebanding suku kata, lalu setiap batas digeser ke akhir jeda nyata
 * terdekat, sehingga potongan berganti saat narator mulai bicara lagi, bukan di tengah kata.
 * Tanpa data jeda (`jeda` kosong) hasilnya pembagian sebanding suku kata sepanjang durasi.
 */
export function waktuSubtitle(
  potongan: string[],
  durasi: number,
  jeda: [number, number][] = [],
  /** Untuk pemecahan manual: batas tanpa tanda baca tetap ditarik ke jeda nyata bila sedekat ini (frame). */
  jangkauTanpaTanda = 0,
): [number, number][] {
  const bobot = potongan.map(bobotUcapan);
  const total = bobot.reduce((s, b) => s + b, 0);
  const dalam = jeda.filter(([s, e]) => s > 0 && e < durasi);
  const ucapan = durasi - dalam.reduce((t, [s, e]) => t + (e - s), 0);
  // waktu ucapan kumulatif → waktu jam (melompati jeda)
  const jam = (u: number) => {
    let sisa = u;
    let prev = 0;
    for (const [s, e] of dalam) {
      if (sisa <= s - prev) return prev + sisa;
      sisa -= s - prev;
      prev = e;
    }
    return prev + sisa;
  };
  // waktu jam → waktu ucapan kumulatif (kebalikan `jam`)
  const ucapanSampai = (t: number) => t - dalam.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, t) - a), 0);
  const batas: number[] = [0];
  let sisaBobot = total;
  for (let i = 0; i < potongan.length - 1; i++) {
    const sebelum = batas[batas.length - 1];
    // Dihitung ulang dari batas sebelumnya, agar tempo narator yang berubah-ubah tidak menumpuk selisih.
    const u0 = ucapanSampai(sebelum);
    const target = jam(u0 + ((ucapan - u0) * bobot[i]) / sisaBobot);
    sisaBobot -= bobot[i];
    // Potongan yang berakhir tanpa tanda baca dipecah di tengah frasa yang diucapkan bersambung:
    // jangan ditarik ke jeda kecil di dekatnya (mis. sesudah "Kelak,"), pakai perkiraan suku kata.
    const bertanda = /[.,;:!?…—–"”’)]$/.test(potongan[i]);
    if (!bertanda && !jangkauTanpaTanda) {
      batas.push(Math.max(sebelum + 6, target));
      continue;
    }
    const jangkau = bertanda ? JANGKAU_JEDA : jangkauTanpaTanda;
    const kandidat = dalam
      .filter(([, e]) => e > sebelum + 6)
      .map(([s, e]) => ({ t: e, d: Math.abs((s + e) / 2 - target) }))
      .filter((k) => k.d <= jangkau)
      .sort((a, b) => a.d - b.d)[0];
    batas.push(Math.max(sebelum + 6, kandidat ? kandidat.t : target));
  }
  batas.push(durasi);
  return potongan.map((_, i) => [Math.round(batas[i]), Math.round(batas[i + 1])]);
}
