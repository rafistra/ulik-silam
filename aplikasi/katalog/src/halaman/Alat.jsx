import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useData, kirim, toast, toastGalat, dengar, dengarAlat } from '../data.jsx';
import { useKanal } from '../kanal.jsx';
import { KotakGalat, Kerangka, waktuRelatif, Pisah } from '../ui.jsx';

// Halaman Alat (PRD §12): alat umum dari server/alat.mjs; alat per proyek tampil di bagian Aset proyek.

/** Daftar alat dan status tugas terakhir per alat, diperbarui lewat kabar server. */
export function useAlat() {
  const { data, galat } = useData('/api/alat');
  const [tugas, setTugas] = useState({});
  useEffect(() => {
    if (data) setTugas((t) => ({ ...data.tugas, ...Object.fromEntries(Object.entries(t).filter(([id, x]) => !data.tugas[id] || x.no >= data.tugas[id].no)) }));
  }, [data]);
  useEffect(
    () =>
      dengarAlat((d) =>
        setTugas((t) => {
          const lama = t[d.id];
          if (lama && lama.no > d.no) return t;
          return { ...t, [d.id]: { ...(lama && lama.no === d.no ? lama : {}), ...d } };
        }),
      ),
    [],
  );
  const catat = (t) => setTugas((x) => ({ ...x, [t.id]: { ...t, ...(x[t.id]?.no === t.no ? x[t.id] : {}) } }));
  return { data, galat, tugas, catat };
}

