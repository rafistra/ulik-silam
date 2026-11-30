import React, { useState } from 'react';
import { marked } from 'marked';
import { Player } from '@remotion/player';
import { Sampul, KANVAS } from '../../../../paket/video/src/pemutar';
import { useData, kirim, toast, Memuat, Salin, JenisCerita, JudulKataKunci, angka } from '../komponen.jsx';

// Halaman Seri Ulik Malam: #/seri (daftar) dan #/seri/<slug> (rencana, episode, grid profil, konsistensi).
// Sumber: seri/<slug>/seri.yaml dan SERI.md. Satu-satunya tulisan: tombol "Episode baru" (proyek.yaml tahap Bank ide).

// Alur template struktur seri (skill ulik-malam-konsep, Tahap S).
const ALUR_TEMPLATE = {
  A: ['aturan ganjil', 'aturan dilanggar', 'akibat'],
  B: ['malam pertama', 'gangguan mendekat', 'malam terakhir'],
  C: ['saksi pertama', 'saksi berikutnya', 'potongan terakhir'],
  D: ['pertanyaan', 'petunjuk', 'kebenaran'],
  E: ['akibat', 'mundur', 'penyebab'],
  F: ['pemilik pertama', 'berpindah tangan', 'pemilik terakhir'],
  G: ['dulu', 'sekarang', 'bertemu'],
};
const babakSeri = (template, n, jumlah) => {
  const alur = ALUR_TEMPLATE[(template || '').trim()[0]];
  if (!alur || !jumlah) return '';
  if (n === 1) return alur[0];
  if (n === jumlah) return alur[alur.length - 1];
  return alur[1];
};
const mmss = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
const UKURAN_TITIK = { '-': 0, tanda: 6, sekilas: 10, jelas: 16 };

/** Tingkat penampakan sebagai titik yang membesar (tanda, sekilas, jelas). */
function TitikPenampakan({ tingkat }) {
  const u = UKURAN_TITIK[tingkat] ?? 0;
  return (
    <span className="titik-penampakan" title={tingkat === '-' ? 'tanpa penampakan' : tingkat}>
      <i style={{ width: u || 6, height: u || 6, opacity: u ? 1 : 0.3 }} aria-hidden="true" />
      <span className="kecil">{tingkat === '-' ? 'tanpa' : tingkat}</span>
    </span>
  );
}

export default function Seri({ slug }) {
  return slug ? <DetailSeri slug={slug} /> : <DaftarSeri />;
}

function DaftarSeri() {
  const { data, galat } = useData('/api/seri');
  if (!data) return <Memuat galat={galat} />;
  return (
    <>
      <div className="judul-hal">
        <div>
          <span className="label">Ulik Malam</span>
          <h1>Seri</h1>
          <p className="redup">Rencana seri dari folder seri/. Setiap seri punya SERI.md (rencana dari skill ulik-malam-konsep) dan seri.yaml.</p>
        </div>
      </div>
      {data.length === 0 && <p className="kosong">Belum ada seri. Simpan hasil Tahap S skill ulik-malam-konsep ke seri/&lt;slug-seri&gt;/.</p>}
      <div className="kisi">
        {data.map((s) => (
          <a key={s.slug} className="kartu-seri" href={`#/seri/${s.slug}`}>
            <span className="label">{s.template || 'Tanpa template'}</span>
            <span className="jdl">{s.nama}</span>
            <span className="baris-chip">
              <JenisCerita nama={s.jenis} />
            </span>
            <span className="redup kecil">
              {s.episodeAda} dari {s.jumlah || '?'} episode punya proyek{s.status ? ` · ${s.status}` : ''}
            </span>
          </a>
        ))}
      </div>
    </>
  );
}

