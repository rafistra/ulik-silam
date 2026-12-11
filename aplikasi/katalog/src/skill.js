// Pemilihan skill kanal untuk sebuah proyek. Tanpa React agar dipakai juga oleh server (panel Agen).

/** Skill genre (atau carousel) yang paling cocok untuk proyek d ({ jenis, meta, konsep }). */
export function skillProyek(kanal, d) {
  if (!kanal?.skill) return null;
  if (d.jenis === 'carousel' && kanal.skill.carousel) return kanal.skill.carousel;
  const genre = kanal.skill.genre || [];
  if (genre.length <= 1) return genre[0] || null;
  const fmt = (d.meta?.format || '').toLowerCase();
  const tax = (d.meta?.[kanal.taksonomi?.kunci] || d.meta?.lapisan || d.konsep?.lapisan || []).map((x) => String(x).toLowerCase());
  const skor = (s) => (fmt && s.includes(fmt) ? 2 : 0) + (tax.some((t) => s.includes(t)) ? 1 : 0) + (tax[0] && s.includes(tax[0]) ? 1 : 0);
  return [...genre].sort((a, b) => skor(b) - skor(a))[0];
}
