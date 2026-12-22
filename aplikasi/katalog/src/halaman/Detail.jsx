// Detail Proyek (PRD §7): kepala bersama, navigasi bagian berkelompok, Langkah berikutnya, Ringkasan dengan kotak kontrak,
// Caption, dan Metrik. Bagian lain memakai isi lama dari Konsep.jsx dan Carousel.jsx.
import React, { useEffect, useRef, useState } from 'react';
import { skillProyek } from '../skill.js';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { useData, kirim, toast, toastTulis, toastGalat } from '../data.jsx';
import { useKanal, useTemaObjek, DaftarTaksonomi } from '../kanal.jsx';
import { Tautan, pergi } from '../rute.jsx';
import { BAGIAN_VIDEO, BAGIAN_CAROUSEL } from '../rute-dasar.js';
import Pemutar from '../Pemutar.jsx';
import IsiBagian, { RingkasanKonsep } from './Konsep.jsx';
import PanelAgen from './Agen.jsx';
import { RingkasanCarousel } from './Carousel.jsx';
import { hariSejak, sejakHari, ribuan, usePindahTahap, MenuPindahTahap, TombolSalin, KotakGalat, Kosong, Kerangka, perintahSkill, Pisah } from '../ui.jsx';

const JEDA_METRIK = 7;
const URL_OK = /^https:\/\/\S+$/;
const NAMA_PLATFORM = { tiktok: 'TikTok', shorts: 'YouTube Shorts', instagram: 'Instagram' };

/** Kunci tautan per jenis proyek (sesuai proyek.yaml yang ada). */
const kunciTautan = (d) => Object.keys(d.meta.tautan && typeof d.meta.tautan === 'object' ? d.meta.tautan : {}).length ? Object.keys(d.meta.tautan) : d.jenis === 'carousel' ? ['tiktok', 'instagram'] : ['tiktok', 'shorts'];
const tautanTerisi = (m) => Object.entries(m.tautan && typeof m.tautan === 'object' ? m.tautan : {}).filter(([, u]) => typeof u === 'string' && /^https?:/.test(u));

/** Skill kanal yang paling cocok untuk proyek: cocokkan format lalu taksonomi dengan nama skill. */
export { skillProyek };

function ringkasData(d) {
  const masalah = d.konsep?.validasi?.rincian?.masalah || d.carousel?.validasi?.rincian?.masalah || [];
  const peringatan = d.konsep?.validasi?.rincian?.peringatan || d.carousel?.validasi?.rincian?.peringatan || [];
  const penyesuaian = d.konsep?.validasi?.penyesuaian || [];
  let asetAda = 0, asetWajib = 0, renderFinal = false;
  if (d.jenis === 'video' && d.aset?.kelengkapan) {
    const k = d.aset.kelengkapan;
    asetAda = k.ilustrasi.ada + k.narasi.ada;
    asetWajib = k.ilustrasi.total + k.narasi.total;
    renderFinal = d.aset.render.some((r) => r.jenis === 'video' && !r.mentah && !r.draf);
  } else if (d.jenis === 'carousel') {
    const k = d.aset.kelengkapan;
    asetAda = k.ilustrasi.ada + k.foto.ada;
    asetWajib = k.ilustrasi.total + k.foto.total;
    renderFinal = k.tiktok.total > 0 && k.tiktok.ada === k.tiktok.total;
  } else renderFinal = !!d.meta.render;
  return { masalah, peringatan, penyesuaian, asetAda, asetWajib, renderFinal };
}

// Bagian terakhir yang dibuka per proyek: isi di belakang panel Agen dan tujuan saat panel ditutup.
const bagianTerakhir = new Map();

