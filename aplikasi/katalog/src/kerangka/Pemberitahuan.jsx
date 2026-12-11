// Toast bertumpuk dan banner (koneksi putus, kanal tidak valid) — §2.4, FR-KRG-005, FR-KRG-008, FR-KNL-001.
import React, { useEffect, useRef } from 'react';
import { useToast, tutupToast, useKoneksi, sambungUlang } from '../data.jsx';
import { Tautan } from '../rute.jsx';
import { useKanal } from '../kanal.jsx';

function SatuToast({ t }) {
  const timer = useRef(null);
  const mulai = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tutupToast(t.id), 4000);
  };
  useEffect(() => {
    mulai();
    return () => clearTimeout(timer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`toast${t.galat ? ' galat' : ''}`} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={mulai}>
      <div className="isi-toast">
        <p>{t.pesan}</p>
        {t.berkas?.length > 0 && <p className="berkas-toast">{t.berkas.join(', ')}</p>}
        {t.catatan && <p className="berkas-toast">{t.catatan}</p>}
        {t.tautan && !t.tautan.log && (
          <Tautan href={t.tautan.href} className="kecil" onClick={() => tutupToast(t.id)}>
            {t.tautan.label}
          </Tautan>
        )}
      </div>
      <button type="button" className="tutup" aria-label="Tutup" onClick={() => tutupToast(t.id)}>
        ×
      </button>
    </div>
  );
}

export function TumpukanToast() {
  const daftar = useToast();
  return (
    <div className="tumpukan-toast" aria-live="polite">
      {daftar.map((t) => (
        <SatuToast key={t.id} t={t} />
      ))}
    </div>
  );
}

export function Banner() {
  const putus = useKoneksi();
  const { galat, galatMuat } = useKanal();
  return (
    <>
      {putus && (
        <div className="banner" role="alert">
          <span>Koneksi ke katalog terputus. Pastikan npm run katalog masih berjalan.</span>
          <button type="button" onClick={sambungUlang}>
            Coba Lagi
          </button>
        </div>
      )}
      {galatMuat && (
        <div className="banner" role="alert">
          <span>Registri kanal gagal dimuat: {galatMuat}</span>
          <button type="button" onClick={() => location.reload()}>
            Coba Lagi
          </button>
        </div>
      )}
      {galat.map((g) => (
        <div key={g.berkas} className="banner" role="alert">
          <span>{g.pesan}</span>
        </div>
      ))}
    </>
  );
}
