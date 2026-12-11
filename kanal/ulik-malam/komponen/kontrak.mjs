// Titik sambung pemeriksaKontrak (PRD FR-KNL-005) kanal ini: aturan kontrak tambahan untuk paket/urai-konsep.
// Menerima hasil uraiKonsep dan mengembalikan { masalah, peringatan } tambahan.

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function periksaKontrak(hasil) {
  const peringatan = [];
  const { jenisCerita, caption = [], ringkasan = {} } = hasil;
  if (!jenisCerita) return { peringatan };
  // Kejujuran di luar cerita: baris pertama caption menyatakan jenis; "kisah nyata" hanya untuk Kisah Nyata.
  const reJenis = new RegExp(`^${escRe(jenisCerita)}\\b`, 'i');
  for (const c of caption) {
    const pertama = (c.caption.split('\n').find((x) => x.trim()) || '').trim();
    if (!reJenis.test(pertama)) peringatan.push(`Platform ${c.platform}: baris pertama caption tidak menyatakan jenis cerita (${jenisCerita}).`);
  }
  if (jenisCerita !== 'Kisah Nyata') {
    const tempat = [['Judul ringkasan', ringkasan.Judul || ''], ...caption.flatMap((c) => [[`judul ${c.platform}`, c.judul || ''], [`caption ${c.platform}`, c.caption]])];
    for (const [nama, isi] of tempat) if (/kisah\s+nyata/i.test(isi)) peringatan.push(`"kisah nyata" muncul di ${nama}, padahal jenis cerita ${jenisCerita}.`);
  }
  return { peringatan };
}
