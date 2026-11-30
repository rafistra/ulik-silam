import React, { useMemo, useState } from 'react';
import { useData, useAkun, cocokAkun, AKUN, Lapisan, JenisCerita, LencanaAkun, labelSeri, Memuat, ringkasAngka } from '../komponen.jsx';

const norm = (s) => (s || '').toString().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export default function Katalog({ cari }) {
  const { data: info } = useData('/api/info');
  const { data, galat } = useData('/api/proyek');
  const [akun, setAkun] = useAkun();
  const [f, setF] = useState({ lapisan: '', jenis: '', format: '', tahap: '', seri: '', urut: 'render', tampilan: 'kisi' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const malam = akun === 'ulik-malam';

  const hasil = useMemo(() => {
    if (!data) return [];
    const q = norm(cari);
    let d = data.filter(
      (p) =>
        cocokAkun(p, akun) &&
        (malam || !f.lapisan || p.lapisan.includes(f.lapisan)) &&
        (akun === 'ulik-silam' || !f.jenis || p.jenisCerita === f.jenis) &&
        (!f.format || p.format === f.format) &&
        (!f.tahap || p.tahap === f.tahap) &&
        (!f.seri || p.seri === f.seri) &&
        (!q || norm([p.judul, p.slug, p.latar, p.seri, p.seriNama, p.kataKunci, ...p.tokoh].join(' ')).includes(q)),
    );
    const views = (p) => (p.metrikTiktok?.views || 0) + (p.metrikShorts?.views || 0);
    const urut = {
      render: (a, b) => (b.tanggalRender || '').localeCompare(a.tanggalRender || ''),
      views: (a, b) => views(b) - views(a),
      judul: (a, b) => a.judul.localeCompare(b.judul, 'id'),
    }[f.urut];
    return d.sort(urut);
  }, [data, f, cari, akun, malam]);

  if (!data || !info) return <Memuat galat={galat} />;
  const dalamAkun = data.filter((p) => cocokAkun(p, akun));
  const unik = (k) => [...new Set(dalamAkun.map((p) => p[k]).filter(Boolean))].sort();
  // Seri: nilai slug, label nama seri Ulik Malam bila ada.
  const opsiSeri = [...new Map(dalamAkun.filter((p) => p.seri).map((p) => [p.seri, p.seriNama || p.seri])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'id'));
  const perSeri = malam && f.tampilan === 'seri';
  const pilih = (id, label, k, opsi) => (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select id={id} value={f[k]} onChange={set(k)}>
        <option value="">Semua</option>
        {opsi.map((o) =>
          Array.isArray(o) ? (
            <option key={o[0]} value={o[0]}>
              {o[1]}
            </option>
          ) : (
            <option key={o}>{o}</option>
          ),
        )}
      </select>
    </div>
  );

  return (
    <>
      <div className="judul-hal">
        <div>
          <h1>Katalog konsep</h1>
          <p className="redup">Semua proyek di repo, dari ide sampai tayang. Klik kartu untuk membuka konsep, aset, dan render.</p>
        </div>
      </div>
      <form className="saring" aria-label="Saring katalog" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="f-akun" className="label">
            Akun
          </label>
          <select id="f-akun" value={akun} onChange={(e) => setAkun(e.target.value)}>
            {AKUN.map(([id, nama]) => (
              <option key={id} value={id}>
                {nama}
              </option>
            ))}
          </select>
        </div>
        {!malam && pilih('f-lapisan', 'Lapisan', 'lapisan', ['Sejarah', 'Legenda', 'Mitos', 'Rekaan'])}
        {akun !== 'ulik-silam' && pilih('f-jenis', 'Jenis cerita', 'jenis', ['Legenda', 'Urban Legend', 'Kisah Nyata', 'Rekaan'])}
        {pilih('f-format', 'Format', 'format', unik('format'))}
        {pilih('f-tahap', 'Tahap', 'tahap', info.tahap)}
        {pilih('f-seri', 'Seri', 'seri', opsiSeri)}
        {malam && (
          <div>
            <label htmlFor="f-tampilan" className="label">
              Tampilan
            </label>
            <select id="f-tampilan" value={f.tampilan} onChange={set('tampilan')}>
              <option value="kisi">Kisi</option>
              <option value="seri">Per seri</option>
            </select>
          </div>
        )}
        <div>
          <label htmlFor="f-urut" className="label">
            Urutkan
          </label>
          <select id="f-urut" value={f.urut} onChange={set('urut')}>
            <option value="render">Terakhir dirender</option>
            <option value="views">Views terbanyak</option>
            <option value="judul">Judul</option>
          </select>
        </div>
        <div style={{ flex: '1 1 24px' }} />
        <p className="redup kecil" style={{ paddingBottom: 12 }}>
          {hasil.length} dari {dalamAkun.length} proyek{cari ? ` · cari "${cari}"` : ''}
        </p>
      </form>
      {perSeri ? <KisiPerSeri hasil={hasil} akun={akun} /> : <Kisi hasil={hasil} akun={akun} />}
      {hasil.length === 0 && <p className="kosong">Tidak ada proyek yang cocok dengan saringan ini.</p>}
    </>
  );
}

function Kisi({ hasil, akun }) {
  return (
    <div className="kisi">
      {hasil.map((p) => (p.akun === 'ulik-malam' ? <KartuMalam key={p.slug} p={p} akun={akun} /> : <KartuSilam key={p.slug} p={p} akun={akun} />))}
    </div>
  );
}

/** Ulik Malam per seri: episode dikelompokkan per seri dan diurut nomor episode. */
function KisiPerSeri({ hasil, akun }) {
  const grup = {};
  hasil.forEach((p) => (grup[p.seri || ''] ||= []).push(p));
  return Object.entries(grup)
    .sort((a, b) => (a[1][0].seriNama || a[0] || '~').localeCompare(b[1][0].seriNama || b[0] || '~', 'id'))
    .map(([s, daftar]) => (
      <section key={s} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="serif">
          {s ? <a href={`#/seri/${s}`}>{daftar[0].seriNama || s}</a> : 'Tanpa seri'} <span className="redup kecil">{daftar.length} episode</span>
        </h2>
        <Kisi hasil={[...daftar].sort((a, b) => (a.episode ?? 99) - (b.episode ?? 99))} akun={akun} />
      </section>
    ));
}

function KartuSilam({ p, akun }) {
  return (
    <a className="kartu-kat" href={`#/konsep/${p.slug}`}>
      <div className="gbr">
        {p.gambar ? <img src={p.gambar} alt="" loading="lazy" /> : null}
        <span className="baris-chip" style={{ position: 'absolute', left: 10, top: 10, right: 10 }}>
          {p.lapisan.map((l) => (
            <Lapisan key={l} nama={l} />
          ))}
        </span>
      </div>
      <div className="badan">
        {akun === 'semua' && <LencanaAkun akun={p.akun} />}
        <span className="jdl">{p.judul}</span>
        <span className="redup kecil">{[p.format, p.latar].filter(Boolean).join(' · ')}</span>
        <div className="baris-chip">
          <span className="pil">{p.tahap}</span>
          {p.seri && <span className="pil">{p.seri}</span>}
          {(p.metrikTiktok || p.metrikShorts) && (
            <span className="pil pelita">{ringkasAngka((p.metrikTiktok?.views || 0) + (p.metrikShorts?.views || 0))} views</span>
          )}
        </div>
      </div>
    </a>
  );
}

function KartuMalam({ p, akun }) {
  const gbr = p.sampulRender || p.gambar;
  return (
    <a className="kartu-kat malam" href={`#/konsep/${p.slug}`}>
      <div className="gbr">
        {gbr ? <img src={gbr} alt="" loading="lazy" /> : null}
        <span className="baris-chip" style={{ position: 'absolute', left: 10, top: 10, right: 10 }}>
          <JenisCerita nama={p.jenisCerita} />
        </span>
      </div>
      <div className="badan">
        {akun === 'semua' && <LencanaAkun akun={p.akun} />}
        {p.seriNama && <span className="label-seri">{labelSeri(p)}</span>}
        {/* Kata kunci merah sudah ada di sampul; judul kartu tanpa merah supaya satu merah per kartu. */}
        <span className="jdl">{p.judul}</span>
        <span className="redup kecil">{[p.format, p.latar].filter(Boolean).join(' · ')}</span>
        <div className="baris-chip">
          <span className="pil">{p.tahap}</span>
          {(p.metrikTiktok || p.metrikShorts) && <span className="pil pelita">{ringkasAngka((p.metrikTiktok?.views || 0) + (p.metrikShorts?.views || 0))} views</span>}
        </div>
      </div>
    </a>
  );
}