function DetailSeri({ slug }) {
  const { data: s, galat, muatUlang } = useData(`/api/seri/${slug}`);
  const [bukaMd, setBukaMd] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  if (!s || s.slug !== slug) return <Memuat galat={galat} />;
  const jumlah = s.jumlah || s.petaEpisode.length;
  const nomor = Array.from({ length: Math.max(jumlah, ...s.episode.map((e) => e.nomor || 0)) }, (_, i) => i + 1);
  const ep = (n) => s.episode.find((e) => e.nomor === n);
  const peta = (n) => s.petaEpisode.find((p) => p.nomor === n);
  const sisa = nomor.filter((n) => !ep(n));

  const episodeBaru = async () => {
    setSibuk(true);
    try {
      const r = await kirim(`/api/seri/${slug}/episode`, {}, 'POST');
      toast(`proyek/${r.slug}/proyek.yaml dibuat (episode ${r.episode}, Bank ide). ${r.status.ok ? 'STATUS.md diperbarui.' : r.status.pesan}`);
      muatUlang();
    } catch (e) {
      toast(`Gagal: ${e.message}`);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <>
      <div className="judul-hal kepala-seri">
        <div>
          <p className="kecil">
            <a href="#/seri">Seri</a> <span className="redup">/ {slug}</span>
          </p>
          <h1 className="nama-seri">{s.nama}</h1>
          <div className="baris-chip" style={{ alignItems: 'center' }}>
            <JenisCerita nama={s.jenis} />
            {s.template && <span className="pil">Template {s.template}</span>}
            <span className="pil">{jumlah} episode</span>
            {s.sudutPandang && <span className="pil">{s.sudutPandang}</span>}
            {s.status && <span className="pil">{s.status}</span>}
          </div>
          <div className="baris-chip" style={{ alignItems: 'center', gap: 14, marginTop: 6 }}>
            {s.warna && (
              <span className="warna-seri">
                {(s.warna.contoh || []).map((w) => (
                  <i key={w} style={{ background: w }} title={w} />
                ))}
                <span className="kecil">{s.warna.nama || s.warna}</span>
              </span>
            )}
            {s.motifBunyi && <span className="kecil">Motif bunyi: {s.motifBunyi}</span>}
          </div>
        </div>
        <div className="baris-chip">
          <button type="button" onClick={() => setBukaMd((x) => !x)} aria-expanded={bukaMd}>
            {bukaMd ? 'Tutup SERI.md' : 'Buka SERI.md'}
          </button>
          <button type="button" className="utama" onClick={episodeBaru} disabled={sibuk || sisa.length === 0} title={sisa.length ? `Membuat proyek episode ${sisa[0]}` : 'Semua episode sudah punya proyek'}>
            Episode baru{sisa.length ? ` (${sisa[0]})` : ''}
          </button>
        </div>
      </div>

      {bukaMd && (
        <div className="blok md">
          <p className="redup kecil">seri/{slug}/SERI.md</p>
          <div dangerouslySetInnerHTML={{ __html: marked.parse(s.md || '_SERI.md belum ada._') }} />
        </div>
      )}

      <div className="blok">
        <h2 className="label">Episode</h2>
        <table className="tabel">
          <thead>
            <tr>
              <th>#</th>
              <th>Judul</th>
              <th>Tahap</th>
              <th>Durasi</th>
              <th>Penampakan</th>
              <th>Kartu penutup</th>
              <th>Tayangan TikTok</th>
            </tr>
          </thead>
          <tbody>
            {nomor.map((n) => {
              const e = ep(n);
              const p = peta(n);
              if (!e)
                return (
                  <tr key={n} className="redup">
                    <td>{n}</td>
                    <td>
                      {p ? <JudulKataKunci judul={p.judul} kataKunci={p.kataKunci} /> : '-'} <span className="kecil">· belum ada proyek</span>
                    </td>
                    <td>-</td>
                    <td>-</td>
                    <td>{p ? <TitikPenampakan tingkat={p.penampakan} /> : '-'}</td>
                    <td>{n < jumlah ? 'Bersambung' : 'Jejak'} (rencana)</td>
                    <td>-</td>
                  </tr>
                );
              return (
                <tr key={n}>
                  <td>{n}</td>
                  <td>
                    <a href={`#/konsep/${e.slug}`} className="judul-episode">
                      <JudulKataKunci judul={e.judul} kataKunci={e.kataKunci} />
                    </a>
                  </td>
                  <td>{e.tahap}</td>
                  <td>{e.durasiRender ? mmss(e.durasiRender) : e.perkiraanDetik ? <span className="redup">±{mmss(e.perkiraanDetik)}</span> : '-'}</td>
                  <td>
                    <TitikPenampakan tingkat={e.penampakan} />
                  </td>
                  <td>{e.kartuPenutup || '-'}</td>
                  <td>{e.tayanganTiktok != null ? angka(e.tayanganTiktok) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="redup kecil">Durasi bertanda ± adalah perkiraan dari KONSEP.md (125–130 kpm) sampai durasi render dicatat di proyek.yaml (durasi_render, detik).</p>
      </div>

      <div className="blok">
        <h2 className="label">Rencana seri</h2>
        {s.rencana['Aturan inti'] && (
          <p>
            <b>Aturan inti:</b> {s.rencana['Aturan inti']}
          </p>
        )}
        <p className="kecil redup">
          {['Latar', 'Tokoh tetap', 'Benda pusat', 'Hindari']
            .filter((k) => s.rencana[k])
            .map((k) => `${k}: ${s.rencana[k]}`)
            .join(' · ')}
        </p>
        <ol className="rencana-episode">
          {s.petaEpisode.map((p) => (
            <li key={p.nomor}>
              <div className="baris-chip" style={{ alignItems: 'center' }}>
                <b>Episode {p.nomor}</b>
                <span className="pil">{babakSeri(s.template, p.nomor, jumlah) || '-'}</span>
                <span>{p.judul}</span>
                {p.kataKunci && <span className="redup kecil">kata kunci {p.kataKunci}</span>}
                <TitikPenampakan tingkat={p.penampakan} />
              </div>
              <p className="kecil">{p.isi}</p>
              <p className="kecil redup">
                {p.nomor < jumlah ? 'Cliffhanger' : 'Penutup'}: {p.cliffhanger || '-'} · Detail tersembunyi: {p.detail || '-'}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="blok">
        <h2 className="label">Grid profil</h2>
        <p className="redup kecil">Sampul semua episode dalam potongan 3:4 seperti grid profil TikTok, terbaru di kiri. Tanpa render, sampul dipratinjau dari komposisi Sampul.</p>
        <div className="grid-profil">
          {[...nomor].reverse().map((n) => {
            const e = ep(n);
            return (
              <div key={n} className="petak-profil">
                {e?.adaRender ? <img src={e.sampul} alt={`Sampul episode ${n}`} loading="lazy" /> : e ? <PratinjauSampul slug={e.slug} /> : <span className="redup kecil">Episode {n} belum ada</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="blok">
        <h2 className="label">Konsistensi antarepisode</h2>
        <ul className="daftar-konsistensi">
          {s.konsistensi.map((k) => (
            <li key={k.aturan} className={k.ok ? 'ok' : 'gagal'}>
              <span aria-hidden="true">{k.ok ? '✓' : '✗'}</span> <b>{k.aturan}</b>
              {k.rincian.map((r) => (
                <p key={r} className={`kecil ${k.ok ? 'redup' : 'status-kurang'}`}>
                  {r}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </div>

      <div className="blok">
        <h2 className="label">Deskripsi playlist dan hashtag</h2>
        {s.playlist ? <pre className="prompt">{s.playlist}</pre> : <p className="redup kecil">Bagian Deskripsi playlist belum ada di SERI.md.</p>}
        {s.hashtag && <p className="kecil">{s.hashtag}</p>}
        <div className="baris-chip">
          {s.playlist && <Salin teks={s.playlist} label="Salin deskripsi playlist" />}
          {s.hashtag && <Salin teks={s.hashtag} label="Salin hashtag" />}
        </div>
      </div>
    </>
  );
}

/** Pratinjau komposisi Sampul (TikTok) untuk episode yang belum punya render sampul. */
function PratinjauSampul({ slug }) {
  const { data, galat } = useData(`/api/proyek/${slug}/video`);
  if (!data) return <span className="redup kecil">{galat ? 'Pratinjau gagal' : 'Memuat...'}</span>;
  return (
    <Player
      component={Sampul}
      inputProps={{ data: data.data, platform: 'tiktok' }}
      durationInFrames={1}
      fps={KANVAS.fps}
      compositionWidth={KANVAS.lebar}
      compositionHeight={KANVAS.tinggi}
      acknowledgeRemotionLicense
      style={{ width: '100%', aspectRatio: '9 / 16' }}
    />
  );
}
