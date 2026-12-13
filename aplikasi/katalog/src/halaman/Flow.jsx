// Variasi ilustrasi Google Flow di tab Aset: data Flow proyek, tombol "Pilih variasi", dan dialognya (server/flow.mjs).
// Sesi pembuatan dan impor ada di FlowManual.jsx.
import React, { useState } from 'react';
import { useData, kirim, toast, toastGalat } from '../data.jsx';
import { DialogKonfirmasi, Pisah } from '../ui.jsx';

const nn = (n) => String(n).padStart(2, '0');

/** Keadaan Flow satu proyek: lembar karakter, prompt per adegan, variasi. */
export function useFlowProyek(slug) {
  return useData(`/api/proyek/${slug}/flow`, { jenis: ['proyek', 'aset'] });
}

/** Tombol "Pilih variasi" di pratinjau adegan, bila adegan punya variasi. */
export function AksiFlowAdegan({ slug, info, nomor }) {
  const [buka, setBuka] = useState(false);
  const a = info?.adegan.find((x) => x.nomor === nomor);
  if (!a?.variasi.length) return null;
  const terbaru = a.variasi[0].putaran;
  const belum = a.dipilih?.startsWith(terbaru) ? 0 : a.variasi.filter((v) => v.putaran === terbaru).length;
  return (
    <div className="baris-tombol">
      <button type="button" className="kecil" onClick={() => setBuka(true)}>
        Pilih variasi{belum ? ` (${belum} baru)` : ''}
      </button>
      {buka && <DialogVariasi slug={slug} a={a} onTutup={() => setBuka(false)} />}
    </div>
  );
}

export function DialogVariasi({ slug, a, onTutup }) {
  const [pilih, setPilih] = useState(a.dipilih || a.variasi[0]?.berkas);
  const [sibuk, setSibuk] = useState(false);
  const putaran = [...new Set(a.variasi.map((v) => v.putaran))];
  const pakai = async () => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${slug}/flow/pilih`, { nomor: a.nomor, berkas: pilih }, 'POST');
      toast(`Adegan ${nn(a.nomor)} memakai variasi yang dipilih${r.dicadangkan.length ? '; ilustrasi lama di _lama/' : ''}`);
      if (r.adaKlip) toast('Adegan ini masih punya klip video dari ilustrasi lama; buat ulang klipnya bila perlu.');
      onTutup();
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  return (
    <DialogKonfirmasi
      buka
      lebar
      judul={`Pilih variasi adegan ${nn(a.nomor)}`}
      aksi={sibuk ? 'Menyimpan…' : 'Pakai variasi ini'}
      sibuk={sibuk || !pilih || pilih === a.dipilih}
      onAksi={pakai}
      onTutup={onTutup}
      isi={
        <div className="form-tegak">
          {putaran.map((p, i) => (
            <fieldset key={p} className="kisi-variasi">
              <legend className="kecil redup">{i === 0 ? 'Putaran terbaru' : `Putaran ${p.slice(6, 8)}/${p.slice(4, 6)} ${p.slice(9, 11)}.${p.slice(11, 13)}`}</legend>
              {a.variasi
                .filter((v) => v.putaran === p)
                .map((v) => (
                  <label key={v.berkas} className={`variasi${pilih === v.berkas ? ' aktif' : ''}`}>
                    <input type="radio" name="variasi" className="sr-only" checked={pilih === v.berkas} onChange={() => setPilih(v.berkas)} />
                    <img src={v.url} alt={`Variasi ${v.berkas.match(/v(\d+)/)[1]}`} loading="lazy" />
                    <span className="kecil">
                      v{v.berkas.match(/v(\d+)/)[1]}
                      {a.dipilih === v.berkas ? <><Pisah />dipakai</> : ''}
                    </span>
                  </label>
                ))}
            </fieldset>
          ))}
          <p className="kecil redup">Periksa: tangan dan wajah cocok dengan lembar tokoh, tanpa motif batik parang, ada ruang untuk subtitle. Variasi lain tetap tersimpan di ilustrasi/_variasi/.</p>
        </div>
      }
    />
  );
}
