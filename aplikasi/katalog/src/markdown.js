import { marked } from 'marked';

/** Markdown dari berkas proyek ke HTML. Tabel dibungkus wadah gulir supaya halaman tidak melebar di ponsel. */
export const markdownKeHtml = (teks) =>
  marked.parse(teks).replace(/<table>/g, '<div class="wadah-tabel"><table>').replace(/<\/table>/g, '</table></div>');
