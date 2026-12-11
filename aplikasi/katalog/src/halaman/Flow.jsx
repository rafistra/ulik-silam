// Google Flow lewat useapi.net di tab Aset: akun, referensi tokoh, ilustrasi per adegan, pilihan variasi, klip, dan antrean (server/flow.mjs).
import React, { useEffect, useState } from 'react';
import { useData, kirim, toast, toastGalat } from '../data.jsx';
import { DialogKonfirmasi } from '../ui.jsx';
import { useTugas } from '../kerangka/Kepala.jsx';

const nn = (n) => String(n).padStart(2, '0');
const AKTIF = ['berjalan', 'menunggu'];

/** Status Flow global (akun, model). Tidak dimuat ulang otomatis karena memanggil useapi.net. */
export function useFlow() {
  const { data, muatUlang } = useData('/api/flow', { jenis: ['flow'] });
  return data ? { ...data, muatUlang } : null;
}

/** Keadaan Flow satu proyek: referensi, prompt, variasi. */
export function useFlowProyek(slug, aktif) {
  return useData(aktif ? `/api/proyek/${slug}/flow` : null, { jenis: ['proyek', 'aset'] });
}


// ---------- panel akun ----------
export function PanelFlow({ status }) {
  const [rinci, setRinci] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  if (!status) return null;
  if (!status.adaToken)
    return (
      <div className="blok">
        <h2 className="label">Google Flow</h2>
        <p className="kecil">
          Ilustrasi dan klip bisa dibuat langsung dari konsep ini lewat useapi.net. Hubungkan akun Google di{' '}
          <a href="https://useapi.net/docs/start-here/setup-google-flow" target="_blank" rel="noreferrer">
            useapi.net
          </a>
          , tambahkan <code>USEAPI_TOKEN=...</code> ke <code>.env</code>, lalu muat ulang halaman.
        </p>
        <CatatanRisiko />
      </div>
    );
  const akun = (rinci?.akun || status.akun).map((a) => ({ ...a, ...(status.akun.find((x) => x.email === a.email) || {}), ...(rinci?.akun.find((x) => x.email === a.email) || {}) }));
  const siap = akun.filter((a) => a.health === 'OK' && !a.dijeda).length;
  const cek = async () => {
    setSibuk(true);
    try {
      const r = await fetch('/api/flow?detail=1').then((x) => x.json());
      if (r.galat) throw new Error(r.galat);
      setRinci(r);
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const ubah = async (url, isi, pesan) => {
    try {
      await kirim(url, isi, 'POST');
      if (pesan) toast(pesan);
      setRinci(null);
      status.muatUlang();
    } catch (e) {
      toastGalat(e);
    }
  };
  const jadikanUtama = (email) => ubah('/api/flow/setelan', { urutan: [email, ...akun.map((a) => a.email).filter((e) => e !== email)] }, 'Akun utama diganti');
  return (
    <div className="blok flow">
      <div className="baris-judul-flow">
        <div>
          <h2 className="label">Google Flow · lewat useapi.net</h2>
          <p className="kecil">
            <b>
              {akun.length} akun Google · {siap} siap
            </b>
          </p>
        </div>
        <div className="baris-tombol">
          <button type="button" className="kecil" disabled={sibuk} onClick={cek}>
            {sibuk ? 'Memeriksa…' : 'Cek semua akun'}
          </button>
          <a className="tombol kecil" href="https://useapi.net/docs/start-here/setup-google-flow" target="_blank" rel="noreferrer">
            Tambah akun di useapi.net
          </a>
        </div>
      </div>
      {status.galat && <p className="kecil teks-bahaya">{status.galat}</p>}
      {akun.length > 0 && (
        <div className="gulir-x">
          <table className="tabel">
            <thead>
              <tr>
                <th scope="col">Akun Google</th>
                <th scope="col">Paket</th>
                <th scope="col">Kredit Flow</th>
                <th scope="col">Status</th>
                <th scope="col">Peran</th>
                <th scope="col" className="sel-aksi">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {akun.map((a, i) => (
                <tr key={a.email}>
                  <td>
                    <b className="nama-berkas">{a.email}</b>
                  </td>
                  <td>{a.paket || <span className="redup">—</span>}</td>
                  <td>{a.kredit != null ? a.kredit.toLocaleString('id-ID') : <span className="redup">{rinci ? '—' : 'cek dulu'}</span>}</td>
                  <td>
                    {a.dijeda ? (
                      <span className="teks-bahaya" title={a.dijeda.alasan}>
                        Dijeda · ditandai Google
                      </span>
                    ) : a.health === 'OK' ? (
                      <span className="teks-sukses">Siap</span>
                    ) : (
                      <span className="teks-bahaya" title={a.error || ''}>
                        {a.health}
                      </span>
                    )}
                  </td>
                  <td>{a.peran}</td>
                  <td className="sel-aksi">
                    {a.dijeda ? (
                      <button type="button" className="kecil" onClick={() => ubah('/api/flow/aktifkan', { email: a.email }, 'Akun diaktifkan lagi')}>
                        Aktifkan lagi
                      </button>
                    ) : i > 0 ? (
                      <button type="button" className="kecil" onClick={() => jadikanUtama(a.email)}>
                        Jadikan utama
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <fieldset className="pilihan-akun">
        <legend className="label">Pemakaian akun</legend>
        <label>
          <input type="radio" name="mode-flow" checked={status.mode === 'berurutan'} onChange={() => ubah('/api/flow/setelan', { mode: 'berurutan' })} />
          <span>
            <b>Utama dulu, lalu cadangan</b>
            <span className="kecil redup">Akun cadangan dipakai bila akun utama tidak siap atau kreditnya kurang untuk klip.</span>
          </span>
        </label>
        <label>
          <input type="radio" name="mode-flow" checked={status.mode === 'pilih'} onChange={() => ubah('/api/flow/setelan', { mode: 'pilih' })} />
          <span>
            <b>Pilih akun setiap kali membuat</b>
            <span className="kecil redup">Dialog pembuatan selalu menanyakan akun yang dipakai.</span>
          </span>
        </label>
      </fieldset>
      <CatatanRisiko />
    </div>
  );
}

function CatatanRisiko() {
  return (
    <p className="kecil catatan-risiko" role="note">
      Layanan pihak ketiga, bukan API resmi Google. Pakai akun yang terpisah dari akun utama Ulik Silam. Akun yang ditandai Google sebagai aktivitas tidak biasa dijeda dan tugasnya berhenti; katalog tidak memindahkannya diam-diam ke akun lain.
    </p>
  );
}

// ---------- referensi tokoh ----------
export function ReferensiFlow({ slug, status, info }) {
  const [sibuk, setSibuk] = useState(false);
  if (!status?.adaToken || !info?.referensi.length) return null;
  const akun = info.akunDikenal;
  const unggah = async () => {
    setSibuk(true);
    try {
      await kirim(`/api/proyek/${slug}/flow/unggah`, {}, 'POST');
      toast('Lembar karakter sedang diunggah ke Flow');
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const kurang = info.referensi.some((r) => r.ada && akun.some((e) => !r.diAkun[e]));
  return (
    <div className="blok">
      <div className="baris-judul-flow">
        <div>
          <h2 className="label">Referensi tokoh di Flow</h2>
          <p className="kecil redup">
            Lembar karakter diunggah sekali ke setiap akun, lalu dikirim sebagai referensi di setiap ilustrasi yang menyebut <code>@NamaTokoh</code>. Unggahan juga terjadi otomatis saat membuat ilustrasi.
          </p>
        </div>
        {kurang && (
          <button type="button" className="kecil" disabled={sibuk} onClick={unggah}>
            Unggah yang belum ke semua akun
          </button>
        )}
      </div>
      <ul className="daftar-referensi">
        {info.referensi.map((r) => {
          const n = akun.filter((e) => r.diAkun[e]).length;
          return (
            <li key={r.nama}>
              <span className="gbr-mini">{r.url ? <img src={r.url} alt="" loading="lazy" /> : null}</span>
              <span>
                <b>{r.nama}</b> <code>@{r.aset}</code>
                <br />
                {!r.ada ? (
                  <span className="kecil teks-bahaya">Belum ada gambar lembar karakter; ilustrasi yang menyebut tokoh ini belum bisa dibuat.</span>
                ) : (
                  <span className={`kecil ${n === akun.length ? 'teks-sukses' : 'redup'}`}>
                    Di {n} dari {akun.length} akun · {r.berkas}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- antrean ----------
export function TugasFlow({ slug }) {
  const tugas = useTugas().filter((t) => t.kunci?.startsWith(`flow:${slug}:`));
  const t = tugas.find((x) => AKTIF.includes(x.status)) || tugas[0];
  if (!t) return null;
  const jalan = AKTIF.includes(t.status);
  const r = t.rincian || [];
  const selesai = r.filter((x) => !['antre', 'berjalan'].includes(x.status)).length;
  const hentikan = async () => {
    try {
      await kirim(`/api/tugas/${t.id}/batal`, {}, 'POST');
      toast('Antrean dihentikan setelah adegan yang sedang dibuat');
    } catch (e) {
      toastGalat(e);
    }
  };
  const warna = { selesai: 'teks-sukses', ditolak: 'teks-bahaya', gagal: 'teks-bahaya', dilewati: 'redup', antre: 'redup', berjalan: '' };
  const label = { selesai: 'selesai', ditolak: 'ditolak filter keamanan', gagal: 'gagal', dilewati: 'dilewati', antre: 'belum dikirim', berjalan: 'sedang dibuat' };
  return (
    <div className="blok" aria-live="polite">
      <div className="baris-judul-flow">
        <div>
          <h2 className="label">Tugas Flow</h2>
          <p>
            <b>{t.nama}</b> <span className="redup kecil">· {jalan ? t.pesan || (t.status === 'menunggu' ? 'menunggu giliran' : 'berjalan') : t.pesan}</span>
          </p>
          {t.akun && <p className="kecil redup">Akun {t.akun}</p>}
        </div>
        {jalan && (
          <button type="button" className="kecil bahaya" onClick={hentikan}>
            Hentikan
          </button>
        )}
      </div>
      {r.length > 1 && (
        <div className="batang" role="progressbar" aria-valuemin={0} aria-valuemax={r.length} aria-valuenow={selesai} aria-label="Kemajuan antrean">
          <i style={{ width: `${(100 * selesai) / r.length}%` }} />
        </div>
      )}
      {r.length > 0 && (
        <ul className="daftar-ringkas kecil">
          {r.map((x) => (
            <li key={x.nomor}>
              <span>
                Adegan {nn(x.nomor)} <span className={warna[x.status]}>· {label[x.status] || x.status}</span>
              </span>
              {x.pesan && x.status !== 'selesai' && <span className="redup">{x.pesan}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- tombol per adegan ----------
export function AksiFlowAdegan({ slug, status, info, nomor }) {
  const [buka, setBuka] = useState(null);
  const tugas = useTugas();
  if (!status?.adaToken || !info) return null;
  const a = info.adegan.find((x) => x.nomor === nomor);
  if (!a) return <p className="kecil redup">Adegan ini tidak punya prompt Gemini di KONSEP.md.</p>;
  const jalanIl = tugas.some((t) => t.kunci === `flow:${slug}:ilustrasi` && AKTIF.includes(t.status));
  const jalanKlip = tugas.some((t) => t.kunci === `flow:${slug}:klip:${nomor}` && AKTIF.includes(t.status));
  const belumDipilih = a.variasi.filter((v) => v.putaran === a.variasi[0]?.putaran && !a.dipilih?.startsWith(v.putaran)).length;
  return (
    <div className="baris-tombol">
      <button type="button" className="kecil" disabled={jalanIl} onClick={() => setBuka('ilustrasi')}>
        {jalanIl ? 'Antrean ilustrasi berjalan…' : a.gambar ? 'Buat ulang ilustrasi (Flow)' : 'Buat ilustrasi (Flow)'}
      </button>
      {a.variasi.length > 0 && (
        <button type="button" className="kecil" onClick={() => setBuka('variasi')}>
          Pilih variasi{belumDipilih ? ` (${belumDipilih} baru)` : ''}
        </button>
      )}
      {a.gambar && (
        <button type="button" className="kecil" disabled={jalanKlip} onClick={() => setBuka('klip')}>
          {jalanKlip ? 'Klip sedang dibuat…' : a.klip ? 'Buat ulang klip' : 'Buat klip video'}
        </button>
      )}
      {buka === 'ilustrasi' && <DialogIlustrasi slug={slug} status={status} info={info} a={a} onTutup={() => setBuka(null)} />}
      {buka === 'variasi' && <DialogVariasi slug={slug} a={a} onTutup={() => setBuka(null)} />}
      {buka === 'klip' && <DialogKlip slug={slug} status={status} a={a} onTutup={() => setBuka(null)} />}
    </div>
  );
}

/** Tombol "Buat N ilustrasi yang kurang" untuk adegan tanpa ilustrasi. */
export function BatchFlow({ slug, status, info }) {
  const [buka, setBuka] = useState(false);
  const tugas = useTugas();
  if (!status?.adaToken || !info) return null;
  const kurang = info.adegan.filter((a) => !a.gambar && !a.klip && !a.variasi.length);
  if (!kurang.length) return null;
  const jalan = tugas.some((t) => t.kunci === `flow:${slug}:ilustrasi` && AKTIF.includes(t.status));
  return (
    <>
      <button type="button" className="utama kecil" disabled={jalan} onClick={() => setBuka(true)}>
        {jalan ? 'Antrean ilustrasi berjalan…' : `Buat ${kurang.length} ilustrasi yang kurang`}
      </button>
      {buka && <DialogIlustrasi slug={slug} status={status} info={info} daftar={kurang} onTutup={() => setBuka(false)} />}
    </>
  );
}

function PilihAkun({ status, nilai, setNilai }) {
  const siap = status.akun.filter((a) => a.health === 'OK' && !a.dijeda);
  return (
    <label className="form-tegak">
      <span className="kecil redup">Akun</span>
      <select value={nilai} onChange={(e) => setNilai(e.target.value)}>
        {status.mode !== 'pilih' && <option value="">Otomatis ({siap[0]?.email || 'tidak ada yang siap'})</option>}
        {status.mode === 'pilih' && <option value="">Pilih akun…</option>}
        {siap.map((a) => (
          <option key={a.email} value={a.email}>
            {a.email}
          </option>
        ))}
      </select>
    </label>
  );
}

function DialogIlustrasi({ slug, status, info, a = null, daftar = null, onTutup }) {
  const satu = !!a;
  const [teks, setTeks] = useState(a?.teks || '');
  const [simpan, setSimpan] = useState(false);
  const [gaya, setGaya] = useState('');
  const [akun, setAkun] = useState('');
  const [model, setModel] = useState('nano-banana-3');
  const [jumlah, setJumlah] = useState(4);
  const [resolusi, setResolusi] = useState('2k');
  const [pra, setPra] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const m = status.modelGambar.find((x) => x.id === model);
  const denganGambar = info.adegan.filter((x) => x.gambar && x.nomor !== a?.nomor);
  const diubah = satu && teks !== a.teks;
  useEffect(() => {
    if (!satu) return;
    const t = setTimeout(async () => {
      try {
        setPra(await kirim(`/api/proyek/${slug}/flow/pratinjau`, { nomor: a.nomor, teks, gaya: gaya || null }, 'POST'));
      } catch (e) {
        setPra({ galat: e.message });
      }
    }, 300);
    return () => clearTimeout(t);
  }, [teks, gaya]);
  const buat = async () => {
    setSibuk(true);
    try {
      if (satu && simpan) await kirim(`/api/proyek/${slug}/flow/prompt`, { nomor: a.nomor, teks }, 'POST');
      const r = await kirim(`/api/proyek/${slug}/flow/ilustrasi`, { nomor: satu ? [a.nomor] : daftar.map((x) => x.nomor), teks: satu ? teks : null, gaya: gaya || null, akun: akun || null, model, jumlah, resolusi }, 'POST');
      toast(r.jumlah > 1 ? `${r.jumlah} adegan masuk antrean Flow` : `Adegan ${nn(a.nomor)} masuk antrean Flow`);
      onTutup();
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const terhalang = (satu && (pra?.galat || pra?.kurang?.length)) || (status.mode === 'pilih' && !akun);
  return (
    <DialogKonfirmasi
      buka
      lebar
      judul={satu ? `Buat ilustrasi adegan ${nn(a.nomor)}` : `Buat ${daftar.length} ilustrasi yang kurang`}
      aksi={sibuk ? 'Mengirim…' : `Buat ${jumlah} variasi${satu ? '' : ' per adegan'}`}
      sibuk={sibuk || !!terhalang}
      onAksi={buat}
      onTutup={onTutup}
      isi={
        <div className="form-tegak">
          {satu ? (
            <>
              <label className="form-tegak">
                <span className="kecil redup">
                  Prompt Flow {diubah && <span className="pil-diubah">diubah</span>}
                </span>
                <textarea className="teks-narasi" rows={6} value={teks} onChange={(e) => setTeks(e.target.value)} />
              </label>
              <div className="baris-tombol kecil">
                <label className="baris-centang">
                  <input type="checkbox" checked={simpan} disabled={!diubah} onChange={(e) => setSimpan(e.target.checked)} />
                  <span>Simpan perubahan prompt untuk adegan ini</span>
                </label>
                {diubah && (
                  <button type="button" className="kecil" onClick={() => setTeks(a.asli)}>
                    Kembalikan ke naskah
                  </button>
                )}
              </div>
              <p className="kecil redup">Perubahan disimpan di prompt-flow.json; KONSEP.md tidak diubah.</p>
              <Referensi pra={pra} />
            </>
          ) : (
            <>
              <p className="kecil">
                Adegan {daftar.map((x) => nn(x.nomor)).join(', ')}. Satu adegan sekali jalan; adegan yang lembar tokohnya belum ada atau ditolak filter keamanan dilewati, batch jalan terus. Bila Google menandai aktivitas tidak biasa, seluruh batch berhenti.
              </p>
              <p className="kecil redup">Prompt dari KONSEP.md (atau prompt-flow.json bila pernah diubah) dengan referensi tokoh masing-masing adegan.</p>
            </>
          )}
          <div className="kisi-pilihan">
            <PilihAkun status={status} nilai={akun} setNilai={setAkun} />
            <label className="form-tegak">
              <span className="kecil redup">Model</span>
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                {status.modelGambar.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-tegak">
              <span className="kecil redup">Variasi</span>
              <select value={jumlah} onChange={(e) => setJumlah(+e.target.value)}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-tegak">
              <span className="kecil redup">Resolusi (9:16)</span>
              <select value={m?.resolusi.length ? resolusi : ''} disabled={!m?.resolusi.length} onChange={(e) => setResolusi(e.target.value)}>
                {m?.resolusi.length ? m.resolusi.map((r) => <option key={r}>{r}</option>) : <option value="">bawaan</option>}
              </select>
            </label>
          </div>
          <label className="form-tegak">
            <span className="kecil redup">Referensi gaya (opsional)</span>
            <select value={gaya} onChange={(e) => setGaya(e.target.value)}>
              <option value="">Tanpa referensi gaya</option>
              {denganGambar.map((x) => (
                <option key={x.nomor} value={x.nomor}>
                  Ilustrasi adegan {nn(x.nomor)}
                </option>
              ))}
            </select>
          </label>
          <p className="kecil">
            <b>Biaya:</b> 0 kredit Flow (gambar tidak memakai kredit). Resolusi 2k butuh paket Google AI berbayar. Hasil masuk ke <code>ilustrasi/_variasi/</code> untuk dipilih; ilustrasi yang sudah ada tidak diganti sebelum kamu memilih.
          </p>
        </div>
      }
    />
  );
}

function Referensi({ pra }) {
  if (!pra) return <p className="kecil redup">Menyiapkan referensi…</p>;
  if (pra.galat) return <p className="kecil teks-bahaya">{pra.galat}</p>;
  return (
    <div className="form-tegak">
      <span className="kecil redup">Referensi yang dikirim</span>
      {pra.refs.length ? (
        <ul className="daftar-ringkas kecil">
          {pra.refs.map((r) => (
            <li key={r.ref}>
              <span>
                <code>{r.jenis === 'gaya' ? 'Gaya' : `@${r.aset}`}</code> → <code>{r.ref}</code> <span className="redup">· {r.berkas || 'belum ada gambar'}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="kecil redup">Tidak ada referensi tokoh di prompt ini.</p>
      )}
      {pra.kurang.map((k) => (
        <p key={k} className="kecil teks-bahaya">
          {k}
        </p>
      ))}
      {pra.rujukanLain && <p className="kecil teks-peringatan">Prompt masih menyebut gambar acuan di luar lembar karakter konsep ini; Flow tidak menerimanya otomatis.</p>}
      <details className="kecil">
        <summary>Lihat prompt yang dikirim ke Flow</summary>
        <pre className="prompt">{pra.teksKirim}</pre>
      </details>
    </div>
  );
}

function DialogVariasi({ slug, a, onTutup }) {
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
                      {a.dipilih === v.berkas ? ' · dipakai' : ''}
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

function DialogKlip({ slug, status, a, onTutup }) {
  const [model, setModel] = useState('veo-3.1-lite');
  const [durasi, setDurasi] = useState(8);
  const [teks, setTeks] = useState(null);
  const [akun, setAkun] = useState('');
  const [pk, setPk] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const m = status.modelKlip.find((x) => x.id === model);
  useEffect(() => {
    if (!m.durasi.includes(durasi)) setDurasi(m.durasi[m.durasi.length - 1]);
  }, [model]);
  useEffect(() => {
    kirim(`/api/proyek/${slug}/flow/klip-perkiraan`, { nomor: a.nomor, model, durasi }, 'POST')
      .then((r) => {
        setPk(r);
        setTeks((t) => t ?? r.gerak);
      })
      .catch((e) => setPk({ galat: e.message }));
  }, [model, durasi]);
  const buat = async () => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${slug}/flow/klip`, { nomor: a.nomor, model, durasi, teks, akun: akun || null }, 'POST');
      toast(`Klip adegan ${nn(a.nomor)} masuk antrean Flow (${r.kredit} kredit)`);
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
      judul={`Buat klip video adegan ${nn(a.nomor)}`}
      aksi={sibuk ? 'Mengirim…' : `Buat klip${pk?.kredit != null ? ` · ${pk.kredit} kredit` : ''}`}
      sibuk={sibuk || !pk || !!pk.galat || (status.mode === 'pilih' && !akun)}
      onAksi={buat}
      onTutup={onTutup}
      isi={
        <div className="form-tegak">
          <div className="klip-atas">
            {a.gambar && <img src={a.gambar} alt={`Bingkai awal adegan ${nn(a.nomor)}`} className="bingkai-awal" />}
            <div className="form-tegak">
              <p className="kecil">Ilustrasi adegan ini dipakai sebagai bingkai awal. Hasilnya ditulis ke <code>ilustrasi/adegan-{nn(a.nomor)}.mp4</code> dan dipakai render menggantikan gambar.</p>
              <div className="kisi-pilihan">
                <PilihAkun status={status} nilai={akun} setNilai={setAkun} />
                <label className="form-tegak">
                  <span className="kecil redup">Model</span>
                  <select value={model} onChange={(e) => setModel(e.target.value)}>
                    {status.modelKlip.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-tegak">
                  <span className="kecil redup">Durasi</span>
                  <select value={durasi} onChange={(e) => setDurasi(+e.target.value)}>
                    {m.durasi.map((d) => (
                      <option key={d} value={d}>
                        {d} detik
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
          <label className="form-tegak">
            <span className="kecil redup">Prompt gerak{a.gerak ? ' (dari KONSEP.md)' : ' (usulan bawaan)'}</span>
            <textarea className="teks-narasi" rows={4} value={teks ?? ''} onChange={(e) => setTeks(e.target.value)} />
          </label>
          {pk?.galat ? (
            <p className="kecil teks-bahaya">{pk.galat}</p>
          ) : (
            pk && (
              <p className="kecil">
                <b>Biaya: ±{pk.kredit} kredit Flow</b> <span className="redup">({pk.dasar})</span>
                {pk.adaKlip && <span className="teks-peringatan"> · klip lama dipindah ke _lama/</span>}
              </p>
            )
          )}
          <p className="kecil redup">Suara bawaan klip tidak dipakai; video tetap memakai narasi, musik, dan SFX sendiri. Bila adegan lebih panjang dari klip, frame terakhir ditahan.</p>
        </div>
      }
    />
  );
}
