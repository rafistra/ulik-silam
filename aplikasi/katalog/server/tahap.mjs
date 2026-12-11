// Gerbang perpindahan tahap (PRD §1.10). `nilaiGerbang` murni supaya mudah diuji; `pindahTahap` membaca data dan menulis.
import path from 'node:path';
import * as data from './data.mjs';

export const TAHAP_SLOT = ['Aset', 'Rakit & render'];
const URL_OK = /^https:\/\/\S+$/;

/** Proyek yang memakai slot kerja (semua kanal, tanpa format Gabungan). */
export const diSlot = (p) => TAHAP_SLOT.includes(p.tahap) && p.format !== 'Gabungan';

/**
 * Nilai gerbang. Masukan: proyek {slug, judul, tahap, format}, tahap tujuan, daftar semua proyek,
 * jumlah masalah kontrak, jumlah berkas wajib kurang, ada render final, ada metrik.
 * Hasil: { tolak: {kode, pesan, tautan?} } | { konfirmasi: {kode, pesan, label} } | {} (lolos).
 */
export function nilaiGerbang({ proyek, ke, semua, masalah = 0, asetKurang = 0, renderFinal = false, metrik = false, tautanTerisi = false, tahap = data.TAHAP }) {
  const i = tahap.indexOf(proyek.tahap);
  const j = tahap.indexOf(ke);
  if (j < 0) return { tolak: { kode: 'tahap-tidak-sah', pesan: `Tahap "${ke}" tidak dikenal.` } };
  if (i === j) return { tolak: { kode: 'sama', pesan: `Proyek sudah di tahap ${ke}.` } };
  const gabungan = proyek.format === 'Gabungan';
  if (j < i) {
    const lepas = !gabungan && TAHAP_SLOT.includes(proyek.tahap) && !TAHAP_SLOT.includes(ke);
    return { konfirmasi: { kode: 'mundur', pesan: lepas ? `Pindahkan ke ${ke}? Slot kerja proyek ini dilepas.` : `Pindahkan ke ${ke}? Proyek mundur dari ${proyek.tahap}.`, label: `Pindahkan ke ${ke}` } };
  }
  const iAset = tahap.indexOf('Aset');
  // Masuk produksi: slot kerja dan masalah kontrak selalu menolak.
  if (!gabungan && TAHAP_SLOT.includes(ke) && !TAHAP_SLOT.includes(proyek.tahap)) {
    const lain = semua.filter((p) => p.slug !== proyek.slug && diSlot(p));
    if (lain.length >= 2) return { tolak: { kode: 'slot-penuh', pesan: `Slot kerja penuh: ${lain.slice(0, 2).map((p) => p.judul).join(' dan ')}. Kembalikan salah satunya dulu.` } };
  }
  if (i < iAset && j >= iAset && masalah > 0)
    return { tolak: { kode: 'masalah-kontrak', pesan: `KONSEP.md punya ${masalah} masalah kontrak. Perbaiki dulu sebelum produksi.`, tautan: `/proyek/${proyek.slug}#kontrak` } };
  if (j >= tahap.indexOf('Rakit & render') && i < tahap.indexOf('Rakit & render') && asetKurang > 0 && !gabungan)
    return { konfirmasi: { kode: 'aset-kurang', pesan: `${asetKurang} berkas wajib belum ada. Render final tetap ditolak selama berkas kurang.`, label: `Pindahkan ke ${ke}` } };
  if (ke === 'Tayang' && (!renderFinal || !tautanTerisi))
    return { konfirmasi: { kode: 'tayang-belum-siap', pesan: !renderFinal ? 'Belum ada render final.' : 'Tautan TikTok atau Shorts belum diisi.', label: 'Pindahkan ke Tayang' } };
  if (ke === 'Evaluasi' && !metrik) return { konfirmasi: { kode: 'tanpa-metrik', pesan: 'Metrik belum diimpor.', label: 'Pindah tanpa metrik' } };
  return {};
}

/** Periksa tautan tayang: minimal satu, setiap yang diisi diawali https://. */
export function periksaTautan(t = {}) {
  const isi = Object.entries(t).filter(([, v]) => v);
  if (!isi.length) return 'Isi minimal satu tautan.';
  if (isi.some(([, v]) => !URL_OK.test(v))) return 'Tautan harus diawali https://';
  return null;
}

