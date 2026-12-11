// Router path (History API): lokasi sekarang, navigasi tanpa muat ulang, dan tautan.
import React, { useSyncExternalStore } from 'react';

const pendengar = new Set();
const kabari = () => pendengar.forEach((f) => f());
window.addEventListener('popstate', kabari);

const potret = () => location.pathname + location.search;

/** Lokasi sekarang: { path, kueri (URLSearchParams), href }. */
export function useLokasi() {
  const href = useSyncExternalStore(
    (f) => {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    potret,
  );
  const u = new URL(href, location.origin);
  return { path: u.pathname, kueri: u.searchParams, href };
}

/** Pindah alamat. `ganti`: replaceState; `gulir`: gulir ke atas (bawaan saat path berubah). */
export function pergi(href, { ganti = false, gulir } = {}) {
  const lama = location.pathname;
  const u = new URL(href, location.origin);
  if (u.pathname + u.search + u.hash === potret() + location.hash) return;
  history[ganti ? 'replaceState' : 'pushState'](null, '', u.pathname + u.search + u.hash);
  kabari();
  if (gulir ?? u.pathname !== lama) window.scrollTo(0, 0);
}

/** Ubah sebagian parameter kueri tanpa menambah riwayat. Nilai null/'' menghapus parameter. */
export function ubahKueri(isi, { ganti = true } = {}) {
  const u = new URL(location.href);
  for (const [k, v] of Object.entries(isi)) {
    if (v == null || v === '') u.searchParams.delete(k);
    else u.searchParams.set(k, v);
  }
  pergi(u.pathname + u.search, { ganti, gulir: false });
}

/** Tautan internal: klik biasa ditangani router; Ctrl/Cmd-klik tetap membuka tab baru. */
export function Tautan({ href, children, onClick, ...sisa }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || sisa.target) return;
        e.preventDefault();
        pergi(href);
      }}
      {...sisa}
    >
      {children}
    </a>
  );
}
