// Rincian rencana seri dari SERI.md (rencana, grid profil, konsistensi, playlist). Diisi skill seri kanal (kanal.json skill.seri);
// blok yang datanya kosong tidak ditampilkan.
import React from 'react';
import { Player } from '@remotion/player';
import { Sampul, KANVAS } from '../../../../paket/video/src/pemutar';
import { useData, Salin } from '../komponen.jsx';
import { Pisah, selaPisah } from '../ui.jsx';

// Alur template struktur seri (skill seri kanal, Tahap S).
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


export default function SeriRencana({ s }) {
  if (!s.petaEpisode?.length) return null;
  const jumlah = s.jumlah || s.petaEpisode.length;
  const nomor = Array.from({ length: Math.max(jumlah, ...s.episode.map((e) => e.nomor || 0)) }, (_, i) => i + 1);
  const ep = (n) => s.episode.find((e) => e.nomor === n);
  return (
    <>
      {(s.warna || s.motifBunyi) && (
        <div className="baris-chip" style={{ alignItems: 'center', gap: 14 }}>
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
      )}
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
            .flatMap(selaPisah)}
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
                {p.nomor < jumlah ? 'Cliffhanger' : 'Penutup'}: {p.cliffhanger || '-'}<Pisah />Detail tersembunyi: {p.detail || '-'}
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
                {e?.adaRender ? <img src={e.sampul} alt={`Sampul episode ${n}`} loading="lazy" /> : e?.adaKonsep ? <PratinjauSampul slug={e.slug} /> : e ? <span className="redup kecil">KONSEP.md belum ada</span> : <span className="redup kecil">Episode {n} belum ada</span>}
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
