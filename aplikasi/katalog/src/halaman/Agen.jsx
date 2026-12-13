// Panel Agen (PRD §9): panel samping kanan di atas Detail Proyek atau Detail Seri.
// Server: server/agen.mjs. Percakapan, langkah, dan usulan datang lewat GET awal lalu peristiwa SSE "agen".
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Marked } from 'marked';
import { useData, kirim, dengar, toast, toastTulis, toastGalat } from '../data.jsx';
import { DialogKonfirmasi, Pisah } from '../ui.jsx';
import { ubahKueri } from '../rute.jsx';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// HTML mentah dari jawaban agen tidak dirender (isi berkas yang dibaca agen bisa memuat HTML).
const md = new Marked({ renderer: { html: ({ text }) => esc(text) } });
// Brainstorming: baris baru tunggal tetap baris baru, supaya opsi a/b/c tidak menyatu.
const mdPutus = new Marked({ breaks: true, renderer: { html: ({ text }) => esc(text) } });

const KET_IZIN = {
  baca: 'Agen hanya membaca berkas. Tidak ada berkas yang berubah.',
  usul: 'Agen bekerja di salinan sementara. Setiap perubahan tampil sebagai diff dan baru ditulis setelah kamu terapkan.',
};

async function salinTeks(teks) {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    toast('Tidak bisa menyalin. Pilih teks lalu salin manual.', { galat: true });
    return false;
  }
}