export default function Alat({ fokus }) {
  const { data, galat, tugas, catat } = useAlat();
  const { aktif } = useKanal();
  const { data: semuaTugas, muatUlang: muatTugas } = useData('/api/tugas');
  const [buka, setBuka] = useState(null);
  const [log, setLog] = useState(null);
  useEffect(() => dengar('tugas', () => muatTugas()), [muatTugas]);
  useEffect(() => {
    if (fokus && data) setTimeout(() => document.getElementById(`alat-${fokus}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, [fokus, !!data]);
  if (!data) return galat ? <KotakGalat pesan={`Gagal memuat alat: ${galat}`} /> : <Kerangka baris={3} />;
  const umum = data.daftar.filter((a) => a.cakupan !== 'proyek');
  const riwayat = (semuaTugas || []).filter((t) => t.jenis === 'alat');
  const lihatLog = async (id) => {
    try {
      setLog(await (await fetch(`/api/tugas/${id}`)).json());
    } catch (e) {
      toastGalat(e);
    }
  };
  return (
    <>
      <div className="judul-halaman">
        <h1>Alat</h1>
      </div>
      <div className="ringkasan-proyek">
        <div className="kisi-alat">
          {umum.map((a) => (
            <KartuAlat key={a.id} alat={a} tugas={tugas[a.id]} catat={catat} slugs={[]} awal={aktif !== 'semua' ? { kanal: aktif } : {}} sorot={a.id === fokus} terbuka={buka === a.id || a.id === fokus} onBuka={() => setBuka(a.id)} />
          ))}
        </div>
        <aside className="blok" aria-labelledby="j-tugas-alat">
          <h2 id="j-tugas-alat" className="label">
            Tugas
          </h2>
          {!riwayat.length ? (
            <p className="kecil redup">Belum ada alat yang dijalankan sejak server berjalan.</p>
          ) : (
            <ul className="daftar-ringkas">
              {riwayat.map((t) => (
                <li key={t.id}>
                  <span className="kecil">
                    <b>{t.nama}</b><Pisah />{{ berjalan: 'Berjalan', menunggu: 'Menunggu', selesai: 'Selesai', gagal: 'Gagal', batal: 'Dibatalkan' }[t.status] || t.status}<Pisah />{waktuRelatif(t.mulai)}
                  </span>
                  <span className="baris-chip">
                    <button type="button" className="kecil" onClick={() => lihatLog(t.id)}>
                      Lihat log
                    </button>
                    {t.status === 'berjalan' && (
                      <button type="button" className="kecil" onClick={() => kirim(`/api/tugas/${t.id}/batal`, {}, 'POST').catch(toastGalat)}>
                        Batalkan
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {log && (
            <div className="form-tegak">
              <div className="baris-judul-proyek">
                <span className="kecil">
                  <b>{log.nama}</b>
                </span>
                <button type="button" className="kecil" onClick={() => setLog(null)}>
                  Tutup log
                </button>
              </div>
              <pre className="prompt keluaran-alat">{(log.log || []).join('\n') || '(tanpa keluaran)'}</pre>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

export function KartuAlat({ alat, tugas, slugs, awal, sorot, catat, slugTetap = null, terbuka = true, onBuka = null }) {
  const { daftar: daftarKanal } = useKanal();
  const [nilai, setNilai] = useState(() => {
    const v = {};
    for (const i of alat.isian) v[i.nama] = (i.jenis === 'proyek' && slugTetap) || (awal[i.nama] ?? (i.jenis === 'pilihan' ? i.pilihan[0][0] : i.jenis === 'kanal' ? daftarKanal[0]?.id || '' : ''));
    return v;
  });
  const keluar = useRef(null);
  const jalan = tugas?.status === 'jalan';
  const salahPola = alat.isian.find((i) => i.jenis === 'teks' && i.pola && nilai[i.nama] && !new RegExp(i.pola).test(nilai[i.nama].trim()));
  const kurangBerkas = alat.minimalSatu && !alat.minimalSatu.some((n) => String(nilai[n] || '').trim());
  const tahan = jalan || !!salahPola || kurangBerkas;
  useEffect(() => {
    const el = keluar.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [tugas?.keluaran?.length]);
  const mulai = async (tulis) => {
    try {
      catat(await kirim(`/api/alat/${alat.id}`, { ...nilai, tulis }, 'POST'));
    } catch (e) {
      toast(e.message);
    }
  };
  const idIsian = (n) => `alat-${alat.id}-${n}`;
  return (
    <article id={`alat-${alat.id}`} className={`blok kartu-alat${sorot ? ' sorot' : ''}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
        <h3 className="jdl-alat">{alat.judul}</h3>
        {tugas && <span className={`pil ${tugas.status === 'gagal' ? 'bahaya' : tugas.status === 'jalan' ? 'pelita' : ''}`}>{{ jalan: 'Berjalan', selesai: 'Selesai', gagal: 'Gagal' }[tugas.status]}</span>}
      </div>
      <p className="kecil redup">{alat.keterangan}</p>
      {!terbuka && (
        <div>
          <button type="button" className="utama" onClick={onBuka}>
            Jalankan
          </button>
        </div>
      )}
      {terbuka && <form
        className="isian-alat"
        onSubmit={(e) => {
          e.preventDefault();
          mulai(false);
        }}
      >
        {alat.isian.filter((i) => !(slugTetap && i.jenis === 'proyek')).map((i) => (
          <div key={i.nama} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor={idIsian(i.nama)} className="kecil" style={{ fontWeight: 700 }}>
              {i.label}
              {i.opsional ? <span className="redup"> (opsional)</span> : null}
            </label>
            {i.jenis === 'kanal' ? (
              <select id={idIsian(i.nama)} value={nilai[i.nama]} onChange={(e) => setNilai({ ...nilai, [i.nama]: e.target.value })} required>
                {daftarKanal.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            ) : i.jenis === 'proyek' ? (
              <select id={idIsian(i.nama)} value={nilai[i.nama]} onChange={(e) => setNilai({ ...nilai, [i.nama]: e.target.value })}>
                <option value="">Pilih proyek</option>
                {slugs.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.slug}<Pisah />{p.tahap}
                  </option>
                ))}
              </select>
            ) : i.jenis === 'pilihan' ? (
              <select id={idIsian(i.nama)} value={nilai[i.nama]} onChange={(e) => setNilai({ ...nilai, [i.nama]: e.target.value })}>
                {i.pilihan.map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={idIsian(i.nama)}
                type="text"
                value={nilai[i.nama]}
                placeholder={i.contoh || (i.jenis === 'berkas' ? 'Path lengkap berkas' : i.jenis === 'folder' ? 'Path lengkap folder' : '')}
                onChange={(e) => setNilai({ ...nilai, [i.nama]: e.target.value })}
                spellCheck={false}
              />
            )}
          </div>
        ))}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {alat.tulis ? (
            <>
              <button type="submit" disabled={tahan}>
                Pratinjau
              </button>
              <button type="button" className="utama" disabled={tahan} onClick={() => mulai(true)}>
                {alat.id === 'impor-metrik' ? 'Impor' : 'Jalankan dan tulis'}
              </button>
            </>
          ) : (
            <button type="submit" className="utama" disabled={tahan}>
              Jalankan
            </button>
          )}
        </div>
        {salahPola && <p className="kecil teks-bahaya">Format tidak sesuai{salahPola.contoh ? `, contoh: ${salahPola.contoh}` : ''}</p>}
        {kurangBerkas && <p className="kecil redup">Isi minimal satu berkas ekspor.</p>}
      </form>}
      {tugas && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {tugas.perintah && (
            <p className="kecil redup" style={{ wordBreak: 'break-all' }}>
              <code>{tugas.perintah}</code>
              {tugas.tulis === false && alat.tulis ? <><Pisah />pratinjau, tidak ada yang ditulis</> : ''}
            </p>
          )}
          <pre ref={keluar} className="prompt keluaran-alat" aria-live="polite">
            {(tugas.keluaran || []).join('\n') || (jalan ? 'Menunggu keluaran...' : '(tanpa keluaran)')}
          </pre>
        </div>
      )}
    </article>
  );
}
