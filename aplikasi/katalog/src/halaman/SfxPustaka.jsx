// SFX pustaka di tabel Efek suara (tab Audio): kartu pustaka yang cocok, pencarian bebas, dan tombol Pakai.
import React, { useState } from 'react';
import { useData, kirim, toastTulis, toastGalat } from '../data.jsx';
import { DialogKonfirmasi } from '../ui.jsx';

/** Kecocokan pustaka untuk semua baris Efek suara satu proyek. */
export function useSfxPustaka(slug) {
  return useData(`/api/proyek/${slug}/sfx-pustaka`);
}

/** Tombol buka/tutup di kolom Berkas, dengan jumlah kartu yang cocok. */
export function TombolSfxPustaka({ jumlah, buka, onUbah }) {
  return (
    <button type="button" className={buka ? 'utama' : ''} onClick={onUbah} title="Lihat SFX pustaka yang mirip">
      Pustaka{jumlah ? ` (${jumlah})` : ''}
    </button>
  );
}

/** Isi baris tambahan di bawah satu SFX: daftar kartu cocok, kolom cari, dan tombol Pakai. */
export function PanelSfxPustaka({ data, sfx, cocok, adaBerkas }) {
  const [teks, setTeks] = useState('');
  const [cari, setCari] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [tanya, setTanya] = useState(null);
  const hasilCari = useData(cari ? `/api/proyek/${data.slug}/sfx-pustaka?cari=${encodeURIComponent(cari)}` : null);
  const daftar = cari ? hasilCari.data?.hasil || [] : cocok || [];

  const pakai = async (kartu, berkas) => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${data.slug}/sfx-pustaka`, { nomor: sfx.nomor, id: kartu.id, nama: berkas.nama }, 'POST');
      toastTulis(`SFX ${sfx.nomor} diambil dari pustaka ${kartu.id}${r.dicadangkan.length ? '; berkas lama di sfx/_lama/' : ''}`, { berkas: [r.berkas, r.kartu] });
      setTanya(null);
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="sfx-pustaka">
      <form
        className="baris-tombol"
        onSubmit={(e) => {
          e.preventDefault();
          setCari(teks.trim() || null);
        }}
      >
        <input type="search" value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Cari kata lain, misalnya: pintu kayu, door creak" style={{ flex: 1, minWidth: 220 }} />
        <button type="submit">Cari</button>
        {cari && (
          <button
            type="button"
            onClick={() => {
              setTeks('');
              setCari(null);
            }}
          >
            Kembali ke yang cocok
          </button>
        )}
      </form>
      <p className="kecil redup">
        {cari ? `Hasil pencarian "${cari}"` : 'Kartu pustaka (berstatus disetujui) yang paling mirip dengan bunyi, kata kunci, dan prompt SFX ini.'}
      </p>
      {cari && hasilCari.muat && <p className="kecil redup">Mencari…</p>}
      {!daftar.length && !(cari && hasilCari.muat) && <p className="kecil">Tidak ada SFX pustaka yang cocok. Coba kata lain atau buat baru dengan jjcore.</p>}
      <ul className="daftar-sfx-pustaka">
        {daftar.map((x) => (
          <li key={x.id}>
            <div>
              <b>{x.judul}</b> <span className="kecil redup">· cocok {Math.round(x.skor * 100)}%</span>
              <div className="kecil redup">
                {[x.wilayah, x.dipakai_di.length ? `dipakai di ${x.dipakai_di.length} proyek` : null, x.dipakai_di.includes(data.slug) ? 'sudah dipakai proyek ini' : null].filter(Boolean).join(' · ')}
              </div>
              {x.deskripsi && <div className="kecil">{x.deskripsi}</div>}
            </div>
            {x.berkas.map((b) => (
              <div key={b.nama} className="baris-tombol">
                <audio controls preload="none" src={b.url} />
                <button type="button" disabled={sibuk} onClick={() => (adaBerkas ? setTanya({ kartu: x, berkas: b }) : pakai(x, b))}>
                  Pakai untuk SFX {sfx.nomor}
                </button>
              </div>
            ))}
          </li>
        ))}
      </ul>
      <DialogKonfirmasi
        buka={!!tanya}
        judul={`Ganti berkas SFX ${sfx.nomor}?`}
        isi={tanya && <p>Berkas SFX {sfx.nomor} yang sekarang dipindah ke sfx/_lama/, lalu diganti dengan {tanya.berkas.nama} dari pustaka {tanya.kartu.id}.</p>}
        aksi="Ganti"
        sibuk={sibuk}
        onAksi={() => pakai(tanya.kartu, tanya.berkas)}
        onTutup={() => setTanya(null)}
      />
    </div>
  );
}
