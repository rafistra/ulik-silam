// Google Flow setengah otomatis (gratis) di tab Aset: persiapan, sesi per adegan, ringkasan, dan impor banyak
// (server/flow-manual.mjs). Rafi menekan Generate di Flow dengan akunnya sendiri; katalog menyalin prompt dan
// mengambil hasil unduhan dari folder yang diamati.
import React, { useEffect, useMemo, useState } from 'react';
import { useData, kirim, toast, toastGalat } from '../data.jsx';
import { DialogKonfirmasi, TombolSalin, Pisah } from '../ui.jsx';
import { DialogVariasi } from './Flow.jsx';

const nn = (n) => String(n).padStart(2, '0');
const URL_FLOW = 'https://labs.google/fx/tools/flow';

async function salin(teks) {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    toast('Tidak bisa menyalin. Pilih teks prompt lalu salin manual.', { galat: true });
    return false;
  }
}

/** Keadaan sesi; ditanyakan ulang tiap 2,5 detik selama sesi berjalan (server juga memantau folder sendiri). */
export function useSesiFlow(slug) {
  const r = useData(`/api/proyek/${slug}/flow/sesi`, { jenis: ['aset', 'proyek'] });
  const aktif = r.data?.sesi?.aktif != null;
  const { muatUlang } = r;
  useEffect(() => {
    if (!aktif) return;
    const t = setInterval(muatUlang, 2500);
    return () => clearInterval(t);
  }, [aktif, muatUlang]);
  return r;
}

/** Status satu adegan untuk ringkasan dan strip adegan. */
function statusAdegan(fa, sesi) {
  if (!fa) return { kode: 'belum', label: 'belum dikerjakan' };
  const terbaru = fa.variasi[0]?.putaran;
  const dipakai = fa.dipilih && fa.variasi.some((v) => v.berkas === fa.dipilih);
  if (terbaru && !(dipakai && fa.dipilih.startsWith(terbaru))) return { kode: 'pilih', label: 'menunggu dipilih' };
  if (dipakai || fa.gambar) return { kode: 'dipakai', label: dipakai ? 'sudah dipakai' : 'sudah ada ilustrasi' };
  if (sesi?.dilewati.includes(fa.nomor)) return { kode: 'lewat', label: 'dilewati' };
  return { kode: 'belum', label: 'belum dikerjakan' };
}
const WARNA = { pilih: 'teks-peringatan', dipakai: 'teks-sukses', lewat: 'redup', belum: 'redup' };

export function SesiFlow({ data, fp }) {
  const slug = data.slug;
  const { data: s, muatUlang } = useSesiFlow(slug);
  const [impor, setImpor] = useState(false);
  if (!s || !fp) return null;
  const sesi = s.sesi;
  return (
    <>
      {sesi?.aktif != null ? (
        <SesiBerjalan data={data} fp={fp} s={s} muatUlang={muatUlang} />
      ) : (
        <Persiapan data={data} fp={fp} s={s} muatUlang={muatUlang} bukaImpor={() => setImpor(true)} />
      )}
      {impor && <DialogImpor slug={slug} fp={fp} onTutup={() => setImpor(false)} />}
    </>
  );
}

