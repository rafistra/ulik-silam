// Identitas Kanal (PRD FR-PGT-004): baca-saja, seluruh halaman dalam tema kanal yang dibuka.
// Sumber: kanal/<id>/kanal.json (registri) dan merek/<id>/ (tokens.json, identitas.json, logo/, VERSION) lewat /api/merek.
import React from 'react';
import { useData } from '../data.jsx';
import { useKanal, useTemaObjek, LabelTaksonomi } from '../kanal.jsx';
import { Tautan } from '../rute.jsx';
import { KotakGalat, Kosong, Kerangka, Pisah } from '../ui.jsx';

/** Ciri kanal dalam kalimat, dari aturan dan isian kanal.json. */
export function ciriKanal(k) {
  const hasil = [];
  const a = k.aturan || {};
  const tax = k.taksonomi;
  if (tax) {
    if (a.labelTaksonomi === 'wajib') hasil.push(`Label ${tax.nama.toLowerCase()} wajib terlihat di video dan sampul.`);
    else if (a.labelTaksonomi === 'tanpa') hasil.push(`Tanpa label ${tax.nama.toLowerCase()} di video maupun sampul.`);
    hasil.push(`${tax.nama} ${tax.jamak ? 'boleh lebih dari satu' : 'hanya satu'} per proyek: ${tax.nilai.map((v) => v.label).join(', ')}.`);
  }
  if (a.aksenTunggal) hasil.push('Satu warna sorot per layar.');
  if (a.logoDiSampul === false) hasil.push('Sampul tanpa logo.');
  else if (a.logoDiSampul) hasil.push('Logo tampil di sampul.');
  if (Array.isArray(k.kecepatanNarasi)) hasil.push(`Narasi ${k.kecepatanNarasi.join('–')} kata per menit.`);
  if (k.seri) hasil.push(`Seri terdiri dari ${k.seri.minBagian}–${k.seri.maksBagian} ${k.sebutanBagian || 'bagian'}${k.seri.gabunganBawaan ? ', bawaannya digabung menjadi satu video utuh' : ''}.`);
  if (k.awalanSlug) hasil.push(`Slug proyek diawali ${k.awalanSlug}.`);
  return hasil;
}

const nilaiWarna = (v, tema) => (typeof v === 'string' ? v : v?.[tema] ?? Object.values(v || {})[0]);