export default function Detail({ slug, bagian, agen }) {
  const { data: info } = useData('/api/info');
  const { data, galat, muatUlang } = useData(`/api/proyek/${slug}`, { jenis: ['proyek', 'aset', 'kanal'] });
  const { data: seri } = useData('/api/seri', { jenis: ['seri'] });
  const { cari } = useKanal();
  useTemaObjek(data?.akun);
  const jenis = data?.jenis;
  const daftarBagian = jenis === 'carousel' ? BAGIAN_CAROUSEL : jenis === 'gabungan' ? ['ringkasan', 'render', 'metrik'] : BAGIAN_VIDEO;
  if (!agen) bagianTerakhir.set(slug, bagian);
  const b = (agen ? bagianTerakhir.get(slug) : bagian) || 'ringkasan';
  const judulRef = useRef(null);
  useEffect(() => {
    if (data && bagian && !daftarBagian.includes(bagian)) {
      toast(`Bagian ${bagian} tidak ada`);
      pergi(`/proyek/${slug}`, { ganti: true });
    }
  }, [data, bagian]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (bagian) judulRef.current?.focus({ preventScroll: true });
  }, [bagian]);
  useEffect(() => {
    if (data && location.hash === '#kontrak') document.getElementById('kontrak')?.scrollIntoView({ block: 'start' });
  }, [!!data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) {
    if (galat && /tidak ditemukan|404/i.test(galat))
      return (
        <Kosong judul={`Proyek ${slug} tidak ditemukan`}>
          <Tautan href="/proyek">Kembali ke daftar proyek</Tautan>
        </Kosong>
      );
    return galat ? <KotakGalat pesan={`Gagal memuat proyek: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={5} />;
  }
  const kanal = cari(data.akun);
  const r = ringkasData(data);
  return (
    <>
      {galat && <KotakGalat pesan={`Data mungkin usang: ${galat}`} onCoba={muatUlang} />}
      <KepalaProyek data={data} kanal={kanal} seri={seri} r={r} bagian={b} daftarBagian={daftarBagian} judulRef={judulRef} agen={agen} />
      {agen && <PanelAgen jenis="proyek" slug={slug} tugasAwal={new URLSearchParams(location.search).get('tugas')} jalankanAwal={new URLSearchParams(location.search).get('jalan') === '1'} onTutup={() => pergi(b === 'ringkasan' ? `/proyek/${slug}` : `/proyek/${slug}/${b}`)} />}
      {b === 'ringkasan' ? (
        <Ringkasan data={data} kanal={kanal} r={r} info={info} muatUlang={muatUlang} />
      ) : (
        <>
          <LangkahBerikutnya data={data} kanal={kanal} r={r} strip />
          {b === 'caption' ? <Caption data={data} /> : b === 'metrik' ? <Metrik data={data} muatUlang={muatUlang} /> : info && <IsiBagian slug={slug} bagian={b} data={data} info={info} muatUlang={muatUlang} />}
        </>
      )}
    </>
  );
}

// ---------- kepala dan navigasi ----------
function KepalaProyek({ data, kanal, seri, r, bagian, daftarBagian, judulRef, agen }) {
  const m = data.meta;
  const [pindah, dialog] = usePindahTahap();
  const p = { slug: data.slug, judul: m.judul || data.slug, tahap: m.tahap || 'Bank ide' };
  const namaSeri = seri?.find((s) => s.slug === m.seri)?.nama || data.konsep?.seri?.nama || m.seri;
  const part = m.part ?? m.episode;
  const nKata = data.konsep?.adegan?.length ?? data.carousel?.slide?.length ?? 0;
  const k = data.konsep;
  const angka = {
    ringkasan: r.masalah.length ? `${r.masalah.length} masalah` : null,
    naskah: data.konsep ? `${nKata}` : null,
    slide: data.carousel ? `${nKata}` : null,
    verifikasi: data.carousel?.statistik?.fakta != null ? `${data.carousel.statistik.fakta}` : null,
    lembar: data.lembar?.length ? `${data.lembar.length}` : null,
    audio: k ? `${k.cueMusik?.length || 0} cue` : null,
    aset: r.asetWajib ? `${r.asetAda}/${r.asetWajib}` : null,
    render: r.renderFinal ? 'final' : data.aset?.render?.length ? 'draf' : null,
    metrik: `${tautanTerisi(m).length}`,
  };
  const label = {
    ringkasan: 'Ringkasan',
    naskah: 'Naskah',
    slide: 'Slide',
    lembar: 'Lembar karakter',
    verifikasi: 'Verifikasi',
    audio: 'Audio',
    prompt: 'Prompt',
    aset: 'Aset',
    render: 'Render',
    penutup: kanal?.kartuPenutup?.nama || 'Kartu penutup',
    caption: 'Caption',
    metrik: 'Metrik',
  };
  const kelompok = [
    ['Konsep', ['ringkasan', 'naskah', 'slide', 'lembar', 'verifikasi', 'audio', 'prompt']],
    ['Produksi', ['aset', 'render']],
    ['Publikasi', ['penutup', 'caption', 'metrik']],
  ];
  return (
    <header className="kepala-proyek">
      {dialog}
      <nav aria-label="Remah" className="remah kecil">
        <Tautan href="/proyek">Proyek</Tautan> <span aria-hidden="true">›</span> <span>{p.judul}</span>
      </nav>
      <div className="baris-judul-proyek">
        <h1 ref={judulRef} tabIndex={-1}>
          {p.judul}
        </h1>
        <div className="aksi-kepala">
          <MenuPindahTahap proyek={p} onPilih={(t) => pindah(p, t)} sebagaiTahap />
          <Tautan href={`/proyek/${data.slug}/agen`} className="tombol" aria-current={agen ? 'page' : undefined}>
            Agen
          </Tautan>
        </div>
      </div>
      <div className="baris-label">
        <span className="lencana-kanal">{kanal?.nama || data.akun}</span>
        <DaftarTaksonomi kanal={kanal} nilai={data.konsep?.jenisCerita || m.lapisan || data.konsep?.lapisan || data.carousel?.lapisan} />
        {m.format && <span className="pil-tahap">{m.format}</span>}
        {m.seri && (
          <Tautan href={`/seri/${m.seri}`} className="kecil">
            {namaSeri}
            {part != null ? <><Pisah />{kanal?.sebutanBagian || 'Part'} {part}</> : ''}
          </Tautan>
        )}
        {(m.latar || data.konsep?.latar) && <span className="kecil redup">{m.latar || data.konsep?.latar}</span>}
      </div>
      <nav aria-label="Bagian proyek" className="nav-bagian">
        {kelompok.map(([nama, isi]) => {
          const ada = isi.filter((id) => daftarBagian.includes(id) && !(id === 'lembar' && data.jenis !== 'video'));
          if (!ada.length) return null;
          return (
            <div key={nama} className="kelompok-bagian" role="group" aria-label={nama} title={nama}>
              {ada.map((id) => (
                <Tautan key={id} href={id === 'ringkasan' ? `/proyek/${data.slug}` : `/proyek/${data.slug}/${id}`} aria-current={!agen && bagian === id ? 'page' : undefined}>
                  {label[id]}
                  {angka[id] && <span className="angka-bagian">{angka[id]}</span>}
                </Tautan>
              ))}
            </div>
          );
        })}
      </nav>
    </header>
  );
}

// ---------- langkah berikutnya ----------
function LangkahBerikutnya({ data, kanal, r, strip = false }) {
  const m = data.meta;
  const tahap = m.tahap || 'Bank ide';
  const p = { slug: data.slug, judul: m.judul || data.slug, tahap };
  const [pindah, dialog] = usePindahTahap();
  const [tayang, setTayang] = useState(false);
  const skill = skillProyek(kanal, data);
  let teks = '';
  let aksi = [];
  if (['Bank ide', 'Brief'].includes(tahap)) {
    teks = `Lanjutkan konsep dengan skill ${skill || '(kanal)'}.`;
    aksi = [<TombolSalin key="salin" className="utama" teks={`claude 'Pakai skill ${skill} untuk melanjutkan proyek/${data.slug}'`} label="Salin perintah" />];
  } else if (tahap === 'Naskah terverifikasi') {
    teks = r.masalah.length ? `Perbaiki ${r.masalah.length} masalah kontrak sebelum produksi.` : 'Naskah siap diproduksi.';
    aksi = [
      <button key="mulai" type="button" className="utama" disabled={r.masalah.length > 0} onClick={() => pindah(p, 'Aset', { sesudah: () => pergi(`/proyek/${data.slug}/aset`) })}>
        Mulai produksi
      </button>,
    ];
  } else if (tahap === 'Aset') {
    teks = `${r.asetAda}/${r.asetWajib} berkas wajib.`;
    aksi = [
      <Tautan key="aset" href={`/proyek/${data.slug}/aset`} className={`tombol${r.asetAda < r.asetWajib ? ' utama' : ''}`}>
        Buka aset
      </Tautan>,
      ...(r.asetWajib && r.asetAda >= r.asetWajib
        ? [
            <button key="lanjut" type="button" className="utama" onClick={() => pindah(p, 'Rakit & render')}>
              Lanjut ke Rakit & render
            </button>,
          ]
        : []),
    ];
  } else if (tahap === 'Rakit & render') {
    teks = r.renderFinal ? 'Render final ada. Unggah lalu tandai tayang.' : 'Render video, lalu tandai tayang.';
    aksi = [
      ...(!r.renderFinal
        ? [
            <Tautan key="render" href={`/proyek/${data.slug}/render`} className="tombol utama">
              Render final
            </Tautan>,
          ]
        : []),
      <button key="tayang" type="button" className={r.renderFinal ? 'utama' : ''} disabled={!r.renderFinal} title={r.renderFinal ? undefined : 'Butuh render final'} onClick={() => setTayang(true)}>
        Tandai tayang
      </button>,
    ];
  } else if (tahap === 'Tayang') {
    const hari = hariSejak(m.tanggal_tayang);
    const kosong = !m.metrik_tiktok && !m.metrik_shorts;
    teks = kosong ? (hari != null ? `Tayang ${sejakHari(hari)}, metrik belum ada.` : 'Tanggal tayang belum diisi.') : 'Metrik sudah ada. Pindahkan ke Evaluasi bila sudah ditinjau.';
    if (kosong && hari != null && hari >= JEDA_METRIK)
      aksi = [
        <Tautan key="metrik" href="/alat?alat=impor-metrik" className="tombol utama">
          Isi metrik
        </Tautan>,
      ];
  } else teks = 'Proyek selesai dievaluasi.';
  return (
    <section className={strip ? 'strip-langkah' : 'kartu-langkah'} aria-label="Langkah berikutnya">
      {dialog}
      <div>
        {!strip && <h2 className="label">Langkah berikutnya</h2>}
        <p>
          {strip && <b>Langkah berikutnya: </b>}
          {teks}
        </p>
      </div>
      {aksi.length > 0 && <div className="aksi-langkah">{aksi}</div>}
      {tayang && <DialogTayang data={data} p={p} pindah={pindah} onTutup={() => setTayang(false)} />}
    </section>
  );
}

function DialogTayang({ data, p, pindah, onTutup }) {
  const kunci = kunciTautan(data);
  const [isi, setIsi] = useState(Object.fromEntries(kunci.map((k) => [k, data.meta.tautan?.[k] || ''])));
  const [tgl, setTgl] = useState(new Date().toISOString().slice(0, 10));
  const [galat, setGalat] = useState('');
  const simpan = async () => {
    const terisi = Object.values(isi).filter(Boolean);
    if (!terisi.length) return setGalat('Isi minimal satu tautan.');
    if (terisi.some((u) => !URL_OK.test(u))) return setGalat('Tautan harus diawali https://');
    setGalat('');
    const ok = await pindah(p, 'Tayang', { tambahan: { tautan: Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, v || null])), tanggalTayang: tgl } });
    if (ok) onTutup();
  };
  return (
    <AlertDialog.Root open onOpenChange={(v) => !v && onTutup()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="latar-dialog" />
        <AlertDialog.Popup className="dialog">
          <AlertDialog.Title>Tandai tayang</AlertDialog.Title>
          <form
            className="form-tegak"
            onSubmit={(e) => {
              e.preventDefault();
              simpan();
            }}
          >
            {kunci.map((k) => (
              <label key={k}>
                <span>Tautan {NAMA_PLATFORM[k] || k}</span>
                <input type="url" inputMode="url" placeholder="https://" value={isi[k]} onChange={(e) => setIsi({ ...isi, [k]: e.target.value.trim() })} />
              </label>
            ))}
            <label>
              <span>Tanggal tayang</span>
              <input type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} required />
            </label>
            {galat && (
              <p className="teks-bahaya kecil" role="alert">
                {galat}
              </p>
            )}
            <div className="aksi-dialog">
              <AlertDialog.Close render={<button type="button" />}>Batal</AlertDialog.Close>
              <button type="submit" className="utama">
                Simpan
              </button>
            </div>
          </form>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

// ---------- ringkasan ----------
const detik = (w) => {
  const m = (w || '').match(/(\d+):(\d{2})/);
  return m ? +m[1] * 60 + +m[2] : null;
};
const akhirWaktu = (w) => {
  const m = (w || '').match(/[–-]\s*(\d+):(\d{2})/);
  return m ? +m[1] * 60 + +m[2] : null;
};
const mmss = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;

function Ringkasan({ data, kanal, r, muatUlang }) {
  const k = data.konsep;
  const adaAset = data.jenis === 'video' && Object.values(data.aset?.adegan || {}).some((a) => a.ilustrasi);
  return (
    <div className="ringkasan-proyek">
      <div className="kolom-utama">
        <LangkahBerikutnya data={data} kanal={kanal} r={r} />
        {data.jenis === 'video' && k && <RingkasanKonsep data={data} />}
        {data.jenis === 'carousel' && data.carousel && !data.carousel.galat && <RingkasanCarousel data={data} />}
        {data.jenis === 'gabungan' && <IsiBagian slug={data.slug} bagian="ringkasan" data={data} info={null} muatUlang={muatUlang} />}
        {k && <DaftarBabak k={k} />}
        <Catatan data={data} />
      </div>
      <aside className="kolom-samping">
        {adaAset && <Pratinjau slug={data.slug} />}
        {data.jenis !== 'gabungan' && <KotakKontrak data={data} kanal={kanal} r={r} />}
      </aside>
    </div>
  );
}

function DaftarBabak({ k }) {
  const babak = Object.entries(k.namaBabak || {}).map(([n, nama]) => {
    const ad = k.adegan.filter((a) => String(a.babak) === String(n));
    const awal = detik(ad[0]?.waktu);
    const akhir = akhirWaktu(ad[ad.length - 1]?.waktu);
    return { n, nama, jumlah: ad.length, durasi: awal != null && akhir != null ? akhir - awal : null };
  });
  if (!babak.length) return null;
  return (
    <div className="blok">
      <h2 className="label">Babak</h2>
      <ol className="daftar-babak">
        {babak.map((b) => (
          <li key={b.n}>
            <span>
              Babak {b.n}: {b.nama}
            </span>
            <span className="kecil redup">
              {b.jumlah} adegan{b.durasi != null ? <><Pisah />{mmss(b.durasi)}</> : ''}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Pratinjau({ slug }) {
  const { data, galat } = useData(`/api/proyek/${slug}/video`, { jenis: ['proyek', 'aset'] });
  return (
    <div className="blok pratinjau-916">
      <h2 className="label">Pratinjau</h2>
      <div className="layar">{data ? <Pemutar data={data.data} /> : galat ? <p className="kecil teks-bahaya">{galat}</p> : <div className="kerangka-abu" />}</div>
    </div>
  );
}

function Catatan({ data }) {
  const awal = data.meta.catatan || '';
  const [isi, setIsi] = useState(awal);
  useEffect(() => setIsi(awal), [awal]);
  const simpan = async () => {
    if (isi === awal) return;
    try {
      const h = await kirim(`/api/proyek/${data.slug}`, { catatan: isi, versi: data.versi });
      toastTulis('Catatan disimpan', h);
    } catch (e) {
      toastGalat(e);
    }
  };
  return (
    <div className="blok">
      <h2 id="j-catatan-proyek" className="label">
        Catatan
      </h2>
      <textarea aria-labelledby="j-catatan-proyek" value={isi} onChange={(e) => setIsi(e.target.value)} onBlur={simpan} rows={3} />
      <p className="kecil redup">Disimpan ke proyek.yaml saat fokus keluar.</p>
    </div>
  );
}

// ---------- kotak kontrak (FR-DTL-011) ----------
function KotakKontrak({ data, kanal, r }) {
  const skill = skillProyek(kanal, data);
  const sumber = data.jenis === 'carousel' ? 'CAROUSEL.md' : 'KONSEP.md';
  const teksMasalah = (x) => [x.pesan, x.baris || x.bagian ? `Lokasi: ${x.baris ? `baris ${x.baris}` : ''}${x.baris && x.bagian ? ', ' : ''}${x.bagian || ''}` : null, `Saran: ${x.saran}`].filter(Boolean).join('\n');
  return (
    <section id="kontrak" className="blok kotak-kontrak" aria-labelledby="j-kontrak">
      <h2 id="j-kontrak" className="label">
        Kontrak {sumber}
      </h2>
      {!r.masalah.length ? (
        <p className="teks-sukses">
          <span aria-hidden="true">✓</span> 0 masalah
        </p>
      ) : (
        <>
          <ul className="daftar-masalah">
            {r.masalah.map((x, i) => (
              <li key={i}>
                <span className="ikon-masalah teks-bahaya" aria-hidden="true">
                  ✕
                </span>
                <div>
                  <p>{x.pesan}</p>
                  {(x.baris || x.bagian) && (
                    <p className="kecil redup">
                      {x.baris ? `Baris ${x.baris}` : ''}
                      {x.baris && x.bagian ? <Pisah /> : ''}
                      {x.bagian || ''}
                    </p>
                  )}
                  <p className="kecil">{x.saran}</p>
                  <TombolSalin className="kecil" teks={teksMasalah(x)} />
                </div>
              </li>
            ))}
          </ul>
          <p className="kecil">
            {r.masalah.length} masalah menahan proyek ini masuk Aset. Perbaiki lewat skill {skill || 'kanal'} atau dengan agen.
          </p>
          <div className="baris-chip">
            <Tautan href={`/proyek/${data.slug}/agen?tugas=perbaiki-kontrak`} className="tombol utama">
              Perbaiki dengan agen
            </Tautan>
            <TombolSalin teks={() => perintahSkill(skill, data.slug, r.masalah)} label="Salin perintah skill" />
          </div>
        </>
      )}
      {r.peringatan.length > 0 && (
        <ul className="daftar-masalah">
          {r.peringatan.map((x, i) => (
            <li key={i}>
              <span className="ikon-masalah teks-peringatan" aria-hidden="true">
                !
              </span>
              <div>
                <p>{x.pesan}</p>
                <p className="kecil redup">Tidak menahan produksi</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {r.penyesuaian.length > 0 && (
        <ul className="daftar-masalah">
          {r.penyesuaian.map((x, i) => (
            <li key={i} className="teks-info kecil">
              <span className="ikon-masalah" aria-hidden="true">
                i
              </span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
      )}
      {skill && (
        <div className="cek-skill">
          <p className="kecil redup">Pemeriksa ini hanya mengecek format. Kesesuaian isi dengan aturan skill {skill} dinilai Claude.</p>
          <div>
            <Tautan href={`/proyek/${data.slug}/agen?tugas=cek-skill&jalan=1`} className="tombol">
              Cek dengan skill
            </Tautan>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------- caption (FR-DTL-009) ----------
const BATAS = { 'YouTube Shorts': { judul: 100 }, TikTok: { caption: 2200 } };
const tagar = (t) => (t.match(/#[\p{L}\p{N}_]+/gu) || []).join(' ');

function Caption({ data }) {
  const daftar = data.konsep?.caption || data.carousel?.caption || [];
  if (!daftar.length) return <Kosong judul="Caption belum diisi" keterangan="Bagian Judul, caption, dan hashtag di sumber konsep masih kosong." />;
  const judulRingkasan = data.konsep?.ringkasan?.Judul || data.meta.judul;
  const urut = [...daftar].sort((a, b) => (a.platform === 'YouTube Shorts' ? -1 : b.platform === 'YouTube Shorts' ? 1 : 0));
  return (
    <div className="kolom-caption">
      {urut.map((c) => {
        const judul = c.judul || judulRingkasan;
        const bt = BATAS[c.platform] || {};
        const alt = (c.catatan || '').replace(/^Alternatif judul:\s*/i, '');
        const isiCaption = c.caption || '';
        return (
          <section key={c.platform} className="blok" aria-label={c.platform}>
            <h2 className="label">{c.platform}</h2>
            <div>
              <p className="judul-kartu">{judul}</p>
              <p className={`kecil ${bt.judul && judul.length > bt.judul ? 'teks-bahaya' : 'redup'}`}>
                {judul.length} karakter{bt.judul ? <><Pisah />batas {bt.judul}</> : ''}
                {!c.judul ? <><Pisah />Judul diambil dari ringkasan</> : ''}
              </p>
            </div>
            {alt && /alternatif/i.test(c.catatan || '') && <p className="kecil redup">Alternatif: {alt}</p>}
            {c.musik && <p className="kecil">Musik: {c.musik}</p>}
            <pre className="prompt">{isiCaption}</pre>
            <p className={`kecil ${bt.caption && isiCaption.length > bt.caption ? 'teks-bahaya' : 'redup'}`}>
              {isiCaption.length.toLocaleString('id-ID')} karakter{bt.caption ? <><Pisah />batas {bt.caption.toLocaleString('id-ID')}</> : ''}
            </p>
            {/\[diisi/.test(isiCaption) && <p className="kecil teks-peringatan">Masih ada isian [diisi ...] sebelum diunggah.</p>}
            <div className="baris-chip">
              <TombolSalin className="kecil" teks={judul} label="Salin judul" />
              <TombolSalin className="kecil" teks={isiCaption} label="Salin caption" />
              <TombolSalin className="kecil" teks={tagar(isiCaption)} label="Salin tagar" />
              <TombolSalin className="kecil" teks={`${judul}\n\n${isiCaption}`} label="Salin semua" />
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---------- metrik (FR-DTL-010) ----------
function Metrik({ data }) {
  const m = data.meta;
  const kunci = kunciTautan(data);
  const [isi, setIsi] = useState(Object.fromEntries(kunci.map((k) => [k, m.tautan?.[k] || ''])));
  const [tgl, setTgl] = useState(m.tanggal_tayang || '');
  const [galat, setGalat] = useState('');
  useEffect(() => {
    setIsi(Object.fromEntries(kunci.map((k) => [k, m.tautan?.[k] || ''])));
    setTgl(m.tanggal_tayang || '');
  }, [data.versi]); // eslint-disable-line react-hooks/exhaustive-deps
  const simpan = async (e) => {
    e.preventDefault();
    if (Object.values(isi).some((u) => u && !URL_OK.test(u))) return setGalat('Tautan harus diawali https://');
    setGalat('');
    try {
      const h = await kirim(`/api/proyek/${data.slug}`, { tautan: Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, v || null])), tanggal_tayang: tgl || null, versi: data.versi });
      toastTulis('Tautan dan tanggal tayang disimpan', h);
    } catch (er) {
      toastGalat(er);
    }
  };
  const belum = !['Tayang', 'Evaluasi'].includes(m.tahap);
  const kotak = [
    ['TikTok', m.metrik_tiktok],
    ['YouTube Shorts', m.metrik_shorts],
  ];
  return (
    <>
      <form className="blok form-tegak" onSubmit={simpan}>
        <h2 className="label">Tautan dan tanggal tayang</h2>
        {kunci.map((k) => (
          <label key={k}>
            <span>Tautan {NAMA_PLATFORM[k] || k}</span>
            <input type="url" placeholder="https://" value={isi[k]} onChange={(e) => setIsi({ ...isi, [k]: e.target.value.trim() })} />
          </label>
        ))}
        <label>
          <span>Tanggal tayang</span>
          <input type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} />
        </label>
        {galat && (
          <p className="teks-bahaya kecil" role="alert">
            {galat}
          </p>
        )}
        <div>
          <button type="submit" className="utama">
            Simpan
          </button>
        </div>
      </form>
      {belum || kotak.every(([, x]) => !x) ? (
        <Kosong judul="Metrik muncul setelah video tayang dan metrik diimpor" />
      ) : (
        <div className="kisi-metrik">
          {kotak.map(([nama, x]) => (
            <section key={nama} className="blok" aria-label={nama}>
              <h2 className="label">{nama}</h2>
              <dl className="daftar-metrik">
                <dt>Views</dt>
                <dd>{ribuan(x?.views)}</dd>
                <dt>Rata-rata ditonton</dt>
                <dd>{x?.rata_tonton_detik != null ? `${x.rata_tonton_detik} dtk` : 'belum ada'}</dd>
                <dt>Persen ditonton</dt>
                <dd>{x?.persen_ditonton != null ? `${x.persen_ditonton}%` : 'belum ada'}</dd>
                <dt>Simpan</dt>
                <dd>{ribuan(x?.simpan)}</dd>
                <dt>Bagikan</dt>
                <dd>{ribuan(x?.bagikan)}</dd>
                <dt>Diperbarui</dt>
                <dd>{x?.diperbarui || 'belum ada'}</dd>
              </dl>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

