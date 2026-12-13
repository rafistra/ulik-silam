// Lapisan data browser: fetch JSON, kabar perubahan berkas lewat SSE, toast, dan status koneksi.
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

// ---------- peristiwa (SSE) ----------
const pendengar = { ubah: new Set(), render: new Set(), alat: new Set(), 'rapikan-claude': new Set(), tugas: new Set(), agen: new Set(), ide: new Set() };
const koneksi = { putus: false, gagal: 0 };
const pendengarKoneksi = new Set();
let sumber = null;

function setKoneksi(isi) {
  Object.assign(koneksi, isi);
  pendengarKoneksi.forEach((f) => f());
}

/** Sambungkan ke /api/peristiwa; EventSource menyambung ulang sendiri tiap 2 detik (retry dari server). */
export function pantau() {
  if (sumber) return;
  sumber = new EventSource('/api/peristiwa');
  sumber.onopen = () => {
    if (koneksi.putus) pendengar.ubah.forEach((f) => f({ jenis: 'semua' }));
    setKoneksi({ putus: false, gagal: 0 });
  };
  sumber.onerror = () => {
    const gagal = koneksi.gagal + 1;
    setKoneksi({ gagal, putus: gagal >= 3 });
    if (sumber.readyState === EventSource.CLOSED) {
      sumber = null;
      setTimeout(pantau, 2000);
    }
  };
  for (const jenis of Object.keys(pendengar))
    sumber.addEventListener(jenis, (e) => {
      const d = JSON.parse(e.data);
      pendengar[jenis].forEach((f) => f(d));
      if (jenis === 'render' && d.status !== 'jalan') pendengar.ubah.forEach((f) => f({ jenis: 'proyek', slug: d.slug }));
    });
}

export function sambungUlang() {
  sumber?.close();
  sumber = null;
  setKoneksi({ gagal: 0, putus: false });
  pantau();
}

/** Dengarkan satu jenis peristiwa server; kembalikan fungsi untuk berhenti. */
export function dengar(jenis, f) {
  pantau();
  pendengar[jenis].add(f);
  return () => pendengar[jenis].delete(f);
}
export const dengarAlat = (f) => dengar('alat', f);
export const dengarRapikanClaude = (f) => dengar('rapikan-claude', f);

export function useKoneksi() {
  return useSyncExternalStore(
    (f) => {
      pendengarKoneksi.add(f);
      return () => pendengarKoneksi.delete(f);
    },
    () => koneksi.putus,
  );
}

/**
 * Ambil JSON dan muat ulang saat berkas berubah. `jenis` membatasi peristiwa yang memicu muat ulang
 * (misalnya ['proyek', 'seri']); tanpa `jenis` semua perubahan memicu. Data lama tetap tampil saat galat (§2.4).
 */
export function useData(url, { jenis = null } = {}) {
  const [state, setState] = useState({ data: null, galat: null, muat: true });
  const urlRef = useRef(url);
  urlRef.current = url;
  const muat = useCallback(async () => {
    if (!urlRef.current) return setState({ data: null, galat: null, muat: false });
    const u = urlRef.current;
    try {
      const r = await fetch(u);
      const d = await r.json();
      if (!r.ok) throw new Error(d.galat || r.statusText);
      if (urlRef.current === u) setState({ data: d, galat: null, muat: false });
    } catch (e) {
      if (urlRef.current === u) setState((s) => ({ ...s, galat: e.message, muat: false }));
    }
  }, []);
  useEffect(() => {
    setState({ data: null, galat: null, muat: true });
    muat();
  }, [url, muat]);
  const kunciJenis = jenis ? jenis.join(',') : '';
  useEffect(
    () =>
      dengar('ubah', (p) => {
        if (!kunciJenis || p.jenis === 'semua' || kunciJenis.split(',').includes(p.jenis)) muat();
      }),
    [muat, kunciJenis],
  );
  return { ...state, muatUlang: muat };
}

/** Kirim JSON; galat membawa status dan tanda konflik. */
export async function kirim(url, isi, metode = 'PATCH') {
  const r = await fetch(url, { method: metode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi ?? {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.galat || r.statusText), { status: r.status, konflik: !!d.konflik, data: d });
  return d;
}

/** Status render per proyek, diperbarui lewat kabar dari server. */
export function useRender(slug) {
  const [t, setT] = useState(null);
  useEffect(() => {
    fetch('/api/render')
      .then((r) => r.json())
      .then((d) => setT(d.find((x) => x.slug === slug) || null));
    return dengar('render', (d) => d.slug === slug && setT({ ...d }));
  }, [slug]);
  return t;
}

// ---------- toast ----------
const daftarToast = [];
const pendengarToast = new Set();
let noToast = 0;
const kabariToast = () => pendengarToast.forEach((f) => f([...daftarToast]));

/**
 * Tampilkan toast (§2.4, FR-KRG-008). `opsi.berkas`: daftar berkas yang ditulis; `opsi.galat`: bingkai bahaya;
 * `opsi.tautan`: { href, label }. Maks. 3 bertumpuk; yang paling lama hilang lebih dulu.
 */
export function toast(pesan, opsi = {}) {
  const t = { id: ++noToast, pesan, ...opsi };
  daftarToast.push(t);
  while (daftarToast.length > 3) daftarToast.shift();
  kabariToast();
  return t.id;
}
export function tutupToast(id) {
  const i = daftarToast.findIndex((t) => t.id === id);
  if (i >= 0) daftarToast.splice(i, 1);
  kabariToast();
}
export function useToast() {
  const [d, setD] = useState([...daftarToast]);
  useEffect(() => {
    pendengarToast.add(setD);
    return () => pendengarToast.delete(setD);
  }, []);
  return d;
}

/** Toast standar setelah penulisan: pesan aksi, daftar berkas yang ditulis, plus status STATUS.md. */
export function toastTulis(aksi, hasil = {}) {
  const berkas = [...(hasil.berkas || [])];
  const baris = [];
  if (hasil.status) {
    if (hasil.status.ok) berkas.push('STATUS.md');
    else baris.push(`STATUS.md tidak diperbarui: ${hasil.status.pesan}`);
  }
  toast(aksi, { berkas, catatan: baris.join(' ') || null });
  segarkanGit();
}

/** Toast galat standar; konflik penulisan memakai pesan NFR-003. */
export function toastGalat(e) {
  toast(e.konflik ? 'Berkas berubah di luar katalog. Muat ulang lalu coba lagi.' : `Gagal: ${e.message}`, { galat: true });
}

// ---------- git ----------
const pendengarGit = new Set();
let tundaGit = null;
/** Minta indikator git memuat ulang (paling sering sekali per 2 detik). */
export function segarkanGit() {
  if (tundaGit) return;
  tundaGit = setTimeout(() => {
    tundaGit = null;
    pendengarGit.forEach((f) => f());
  }, 500);
}
export function dengarGit(f) {
  pendengarGit.add(f);
  return () => pendengarGit.delete(f);
}