/** Fakta proyek untuk gerbang dari berkas. */
export function faktaProyek(slug) {
  const d = data.detailProyek(slug);
  if (!d) return null;
  const m = d.meta;
  const masalah = d.konsep?.validasi?.masalah?.length ?? d.carousel?.validasi?.masalah?.length ?? 0;
  let asetKurang = 0;
  let renderFinal = false;
  if (d.jenis === 'video' && d.konsep) {
    const k = d.aset.kelengkapan;
    asetKurang = k.ilustrasi.total - k.ilustrasi.ada + k.narasi.total - k.narasi.ada;
    renderFinal = d.aset.render.some((r) => r.jenis === 'video' && !r.mentah && !r.draf);
  } else if (d.jenis === 'carousel') {
    asetKurang = d.aset.kelengkapan.ilustrasi.total - d.aset.kelengkapan.ilustrasi.ada;
    renderFinal = d.aset.kelengkapan.tiktok.ada > 0 && d.aset.kelengkapan.tiktok.ada === d.aset.kelengkapan.tiktok.total;
  } else renderFinal = !!m.render;
  const tautanTerisi = !!(m.tautan && Object.values(m.tautan).some((u) => typeof u === 'string' && /^https?:/.test(u)));
  return { d, proyek: { slug, judul: m.judul || slug, tahap: m.tahap || 'Bank ide', format: m.format || '' }, masalah, asetKurang, renderFinal, metrik: !!(m.metrik_tiktok || m.metrik_shorts), tautanTerisi };
}

/**
 * Pindahkan tahap. `konfirmasi: true` melewati gerbang yang boleh dikonfirmasi.
 * `tautan` dan `tanggalTayang` ikut ditulis saat ke Tayang. Hasil: { ok, berkas, status } atau { tolak } / { konfirmasi }.
 */
export function pindahTahap(slug, { ke, konfirmasi = false, tautan = null, tanggalTayang = null, versi = null } = {}) {
  const f = faktaProyek(slug);
  if (!f) throw Object.assign(new Error('Proyek tidak ditemukan'), { status: 404 });
  if (tautan) {
    const g = periksaTautan(tautan);
    if (g) return { tolak: { kode: 'tautan', pesan: g } };
  }
  const isiTautan = tautan ? { ...(f.d.meta.tautan || {}), ...tautan } : null;
  const n = nilaiGerbang({ ...f, ke, semua: data.daftarProyek(), tautanTerisi: f.tautanTerisi || !!(tautan && Object.values(tautan).some(Boolean)) });
  if (n.tolak) return n;
  if (n.konfirmasi && !konfirmasi) return n;
  const isi = { tahap: ke };
  if (isiTautan) isi.tautan = isiTautan;
  if (ke === 'Tayang' && (tanggalTayang || !f.d.meta.tanggal_tayang)) isi.tanggal_tayang = tanggalTayang || new Date().toISOString().slice(0, 10);
  data.tulisKunciBerkas(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml'), isi, { versi });
  return { ok: true, berkas: [`proyek/${slug}/proyek.yaml`], status: data.perbaruiStatus() };
}

/**
 * Tulis urutan antrean sebagai prioritas. `urutan`: slug sesuai urutan baru (yang tampil).
 * `semua`: true → 1..n ke semua; false → nilai prioritas lama proyek yang tampil dipertukarkan (prioritas global).
 */
export function aturAntrean(urutan, { semua = true } = {}) {
  const proyek = data.daftarProyek();
  const antre = proyek.filter((p) => p.tahap === 'Naskah terverifikasi');
  const ada = new Set(antre.map((p) => p.slug));
  if (!Array.isArray(urutan) || urutan.some((s) => !ada.has(s)) || new Set(urutan).size !== urutan.length) throw Object.assign(new Error('Urutan antrean tidak sah.'), { status: 400 });
  let nilai;
  if (semua) nilai = urutan.map((_, i) => i + 1);
  else {
    // Pakai slot prioritas yang sama dengan proyek yang tampil, diurutkan naik; proyek tanpa prioritas mendapat angka setelah maksimum.
    const lama = urutan.map((s) => antre.find((p) => p.slug === s).prioritas).filter((v) => v != null).sort((a, b) => a - b);
    let maks = Math.max(0, ...antre.map((p) => p.prioritas || 0));
    nilai = urutan.map((_, i) => (i < lama.length ? lama[i] : ++maks));
  }
  const berkas = [];
  urutan.forEach((s, i) => {
    const p = antre.find((x) => x.slug === s);
    if (p.prioritas === nilai[i]) return;
    data.tulisKunci(s, 'prioritas', nilai[i]);
    berkas.push(`proyek/${s}/proyek.yaml`);
  });
  return { ok: true, berkas, jumlah: berkas.length, status: berkas.length ? data.perbaruiStatus() : null };
}
