// Seri semua kanal (PRD §10): daftar seri dan kandidat, buat seri, detail seri dengan atur bagian dan video utuh.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { markdownKeHtml } from '../markdown.js';
import { useData, kirim, toastTulis, toastGalat } from '../data.jsx';
import { useKanal, useTemaObjek, cocokKanal, LencanaKanal } from '../kanal.jsx';
import { Tautan, pergi, useLokasi } from '../rute.jsx';
import { idTahap, DialogKonfirmasi, KotakGalat, Kosong, Kerangka, Pegangan, Pisah } from '../ui.jsx';
import SeriRencana from './SeriRencana.jsx';
import PanelAgen from './Agen.jsx';
import { MulaiIde, ObrolanIde, DokumenIde, useIde } from './Ide.jsx';

const URUT_STATUS = { berjalan: 0, selesai: 1, rencana: 2 };
const keSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function Seri({ slug, baru = false, agen = false }) {
  if (baru) return <BuatSeri />;
  return slug ? <DetailSeri key={slug} slug={slug} agen={agen} /> : <DaftarSeri />;
}

/** Bilah bagian: satu kotak per bagian berwarna tahap; slot rencana tanpa proyek bergaris putus-putus. */
function BilahBagian({ s }) {
  return (
    <span className="bilah-bagian" aria-hidden="true">
      {Array.from({ length: s.jumlah }, (_, i) => {
        const b = s.bagian[i];
        return <i key={i} className={b ? `tahap-${idTahap(b.tahap)}` : 'rencana'} title={b ? `${s.sebutanBagian} ${b.part ?? i + 1}: ${b.tahap}` : 'Belum ada proyek'} />;
      })}
    </span>
  );
}

function statusVideoUtuh(s) {
  const v = s.videoUtuh;
  if (!v) return 'Tanpa video utuh';
  if (v.proyek) return v.usang.length ? 'Video utuh perlu render ulang' : 'Video utuh dibuat';
  return `Video utuh: rencana, ${v.siap} dari ${v.total} render final`;
}

