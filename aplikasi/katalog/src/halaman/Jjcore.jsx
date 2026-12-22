// jjcore di tab Audio: status kunci, pilihan voice narator, dan tombol "Buat" dengan perkiraan kredit (server/jjcore.mjs).
import React, { useEffect, useState } from 'react';
import { useData, kirim, toast, toastTulis, toastGalat } from '../data.jsx';
import { DialogKonfirmasi, Pisah, selaPisah } from '../ui.jsx';
import { useTugas } from '../kerangka/Kepala.jsx';

export const useJjcore = () => useData('/api/jjcore').data;

/** Kotak di atas tab Audio: kunci belum ada → petunjuk; ada → voice narator yang dipakai dan tombol ganti. */
export function PanelJjcore({ data, status }) {
  const [pilih, setPilih] = useState(false);
  if (!status) return null;
  const m = data.meta;
  return (
    <div className="blok jjcore">
      <h2 className="label">jjcore</h2>
      {!status.adaKunci ? (
        <p className="kecil">
          Narasi, musik, dan SFX bisa dibuat langsung dari konsep ini. Buat kunci API di <a href="https://jjcore.id/mcp-server" target="_blank" rel="noreferrer">jjcore.id/mcp-server</a>, tambahkan <code>JJCORE_API_KEY=jj_...</code> ke <code>.env</code>, lalu muat ulang halaman.
        </p>
      ) : (
        <>
          <p className="kecil">
            Voice narator: <b>{m.jjcore_voice || 'belum dipilih'}</b>
            {m.jjcore_model ? <span className="redup"><Pisah />model {m.jjcore_model}</span> : <span className="redup"><Pisah />model dari konsep ({data.konsep?.suara?.model || 'bawaan jjcore'})</span>}
          </p>
          <div>
            <button type="button" onClick={() => setPilih(true)}>
              {m.jjcore_voice_id ? 'Ganti voice' : 'Pilih voice'}
            </button>
          </div>
          <p className="kecil redup">Setiap pembuatan memakai kredit akun jjcore. Perkiraan ditampilkan sebelum dibuat. Berkas lama dipindah ke folder _lama/.</p>
        </>
      )}
      {pilih && <PilihSuara data={data} onTutup={() => setPilih(false)} />}
    </div>
  );
}

