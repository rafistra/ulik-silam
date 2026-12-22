import { marked } from 'marked';

/** Markdown dari berkas proyek ke HTML. Tabel dibungkus wadah gulir supaya halaman tidak melebar di ponsel. */
export const markdownKeHtml = (teks) =>
  turunkanJudul(marked.parse(teks)).replace(/<table>/g, '<div class="wadah-tabel"><table>').replace(/<\/table>/g, '</table></div>');

/** Dokumen yang punya judul tingkat 1: semua judulnya turun satu tingkat, karena h1 halaman sudah dipakai nama proyek. */
const turunkanJudul = (html) =>
  /<h1/.test(html) ? html.replace(/<(\/?)h([1-5])(?=[\s>])/g, (_, tutup, n) => (tutup ? `</h${+n + 1}` : `<h${+n + 1} class="md-h${n}"`)) : html;

/** Arahan suara dibaca pengurai sebagai satu baris; butir "- Babak n" dikembalikan menjadi daftar. */
export const arahanKeHtml = (teks) => markdownKeHtml(teks.replace(/\s+-\s+(?=(\*\*)?Babak \d)/g, '\n- '));