// ---------- daftar ----------
function DaftarSeri() {
  const { data, galat, muatUlang } = useData('/api/seri', { jenis: ['seri', 'proyek', 'aset'] });
  const { data: kandidat, muatUlang: muatKandidat } = useData('/api/seri/kandidat', { jenis: ['seri', 'proyek'] });
  const { aktif, cari, pengaturan, ubahPengaturan } = useKanal();
  if (!data) return galat ? <KotakGalat pesan={`Gagal memuat seri: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={3} />;
  const seri = data.filter((s) => cocokKanal(s, aktif)).sort((a, b) => URUT_STATUS[a.status] - URUT_STATUS[b.status] || a.nama.localeCompare(b.nama, 'id'));
  const kand = (kandidat || []).filter((g) => cocokKanal(g, aktif));
  const bukanSeri = async (kunci) => {
    try {
      await ubahPengaturan({ bukanSeri: [...(pengaturan?.bukanSeri || []), kunci] });
      muatKandidat();
    } catch (e) {
      toastGalat(e);
    }
  };
  return (
    <>
      <div className="judul-halaman">
        <h1>Seri</h1>
        <Tautan href="/seri/baru" className="tombol utama">
          Buat seri
        </Tautan>
      </div>
      {!seri.length ? (
        <Kosong judul="Belum ada seri">
          <Tautan href="/seri/baru" className="tombol utama">
            Buat seri
          </Tautan>
        </Kosong>
      ) : (
        <div className="kisi-kartu">
          {seri.map((s) => (
            <Tautan key={s.slug} href={`/seri/${s.slug}`} className="kartu-seri-baru">
              <LencanaKanal id={s.kanal} />
              <span className="h3">{s.nama}</span>
              <span className="kecil redup">
                {s.jumlah} {s.sebutanBagian}
              </span>
              <BilahBagian s={s} />
              <span className="kecil">
                {s.tayang} dari {s.jumlah} {s.sebutanBagian} tayang
              </span>
              <span className={`kecil ${s.videoUtuh?.usang?.length ? 'teks-peringatan' : 'redup'}`}>{statusVideoUtuh(s)}</span>
            </Tautan>
          ))}
        </div>
      )}
      {kand.length > 0 && (
        <section className="seksi" aria-labelledby="j-kandidat">
          <h2 id="j-kandidat" className="judul-seksi">
            Belum tercatat sebagai seri <span className="redup">({kand.length})</span>
          </h2>
          {kand.map((g) => (
            <div key={g.kunci} className="blok">
              <div className="baris-judul-proyek">
                <div>
                  <b>{g.nama}</b> <LencanaKanal id={g.kanal} />
                  <p className="kecil redup">{g.alasan}</p>
                </div>
                <div className="baris-chip">
                  <Tautan href={`/seri/baru?dari=${encodeURIComponent(g.kunci)}`} className="tombol">
                    Jadikan seri
                  </Tautan>
                  <button type="button" onClick={() => bukanSeri(g.kunci)}>
                    Bukan seri
                  </button>
                </div>
              </div>
              <ol className="daftar-ringkas">
                {g.proyek.map((p) => (
                  <li key={p.slug}>
                    <span>
                      <b>{cari(g.kanal)?.sebutanBagian || 'Part'} {p.nomor ?? '?'}</b><Pisah /><Tautan href={`/proyek/${p.slug}`}>{p.judul}</Tautan> <span className="pil-tahap">{p.tahap}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

// ---------- buat seri ----------
function BuatSeri() {
  const { kueri } = useLokasi();
  const dari = kueri.get('dari');
  const idIde = dari ? null : kueri.get('ide');
  const [manual, setManual] = useState(false);
  if (!dari && !idIde && !manual)
    return (
      <>
        <header className="kepala-proyek">
          <nav aria-label="Remah" className="remah kecil">
            <Tautan href="/seri">Seri</Tautan> <span aria-hidden="true">›</span> <span>Buat seri</span>
          </nav>
          <h1>Buat seri</h1>
        </header>
        <MulaiIde jenis="seri" onManual={() => setManual(true)} />
      </>
    );
  return <FormSeri key={idIde || 'manual'} dari={dari} idIde={idIde} />;
}

/** Form buat seri; dengan `idIde` form terisi dari draf brainstorming dan obrolannya tampil di kiri. */
function FormSeri({ dari, idIde }) {
  const { st: ide } = useIde(idIde);
  const disentuh = useRef(new Set());
  const { daftar, aktif, cari, setTimpaTema } = useKanal();
  const { data: kandidat } = useData(dari ? '/api/seri/kandidat' : null);
  const g = dari && kandidat?.find((x) => x.kunci === dari);
  const [isi, setIsi] = useState({ kanal: aktif !== 'semua' ? aktif : daftar[0]?.id, nama: '', slug: '', skill: '', jenis: '', jumlah: '', gabungan: true, catatan: '' });
  const [slugManual, setSlugManual] = useState(false);
  const [rencana, setRencana] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [galatKirim, setGalatKirim] = useState(null);
  const kanal = cari(isi.kanal);
  useEffect(() => {
    if (!g) return;
    const urut = [...g.proyek].sort((a, b) => (a.nomor ?? 99) - (b.nomor ?? 99));
    setIsi((x) => ({ ...x, kanal: g.kanal, nama: g.nama, jumlah: String(urut.length) }));
  }, [g?.kunci]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setTimpaTema(isi.kanal || null);
    return () => setTimpaTema(null);
  }, [isi.kanal, setTimpaTema]);
  // Slug dari nama, diawali awalan kanal bila ada.
  useEffect(() => {
    if (slugManual) return;
    const dasar = keSlug(isi.nama);
    const aw = kanal?.awalanSlug || '';
    setIsi((x) => ({ ...x, slug: dasar ? (dasar.startsWith(aw) ? dasar : aw + dasar) : '' }));
  }, [isi.nama, kanal?.awalanSlug, slugManual]);
  const proyekAda = g ? [...g.proyek].sort((a, b) => (a.nomor ?? 99) - (b.nomor ?? 99)).map((p) => p.slug) : null;
  const badan = { ...isi, jumlah: Number(isi.jumlah), ...(proyekAda ? { proyekAda } : {}) };
  const kunciRencana = JSON.stringify(badan);
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setRencana(await kirim('/api/seri', { ...badan, pratinjau: true }, 'POST'));
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [kunciRencana]); // eslint-disable-line react-hooks/exhaustive-deps
  const pakaiSkill = (kanal?.skill?.genre || []).length > 1;
  const gl = rencana?.galat || {};
  const sentuh = (k) => (k === 'slug' ? isi.slug : isi[k]) !== '' || galatKirim;
  const ubah = (k) => (e) => {
    disentuh.current.add(k);
    setIsi({ ...isi, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  };
  // Draf brainstorming: kanal draf, dan kolom yang belum diubah tangan mengikuti ide.json.
  const kunciIsian = JSON.stringify(ide?.isian || null);
  useEffect(() => {
    if (!ide) return;
    const x = ide.isian || {};
    const peta = { nama: x.nama, skill: x.skill, jenis: x.jenis, jumlah: x.jumlah ? String(x.jumlah) : '', gabungan: x.gabungan, catatan: x.catatan };
    setIsi((s) => {
      const y = { ...s, kanal: ide.kanal };
      for (const [k, v] of Object.entries(peta)) if (!disentuh.current.has(k) && v !== '' && v != null) y[k] = v;
      if (x.slug && !disentuh.current.has('slug')) y.slug = x.slug;
      return y;
    });
    if (x.slug && !disentuh.current.has('slug')) setSlugManual(true);
  }, [kunciIsian, ide?.kanal]); // eslint-disable-line react-hooks/exhaustive-deps
  const kirimSeri = async (e) => {
    e.preventDefault();
    setSibuk(true);
    try {
      const r = await kirim(idIde ? `/api/ide/${idIde}/buat` : '/api/seri', badan, 'POST');
      toastTulis(`Seri ${isi.nama} dibuat`, r);
      r.catatan?.forEach((c) => toastGalat(new Error(c)));
      pergi(`/seri/${r.slug}`);
    } catch (er) {
      setGalatKirim(er.message);
      toastGalat(er);
    }
    setSibuk(false);
  };
  const Pesan = ({ k }) => (gl[k] && sentuh(k) ? <span className="kecil teks-bahaya">{gl[k]}</span> : null);
  const bagianForm = (
    <>
    <form className="blok form-tegak" onSubmit={kirimSeri} noValidate>
      <label>
        <span>Kanal</span>
        <select value={isi.kanal || ''} onChange={ubah('kanal')} required disabled={!!g || !!idIde}>
          {daftar.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Nama seri</span>
        <input type="text" maxLength={80} value={isi.nama} onChange={ubah('nama')} required />
        <Pesan k="nama" />
      </label>
      <label>
        <span>Slug</span>
        <input
          type="text"
          value={isi.slug}
          pattern="^[a-z0-9-]+$"
          onChange={(e) => {
            disentuh.current.add('slug');
            setSlugManual(true);
            setIsi({ ...isi, slug: e.target.value });
          }}
          required
        />
        <Pesan k="slug" />
      </label>
      {pakaiSkill ? (
        <label>
          <span>Skill</span>
          <select value={isi.skill} onChange={ubah('skill')} required>
            <option value="">Pilih skill</option>
            {kanal.skill.genre.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <Pesan k="skill" />
        </label>
      ) : (
        kanal?.taksonomi && (
          <label>
            <span>{kanal.taksonomi.nama}</span>
            <select value={isi.jenis} onChange={ubah('jenis')} required>
              <option value="">Pilih</option>
              {kanal.taksonomi.nilai.map((v) => (
                <option key={v.id} value={v.label}>
                  {v.label}
                </option>
              ))}
            </select>
            <Pesan k="jenis" />
          </label>
        )
      )}
      <label>
        <span>Jumlah {kanal?.sebutanBagian || 'Part'}</span>
        <input type="number" min={kanal?.seri?.minBagian ?? 2} max={kanal?.seri?.maksBagian ?? 10} value={isi.jumlah} onChange={ubah('jumlah')} disabled={!!g} required />
        <Pesan k="jumlah" />
      </label>
      <label className="baris-centang">
        <input type="checkbox" checked={isi.gabungan} onChange={ubah('gabungan')} />
        <span>Gabungkan jadi satu video utuh</span>
      </label>
      <label>
        <span>Catatan (opsional)</span>
        <textarea rows={3} value={isi.catatan} onChange={ubah('catatan')} />
      </label>
      <div className="aksi-dialog" style={{ justifyContent: 'flex-start' }}>
        <button type="submit" className="utama" disabled={sibuk || !rencana || !!rencana.galat}>
          Buat seri
        </button>
        <Tautan href="/seri" className="tombol">
          Batal
        </Tautan>
      </div>
    </form>
    <aside className="blok">
      <h2 className="label">Pratinjau</h2>
      {rencana?.bagian?.length ? (
        <>
          <p className="kecil">{g ? 'Proyek yang sudah ada diberi seri dan nomor:' : 'Proyek yang akan dibuat (tahap Bank ide):'}</p>
          <ol className="daftar-ringkas">
            {rencana.bagian.map((b) => (
              <li key={b.slug}>
                <span className="kecil">
                  {kanal?.sebutanBagian || 'Part'} {b.part}<Pisah /><code>{b.slug}</code>
                </span>
              </li>
            ))}
          </ol>
          <p className="kecil redup">Berkas ditulis:</p>
          <ul className="daftar-ringkas kecil">
            {rencana.berkas.map((f) => (
              <li key={f}>
                <code>{f}</code>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="kecil redup">Isi nama dan jumlah untuk melihat proyek yang akan dibuat.</p>
      )}
    </aside>
    </>
  );
  return (
    <>
      <header className="kepala-proyek">
        <nav aria-label="Remah" className="remah kecil">
          <Tautan href="/seri">Seri</Tautan> <span aria-hidden="true">›</span> <span>Buat seri</span>
        </nav>
        <h1>{g ? 'Jadikan seri' : 'Buat seri'}</h1>
      </header>
      {galatKirim && <KotakGalat pesan={galatKirim} />}
      <div className={idIde ? 'kisi-ide' : 'ringkasan-proyek'}>
        {idIde && (ide ? <ObrolanIde st={ide} /> : <p className="redup">Memuat draf…</p>)}
        {!ide?.selesai && (idIde ? <div className="kolom-ide">
              <DokumenIde st={ide} />
              {bagianForm}
            </div> : bagianForm)}
      </div>
    </>
  );
}

// ---------- detail ----------
function DetailSeri({ slug, agen }) {
  const { data: s, galat, muatUlang } = useData(`/api/seri/${slug}`, { jenis: ['seri', 'proyek', 'aset'] });
  const { data: proyek } = useData('/api/proyek', { jenis: ['proyek'] });
  const { cari } = useKanal();
  useTemaObjek(s?.kanal);
  const [urutan, setUrutan] = useState(null);
  const [seret, setSeret] = useState(null);
  const [lepas, setLepas] = useState(null);
  const [tambah, setTambah] = useState(false);
  const [pilihAda, setPilihAda] = useState('');
  const [bukaMd, setBukaMd] = useState(false);
  useEffect(() => {
    if (!seret) setUrutan(null);
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  const bagian = useMemo(() => {
    if (!s) return [];
    return urutan ? urutan.map((x) => s.bagian.find((b) => b.slug === x)).filter(Boolean) : s.bagian;
  }, [s, urutan]);
  if (!s) {
    if (galat && /tidak ditemukan/i.test(galat))
      return (
        <Kosong judul={`Seri ${slug} tidak ditemukan`}>
          <Tautan href="/seri">Kembali ke daftar seri</Tautan>
        </Kosong>
      );
    return galat ? <KotakGalat pesan={`Gagal memuat seri: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={4} />;
  }
  const kanal = cari(s.kanal);
  const tayang = (b) => ['Tayang', 'Evaluasi'].includes(b.tahap);
  const aksi = async (jalur, isi, pesan) => {
    try {
      const r = await kirim(`/api/seri/${slug}/${jalur}`, isi, 'POST');
      toastTulis(pesan, r);
      return r;
    } catch (e) {
      toastGalat(e);
      setUrutan(null);
      return null;
    }
  };
  const simpanUrutan = (baru) => {
    setUrutan(baru);
    aksi('urutan', { urutan: baru }, 'Urutan bagian disimpan');
  };
  const geser = (i, d) => {
    const x = bagian.map((b) => b.slug);
    [x[i], x[i + d]] = [x[i + d], x[i]];
    simpanUrutan(x);
  };
  const bolehPindah = (i, j) => !tayang(bagian[i]) && !tayang(bagian[j]);
  const calon = (proyek || []).filter((p) => p.kanal === s.kanal && !p.seri && p.format !== 'Gabungan');
  const v = s.videoUtuh;
  const belumFinal = s.jumlah - s.bagian.filter((b) => b.renderFinal).length;
  return (
    <>
      <header className="kepala-proyek">
        <nav aria-label="Remah" className="remah kecil">
          <Tautan href="/seri">Seri</Tautan> <span aria-hidden="true">›</span> <span>{s.nama}</span>
        </nav>
        <div className="baris-judul-proyek">
          <h1>{s.nama}</h1>
          <div className="aksi-kepala">
            {s.md && (
              <button type="button" onClick={() => setBukaMd((x) => !x)} aria-expanded={bukaMd}>
                {bukaMd ? 'Tutup SERI.md' : 'Buka SERI.md'}
              </button>
            )}
            <Tautan href={`/seri/${slug}/agen`} className="tombol" aria-current={agen ? 'page' : undefined}>
              Agen
            </Tautan>
          </div>
        </div>
        <div className="baris-label">
          <span className="lencana-kanal">{kanal?.nama || s.kanal}</span>
          <span className="pil-tahap">
            {s.jumlah} {s.sebutanBagian}
          </span>
          <span className="pil-tahap">{s.status}</span>
          {s.jenis && <span className="kecil redup">{s.jenis}</span>}
          {s.skill && <span className="kecil redup">skill {s.skill}</span>}
        </div>
      </header>
      {s.urutanBermasalah.length > 0 && <p className="peringatan">Urutan bagian tidak lengkap: {s.urutanBermasalah.join(', ')}</p>}
      {bukaMd && <div className="blok md" dangerouslySetInnerHTML={{ __html: markdownKeHtml(s.md) }} />}
      <div className="ringkasan-proyek">
        <section className="kolom-utama" aria-labelledby="j-bagian">
          <div className="baris-judul-proyek">
            <h2 id="j-bagian" className="judul-seksi">
              Bagian
            </h2>
            <button type="button" onClick={() => setTambah((x) => !x)} aria-expanded={tambah}>
              Tambah {s.sebutanBagian}
            </button>
          </div>
          {tambah && (
            <div className="blok form-tegak">
              <button type="button" className="utama" onClick={async () => (await aksi('bagian', {}, `${s.sebutanBagian} baru dibuat`)) && setTambah(false)}>
                Proyek baru
              </button>
              <label>
                <span>Proyek yang ada</span>
                <select value={pilihAda} onChange={(e) => setPilihAda(e.target.value)}>
                  <option value="">Pilih proyek kanal ini yang belum dalam seri</option>
                  {calon.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.judul}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <button type="button" disabled={!pilihAda} onClick={async () => (await aksi('bagian', { slug: pilihAda }, `${pilihAda} ditambahkan ke seri`)) && (setTambah(false), setPilihAda(''))}>
                  Tambahkan
                </button>
              </div>
            </div>
          )}
          {!bagian.length ? (
            <Kosong judul={`Belum ada ${s.sebutanBagian}`} />
          ) : (
            <ol className="daftar-antrean">
              {bagian.map((b, i) => (
                <li
                  key={b.slug}
                  className={`baris-antrean${seret === b.slug ? ' diseret' : ''}`}
                  draggable={!tayang(b)}
                  onDragStart={() => {
                    setSeret(b.slug);
                    setUrutan(bagian.map((x) => x.slug));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!seret || seret === b.slug || tayang(b)) return;
                    const x = bagian.map((y) => y.slug).filter((y) => y !== seret);
                    x.splice(x.indexOf(b.slug) + (bagian.findIndex((y) => y.slug === seret) < i ? 1 : 0), 0, seret);
                    setUrutan(x);
                  }}
                  onDragEnd={() => {
                    const x = bagian.map((y) => y.slug);
                    setSeret(null);
                    if (x.join() !== s.bagian.map((y) => y.slug).join()) simpanUrutan(x);
                    else setUrutan(null);
                  }}
                >
                  <Pegangan aktif={!tayang(b)} />
                  <span className="nomor">{i + 1}</span>
                  <div className="isi-antrean">
                    <span className="kecil redup">
                      {s.sebutanBagian} {b.part ?? '?'}
                    </span>
                    <Tautan href={`/proyek/${b.slug}`} className="judul-antrean">
                      {b.judul}
                    </Tautan>
                    <span className="baris-label">
                      <span className="pil-tahap">{b.tahap}</span>
                      {b.tanggalTayang && <span className="kecil redup">Tayang {b.tanggalTayang}</span>}
                      {b.renderFinal && <span className="kecil teks-sukses">Render final</span>}
                    </span>
                  </div>
                  <div className="aksi-antrean">
                    {tayang(b) ? (
                      <span className="kecil redup">Sudah tayang</span>
                    ) : (
                      <>
                        <button type="button" className="kecil tombol-ikon" aria-label="Naikkan" disabled={i === 0 || !bolehPindah(i, i - 1)} onClick={() => geser(i, -1)}>
                          ↑
                        </button>
                        <button type="button" className="kecil tombol-ikon" aria-label="Turunkan" disabled={i === bagian.length - 1 || !bolehPindah(i, i + 1)} onClick={() => geser(i, 1)}>
                          ↓
                        </button>
                      </>
                    )}
                    <button type="button" className="kecil" onClick={() => setLepas(b)}>
                      Lepas dari seri
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <SeriRencana s={s} />
        </section>
        <aside className="kolom-samping">
          <section className="blok" aria-labelledby="j-utuh">
            <h2 id="j-utuh" className="label">
              Video utuh
            </h2>
            {!v ? (
              <>
                <p className="kecil redup">Seri ini belum direncanakan menjadi satu video utuh.</p>
                <div>
                  <button type="button" onClick={() => aksi('rencana-gabungan', {}, 'Video utuh direncanakan')}>
                    Rencanakan video utuh
                  </button>
                </div>
              </>
            ) : v.proyek ? (
              <>
                {v.usang.length > 0 && (
                  <p className="kecil teks-peringatan">
                    {v.usang.map((n) => `${s.sebutanBagian} ${n}`).join(', ')} dirender ulang sejak video utuh dibuat
                  </p>
                )}
                <div className="baris-chip">
                  <Tautan href={`/proyek/${v.proyek}`} className="tombol utama">
                    Buka video gabungan
                  </Tautan>
                  {v.usang.length > 0 && (
                    <Tautan href={`/proyek/${v.proyek}/render`} className="tombol">
                      Render ulang video utuh
                    </Tautan>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="kecil">
                  Rencana<Pisah />{v.siap} dari {v.total} {s.sebutanBagian} sudah render final
                </p>
                <div>
                  <button type="button" className="utama" disabled={belumFinal > 0} onClick={async () => {
                    const r = await aksi('gabungan', {}, 'Video gabungan dibuat');
                    if (r) pergi(`/proyek/${r.slug}`);
                  }}>
                    Buat video gabungan
                  </button>
                </div>
                {belumFinal > 0 && (
                  <p className="kecil redup">
                    {belumFinal} {s.sebutanBagian} belum render final
                  </p>
                )}
              </>
            )}
          </section>
          {s.catatan && (
            <section className="blok">
              <h2 className="label">Catatan</h2>
              <p className="kecil">{s.catatan}</p>
            </section>
          )}
        </aside>
      </div>
      {agen && <PanelAgen jenis="seri" slug={slug} onTutup={() => pergi(`/seri/${slug}`)} />}
      {lepas && (
        <DialogKonfirmasi
          buka
          judul={`Lepas ${lepas.judul} dari seri?`}
          isi={<p>Kolom seri dan part di proyek.yaml dikosongkan. Proyek tidak dihapus.</p>}
          aksi="Lepas dari seri"
          bahaya
          onTutup={() => setLepas(null)}
          onAksi={async () => {
            await aksi('lepas', { slug: lepas.slug }, `${lepas.judul} dilepas dari seri`);
            setLepas(null);
          }}
        />
      )}
    </>
  );
}
