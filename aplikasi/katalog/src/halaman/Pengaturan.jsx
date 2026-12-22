// Pengaturan (PRD FR-PGT-001…003): mode tampilan, kanal bawaan dan daftar kanal, lokasi. Disimpan ke pengaturan.local.json.
import React from 'react';
import { useData } from '../data.jsx';
import { useKanal, TandaKanal } from '../kanal.jsx';
import { Tautan } from '../rute.jsx';
import { PilihModel } from './Ide.jsx';
import { TombolSalin, Kerangka } from '../ui.jsx';

const MODE = [
  ['gelap', 'Gelap'],
  ['terang', 'Terang'],
  ['sistem', 'Ikuti sistem'],
];

export default function Pengaturan() {
  const { daftar, galat, bawaan, mode, setMode, ubahPengaturan, kanalTema, pengaturan } = useKanal();
  const { data: proyek } = useData('/api/proyek', { jenis: ['proyek'] });
  const { data: lokasi } = useData('/api/lokasi');
  const jumlah = (id) => (proyek || []).filter((p) => p.kanal === id).length;
  return (
    <div className="halaman-sempit">
      <div className="judul-halaman">
        <h1>Pengaturan</h1>
      </div>

      <section className="seksi" aria-labelledby="j-tampilan">
        <h2 id="j-tampilan" className="judul-seksi">
          Tampilan
        </h2>
        <div className="pilih-mode" role="radiogroup" aria-label="Mode tampilan">
          {MODE.map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={mode === id} className={mode === id ? 'aktif' : ''} onClick={() => mode !== id && setMode(id)}>
              <span className={`pratinjau-mode ${id}`} data-kanal={kanalTema?.id} data-mode={id === 'sistem' ? undefined : id} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="seksi" aria-labelledby="j-kanal">
        <h2 id="j-kanal" className="judul-seksi">
          Kanal
        </h2>
        <label className="form-tegak" style={{ maxWidth: 320 }}>
          <span>Kanal bawaan</span>
          <select value={bawaan?.id || ''} onChange={(e) => ubahPengaturan({ kanalBawaan: e.target.value })}>
            {daftar.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </label>
        <div className="wadah-tabel">
          <table className="tabel tabel-proyek">
            <thead>
              <tr>
                <th scope="col">Kanal</th>
                <th scope="col">Id</th>
                <th scope="col">Proyek</th>
                <th scope="col">Versi merek</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Identitas</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((k) => (
                <tr key={k.id}>
                  <td>
                    <span className="baris-label">
                      <TandaKanal kanal={k} ukuran={24} /> {k.nama}
                    </span>
                  </td>
                  <td>
                    <code>{k.id}</code>
                  </td>
                  <td>{proyek ? jumlah(k.id) : '…'}</td>
                  <td>{k.versiMerek?.merek || '-'}</td>
                  <td className="teks-sukses">Valid</td>
                  <td>
                    <Tautan href={`/kanal/${k.id}`}>Identitas</Tautan>
                  </td>
                </tr>
              ))}
              {galat.map((g) => (
                <tr key={g.id || g.pesan}>
                  <td colSpan={4}>
                    <code>{g.id || g.berkas || '-'}</code>
                  </td>
                  <td colSpan={2} className="teks-bahaya">
                    {g.pesan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="kecil redup">
          Kanal baru ditambahkan dengan membuat <code>kanal/{'{id}'}/kanal.json</code> dan <code>merek/{'{id}'}/</code>.
        </p>
      </section>

      <section className="seksi" aria-labelledby="j-brainstorming">
        <h2 id="j-brainstorming" className="judul-seksi">
          Brainstorming
        </h2>
        <p className="kecil redup">Model dan effort Claude Code bawaan untuk draf baru di Buat seri dan Ide baru. Setiap draf bisa memilih sendiri.</p>
        <PilihModel model={pengaturan?.ideModel} effort={pengaturan?.ideEffort} labelBawaan="Bawaan Claude Code" onUbah={(x) => ubahPengaturan(x.model !== undefined ? { ideModel: x.model } : { ideEffort: x.effort })} />
      </section>

      <section className="seksi" aria-labelledby="j-lokasi">
        <h2 id="j-lokasi" className="judul-seksi">
          Lokasi
        </h2>
        {!lokasi ? (
          <Kerangka baris={2} />
        ) : (
          <dl className="daftar-data">
            <dt>Repo</dt>
            <dd className="baris-label">
              <code>{lokasi.akar}</code> <TombolSalin teks={lokasi.akar} label="Salin path" />
            </dd>
            <dt>Aset</dt>
            <dd className="baris-label">
              <code>{lokasi.asetDir}</code> <TombolSalin teks={lokasi.asetDir} label="Salin path" />
              {!lokasi.asetAda && <span className="teks-bahaya">Folder tidak ditemukan</span>}
            </dd>
            <dt>Claude Code</dt>
            <dd>{lokasi.claude || 'Tidak ditemukan'}</dd>
          </dl>
        )}
      </section>
    </div>
  );
}
