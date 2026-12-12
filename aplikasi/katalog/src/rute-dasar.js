// Pencocokan route path dan pengalihan alamat hash lama (FR-KRG-006). Tanpa React agar bisa diuji node --test.

export const BAGIAN_VIDEO = ['ringkasan', 'naskah', 'lembar', 'verifikasi', 'audio', 'aset', 'render', 'penutup', 'caption', 'metrik'];
export const BAGIAN_CAROUSEL = ['ringkasan', 'slide', 'prompt', 'verifikasi', 'aset', 'render', 'penutup', 'caption', 'metrik'];
const SLUG = '[a-z0-9-]+';

/** Cocokkan path ke halaman. Kembalikan { halaman, param } atau { halaman: 'tidak-ada' }. */
export function cocokRute(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return { halaman: 'beranda', param: {} };
  if (p === '/proyek') return { halaman: 'proyek', param: {} };
  if (p === '/proyek/baru') return { halaman: 'proyek-baru', param: {} };
  if ((m = new RegExp(`^/proyek/(${SLUG})(?:/(${SLUG}))?$`).exec(p))) {
    const bagian = m[2] || null;
    if (bagian === 'agen') return { halaman: 'detail', param: { slug: m[1], bagian: null, agen: true } };
    return { halaman: 'detail', param: { slug: m[1], bagian, agen: false } };
  }
  if (p === '/seri') return { halaman: 'seri', param: {} };
  if (p === '/seri/baru') return { halaman: 'seri-baru', param: {} };
  if ((m = new RegExp(`^/seri/(${SLUG})(/agen)?$`).exec(p)) && m[1] !== 'baru') return { halaman: 'seri-detail', param: { slug: m[1], agen: !!m[2] } };
  if (p === '/pustaka') return { halaman: 'pustaka', param: {} };
  if (p === '/alat') return { halaman: 'alat', param: {} };
  if (p === '/pengaturan') return { halaman: 'pengaturan', param: {} };
  if ((m = new RegExp(`^/kanal/(${SLUG})$`).exec(p))) return { halaman: 'kanal', param: { id: m[1] } };
  return { halaman: 'tidak-ada', param: {} };
}

/** Menu utama yang aktif untuk sebuah halaman. */
export function menuAktif(halaman) {
  if (halaman === 'detail' || halaman.startsWith('proyek')) return 'proyek';
  if (halaman.startsWith('seri')) return 'seri';
  if (halaman === 'kanal') return 'pengaturan';
  return halaman;
}

/**
 * Alamat baru untuk hash katalog lama. Kembalikan null bila tidak ada hash,
 * atau { ke, pesan } dengan pesan toast bila hash tidak dikenali.
 */
export function alihkanHash(hash, kanalAktif = 'semua', kanalBawaan = null) {
  const h = (hash || '').replace(/^#/, '');
  if (!h.startsWith('/')) return null;
  const [jalur, kueri = ''] = h.split('?');
  const b = jalur.split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(kueri);
  const kanalLama = q.get('akun');
  const tambah = (ke) => (kanalLama && kanalLama !== 'semua' ? ke + (ke.includes('?') ? '&' : '?') + `kanal=${encodeURIComponent(kanalLama)}` : ke);
  const [a, x, y] = b;
  if (!a) return { ke: '/' };
  if (a === 'papan' && !x) return { ke: tambah('/proyek?tampilan=papan') };
  if (a === 'katalog' && !x) return { ke: tambah('/proyek?tampilan=kisi') };
  if (a === 'konsep' && x) return { ke: y ? `/proyek/${x}/${y === 'ulikan' ? 'penutup' : y}` : `/proyek/${x}` };
  if (a === 'seri') return { ke: x ? `/seri/${x}` : tambah('/seri') };
  if (a === 'pustaka') return { ke: tambah(x ? `/pustaka?jenis=${encodeURIComponent(x)}` : '/pustaka') };
  if (a === 'alat') return { ke: y ? `/proyek/${y}/aset` : x ? `/alat?alat=${encodeURIComponent(x)}` : '/alat' };
  if (a === 'identitas') {
    const id = kanalLama && kanalLama !== 'semua' ? kanalLama : kanalAktif && kanalAktif !== 'semua' ? kanalAktif : kanalBawaan;
    return { ke: id ? `/kanal/${id}` : '/pengaturan' };
  }
  return { ke: '/', pesan: 'Alamat lama tidak dikenali, dibuka Beranda' };
}