function PilihSuara({ data, onTutup }) {
  const [cari, setCari] = useState('');
  const [kata, setKata] = useState('');
  const [model, setModel] = useState(data.meta.jjcore_model || '');
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setKata(cari.trim()), 400);
    return () => clearTimeout(t);
  }, [cari]);
  const { data: hasil, galat, muat } = useData(`/api/jjcore/suara?cari=${encodeURIComponent(kata)}`, { jenis: ['jjcore'] });
  const simpan = async (s) => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${data.slug}/jjcore/suara`, { id: s.id, nama: s.nama, model: model || null }, 'POST');
      toastTulis(`Voice ${s.nama} dipilih`, r);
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
      tanpaAksi
      judul="Pilih voice narator"
      onTutup={onTutup}
      isi={
        <div className="form-tegak">
          {data.konsep?.suara?.arahan && <p className="kecil redup">Arahan konsep: {data.konsep.suara.arahan.split('\n')[0]}</p>}
          <label className="sr-only" htmlFor="cari-suara">
            Cari voice
          </label>
          <input id="cari-suara" type="search" placeholder="Cari nama, aksen, atau sifat suara…" value={cari} onChange={(e) => setCari(e.target.value)} />
          {hasil?.model?.length > 0 && (
            <label>
              <span>Model</span>
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                <option value="">Dari konsep ({data.konsep?.suara?.model || 'bawaan jjcore'})</option>
                {hasil.model.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                    {x.tarif != null ? `, ${String(x.tarif).replace('.', ',')} kredit/karakter` : ''}
                    {x.id === hasil.modelBawaan ? ', bawaan jjcore' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          {galat && <p className="teks-bahaya kecil">{galat}</p>}
          {muat && !hasil && <p className="kecil redup">Memuat voice…</p>}
          {hasil && !hasil.suara.length && <p className="kecil redup">Tidak ada voice yang cocok.</p>}
          <ul className="daftar-suara">
            {(hasil?.suara || []).slice(0, 30).map((s) => (
              <li key={s.id} className={s.id === data.meta.jjcore_voice_id ? 'aktif' : ''}>
                <div>
                  <b>{s.nama}</b>
                  <p className="kecil redup">{[s.grup, s.keterangan].filter(Boolean).flatMap(selaPisah)}</p>
                  {s.deskripsi && <p className="kecil">{s.deskripsi}</p>}
                  {s.contoh && <audio controls preload="none" src={s.contoh} />}
                </div>
                <button type="button" className="kecil" disabled={sibuk} onClick={() => simpan(s)}>
                  {s.id === data.meta.jjcore_voice_id ? 'Dipakai' : 'Pakai'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      }
    />
  );
}

const mmssDurasi = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
/** Perkiraan durasi video dengan kecepatan suara proyek; peringatan bila naskah akan melewati batas. */
function PerkiraanDurasiNarasi({ d }) {
  const lebih = d.detik - d.maks;
  const dasar = d.terukur ? `kecepatan ${d.suara} terukur dari ${d.sampel} adegan, ±${d.kpm} kata per menit` : 'suara ini belum terukur, jadi dipakai kecepatan hati-hati';
  if (lebih > 0)
    return (
      <p className="teks-peringatan">
        <b>Naskah diperkirakan {mmssDurasi(d.detik)}, lewat {lebih.toFixed(1)} dtk dari batas {mmssDurasi(d.maks)}.</b> Pangkas naskah dulu sebelum merekam, supaya kredit tidak terpakai dua kali ({dasar}).
      </p>
    );
  return (
    <p className="redup">
      Perkiraan durasi video ±{mmssDurasi(d.detik)} dari batas {mmssDurasi(d.maks)} ({dasar}).
      {!d.terukur && ' Rekam satu babak dulu, lalu cek durasinya sebelum babak lain.'}
    </p>
  );
}

/** Tombol "Buat dengan jjcore": minta perkiraan, tampilkan konfirmasi, lalu jalankan sebagai tugas latar. */
export function TombolJjcore({ data, status, jenis, nomor, label = 'Buat dengan jjcore', perluSuara = false, nonaktif = null }) {
  const tugas = useTugas();
  const [perkiraan, setPerkiraan] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  if (!status?.adaKunci) return null;
  const kunci = `jjcore:${data.slug}:${jenis}:${nomor}`;
  const jalan = tugas.some((t) => t.kunci === kunci && ['berjalan', 'menunggu'].includes(t.status));
  const tanpaSuara = perluSuara && !data.meta.jjcore_voice_id;
  const minta = async () => {
    setSibuk(true);
    try {
      setPerkiraan(await kirim(`/api/proyek/${data.slug}/jjcore/perkiraan`, { jenis, nomor }, 'POST'));
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const buat = async () => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${data.slug}/jjcore/buat`, { jenis, nomor }, 'POST');
      toast(`${r.judul} sedang dibuat di jjcore`);
      setPerkiraan(null);
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const p = perkiraan;
  const ditimpa = p?.berkas.filter((b) => b.ada) || [];
  return (
    <>
      <button type="button" className={jenis === 'musik' ? '' : 'kecil'} disabled={sibuk || jalan || tanpaSuara || !!nonaktif} title={tanpaSuara ? 'Pilih voice jjcore dulu' : nonaktif || undefined} onClick={minta}>
        {jalan ? 'Sedang dibuat…' : sibuk && !p ? 'Menghitung…' : label}
      </button>
      {p && (
        <DialogKonfirmasi
          buka
          judul={`${p.judul} dengan jjcore?`}
          aksi="Buat sekarang"
          sibuk={sibuk}
          onAksi={buat}
          onTutup={() => setPerkiraan(null)}
          isi={
            <div className="form-tegak kecil">
              <p>
                <b>Perkiraan biaya:</b>{' '}
                {p.biaya.tersedia ? (p.biaya.kredit != null ? `${p.biaya.sumber === 'tarif' ? '±' : ''}${p.biaya.kredit.toLocaleString('id-ID')} kredit` : 'lihat rincian di bawah') : 'jjcore tidak memberi perkiraan untuk alat ini; kredit dihitung saat dibuat.'}
              </p>
              {p.biaya.sumber === 'tarif' && <p className="redup">Dihitung dari tarif jjcore: {p.biaya.dasar}. Tagihan akhir mengikuti panjang audio yang dibuat.</p>}
              {p.biaya.tersedia && p.biaya.kredit == null && p.biaya.rincian && <pre className="prompt">{p.biaya.rincian}</pre>}
              <p className="redup" hidden={p.biaya.sumber === 'tarif' && !p.model}>
                {p.karakter ? `${p.karakter.toLocaleString('id-ID')} karakter narasi` : null}
                {p.detik ? `${p.detik} detik${p.loop ? ' (loop)' : ''}` : null}
                {p.model ? <><Pisah />model {p.model}</> : null}
              </p>
              <ul className="daftar-ringkas">
                {p.berkas.map((b) => (
                  <li key={b.rel}>
                    <span>
                      {b.label} → <code>{b.rel}.mp3</code>
                      {b.ada && <span className="teks-peringatan"><Pisah />berkas lama dipindah ke _lama/</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {ditimpa.length > 0 && <p className="teks-peringatan">{ditimpa.length} berkas yang sudah ada akan diganti.</p>}
              {p.durasi && <PerkiraanDurasiNarasi d={p.durasi} />}
            </div>
          }
        />
      )}
    </>
  );
}
