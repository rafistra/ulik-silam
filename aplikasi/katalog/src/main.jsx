import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './gaya.css';
import { pantau, toast } from './data.jsx';
import { useLokasi, pergi, Tautan } from './rute.jsx';
import { cocokRute, alihkanHash } from './rute-dasar.js';
import { PenyediaKanal, useKanal } from './kanal.jsx';
import Kepala from './kerangka/Kepala.jsx';
import { TumpukanToast, Banner } from './kerangka/Pemberitahuan.jsx';
import Beranda from './halaman/Beranda.jsx';
import Proyek from './halaman/Proyek.jsx';
import Detail from './halaman/Detail.jsx';
import Pustaka from './halaman/Pustaka.jsx';
import Identitas from './halaman/Identitas.jsx';
import Pengaturan from './halaman/Pengaturan.jsx';
import Alat from './halaman/Alat.jsx';
import Seri from './halaman/Seri.jsx';
import BuatProyek from './halaman/Ide.jsx';

const JUDUL = {
  beranda: 'Beranda',
  proyek: 'Proyek',
  detail: 'Proyek',
  seri: 'Seri',
  'seri-baru': 'Buat seri',
  'proyek-baru': 'Ide baru',
  'seri-detail': 'Seri',
  pustaka: 'Pustaka',
  alat: 'Alat',
  pengaturan: 'Pengaturan',
  kanal: 'Identitas kanal',
  'tidak-ada': 'Halaman tidak ditemukan',
};

/** Alamat hash lama (#/papan, #/konsep/...) dan ?akun= lama dialihkan ke route path (FR-KRG-006). */
function useAlihkanLama() {
  const { aktif, bawaan, siap } = useKanal();
  useEffect(() => {
    if (!siap) return;
    const alihkan = () => {
      const a = alihkanHash(location.hash, aktif, bawaan?.id);
      if (a) {
        pergi(a.ke, { ganti: true });
        if (a.pesan) toast(a.pesan);
        return;
      }
      const u = new URL(location.href);
      const akun = u.searchParams.get('akun');
      if (akun) {
        u.searchParams.delete('akun');
        if (akun !== 'semua' || !u.searchParams.has('kanal')) u.searchParams.set('kanal', akun);
        pergi(u.pathname + u.search, { ganti: true, gulir: false });
      }
    };
    alihkan();
    window.addEventListener('hashchange', alihkan);
    return () => window.removeEventListener('hashchange', alihkan);
  }, [siap]); // eslint-disable-line react-hooks/exhaustive-deps
}

function TidakAda() {
  return (
    <div className="kosong-baku">
      <h1 className="h3">Halaman tidak ditemukan</h1>
      <Tautan href="/">Kembali ke Beranda</Tautan>
    </div>
  );
}

function Isi({ rute, kueri }) {
  const { halaman, param } = rute;
  if (halaman === 'beranda') return <Beranda />;
  if (halaman === 'proyek') return <Proyek />;
  if (halaman === 'proyek-baru') return <BuatProyek />;
  if (halaman === 'detail') return <Detail key={param.slug} slug={param.slug} bagian={param.bagian} agen={param.agen} />;
  if (halaman === 'seri') return <Seri />;
  if (halaman === 'seri-baru') return <Seri baru />;
  if (halaman === 'seri-detail') return <Seri slug={param.slug} agen={param.agen} />;
  if (halaman === 'pustaka') return <Pustaka />;
  if (halaman === 'alat') return <Alat fokus={kueri.get('alat') || undefined} />;
  if (halaman === 'kanal') return <Identitas key={param.id} id={param.id} />;
  if (halaman === 'pengaturan') return <Pengaturan />;
  return <TidakAda />;
}

function App() {
  const { path, kueri } = useLokasi();
  const k = useKanal();
  const rute = cocokRute(path);
  useAlihkanLama();
  useEffect(() => {
    if (!k.siap) return;
    const nama = k.aktif === 'semua' ? 'Semua kanal' : k.kanalAktif?.nama || '';
    document.title = `${JUDUL[rute.halaman] || 'Katalog'} · ${nama}`;
  }, [rute.halaman, k.siap, k.aktif, k.kanalAktif]);
  if (!k.siap)
    return (
      <>
        <Banner />
        <main className="isi">
          <div className="kerangka-abu" />
        </main>
      </>
    );
  return (
    <>
      <Banner />
      <Kepala halaman={rute.halaman} />
      <main className="isi">
        <Isi rute={rute} kueri={kueri} />
      </main>
      <TumpukanToast />
    </>
  );
}

pantau();
createRoot(document.getElementById('akar')).render(
  <PenyediaKanal>
    <App />
  </PenyediaKanal>,
);