export default function PanelAgen({ jenis, slug, tugasAwal = null, jalankanAwal = false, onTutup }) {
  const url = `/api/agen/${jenis}/${slug}`;
  const { data, galat, muatUlang } = useData(url);
  const [st, setSt] = useState(null);
  const [izin, setIzin] = useState('baca');
  const [teks, setTeks] = useState('');
  const [tersalin, setTersalin] = useState(false);
  const [diterapkan, setDiterapkan] = useState([]);
  const [tanyaTutup, setTanyaTutup] = useState(false);
  const isiRef = useRef(null);
  const kotakRef = useRef(null);
  const kunci = `${jenis}:${slug}`;

  useEffect(() => {
    if (data) setSt(data);
  }, [data]);
  useEffect(() => dengar('agen', (d) => d.kunci === kunci && setSt((x) => (x ? { ...x, ...d } : x))), [kunci]);
  useEffect(() => {
    if (tugasAwal && data?.tugas?.find((t) => t.id === tugasAwal)?.izin === 'usul') setIzin('usul');
  }, [tugasAwal, !!data]); // eslint-disable-line react-hooks/exhaustive-deps
  const jumlahPesan = st?.pesan.length || 0;
  useEffect(() => {
    const el = isiRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [jumlahPesan, st?.usulan.length]);

  const berjalan = st?.status === 'berjalan';
  const usulan = st?.usulan || [];
  const ktx = st?.konteks;

  const minta = (badan) =>
    kirim(`${url}/kirim`, badan, 'POST')
      .then((r) => setSt((x) => ({ ...x, ...r })))
      .catch(toastGalat);
  const kirimPerintah = () => {
    const t = teks.trim();
    if (!t || berjalan) return;
    setTeks('');
    minta({ perintah: t, izin });
  };
  const salinTerminal = async (tugas = null) => {
    try {
      const r = await kirim(`${url}/terminal`, tugas ? { tugas } : {}, 'POST');
      if (await salinTeks(r.perintah)) {
        setTersalin(true);
        setTimeout(() => setTersalin(false), 2000);
        if (tugas) toast('Perintah tersalin. Tempel di terminal untuk melanjutkan.');
      }
    } catch (e) {
      toastGalat(e);
    }
  };
  const pilihTugas = (t) => {
    if (berjalan) return;
    if (t.panjang) return salinTerminal(t.id);
    setIzin(t.izin);
    minta({ tugas: t.id });
  };
  // Dibuka dari tombol yang meminta tugas langsung jalan (misalnya "Cek dengan skill"): jalankan sekali, hanya tugas baca-saja.
  const sudahJalan = useRef(false);
  useEffect(() => {
    if (!jalankanAwal || sudahJalan.current || !st || berjalan) return;
    const t = st.tugas?.find((x) => x.id === tugasAwal);
    if (!t || t.panjang || t.izin !== 'baca') return;
    sudahJalan.current = true;
    ubahKueri({ jalan: null });
    pilihTugas(t);
  }, [jalankanAwal, tugasAwal, !!st, berjalan]); // eslint-disable-line react-hooks/exhaustive-deps
  const putuskan = async (aksi, u) => {
    try {
      const r = await kirim(`${url}/${aksi}`, { path: u.path }, 'POST');
      if (aksi === 'terapkan') {
        toastTulis('Usulan agen diterapkan', r);
        setDiterapkan((x) => [...x.filter((p) => p !== u.path), u.path]);
      }
    } catch (e) {
      toast(e.message, { galat: true });
    }
  };
  const terapkanSemua = async () => {
    for (const u of usulan) await putuskan('terapkan', u);
  };
  const urungkan = async (p) => {
    try {
      const r = await kirim(`${url}/urungkan`, { path: p }, 'POST');
      toastTulis('Usulan diurungkan', r);
      setDiterapkan((x) => x.filter((y) => y !== p));
    } catch (e) {
      toast(e.message, { galat: true });
    }
  };
  // Tutup panel: usulan yang belum diputuskan dibuang di server; percakapan tetap tersimpan.
  const tutup = () => {
    kirim(`${url}/tutup`, {}, 'POST').catch(() => {});
    onTutup();
  };
  const mintaTutup = () => (usulan.length ? setTanyaTutup(true) : tutup());

  return (
    <Dialog.Root open onOpenChange={(v) => !v && mintaTutup()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="latar-panel" />
        <Dialog.Popup className="panel-agen" initialFocus={kotakRef} aria-label="Agen">
          <div className="kepala-agen">
            <div className="baris-judul-proyek">
              <Dialog.Title render={<h2 />} className="judul-agen">
                <span aria-hidden="true">✦</span> Agen
              </Dialog.Title>
              <button type="button" className="tombol-ikon" aria-label="Tutup panel agen" onClick={mintaTutup}>
                ✕
              </button>
            </div>
            {ktx && (
              <div className="baris-label">
                <span className="pil-tahap">{ktx.slug}</span>
                <span className="pil-tahap">{ktx.kanal}</span>
                {ktx.tahap && <span className="pil-tahap">{ktx.tahap}</span>}
                {ktx.skill && <span className="pil-tahap">{ktx.skill}</span>}
              </div>
            )}
            <fieldset className="pilih-izin" disabled={berjalan}>
              <legend className="sr-only">Izin agen</legend>
              {[
                ['baca', 'Baca-saja'],
                ['usul', 'Boleh mengusulkan perubahan'],
              ].map(([id, label]) => (
                <label key={id} className={izin === id ? 'aktif' : ''}>
                  <input type="radio" name="izin-agen" value={id} checked={izin === id} onChange={() => setIzin(id)} />
                  {label}
                </label>
              ))}
            </fieldset>
            <p className="kecil redup">{KET_IZIN[izin]}</p>
          </div>

          <div className="isi-agen" ref={isiRef}>
            {!st ? (
              galat ? (
                <div className="kotak-galat">
                  <p>Gagal memuat agen: {galat}</p>
                  <button type="button" onClick={muatUlang}>
                    Coba Lagi
                  </button>
                </div>
              ) : (
                <p className="redup kecil">Memuat…</p>
              )
            ) : (
              <>
                <DaftarTugas st={st} tugasAwal={tugasAwal} ringkas={jumlahPesan > 0} berjalan={berjalan} onPilih={pilihTugas} />
                {st.pesan.map((m) => (
                  <Pesan key={m.id} m={m} />
                ))}
                {berjalan && (
                  <p className="langkah-agen berjalan" role="status">
                    Agen bekerja…
                  </p>
                )}
                {st.diabaikan.map((d) => (
                  <p key={d} className="kecil redup">
                    {d}
                  </p>
                ))}
                {usulan.length > 0 && (
                  <section className="usulan-agen" aria-label="Usulan perubahan">
                    <div className="baris-judul-proyek">
                      <h3 className="label">{usulan.length} usulan perubahan</h3>
                      {usulan.length > 1 && (
                        <button type="button" className="utama" onClick={terapkanSemua}>
                          Terapkan semua
                        </button>
                      )}
                    </div>
                    {usulan.map((u) => (
                      <KartuDiff key={u.path} u={u} onTerapkan={() => putuskan('terapkan', u)} onTolak={() => putuskan('tolak', u)} />
                    ))}
                  </section>
                )}
                {diterapkan.length > 0 && (
                  <ul className="daftar-ringkas kecil">
                    {diterapkan.map((p) => (
                      <li key={p}>
                        <span>
                          Diterapkan: <code>{p}</code>
                        </span>
                        <button type="button" className="kecil" onClick={() => urungkan(p)}>
                          Urungkan
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>

          <div className="kaki-agen">
            <label className="sr-only" htmlFor="perintah-agen">
              Perintah untuk agen
            </label>
            <textarea
              id="perintah-agen"
              ref={kotakRef}
              rows={3}
              value={teks}
              placeholder={jenis === 'seri' ? 'Minta sesuatu tentang seri ini…' : 'Minta sesuatu tentang proyek ini…'}
              onChange={(e) => setTeks(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  kirimPerintah();
                }
              }}
            />
            <div className="baris-judul-proyek">
              <button type="button" onClick={() => salinTerminal()}>
                {tersalin ? 'Perintah tersalin' : 'Lanjutkan di terminal'}
              </button>
              {berjalan ? (
                <button type="button" className="bahaya" onClick={() => kirim(`${url}/hentikan`, {}, 'POST').catch(toastGalat)}>
                  Hentikan
                </button>
              ) : (
                <button type="button" className="utama" disabled={!teks.trim()} onClick={kirimPerintah}>
                  Kirim
                </button>
              )}
            </div>
            {berjalan && <p className="kecil redup">Agen sedang bekerja di {jenis === 'seri' ? 'seri' : 'proyek'} ini</p>}
            <p className="kecil redup">Claude Code<Pisah />cakupan {ktx?.lingkup || `${jenis}/${slug}/`}<Pisah />tanpa git</p>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
      <DialogKonfirmasi
        buka={tanyaTutup}
        judul="Tutup panel?"
        isi={<p>{usulan.length} usulan belum diterapkan akan dibuang.</p>}
        aksi="Tutup panel"
        bahaya
        onTutup={() => setTanyaTutup(false)}
        onAksi={() => {
          setTanyaTutup(false);
          tutup();
        }}
      />
    </Dialog.Root>
  );
}

function DaftarTugas({ st, tugasAwal, ringkas, berjalan, onPilih }) {
  const [buka, setBuka] = useState(!ringkas);
  useEffect(() => setBuka(!ringkas), [ringkas]);
  if (!st.tugas.length) return null;
  const judul = st.jenis === 'seri' ? 'Tugas untuk seri ini' : `Tugas untuk tahap ${st.konteks.tahap}`;
  return (
    <section className="tugas-agen" aria-label={judul}>
      {ringkas ? (
        <button type="button" className="kecil" aria-expanded={buka} onClick={() => setBuka((x) => !x)}>
          {buka ? 'Sembunyikan tugas' : judul}
        </button>
      ) : (
        <h3 className="label">{judul}</h3>
      )}
      {buka &&
        st.tugas.map((t) => (
          <button key={t.id} type="button" className={`kartu-tugas${t.id === tugasAwal ? ' disorot' : ''}`} disabled={berjalan} onClick={() => onPilih(t)}>
            <b>{t.judul}</b>
            <span className="kecil redup">{t.keterangan}</span>
            <span className="kecil">{t.panjang ? 'Salin perintah terminal' : t.izin === 'usul' ? 'Boleh mengusulkan perubahan' : 'Baca-saja'}</span>
          </button>
        ))}
    </section>
  );
}

export function Pesan({ m, putus = false }) {
  const html = useMemo(() => (m.peran === 'agen' ? (putus ? mdPutus : md).parse(m.teks) : null), [m.peran, m.teks, putus]);
  if (m.peran === 'pgl') return <div className="pesan-pgl">{m.teks}</div>;
  if (m.peran === 'langkah') return <p className="langkah-agen">{m.teks}</p>;
  if (m.peran === 'galat') return <p className="pesan-galat" role="alert">{m.teks}</p>;
  if (m.peran === 'sistem') return <p className="langkah-agen sistem">{m.teks}</p>;
  return <div className="pesan-agen md" dangerouslySetInnerHTML={{ __html: html }} />;
}

function KartuDiff({ u, onTerapkan, onTolak }) {
  return (
    <div className="kartu-diff">
      <div className="baris-judul-proyek">
        <span>
          <code>{u.path}</code>{' '}
          <span className="kecil">
            {u.baru ? (
              'Berkas baru'
            ) : (
              <>
                <span className="teks-sukses">+{u.tambah}</span> <span className="teks-bahaya">−{u.hapus}</span> baris
              </>
            )}
          </span>
        </span>
        <span className="baris-chip">
          <button type="button" className="kecil" onClick={onTolak}>
            Tolak
          </button>
          <button type="button" className="kecil utama" onClick={onTerapkan}>
            Terapkan
          </button>
        </span>
      </div>
      <pre className="diff">
        {u.diff.map((b, i) => (
          <span key={i} className={b.t === '+' ? 'tambah' : b.t === '-' ? 'hapus' : b.t === '…' ? 'lompat' : ''}>
            {b.t === '…' ? '⋯' : `${b.t} ${b.s}`}
            {'\n'}
          </span>
        ))}
      </pre>
    </div>
  );
}
