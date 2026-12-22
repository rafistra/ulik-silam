// Konteks kanal: registri dari /api/kanal, kanal aktif, mode tampilan, dan tema halaman (FR-KNL-002, FR-KNL-003, FR-PGT-001).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useData, kirim, toast, toastGalat } from './data.jsx';
import { useLokasi, ubahKueri } from './rute.jsx';

const Konteks = createContext(null);
const KUNCI_CACHE = 'katalog-tema';
const media = window.matchMedia('(prefers-color-scheme: light)');

function useSistemTerang() {
  const [terang, setTerang] = useState(media.matches);
  useEffect(() => {
    const f = () => setTerang(media.matches);
    media.addEventListener('change', f);
    return () => media.removeEventListener('change', f);
  }, []);
  return terang;
}

export function PenyediaKanal({ children }) {
  const reg = useData('/api/kanal', { jenis: ['kanal'] });
  const pgt = useData('/api/pengaturan');
  const { kueri } = useLokasi();
  const [aktifLokal, setAktifLokal] = useState(null);
  const [timpaTema, setTimpaTema] = useState(null);
  const [modeLokal, setModeLokal] = useState(null);
  const sistemTerang = useSistemTerang();

  const daftar = reg.data?.kanal || [];
  const pengaturan = pgt.data || null;
  const bawaan = daftar.find((k) => k.id === pengaturan?.kanalBawaan) || daftar.find((k) => k.bawaan) || daftar[0] || null;
  const cari = useCallback((id) => daftar.find((k) => k.id === id) || null, [daftar]);

  // Kanal aktif: ?kanal= di alamat, lalu pilihan tersimpan, lalu kanal bawaan.
  const dariAlamat = kueri.get('kanal');
  const sah = (id) => id === 'semua' || !!cari(id);
  let aktif = aktifLokal;
  if (dariAlamat && daftar.length && sah(dariAlamat)) aktif = dariAlamat;
  if (!aktif && pengaturan && daftar.length) aktif = sah(pengaturan.kanalTerakhir) ? pengaturan.kanalTerakhir : bawaan?.id || 'semua';

  useEffect(() => {
    if (!dariAlamat || !daftar.length) return;
    if (!sah(dariAlamat)) {
      toast(`Kanal ${dariAlamat} tidak terdaftar`, { galat: true });
      ubahKueri({ kanal: 'semua' });
    } else if (dariAlamat !== aktifLokal) setAktifLokal(dariAlamat);
  }, [dariAlamat, daftar.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const pilihAktif = useCallback(
    async (id) => {
      setAktifLokal(id);
      ubahKueri({ kanal: id });
      try {
        await kirim('/api/pengaturan', { kanalTerakhir: id });
      } catch (e) {
        toastGalat(e);
      }
    },
    [],
  );

  const mode = modeLokal || pengaturan?.mode || 'gelap';
  const modeTerurai = mode === 'sistem' ? (sistemTerang ? 'terang' : 'gelap') : mode;
  const setMode = useCallback(async (m) => {
    setModeLokal(m);
    try {
      await kirim('/api/pengaturan', { mode: m });
      toast('Pengaturan disimpan', { berkas: ['pengaturan.local.json'] });
    } catch (e) {
      toastGalat(e);
    }
  }, []);

  const ubahPengaturan = useCallback(
    async (isi) => {
      try {
        await kirim('/api/pengaturan', isi);
        toast('Pengaturan disimpan', { berkas: ['pengaturan.local.json'] });
        pgt.muatUlang();
      } catch (e) {
        toastGalat(e);
      }
    },
    [pgt],
  );

  // Kanal tema: kanal objek halaman (detail) bila ada, lalu kanal aktif, lalu bawaan.
  const kanalTema = cari(timpaTema) || (aktif && aktif !== 'semua' ? cari(aktif) : null) || bawaan;
  useEffect(() => {
    if (!kanalTema) return;
    const akar = document.documentElement;
    akar.dataset.kanal = kanalTema.id;
    akar.dataset.mode = modeTerurai;
    const ikon = document.querySelector('link[rel="icon"]');
    const logo = kanalTema.logo?.[modeTerurai] || kanalTema.logo?.gelap;
    if (ikon && logo) ikon.href = logo;
    try {
      localStorage.setItem(KUNCI_CACHE, JSON.stringify({ kanal: kanalTema.id, mode: modeTerurai }));
    } catch {
      // abaikan
    }
  }, [kanalTema, modeTerurai]);

  const nilai = useMemo(
    () => ({
      siap: !!(reg.data && pgt.data),
      galatMuat: reg.galat || pgt.galat,
      daftar,
      galat: reg.data?.galat || [],
      bawaan,
      aktif: aktif || 'semua',
      kanalAktif: aktif && aktif !== 'semua' ? cari(aktif) : null,
      pilihAktif,
      cari,
      kanalTema,
      setTimpaTema,
      mode,
      modeTerurai,
      setMode,
      pengaturan,
      ubahPengaturan,
    }),
    [reg.data, pgt.data, reg.galat, pgt.galat, daftar, bawaan, aktif, cari, pilihAktif, kanalTema, mode, modeTerurai, setMode, pengaturan, ubahPengaturan],
  );
  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export const useKanal = () => useContext(Konteks);

/** Halaman detail memakai tema kanal objeknya selama terpasang (FR-KNL-003). */
export function useTemaObjek(id) {
  const { setTimpaTema } = useKanal();
  useEffect(() => {
    setTimpaTema(id || null);
    return () => setTimpaTema(null);
  }, [id, setTimpaTema]);
}

/** Proyek cocok dengan kanal aktif ('semua' = semua). */
export const cocokKanal = (p, aktif) => aktif === 'semua' || p.kanal === aktif;

/** Lencana kanal di kartu dan daftar. Kosong bila kanalnya sama dengan pilihan di kepala, karena tidak menambah informasi. */
export function LencanaKanal({ id }) {
  const { aktif, cari } = useKanal();
  if (id === aktif) return null;
  return <span className="lencana-kanal">{cari(id)?.nama || id}</span>;
}

/** Tanda kanal (logo) sesuai mode. */
export function TandaKanal({ kanal, ukuran = 32 }) {
  const { modeTerurai } = useKanal();
  if (!kanal) return null;
  const src = kanal.logo?.[modeTerurai] || kanal.logo?.gelap;
  return src ? <img src={src} width={ukuran} height={ukuran} alt="" className="tanda-kanal" /> : null;
}

/** Nilai taksonomi kanal dari label atau id. */
export function cariNilaiTaksonomi(kanal, label) {
  const l = String(label || '').toLowerCase();
  return kanal?.taksonomi?.nilai?.find((v) => v.id === l || v.label.toLowerCase() === l) || null;
}

/** Satu label taksonomi (lapisan atau jenis cerita) dengan ikon dan warna --color-layer-{id}. */
export function LabelTaksonomi({ kanal, label, besar = false }) {
  const v = cariNilaiTaksonomi(kanal, label);
  return (
    <span className={`label-taksonomi${besar ? ' besar' : ''}`} style={{ color: v ? `var(--color-layer-${v.id})` : 'var(--color-text-muted)' }} title={v?.keterangan}>
      {v?.ikon && <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: v.ikon }} />}
      {v?.label || label}
    </span>
  );
}

/** Semua label taksonomi sebuah proyek. Kanal dengan aturan labelTaksonomi "wajib" selalu menampilkannya. */
export function DaftarTaksonomi({ kanal, nilai }) {
  const daftar = (Array.isArray(nilai) ? nilai : nilai ? [nilai] : []).filter(Boolean);
  if (!daftar.length) return null;
  return (
    <span className="baris-label">
      {daftar.map((l) => (
        <LabelTaksonomi key={l} kanal={kanal} label={l} />
      ))}
    </span>
  );
}