export default function Identitas({ id }) {
  const { daftar, cari, modeTerurai } = useKanal();
  const k = cari(id);
  useTemaObjek(k ? id : null);
  const { data, galat, muatUlang } = useData(k ? `/api/merek?akun=${id}` : null);
  const tab = (
    <nav className="nav-bagian" aria-label="Kanal">
      {daftar.map((x) => (
        <Tautan key={x.id} href={`/kanal/${x.id}`} aria-current={x.id === id ? 'page' : undefined}>
          {x.nama}
        </Tautan>
      ))}
    </nav>
  );
  if (!k)
    return (
      <>
        {tab}
        <Kosong judul={`Kanal ${id} tidak terdaftar`}>
          <Tautan href="/pengaturan">Kembali ke Pengaturan</Tautan>
        </Kosong>
      </>
    );
  if (!data || data.akun !== id) return galat ? <KotakGalat pesan={`Gagal memuat merek: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={4} />;
  const { tokens, identitas: idn = {}, versi = {} } = data;
  const tema = (tokens?.color?.themes || []).map((t) => t.id);
  const temaAktif = tema[modeTerurai === 'terang' ? 1 : 0] || tema[0];
  const urlLogo = k.logo?.[modeTerurai] || k.logo?.gelap;
  return (
    <>
      {tab}
      <header className="kepala-identitas">
        {urlLogo && <img src={urlLogo} alt="" width={72} height={72} />}
        <div>
          <h1 className="nama-kanal">{k.nama}</h1>
          {idn.tagline && <p className="redup">{idn.tagline}</p>}
          <p className="kecil redup">
            <code>kanal/{id}/kanal.json</code><Pisah /><code>merek/{id}/</code><Pisah />versi merek {versi.merek || k.versiMerek?.merek || '-'}
          </p>
        </div>
      </header>

      {idn.filosofi && (
        <section className="seksi">
          <p>{idn.filosofi}</p>
        </section>
      )}

      <section className="seksi" aria-labelledby="j-warna">
        <h2 id="j-warna" className="judul-seksi">
          Warna
        </h2>
        {tema.length > 1 && <p className="kecil redup">Contoh di tema {tokens.color.themes.find((t) => t.id === temaAktif)?.name || temaAktif}. Mode tampilan katalog menentukan tema yang ditampilkan.</p>}
        <div className="kisi-warna">
          {(tokens?.color?.tokens || []).map((t) => {
            const v = nilaiWarna(t.value, temaAktif);
            return (
              <div key={t.name} className="contoh-warna">
                <span className="petak-warna" style={{ background: v }} aria-hidden="true" />
                <b className="kecil">{t.name}</b>
                <code className="kecil redup">{v}</code>
                {t.usage && <span className="kecil redup">{t.usage}</span>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="seksi" aria-labelledby="j-huruf">
        <h2 id="j-huruf" className="judul-seksi">
          Huruf
        </h2>
        <div className="form-tegak">
          {(tokens?.type?.groups || []).map((g) => {
            const contoh = g.styles?.[0];
            return (
              <div key={g.name} className="blok">
                <span className="label">
                  {g.name}<Pisah />{(tokens.type.families?.[g.family] || '').split(',')[0].replace(/"/g, '')}
                </span>
                <p style={{ fontFamily: tokens.type.families?.[g.family], fontSize: 'min(48px, 8vw)', lineHeight: 1.15, fontWeight: contoh?.fontWeight }}>{contoh?.sample || k.nama}</p>
                {g.note && <p className="kecil redup">{g.note}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {k.taksonomi && (
        <section className="seksi" aria-labelledby="j-tax">
          <h2 id="j-tax" className="judul-seksi">
            {k.taksonomi.nama}
          </h2>
          <ul className="daftar-ringkas">
            {k.taksonomi.nilai.map((v) => (
              <li key={v.id}>
                <span className="baris-label">
                  <LabelTaksonomi kanal={k} label={v.label} />
                  <span className="kecil redup">{v.keterangan}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="seksi" aria-labelledby="j-seri">
        <h2 id="j-seri" className="judul-seksi">
          Seri, skill, dan kartu penutup
        </h2>
        <dl className="daftar-data">
          <dt>Sebutan bagian</dt>
          <dd>{k.sebutanBagian || '-'}</dd>
          {k.seri && (
            <>
              <dt>Batas seri</dt>
              <dd>
                {k.seri.minBagian}–{k.seri.maksBagian} {k.sebutanBagian}
              </dd>
            </>
          )}
          <dt>Skill genre</dt>
          <dd>{(k.skill?.genre || []).join(', ') || '-'}</dd>
          {k.skill?.seri && (
            <>
              <dt>Skill seri</dt>
              <dd>{k.skill.seri}</dd>
            </>
          )}
          {k.skill?.carousel && (
            <>
              <dt>Skill carousel</dt>
              <dd>{k.skill.carousel}</dd>
            </>
          )}
          <dt>Skill produksi</dt>
          <dd>{k.skill?.produksi || '-'}</dd>
          <dt>Kartu penutup</dt>
          <dd>{k.kartuPenutup?.nama || '-'}</dd>
        </dl>
      </section>

      <section className="seksi" aria-labelledby="j-ciri">
        <h2 id="j-ciri" className="judul-seksi">
          Ciri kanal
        </h2>
        <ul className="daftar-ciri">
          {ciriKanal(k).map((c) => (
            <li key={c}>{c}</li>
          ))}
          {(idn.aturanTetap || []).map((a) => (
            <li key={a.aturan}>
              {a.aturan}
              {a.sejak && <span className="kecil redup"> (sejak {a.sejak})</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
