// Inti video gabungan seri: pengurai GABUNGAN.md dan aturan murni (tanpa fs, tanpa Remotion).
// Dipakai CLI gabungan; semua fungsi di sini bisa diuji tanpa berkas.

/** Baris tabel markdown -> sel (pisah `|`, trim); baris pemisah `---` dilewati. */
function barisTabel(teks) {
  return teks
    .split('\n')
    .filter((b) => b.trim().startsWith('|'))
    .map((b) => b.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
    .filter((sel) => !sel.every((s) => /^:?-{3,}:?$/.test(s)));
}

/** Isi bagian di bawah heading `## <judul>` sampai heading berikutnya. */
function bagian(md, judul) {
  const potong = md.split(/^##\s+/m).find((s) => s.split('\n')[0].trim() === judul);
  return potong ? potong.split('\n').slice(1).join('\n') : '';
}

/** `-` atau kosong = tidak ada. */
const nilai = (s) => (s && s !== '-' ? s : null);

/** Urai GABUNGAN.md: ringkasan sampul dan kartu bab. */
export function uraiGabungan(md) {
  const teks = md.replace(/\r\n?/g, '\n');
  const ring = new Map(barisTabel(bagian(teks, 'Ringkasan')).slice(1).map(([k, v]) => [k.toLowerCase(), v]));
  const bab = barisTabel(bagian(teks, 'Kartu bab'))
    .slice(1)
    .map(([nomor, judul, keterangan]) => ({ nomor: Number(nomor), judul: judul ?? '', keterangan: keterangan ?? '' }));
  return {
    judulSampul: nilai(ring.get('judul sampul')) ?? '',
    latarSampul: nilai(ring.get('latar sampul')) ?? '',
    kataKunciSampul: nilai(ring.get('kata kunci sampul')),
    keteranganJudul: nilai(ring.get('keterangan judul')) ?? nilai(ring.get('latar sampul')) ?? '',
    bab,
  };
}

/** Posisi tiap bagian dan apakah label lapisan ditampilkan (hanya bila lapisan beda dari bagian sebelumnya). */
export function rencanaBagian(bagianList) {
  const n = bagianList.length;
  return bagianList.map((b, i) => ({
    slug: b.slug,
    posisi: i === 0 ? 'awal' : i === n - 1 ? 'akhir' : 'tengah',
    label: i === 0 || b.lapisan.length !== bagianList[i - 1].lapisan.length || b.lapisan.some((l, k) => l !== bagianList[i - 1].lapisan[k]),
  }));
}

/**
 * Kartu judul bagian ke-`i` (0..): bagian pertama membawa judul seri sesudah hook, bagian berikutnya judul babnya di depan.
 * Tanpa tulisan "Bagian x dari y".
 */
export function kartuJudul(urai, i) {
  if (i === 0) return { tempat: 'sesudahHook', penanda: 'Seri lengkap', judul: urai.judulSampul, keterangan: urai.keteranganJudul };
  return { tempat: 'depan', penanda: '', judul: urai.bab[i].judul, keterangan: urai.bab[i].keterangan };
}

/** Sebutan bagian di laporan (`i` dari `n`) atau penanda sampul. `satuan` = kanal.json `video.satuanGabungan` ("Bagian"). */
export function teksPenanda(satuan, jenis, i, n) {
  satuan ||= 'Bagian';
  return jenis === 'sampul' ? 'Seri lengkap' : `${satuan} ${i} dari ${n}`;
}

/** Daftar masalah gabungan; kosong = lolos. `bagian`: {slug, ada, akun}; akun kosong = `bawaan` (id kanal bawaan). */
export function periksaGabungan(meta, bagianList, urai, bawaan) {
  const masalah = [];
  if (bagianList.length < 2) masalah.push('Gabungan butuh minimal 2 bagian.');
  for (const b of bagianList) if (!b.ada) masalah.push(`Proyek bagian tidak ada: ${b.slug}`);
  const akunGab = meta.akun ?? bawaan;
  const akun = new Set(bagianList.map((b) => b.akun ?? bawaan));
  if (akun.size > 1 || (bagianList.length && !akun.has(akunGab))) {
    masalah.push(`Semua bagian harus satu akun yang sama dengan gabungan (${akunGab}).`);
  }
  if (!urai.judulSampul) masalah.push('GABUNGAN.md: baris "Judul sampul" kosong (dipakai sampul dan kartu judul seri).');
  const bab = urai.bab;
  if (bab.length !== bagianList.length || bab.some((b, k) => b.nomor !== k + 1)) {
    masalah.push(`Kartu bab harus ${bagianList.length} baris bernomor 1..${bagianList.length}.`);
  }
  return masalah;
}

/**
 * Panjang klip (detik) yang dibutuhkan adegan pertama di mode gabungan: jeda + narasi + jeda, ditambah kartu judul (bawaan 2 dtk),
 * crossfade 0,5 dtk, dan cadangan kecil, agar klip terus bergerak di bawah kartu (frame terakhir tidak ditahan).
 */
export function detikKlipJudul(narasi, { jedaAwal = 0.3, jedaAkhir = 0.6, jedaHening = 1.5 } = {}, hening = false, kartu = 2) {
  return jedaAwal + narasi + jedaAkhir + (hening ? jedaHening : 0) + kartu + 0.5 + 0.1;
}

/** Segmen simpanan masih mutakhir bila ada dan tidak lebih tua dari semua sumbernya. */
export function segmenMutakhir(mtimeSegmen, mtimeSumber) {
  return mtimeSegmen != null && mtimeSumber.every((m) => m <= mtimeSegmen);
}

/** Perlu normalisasi ulang bila loudness meleset dari -16 LUFS lebih dari 1 atau true peak di atas -1,5 dB. */
export function perluNormalUlang({ input_i, input_tp }) {
  const i = Number(input_i);
  const tp = Number(input_tp);
  return !Number.isFinite(i) || !Number.isFinite(tp) || Math.abs(i + 16) > 1 || tp > -1.5;
}

/** Versi berikutnya (`v1`, `v2`, ...) dari nama berkas berpola `<slug>-...-v<N>.` atau `-v<N>-`. */
export function versiBerikut(namaBerkas, slug) {
  const maks = namaBerkas
    .filter((n) => n.startsWith(`${slug}-`))
    .map((n) => Number(n.match(/-v(\d+)[.-]/)?.[1] ?? 0))
    .reduce((a, b) => Math.max(a, b), 0);
  return `v${maks + 1}`;
}

/** Lapisan di sampul gabungan: gabungan unik semua bagian (urutan kemunculan), maks. 2; Rekaan tidak pernah terbuang dan ditaruh pertama (urutan KONSEP.md). */
export function lapisanSampul(daftar) {
  const u = [...new Set(daftar.flat())];
  return u.includes('Rekaan') ? ['Rekaan', ...u.filter((l) => l !== 'Rekaan').slice(0, 1)] : u.slice(0, 2);
}
