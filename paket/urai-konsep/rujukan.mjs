// Baris foto rujukan tokoh nyata di bawah blok kode lembar karakter (KONSEP.md dan CAROUSEL.md):
//   Foto rujukan: [<judul gambar>](<url halaman sumber>); <lisensi>; <unsur yang diambil>
//   (Konsep lama memisahkan dengan titik tengah; keduanya diterima.)
//   Foto rujukan: tidak ada (wajah rekaan)

/** Satu baris → { judul, url, lisensi, unsur }, 'tanpa' (tidak ada potret), atau null (bukan baris foto rujukan). */
export function uraiFotoRujukan(baris) {
  const m = String(baris).match(/^\s*(?:[-*]\s+)?Foto rujukan:\s*(.+?)\s*$/i);
  if (!m) return null;
  if (/^tidak ada\b/i.test(m[1])) return 'tanpa';
  const [kepala, ...sisa] = m[1].split(/\s+\u00B7\s+|;\s+/);
  const t = kepala.match(/^\[(.+?)\]\((\S+?)\)$/);
  return {
    judul: (t ? t[1] : kepala).replace(/^"|"$/g, '').trim(),
    url: t ? t[2] : null,
    lisensi: sisa[0]?.trim() || null,
    unsur: sisa.slice(1).join('; ').trim() || null,
  };
}

/** Baris-baris setelah blok kode lembar sampai label (**...) atau judul berikutnya → { rujukan, tanpaPotret }. */
export function kumpulkanFotoRujukan(baris) {
  const rujukan = [];
  let tanpaPotret = false;
  for (const b of baris) {
    if (/^\*\*/.test(b) || /^#+ /.test(b)) break;
    const r = uraiFotoRujukan(b);
    if (r === 'tanpa') tanpaPotret = true;
    else if (r) rujukan.push(r);
  }
  return { rujukan, tanpaPotret };
}
