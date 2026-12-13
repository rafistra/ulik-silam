// Alat repo yang terikat satu proyek (FR-PRO-003), dijalankan dari bagian Aset dengan slug terisi.
import React, { useState } from 'react';
import { useAlat, KartuAlat } from './Alat.jsx';
import { Pisah } from '../ui.jsx';

const ALAT_PROYEK = [
  ['potong', 'Potong narasi'],
  ['dialog', 'Susun dialog'],
  ['peta-dasar', 'Data peta dasar'],
  ['peta-warna', 'Data peta warna'],
  ['panen', 'Panen ke pustaka'],
  ['cek-aset', 'Cek aset'],
];

export default function AlatProyek({ data }) {
  const { data: alat, tugas, catat } = useAlat();
  const [buka, setBuka] = useState(null);
  const adaPeta = (data.konsep?.adegan || []).some((a) => a.peta);
  const adaDialog = (data.konsep?.adegan || []).some((a) => a.dialog?.length);
  const tampil = ALAT_PROYEK.filter(([id]) => (!id.startsWith('peta-') || adaPeta) && (id !== 'dialog' || adaDialog) && alat?.daftar.some((a) => a.id === id));
  const a = buka && alat?.daftar.find((x) => x.id === buka);
  return (
    <section className="blok" aria-label="Alat proyek">
      <h2 className="label">Alat proyek</h2>
      <div className="baris-chip">
        {tampil.map(([id, nama]) => (
          <button key={id} type="button" className={buka === id ? 'utama' : ''} aria-expanded={buka === id} onClick={() => setBuka(buka === id ? null : id)}>
            {nama}
            {tugas[id]?.status === 'jalan' ? <><Pisah />berjalan</> : ''}
          </button>
        ))}
      </div>
      {a && <KartuAlat key={a.id} alat={a} tugas={tugas[a.id]} catat={catat} slugs={[]} awal={{}} slugTetap={data.slug} />}
    </section>
  );
}