// ---------- persiapan dan ringkasan ----------
function Persiapan({ data, fp, s, muatUlang, bukaImpor }) {
  const slug = data.slug;
  const [lingkup, setLingkup] = useState('kurang');
  const [pindah, setPindah] = useState(s.pindah);
  const [sibuk, setSibuk] = useState(false);
  const [variasi, setVariasi] = useState(null);
  const judul = data.judul || data.konsep?.judul || slug;
  const kurang = fp.adegan.filter((a) => !a.gambar && !a.variasi.length);
  const pilihan = lingkup === 'kurang' ? kurang : fp.adegan;
  const sesi = s.sesi;
  const belumDiFlow = fp.referensi.filter((r) => !s.diFlow[r.nama]);

  const ubahDiFlow = async (nama, ada) => {
    try {
      await kirim(`/api/proyek/${slug}/flow/sesi/di-flow`, { nama, ada }, 'POST');
      muatUlang();
    } catch (e) {
      toastGalat(e);
    }
  };
  const jalankan = async (url, isi, teksSalin) => {
    setSibuk(true);
    try {
      if (teksSalin) await salin(teksSalin);
      await kirim(url, isi, 'POST');
      muatUlang();
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const mulai = () => jalankan(`/api/proyek/${slug}/flow/sesi/mulai`, { nomor: pilihan.map((a) => a.nomor), pindah }, pilihan[0]?.teks);
  const lanjutkan = () => jalankan(`/api/proyek/${slug}/flow/sesi/lanjutkan`, {}, fp.adegan.find((a) => a.nomor === sesi.terakhir)?.teks);
  const tutup = () => jalankan(`/api/proyek/${slug}/flow/sesi/tutup`, {});

  return (
    <div className="blok flow-manual">
      <div className="baris-judul-flow">
        <div>
          <h2 className="label">Google Flow<Pisah />setengah otomatis</h2>
          <p className="kecil redup">
            Kamu menekan Generate di Flow dengan akun Google-mu sendiri. Katalog menyalin prompt tiap adegan dan mengambil gambar yang kamu unduh ke variasi adegan itu. Gratis, tanpa layanan pihak ketiga.
          </p>
        </div>
        <div className="baris-tombol">
          {s.belumMasuk > 0 && (
            <button type="button" className="kecil" onClick={bukaImpor}>
              Impor banyak ({s.belumMasuk} berkas)
            </button>
          )}
          <a className="tombol kecil" href={URL_FLOW} target="_blank" rel="noreferrer">
            Buka Flow
          </a>
        </div>
      </div>

      {sesi && <Ringkasan slug={slug} fp={fp} sesi={sesi} sibuk={sibuk} lanjutkan={lanjutkan} tutup={tutup} setVariasi={setVariasi} />}

      {!sesi && (
        <ol className="langkah-flow">
          <li>
            <b>Proyek Flow.</b> Buat satu proyek Flow untuk video ini supaya lembar karakter dan hasilnya tidak tercampur.
            <div className="baris-tombol">
              <code className="kecil">{judul}</code>
              <TombolSalin className="kecil" teks={judul} label="Salin nama" />
            </div>
          </li>
          {fp.referensi.length > 0 && (
            <li>
              <b>Lembar karakter.</b> Unggah sekali ke proyek Flow dengan nama aset persis seperti di bawah; prompt adegan memakai nama itu.
              <ul className="daftar-referensi">
                {fp.referensi.map((r) => (
                  <li key={r.nama}>
                    <span className="gbr-mini">{r.url ? <img src={r.url} alt="" loading="lazy" /> : null}</span>
                    <span className="form-tegak rapat">
                      <span>
                        <b>{r.nama}</b> <code>@{r.aset}</code> <TombolSalin className="kecil" teks={r.aset} label="Salin nama aset" />
                      </span>
                      {r.url ? (
                        <a className="kecil" href={r.url} target="_blank" rel="noreferrer">
                          Buka gambar lembar
                        </a>
                      ) : (
                        <span className="kecil teks-bahaya">Belum ada gambar lembar karakter.</span>
                      )}
                      <label className="baris-centang kecil">
                        <input type="checkbox" checked={!!s.diFlow[r.nama]} onChange={(e) => ubahDiFlow(r.nama, e.target.checked)} />
                        Sudah di Flow
                      </label>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          )}
          <li>
            <b>Folder unduhan.</b> Atur lokasi unduhan browser ke folder ini (Chrome: Setelan → Download → Lokasi). Hanya gambar yang masuk setelah sesi dimulai yang diambil.
            <div className="baris-tombol">
              <code className="kecil nama-berkas">{s.folder}</code>
              <TombolSalin className="kecil" teks={s.folder} label="Salin path" />
            </div>
            <label className="baris-centang kecil">
              <input type="checkbox" checked={pindah} onChange={(e) => setPindah(e.target.checked)} />
              Pindahkan berkas dari folder unduhan (folder tetap bersih); bila tidak dicentang, berkas disalin.
            </label>
          </li>
          <li>
            <b>Adegan.</b>
            <div className="baris-tombol" role="radiogroup" aria-label="Adegan yang dikerjakan">
              <label className="baris-centang kecil">
                <input type="radio" name="lingkup-flow" checked={lingkup === 'kurang'} onChange={() => setLingkup('kurang')} />
                Yang belum punya ilustrasi atau variasi ({kurang.length})
              </label>
              <label className="baris-centang kecil">
                <input type="radio" name="lingkup-flow" checked={lingkup === 'semua'} onChange={() => setLingkup('semua')} />
                Semua adegan ({fp.adegan.length})
              </label>
            </div>
          </li>
        </ol>
      )}

      {!sesi && (
        <div className="baris-judul-flow">
          <p className="kecil redup">
            {s.lain ? (
              <span className="teks-peringatan">Sesi Flow sedang berjalan di proyek {s.lain}; memulai di sini menjedanya. </span>
            ) : null}
            {belumDiFlow.length > 0 && fp.referensi.length > 0 ? `Belum dicentang di Flow: ${belumDiFlow.map((r) => r.nama).join(', ')}. ` : ''}
            Prompt adegan pertama langsung tersalin saat sesi dimulai.
          </p>
          <button type="button" className="utama" disabled={sibuk || !pilihan.length} onClick={mulai}>
            {pilihan.length ? <>Mulai sesi<Pisah />{pilihan.length} adegan</> : 'Semua adegan sudah punya ilustrasi'}
          </button>
        </div>
      )}
      {variasi && <DialogVariasi slug={slug} a={variasi} onTutup={() => setVariasi(null)} />}
    </div>
  );
}

function Ringkasan({ slug, fp, sesi, sibuk, lanjutkan, tutup, setVariasi }) {
  const per = Object.fromEntries(fp.adegan.map((a) => [a.nomor, a]));
  const baris = sesi.daftar.map((n) => ({ n, fa: per[n], st: statusAdegan(per[n], sesi), masuk: (sesi.masuk[n] || []).filter((x) => x.jenis === 'gambar').length }));
  const hitung = (k) => baris.filter((b) => b.st.kode === k).length;
  const terakhirI = sesi.daftar.indexOf(sesi.terakhir);
  const habis = terakhirI === sesi.daftar.length - 1 || terakhirI < 0;
  return (
    <div className="form-tegak">
      <p>
        <b>{habis ? 'Sesi selesai' : `Sesi dijeda di adegan ${nn(sesi.terakhir)}`}</b>
        <span className="kecil redup">
          <Pisah />{hitung('pilih')} menunggu dipilih<Pisah />{hitung('dipakai')} sudah dipakai<Pisah />{hitung('lewat')} dilewati<Pisah />{hitung('belum')} belum dikerjakan
        </span>
      </p>
      <div className="gulir-x">
        <table className="tabel">
          <thead>
            <tr>
              <th scope="col">Adegan</th>
              <th scope="col">Hasil sesi</th>
              <th scope="col">Status</th>
              <th scope="col" className="sel-aksi">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {baris.map(({ n, fa, st, masuk }) => (
              <tr key={n}>
                <td>{nn(n)}</td>
                <td>{masuk ? `${masuk} gambar` : <span className="redup">belum ada</span>}</td>
                <td className={WARNA[st.kode]}>{st.label}</td>
                <td className="sel-aksi">
                  {fa?.variasi.length > 0 && (
                    <button type="button" className="kecil" onClick={() => setVariasi(fa)}>
                      Pilih variasi
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="baris-tombol">
        {!habis && (
          <button type="button" className="utama" disabled={sibuk} onClick={lanjutkan}>
            Lanjutkan dari adegan {nn(sesi.terakhir)}
          </button>
        )}
        <button type="button" disabled={sibuk} onClick={tutup}>
          Tutup sesi
        </button>
      </div>
      <p className="kecil redup">Menutup sesi tidak menghapus apa pun: variasi tetap di ilustrasi/_variasi/ dan bisa dipilih dari pratinjau adegan.</p>
    </div>
  );
}

// ---------- sesi berjalan ----------
function SesiBerjalan({ data, fp, s, muatUlang }) {
  const slug = data.slug;
  const sesi = s.sesi;
  const n = sesi.aktif;
  const fa = fp.adegan.find((a) => a.nomor === n);
  const ka = data.konsep.adegan.find((a) => a.nomor === n);
  const i = sesi.daftar.indexOf(n);
  const berikut = sesi.daftar[i + 1] ?? null;
  const masuk = sesi.masuk[n] || [];
  const [sibuk, setSibuk] = useState(false);
  const [seret, setSeret] = useState(false);
  const [tersalin, setTersalin] = useState(n);
  const [variasi, setVariasi] = useState(null);
  const per = useMemo(() => Object.fromEntries(fp.adegan.map((a) => [a.nomor, a])), [fp]);
  const urlVariasi = (nomor, berkas) => per[nomor]?.variasi.find((v) => v.berkas === berkas)?.url;
  const belumDiFlow = (fa?.refs || []).filter((nama) => !s.diFlow[nama]);

  const pindahKe = async (ke, lewati = false) => {
    setSibuk(true);
    try {
      const teks = ke != null ? per[ke]?.teks : berikut != null ? per[berikut]?.teks : null;
      if (teks && (await salin(teks))) setTersalin(ke ?? berikut);
      await kirim(`/api/proyek/${slug}/flow/sesi/lanjut`, { ke, lewati }, 'POST');
      muatUlang();
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(false);
    }
  };
  const jeda = async () => {
    try {
      await kirim(`/api/proyek/${slug}/flow/sesi/jeda`, {}, 'POST');
      muatUlang();
    } catch (e) {
      toastGalat(e);
    }
  };
  const pindahVariasi = async (berkas, ke) => {
    try {
      await kirim(`/api/proyek/${slug}/flow/sesi/pindah`, { dari: n, berkas, ke: +ke }, 'POST');
      toast(`Gambar dipindah ke adegan ${nn(ke)}`);
      muatUlang();
    } catch (e) {
      toastGalat(e);
    }
  };
  const jatuhkan = async (e) => {
    e.preventDefault();
    setSeret(false);
    const files = [...(e.dataTransfer?.files || [])].filter((f) => /^image\/(png|jpeg|webp)$/.test(f.type));
    if (!files.length) return toast('Seret gambar PNG, JPG, atau WEBP.', { galat: true });
    for (const f of files) {
      try {
        const r = await fetch(`/api/proyek/${slug}/flow/sesi/unggah?nomor=${n}&nama=${encodeURIComponent(f.name)}`, { method: 'POST', headers: { 'Content-Type': f.type }, body: f });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).galat || r.statusText);
      } catch (err) {
        toastGalat(err);
      }
    }
    muatUlang();
  };

  return (
    <div className="blok flow-manual">
      <div className="baris-judul-flow">
        <div>
          <h2 className="label">Sesi Flow: adegan {nn(n)}</h2>
          <p className="kecil redup">
            {i + 1} dari {sesi.daftar.length} adegan<Pisah />unduhan dari Flow masuk otomatis ke adegan ini
          </p>
        </div>
        <div className="baris-tombol">
          <a className="tombol kecil" href={URL_FLOW} target="_blank" rel="noreferrer">
            Buka Flow
          </a>
          <button type="button" className="kecil" onClick={jeda}>
            Jeda sesi
          </button>
        </div>
      </div>
      <div className="batang" role="progressbar" aria-valuemin={0} aria-valuemax={sesi.daftar.length} aria-valuenow={i} aria-label="Kemajuan sesi">
        <i style={{ width: `${(100 * i) / sesi.daftar.length}%` }} />
      </div>
      <nav className="strip-adegan" aria-label="Adegan di sesi ini">
        {sesi.daftar.map((x) => {
          const st = statusAdegan(per[x], sesi);
          return (
            <button key={x} type="button" className={`kecil${x === n ? ' aktif' : ''}`} aria-current={x === n ? 'step' : undefined} title={st.label} disabled={sibuk || x === n} onClick={() => pindahKe(x)}>
              {nn(x)}
              {st.kode === 'pilih' ? ' •' : ''}
            </button>
          );
        })}
      </nav>

      <div className="kisi-sesi">
        <div className="form-tegak">
          {ka?.narasi && <blockquote className="narasi-sesi">{ka.narasi}</blockquote>}
          {fa?.refs.length > 0 && (
            <p className="kecil">
              Aset di prompt:{' '}
              {fa.refs.map((nama) => (
                <span key={nama} className={`pil${s.diFlow[nama] ? '' : ' pelita'}`} title={s.diFlow[nama] ? 'Sudah di Flow' : 'Belum dicentang di Flow'}>
                  @{fp.referensi.find((r) => r.nama === nama)?.aset || nama}
                </span>
              ))}
              {belumDiFlow.length > 0 && <span className="teks-peringatan"><Pisah />{belumDiFlow.join(', ')} belum dicentang di Flow</span>}
            </p>
          )}
          <div className="baris-judul-flow">
            <span className="kecil redup">{tersalin === n ? 'Prompt sudah tersalin' : 'Prompt adegan ini'}</span>
            <TombolSalin className="kecil" teks={fa?.teks || ''} label="Salin lagi" />
          </div>
          <pre className="prompt">{fa?.teks || 'Adegan ini tidak punya prompt di KONSEP.md.'}</pre>
          <ol className="kecil langkah-pendek">
            <li>Di Flow, tempel prompt (Ctrl+V).</li>
            <li>Tekan Generate dan tunggu hasilnya.</li>
            <li>Unduh hasil yang bagus; boleh lebih dari satu.</li>
            <li>Lanjut ke adegan berikutnya di sini.</li>
          </ol>
        </div>

        <div
          className={`zona-unduhan${seret ? ' seret' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setSeret(true);
          }}
          onDragLeave={() => setSeret(false)}
          onDrop={jatuhkan}
        >
          <p className="kecil" aria-live="polite">
            {s.menunggu > 0 ? 'Unduhan sedang ditulis…' : masuk.length ? `${masuk.length} berkas masuk ke adegan ${nn(n)}` : 'Menunggu gambar baru di folder unduhan…'}
          </p>
          {masuk.length > 0 ? (
            <ul className="kisi-masuk">
              {masuk.map((x) => (
                <li key={x.berkas}>
                  {x.jenis === 'gambar' ? <img src={urlVariasi(n, x.berkas)} alt={`Unduhan ${x.asal}`} /> : <span className="kecil">Klip {x.berkas}</span>}
                  {x.jenis === 'gambar' && (
                    <select className="kecil" aria-label={`Pindahkan ${x.asal} ke adegan lain`} value="" onChange={(e) => e.target.value && pindahVariasi(x.berkas, e.target.value)}>
                      <option value="">Pindahkan ke…</option>
                      {fp.adegan
                        .filter((a) => a.nomor !== n)
                        .map((a) => (
                          <option key={a.nomor} value={a.nomor}>
                            Adegan {nn(a.nomor)}
                          </option>
                        ))}
                    </select>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="kecil redup">
              Atau seret gambar ke kotak ini. Folder: <code className="nama-berkas">{s.folder}</code>
            </p>
          )}
          {fa?.variasi.length > 0 && (
            <button type="button" className="kecil" onClick={() => setVariasi(fa)}>
              Lihat dan pilih variasi
            </button>
          )}
        </div>
      </div>

      <div className="baris-judul-flow">
        <button type="button" disabled={sibuk} onClick={() => pindahKe(null, true)}>
          Lewati
        </button>
        <button type="button" className="utama" disabled={sibuk || !masuk.length} onClick={() => pindahKe(null)} title={masuk.length ? '' : 'Unduh minimal satu gambar dari Flow dulu'}>
          {berikut != null ? `Adegan berikutnya (${nn(berikut)}) →` : 'Selesai'}
        </button>
      </div>
      {variasi && <DialogVariasi slug={slug} a={variasi} onTutup={() => setVariasi(null)} />}
    </div>
  );
}

// ---------- impor banyak ----------
/** Tebak adegan dari urutan unduhan: berkas ke-i masuk ke target[floor(i / per)]. */
export function tebakPenugasan(berkas, target, per) {
  const total = berkas.filter((b) => b.jenis === 'gambar').length;
  const sisa = total % per;
  let ke = 0;
  return berkas.map((b) => {
    if (b.jenis !== 'gambar') return { nama: b.nama, nomor: null, ragu: false };
    const nomor = target[Math.floor(ke / per)] ?? null;
    const ragu = nomor == null || (sisa > 0 && ke >= total - sisa);
    ke++;
    return { nama: b.nama, nomor, ragu };
  });
}

function DialogImpor({ slug, fp, onTutup }) {
  const { data: u } = useData('/api/flow/unduhan', { jenis: ['aset'] });
  const [lingkup, setLingkup] = useState('kurang');
  const [per, setPer] = useState(2);
  const [ubahan, setUbahan] = useState({});
  const [sibuk, setSibuk] = useState(false);
  const target = (lingkup === 'kurang' ? fp.adegan.filter((a) => !a.gambar && !a.variasi.length) : fp.adegan).map((a) => a.nomor);
  const tebakan = useMemo(() => (u ? tebakPenugasan(u.berkas, target, per) : []), [u, target.join(','), per]);
  const baris = tebakan.map((t) => (t.nama in ubahan ? { ...t, nomor: ubahan[t.nama], ragu: false } : t));
  const jumlah = baris.filter((b) => b.nomor != null).length;
  const ragu = baris.filter((b) => b.ragu).length;
  const simpan = async () => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/proyek/${slug}/flow/impor`, { penugasan: baris }, 'POST');
      toast(`${r.jumlah} berkas masuk ke variasi ${r.adegan} adegan`);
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
      judul="Impor banyak hasil Flow"
      aksi={sibuk ? 'Memasukkan…' : `Masukkan ${jumlah} berkas`}
      sibuk={sibuk || !jumlah}
      onAksi={simpan}
      onTutup={onTutup}
      isi={
        !u ? (
          <p className="kecil redup">Membaca folder unduhan…</p>
        ) : !u.berkas.length ? (
          <p className="kecil">Folder unduhan kosong: semua berkas sudah masuk proyek.</p>
        ) : (
          <div className="form-tegak">
            <p className="kecil redup">
              Flow tidak menamai berkas dengan nomor adegan, jadi adegan ditebak dari urutan unduhan dan jumlah hasil per adegan. Periksa baris bertanda kuning dan ubah adegannya bila perlu. Video masuk sebagai klip adegan bila adegannya dipilih.
            </p>
            <div className="baris-tombol">
              <label className="form-tegak">
                <span className="kecil redup">Adegan tujuan, berurutan</span>
                <select value={lingkup} onChange={(e) => (setLingkup(e.target.value), setUbahan({}))}>
                  <option value="kurang">Yang belum punya ilustrasi atau variasi</option>
                  <option value="semua">Semua adegan</option>
                </select>
              </label>
              <label className="form-tegak">
                <span className="kecil redup">Hasil per adegan</span>
                <select value={per} onChange={(e) => (setPer(+e.target.value), setUbahan({}))}>
                  {[1, 2, 3, 4].map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {ragu > 0 && <p className="kecil teks-peringatan">{ragu} baris perlu dicek: jumlah berkas tidak pas dengan hasil per adegan.</p>}
            <div className="gulir-x">
              <table className="tabel">
                <thead>
                  <tr>
                    <th scope="col">Berkas</th>
                    <th scope="col">Diunduh</th>
                    <th scope="col">Adegan</th>
                  </tr>
                </thead>
                <tbody>
                  {u.berkas.map((b, i) => (
                    <tr key={b.nama} className={baris[i]?.ragu ? 'baris-ragu' : ''}>
                      <td>
                        <span className="baris-tombol">
                          <span className="gbr-mini">{b.jenis === 'gambar' && b.url ? <img src={b.url} alt="" loading="lazy" /> : null}</span>
                          <span className="nama-berkas kecil">{b.nama}</span>
                        </span>
                      </td>
                      <td className="kecil">{new Date(b.waktu).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                      <td>
                        <select aria-label={`Adegan untuk ${b.nama}`} value={baris[i]?.nomor ?? ''} onChange={(e) => setUbahan({ ...ubahan, [b.nama]: e.target.value === '' ? null : +e.target.value })}>
                          <option value="">Lewati</option>
                          {fp.adegan.map((a) => (
                            <option key={a.nomor} value={a.nomor}>
                              Adegan {nn(a.nomor)}
                              {b.jenis === 'video' ? ' (klip)' : ''}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }
    />
  );
}
