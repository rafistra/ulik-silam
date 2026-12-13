// Ukuran narasi sebagaimana diucapkan: angka dibaca sebagai kata (1929 = "seribu sembilan ratus dua puluh sembilan"),
// singkatan kapital dieja (PNI = pe-en-i), lalu dihitung suku katanya. Dipakai untuk perkiraan durasi per suara
// (paket/urai-konsep/kecepatan.mjs), karena jumlah kata tidak menghitung panjang angka dan tahun.

const SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];

/** Bilangan bulat (0 sampai 999.999.999.999) sebagai kata Indonesia. */
export function terbilang(n) {
  n = Math.floor(Math.abs(n));
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${SATUAN[n - 10]} belas`;
  const gabung = (depan, sisa) => (sisa ? `${depan} ${terbilang(sisa)}` : depan);
  if (n < 100) return gabung(`${SATUAN[Math.floor(n / 10)]} puluh`, n % 10);
  if (n < 200) return gabung('seratus', n - 100);
  if (n < 1000) return gabung(`${SATUAN[Math.floor(n / 100)]} ratus`, n % 100);
  if (n < 2000) return gabung('seribu', n - 1000);
  if (n < 1e6) return gabung(`${terbilang(Math.floor(n / 1000))} ribu`, n % 1000);
  if (n < 1e9) return gabung(`${terbilang(Math.floor(n / 1e6))} juta`, n % 1e6);
  return gabung(`${terbilang(Math.floor(n / 1e9))} miliar`, n % 1e9);
}

/** Satu bilangan tertulis sebagai kata: 1.000 (ribuan), 1,5 (desimal), 1929, 31. */
function angkaKeKata(s) {
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return terbilang(+s.replace(/\./g, ''));
  const [bulat, desimal] = s.split(',');
  const depan = terbilang(+bulat.replace(/\./g, ''));
  return desimal ? `${depan} koma ${[...desimal].map((d) => SATUAN[+d]).join(' ')}` : depan;
}

/** Teks narasi tanpa tag suara, dengan angka ditulis sebagai kata ucapan. */
export function teksUcapan(teks) {
  return String(teks || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\bke-(\d+)/gi, (_, d) => `ke${terbilang(+d)}`)
    .replace(/(\d+)\s*%/g, (_, d) => `${angkaKeKata(d)} persen`)
    .replace(/\d+(?:[.,]\d+)*/g, (m) => angkaKeKata(m.replace(/[.,]$/, '')))
    .replace(/\s+/g, ' ')
    .trim();
}

const DIFTONG = new Set(['ai', 'au', 'oi', 'ei', 'oe']);

/** Suku kata satu kata (perkiraan): kelompok vokal, diftong dihitung satu; singkatan kapital dieja per huruf. */
export function sukuKata(kata) {
  const huruf = kata.replace(/[^\p{L}]/gu, '');
  if (!huruf) return 0;
  if (/^\p{Lu}{2,6}$/u.test(huruf)) return huruf.length; // PNI, VOC: dieja per huruf
  let n = 0;
  for (const kelompok of huruf.toLowerCase().match(/[aiueo]+/g) || []) {
    for (let i = 0; i < kelompok.length; ) {
      if (i + 1 < kelompok.length && DIFTONG.has(kelompok.slice(i, i + 2))) i += 2;
      else i += 1;
      n += 1;
    }
  }
  return Math.max(1, n);
}

const TAG_BUNYI = /\[(sighs|laughs|gasps|exhales|inhales|clears throat|pause|chuckles)\]/g;

/** Ukuran ucapan satu teks narasi (boleh bertag): kata ucapan, suku kata, dan jeda (elipsis dan tag bunyi). */
export function ukuranUcapan(teks) {
  const s = String(teks || '');
  const ucap = teksUcapan(s);
  const kata = ucap ? ucap.split(' ').filter((k) => /\p{L}/u.test(k)) : [];
  return {
    kata: kata.length,
    suku: kata.reduce((n, k) => n + sukuKata(k), 0),
    jeda: (s.match(TAG_BUNYI) || []).length + (s.match(/\.\.\.|…/g) || []).length,
  };
}
