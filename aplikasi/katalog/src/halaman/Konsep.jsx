import React, { useEffect, useMemo, useRef, useState } from 'react';
import { markdownKeHtml } from '../markdown.js';
import { useData, useRender, kirim, toast, ProgresRender, Memuat, Salin, JenisCerita, JudulKataKunci, angka, tanggal } from '../komponen.jsx';
import { Player } from '@remotion/player';
import Pemutar from '../Pemutar.jsx';
import KonsepCarousel from './Carousel.jsx';
import RapikanAset from './RapikanAset.jsx';
import AlatProyek from './AlatProyek.jsx';
import { TombolSalin, Pisah, selaPisah } from '../ui.jsx';
import { useKanal } from '../kanal.jsx';
import { Sampul, KANVAS, jepitPosisi, posisiSama, POSISI_BAWAAN, POTONG_TIKTOK, BATAS_SKALA } from '../../../../paket/video/src/pemutar';
import { promptFlow, namaAsetFlow } from '../../../../paket/urai-konsep/flow.mjs';
import { PanelJjcore, TombolJjcore, useJjcore } from './Jjcore.jsx';
import { NarasiBabak, StatusRekamanBabak } from './NarasiSuara.jsx';
import { useSfxPustaka, TombolSfxPustaka, PanelSfxPustaka, TombolCekCue } from './SfxPustaka.jsx';
import { useFlowProyek, AksiFlowAdegan } from './Flow.jsx';
import { SesiFlow } from './FlowManual.jsx';

/** Ilustrasi adegan bisa gambar diam atau klip video (adegan-NN.mp4 dan sejenisnya). */
const KLIP = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const MediaIlustrasi = ({ src, alt = '', lazy = true }) =>
  KLIP.test(src) ? (
    <video src={src} muted loop playsInline autoPlay preload="metadata" aria-label={alt || undefined} />
  ) : (
    <img src={src} alt={alt} loading={lazy ? 'lazy' : undefined} />
  );

/** Kanal proyek dari registri (kolom akun proyek). */
const useKanalProyek = (data) => useKanal().cari(data.akun);
// Varian kontrak episode (kanal.json kontrak.varian): seri, jenis cerita, dialog tokoh, dan pakem jenis.
const varianEpisode = (kanal) => kanal?.kontrak?.varian === 'episode';
const detik = (w) => {
  const m = (w || '').match(/(\d+):(\d{2})/);
  return m ? +m[1] * 60 + +m[2] : null;
};
const mmss = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
const ukuran = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/** Isi satu bagian proyek di bawah kepala proyek (Detail.jsx). Ringkasan, Caption, dan Metrik ditangani Detail. */
export default function IsiBagian({ slug, bagian, data, info, muatUlang }) {
  if (data.jenis === 'carousel') return <KonsepCarousel slug={slug} tab={bagian} data={data} info={info} muatUlang={muatUlang} />;
  if (data.jenis === 'gabungan') return <KonsepGabungan data={data} tab={bagian} />;
  return <KonsepVideo slug={slug} tab={bagian} data={data} info={info} muatUlang={muatUlang} />;
}

/** Proyek gabungan seri: bagian yang digabung, isi GABUNGAN.md, perintah render video, dan render sampul (tab Render). */
function KonsepGabungan({ data, tab }) {
  const { data: semua } = useData('/api/proyek');
  const m = data.meta;
  const bagian = Array.isArray(m.bagian) ? m.bagian : [];
  const perintah = `npm run gabung -- ${data.slug}`;
  const judulDari = (s) => (semua || []).find((p) => p.slug === s)?.judul;
  return (
    <div className="halaman-konsep" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="blok">
        <h2 className="label">Bagian yang digabung ({bagian.length})</h2>
        {bagian.length ? (
          <ol style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {bagian.map((s) => (
              <li key={s}>
                <a href={`/proyek/${s}`}>{judulDari(s) || s}</a> <span className="redup kecil">{s}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="redup">Belum ada bagian di proyek.yaml.</p>
        )}
      </div>
      <div className="blok">
        <h2 className="label">Render video</h2>
        <p className="kecil redup">Jalankan di terminal untuk menyiapkan paket dan merender video gabungan.</p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <code>{perintah}</code>
          <Salin teks={perintah} label="Salin perintah" />
        </div>
      </div>
      {tab === 'render' && bagian.length > 0 && <SampulGabungan data={data} bagian={bagian} judulDari={judulDari} />}
      <div className="blok">
        <h2 className="label">GABUNGAN.md</h2>
        {data.gabunganMd ? <div className="md" dangerouslySetInnerHTML={{ __html: markdownKeHtml(data.gabunganMd) }} /> : <p className="redup">GABUNGAN.md belum ada.</p>}
      </div>
    </div>
  );
}

function KonsepVideo({ slug, tab, data, info, muatUlang }) {
  const kanal = useKanalProyek(data);
  const [aktif, setAktif] = useState(1);
  const [pilihMode, setMode] = useState(null);
  const videoRef = useRef(null);
  const pemutarRef = useRef(null);
  const { data: dataVideo, galat: galatVideo } = useData(data.konsep ? `/api/proyek/${slug}/video` : null);
  const render = data.aset.render.find((r) => r.jenis === 'video' && !r.mentah) || data.aset.render.find((r) => r.jenis === 'video');
  const k = data.konsep;
  const m = data.meta;
  // Video yang sudah tayang dibuka dengan render aslinya; pratinjau memakai komposisi bersama terbaru.
  const mode = pilihMode ?? (render && ['Tayang', 'Evaluasi'].includes(m.tahap) ? 'render' : 'pratinjau');

  const lompat = (a) => {
    setAktif(a.nomor);
    if (mode === 'pratinjau') return pemutarRef.current?.lompat(a.nomor);
    const t = detik(a.waktu);
    if (videoRef.current && t !== null) {
      videoRef.current.currentTime = t;
      videoRef.current.play().catch(() => {});
    }
  };
  const gambarAktif = data.aset.adegan[aktif]?.ilustrasi || data.aset.sampul;

  if (!k && tab !== 'render') return <p className="kosong">KONSEP.md belum ada untuk proyek ini.</p>;
  const isi = (
    <>
      {tab === 'naskah' && <Naskah data={data} aktif={aktif} lompat={lompat} />}
      {tab === 'lembar' && <Lembar data={data} />}
      {tab === 'audio' && <Audio data={data} />}
      {tab === 'penutup' && (kanal?.komponen?.kartuPenutup === 'bersambung-jejak' ? <KartuPenutup data={data} kanal={kanal} /> : <Ulikan k={k} />)}
      {tab === 'verifikasi' && <Verifikasi data={data} />}
      {tab === 'aset' && <Aset data={data} info={info} lompat={lompat} muatUlang={muatUlang} />}
      {tab === 'render' && <Render data={data} dataVideo={dataVideo?.data} />}
    </>
  );
  if (!['naskah', 'aset', 'render'].includes(tab)) return <div className="panel">{isi}</div>;
  return (
    <>
      <div className="konsep-atas">
        <aside className="pemutar" aria-label="Pratinjau">
          <div className="tab" role="tablist" style={{ borderBottom: 0 }}>
            {[
              ['pratinjau', 'Pratinjau'],
              ['render', 'Render terakhir'],
            ].map(([id, nama]) => (
              <a
                key={id}
                href="#"
                role="tab"
                aria-selected={mode === id}
                aria-current={mode === id ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setMode(id);
                }}
              >
                {nama}
              </a>
            ))}
          </div>
          {mode === 'pratinjau' ? (
            <div className="layar">{dataVideo ? <Pemutar ref={pemutarRef} data={dataVideo.data} /> : <Memuat galat={galatVideo} />}</div>
          ) : (
            <div className="layar">
              {render ? (
                <video ref={videoRef} src={render.url} controls preload="metadata" />
              ) : gambarAktif ? (
                <MediaIlustrasi src={gambarAktif} alt={`Ilustrasi adegan ${aktif}`} lazy={false} />
              ) : (
                <p className="redup kecil" style={{ padding: 20, textAlign: 'center' }}>
                  Belum ada render
                </p>
              )}
            </div>
          )}
          <p className="redup kecil">
            {mode === 'pratinjau'
              ? `Komposisi bersama dengan aset yang ada.${render ? ' Video lama bisa sedikit berbeda dari render aslinya karena memakai komposisi terbaru.' : ''} Klik adegan di tab Naskah atau Aset untuk melompat.`
              : render
                ? `${render.nama}, ${tanggal(render.tanggal)}. Klik adegan untuk melompat (perkiraan dari kolom Waktu).`
                : 'Belum ada render video.'}
          </p>
          {dataVideo && Object.values(dataVideo.kurang).some((d) => d.length) && (
            <details>
              <summary>Aset yang belum ada</summary>
              <ul className="kecil">
                {Object.entries(dataVideo.kurang)
                  .filter(([, d]) => d.length)
                  .map(([j, d]) => (
                    <li key={j}>
                      {j}: {d.length}
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </aside>

        <section>
          <div className="panel" style={{ paddingTop: 0 }}>{isi}</div>
        </section>
      </div>
    </>
  );
}

// ---------- Ringkasan ----------
/** Angka, seri, tabel ringkasan konsep, gaya visual per babak, dan pustaka (bagian Ringkasan di Detail). */
export function RingkasanKonsep({ data }) {
  const kanal = useKanalProyek(data);
  const k = data.konsep;
  const m = data.meta;
  const st = k.statistik;
  const mt = m.metrik_tiktok, ms = m.metrik_shorts;
  return (
    <>
      <div className="angka">
        <div>
          <span className="label">Adegan</span>
          <b>{st.jumlahAdegan}</b>
        </div>
        <div>
          <span className="label">Babak</span>
          <b>{st.jumlahBabak}</b>
        </div>
        <div>
          <span className="label">Kata narasi</span>
          <b>{st.totalKata}</b>
        </div>
        {data.perkiraanSuara ? (
          <div title={`Dihitung dari suku kata ucapan (angka dan tahun dibaca sebagai kata) dengan kecepatan suara proyek. ${data.perkiraanSuara.kecepatan.terukur ? `Kecepatan terukur dari ${data.perkiraanSuara.kecepatan.sampel} rekaman adegan.` : 'Suara ini belum terukur: dipakai kecepatan hati-hati sampai babak pertama direkam.'}`}>
            <span className="label">Perkiraan durasi</span>
            <b className={data.perkiraanSuara.detik > data.perkiraanSuara.maks ? 'teks-peringatan' : undefined}>±{mmss(data.perkiraanSuara.detik)}</b>
            <span className="redup kecil">
              maks. {mmss(data.perkiraanSuara.maks)}
              <Pisah />
              {data.perkiraanSuara.kecepatan.terukur ? `${data.perkiraanSuara.kecepatan.nama}, ±${data.perkiraanSuara.kecepatan.kpm} kpm` : data.perkiraanSuara.kecepatan.sumber}
            </span>
          </div>
        ) : (
          <div>
            <span className="label">Perkiraan durasi</span>
            <b>
              {/* Varian pov memakai 130–135 kpm; varian episode 125–130 kpm (lebih lambat). */}
              {mmss((st.perkiraanDetik135 || st.perkiraanDetik130).denganMerek)}–{mmss((st.perkiraanDetik135 ? st.perkiraanDetik130 : st.perkiraanDetik125 || st.perkiraanDetik130).denganMerek)}
            </b>
            <span className="redup kecil">maks. {mmss(k.durasiMaksDetik || 180)}</span>
          </div>
        )}
        {mt && (
          <div>
            <span className="label">Views TikTok</span>
            <b>{angka(mt.views)}</b>
            <span className="redup kecil">
              {angka(mt.suka)} suka<Pisah />{angka(mt.bagikan)} bagikan
            </span>
          </div>
        )}
        {ms && (
          <div>
            <span className="label">Views Shorts</span>
            <b>{angka(ms.views)}</b>
            <span className="redup kecil">
              {ms.persen_ditonton ?? '-'}% ditonton<Pisah />+{angka(ms.subscriber)} sub
            </span>
          </div>
        )}
      </div>

      {varianEpisode(kanal) && <BlokSeri data={data} />}

      <div className="blok">
        <h2 className="label">Ringkasan konsep</h2>
        <div className="wadah-tabel">
          <table className="tabel">
            <tbody>
              {Object.entries(k.ringkasan).map(([a, b]) => (
                <tr key={a}>
                  <th style={{ width: 180 }}>{a}</th>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {k.palet?.length > 0 && (
        <div className="blok">
          <h2 className="label">Gaya visual per babak</h2>
          <div className="wadah-tabel">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Babak</th>
                  <th>Suasana</th>
                  <th>Palet</th>
                  <th>Cahaya</th>
                </tr>
              </thead>
              <tbody>
                {k.palet.map((p) => (
                  <tr key={p.babak}>
                    <td>
                      {p.babak} {p.nama}
                    </td>
                    <td>{p.suasana}</td>
                    <td>{p.palet}</td>
                    <td>{p.cahaya}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {data.pustakaDipakai.length > 0 && (
        <div className="blok">
          <h2 className="label">Aset pustaka dari proyek ini</h2>
          <p className="kecil">
            {['tokoh', 'musik', 'sfx'].map((j) => {
              const n = data.pustakaDipakai.filter((p) => p.jenis === j).length;
              return n ? (
                <a key={j} href={`/pustaka?jenis=${j}`} style={{ marginRight: 16 }}>
                  {n} {j}
                </a>
              ) : null;
            })}
          </p>
        </div>
      )}
    </>
  );
}

/** Ulik Malam: seri, episode, jenis cerita, kata kunci, dan template episode ini. */
function BlokSeri({ data }) {
  const k = data.konsep;
  const m = data.meta;
  const r = k.ringkasan || {};
  const baris = [
    ['Seri', k.seri ? (m.seri ? <a href={`/seri/${m.seri}`}>{k.seri.nama}</a> : k.seri.nama) : '-'],
    ['Episode', k.seri ? `${m.episode ?? k.seri.episode} dari ${k.seri.total}` : '-'],
    ['Jenis cerita', <JenisCerita nama={k.jenisCerita} />],
    ['Kata kunci', k.kataKunci ? <span className="kata-kunci">{k.kataKunci}</span> : '-'],
    ['Template', r.Template || '-'],
    ['Warna seri', r['Warna seri'] || '-'],
    ['Motif bunyi', r['Motif bunyi'] || '-'],
  ];
  return (
    <div className="blok">
      <h2 className="label">Seri</h2>
      <div className="wadah-tabel">
        <table className="tabel">
          <tbody>
            {baris.map(([a, b]) => (
              <tr key={a}>
                <th style={{ width: 180 }}>{a}</th>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {m.seri && k.seri && m.episode != null && m.episode !== k.seri.episode && (
        <p className="kecil status-kurang">
          Nomor episode di proyek.yaml ({m.episode}) berbeda dengan KONSEP.md ({k.seri.episode}).
        </p>
      )}
    </div>
  );
}

// ---------- Naskah ----------
function BlokFlow({ flow }) {
  const lain = flow.adegan.filter((a) => a.rujukanLain);
  return (
    <div className="blok">
      <h2 className="label">Prompt Google Flow</h2>
      <p className="kecil">
        Dibuat otomatis dari prompt Gemini di KONSEP.md: rujukan lembar karakter diganti aset Flow. Unggah lembar karakter ke proyek Flow dengan nama aset persis{' '}
        {flow.aset.length ? flow.aset.map((a, i) => (
          <React.Fragment key={a.aset}>
            {i > 0 && ', '}
            <code>{a.aset}</code>
          </React.Fragment>
        )) : '(tidak ada)'}
        , lalu tempel teks batch di Flow{flow.batch.length > 1 ? ` satu per satu (Flow menerima paling banyak 12 adegan per batch, jadi konsep ini dibagi ${flow.batch.length})` : ''}. Perbaikan prompt yang ingin dipertahankan masuk ke KONSEP.md versi baru.
      </p>
      {lain.length > 0 && (
        <p className="kecil status-kurang">
          Adegan {lain.map((a) => a.nomor).join(', ')} masih merujuk gambar acuan di luar lembar karakter konsep ini (misalnya tokoh dari part lain); pasang gambarnya manual di Flow.
        </p>
      )}
      <div className="baris-chip">
        {flow.batch.map((b) => (
          <Salin key={b.ke} teks={b.teks} label={flow.batch.length > 1 ? `Salin batch ${b.ke}: adegan ${b.dari}–${b.sampai}` : `Salin prompt Flow (${b.jumlah} adegan)`} />
        ))}
      </div>
    </div>
  );
}

function Naskah({ data, aktif, lompat }) {
  const k = data.konsep;
  const flow = useMemo(() => promptFlow(k), [k]);
  const flowPer = useMemo(() => Object.fromEntries(flow.adegan.map((a) => [a.nomor, a])), [flow]);
  const perBabak = useMemo(() => {
    const g = {};
    k.adegan.forEach((a) => (g[a.babak] ||= []).push(a));
    return g;
  }, [k]);
  return (
    <>
      {data.petaKail?.length > 0 && <PetaKail kail={data.petaKail} adegan={k.adegan} lompat={lompat} />}
      {flow.adegan.length > 0 && <BlokFlow flow={flow} />}
      {Object.entries(perBabak).map(([b, daftar]) => (
        <div key={b} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="babak-judul">
            Babak {b}: {k.namaBabak[b]}
          </h2>
          {daftar.map((a) => {
            const prompt = k.promptAdegan?.[a.nomor]?.prompt;
            const gerak = k.promptGerak?.[a.nomor];
            const il = data.aset.adegan[a.nomor]?.ilustrasi;
            return (
              <article key={a.nomor} className={`adegan${aktif === a.nomor ? ' aktif' : ''}`} onClick={() => lompat(a)}>
                <div className="gbr">{il ? <MediaIlustrasi src={il} /> : 'Belum ada ilustrasi'}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                  <div className="baris-chip">
                    <button
                      type="button"
                      className="pil tombol-lompat"
                      aria-current={aktif === a.nomor || undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        lompat(a);
                      }}
                    >
                      <span className="sr-only">Lompat ke </span>Adegan {a.nomor}
                    </button>
                    <span className="pil">{a.waktu}</span>
                    <span className="pil">{a.bidikan === 'A' ? 'A: orang pertama' : 'B: sorotan'}</span>
                    {a.hening && <span className="pil pelita">Momen hening</span>}
                    {a.epilog && <span className="pil pelita">Epilog</span>}
                    {a.peta && <span className="pil pelita">Peta animasi</span>}
                    {gerak && <span className="pil pelita">Klip video</span>}
                    {a.bunyiKunci && <span className="pil pelita">Bunyi kunci</span>}
                    {a.penampakan && <span className="pil pelita">Penampakan: {a.penampakan}</span>}
                    {a.dialog?.length > 0 && <span className="pil pelita">Dialog: {a.dialog.length}</span>}
                    <span className="redup kecil">{a.kata} kata</span>
                  </div>
                  {a.dialog?.filter((d) => d.posisi === 'awal').map((d, i) => <BarisDialog key={`awal-${i}`} d={d} />)}
                  {a.narasiSuara && (
                  <p className="narasi">
                    {a.narasiSuara.split(/(\[[a-z][a-z ]*\])/g).map((s, i) =>
                      /^\[/.test(s) ? (
                        <span key={i} className="tag">
                          {s}{' '}
                        </span>
                      ) : (
                        s
                      ),
                    )}
                  </p>
                  )}
                  {a.dialog?.filter((d) => d.posisi !== 'awal').map((d, i) => <BarisDialog key={`akhir-${i}`} d={d} />)}
                  {a.teksLayar?.length > 0 && <p className="kecil">Teks layar: {a.teksLayar.join(' / ')}</p>}
                  {a.suara && <p className="redup kecil">Suara: {a.suara}</p>}
                  <details onClick={(e) => e.stopPropagation()}>
                    <summary>{gerak ? 'Visual, prompt Gemini, prompt Flow, dan gerak klip' : 'Visual, prompt Gemini, dan prompt Flow'}</summary>
                    <p className="kecil" style={{ margin: '8px 0' }}>
                      {a.visual}
                    </p>
                    {prompt && (
                      <>
                        <pre className="prompt">{prompt}</pre>
                        <div style={{ marginTop: 8 }}>
                          <Salin teks={prompt} label="Salin prompt Gemini" />{' '}
                          {flowPer[a.nomor] && <Salin teks={flowPer[a.nomor].teks} label={`Salin prompt Flow${flowPer[a.nomor].aset.length ? ` (${flowPer[a.nomor].aset.join(', ')})` : ''}`} />}
                        </div>
                      </>
                    )}
                    {gerak && (
                      <>
                        <p className="kecil" style={{ margin: '12px 0 8px' }}>
                          Gerak klip (Flow, Frames to Video, ilustrasi adegan {a.nomor} sebagai frame awal){gerak.alasan ? `: ${gerak.alasan}` : ''}
                        </p>
                        <pre className="prompt">{gerak.prompt}</pre>
                        <div style={{ marginTop: 8 }}>
                          <Salin teks={gerak.prompt} label="Salin prompt gerak" />
                        </div>
                      </>
                    )}
                  </details>
                </div>
              </article>
            );
          })}
        </div>
      ))}
    </>
  );
}

/** Ulik Malam: peta kail sebagai garis waktu; rentang lebih dari 15 detik tanpa kail ditandai (skill: setiap 10–15 detik ada yang baru). */
const BATAS_KAIL = 15;
function PetaKail({ kail, adegan, lompat }) {
  const akhirAdegan = (a) => {
    const m = (a.waktu || '').match(/(\d+):(\d{2})\s*$/);
    return m ? +m[1] * 60 + +m[2] : 0;
  };
  const akhir = Math.max(...adegan.map(akhirAdegan), ...kail.map((x) => x.detik || 0), 1);
  const titik = kail.filter((x) => x.detik != null).sort((a, b) => a.detik - b.detik);
  const rentang = [];
  titik.forEach((x, i) => {
    const sampai = i + 1 < titik.length ? titik[i + 1].detik : akhir;
    rentang.push({ dari: x.detik, sampai, lebih: sampai - x.detik > BATAS_KAIL });
  });
  if (titik.length && titik[0].detik > BATAS_KAIL) rentang.unshift({ dari: 0, sampai: titik[0].detik, lebih: true });
  const lebih = rentang.filter((r) => r.lebih);
  const pct = (d) => `${(100 * d) / akhir}%`;
  const adeganDari = (teks) => adegan.find((a) => a.nomor === +String(teks).match(/\d+/)?.[0]);
  return (
    <div className="blok">
      <h2 className="label">Peta kail</h2>
      <div className="peta-kail" role="img" aria-label={`Garis waktu ${mmss(akhir)} dengan ${titik.length} kail`}>
        {rentang.map((r, i) => (
          <span key={i} className={`rentang${r.lebih ? ' lebih' : ''}`} style={{ left: pct(r.dari), width: pct(r.sampai - r.dari) }} />
        ))}
        {titik.map((x, i) => (
          <button
            key={i}
            type="button"
            className="kail"
            style={{ left: pct(x.detik) }}
            title={`${x.teksDetik}, ${x.kail}: ${x.isi}`}
            onClick={() => {
              const a = adeganDari(x.adegan);
              if (a) lompat(a);
            }}
          >
            <span className="sr">
              {x.teksDetik} {x.kail}
            </span>
          </button>
        ))}
        <span className="skala kiri">0:00</span>
        <span className="skala kanan">{mmss(akhir)}</span>
      </div>
      <ol className="daftar-kail kecil">
        {kail.map((x, i) => (
          <li key={i}>
            <b>{x.teksDetik}</b><Pisah />{x.kail} <span className="redup">(adegan {x.adegan})</span>: {x.isi}
          </li>
        ))}
      </ol>
      {lebih.length > 0 ? (
        <p className="kecil status-kurang">
          {lebih.map((r) => `${mmss(r.dari)}–${mmss(r.sampai)} (${Math.round(r.sampai - r.dari)} detik)`).join(', ')} tanpa kail; lebih dari {BATAS_KAIL} detik.
        </p>
      ) : (
        <p className="kecil status-ada">Tidak ada rentang lebih dari {BATAS_KAIL} detik tanpa kail.</p>
      )}
    </div>
  );
}

/** Satu kalimat dialog tokoh: `Nama: "kalimat"`, nama dalam warna redup seperti subtitle. */
function BarisDialog({ d }) {
  return (
    <p className="narasi baris-dialog">
      <span className="redup">{d.tokoh}:</span> “{d.teks}”
    </p>
  );
}

// ---------- Lembar karakter ----------
function Lembar({ data }) {
  if (!data.lembar.length) return <p className="kosong">Tidak ada lembar karakter di konsep ini.</p>;
  return data.lembar.map((l) => (
    <div key={l.nama} className="blok lembar">
      <div className="gbr">
        {l.gambar || l.kartu?.gambar ? (
          <a href={l.gambar || l.kartu.gambar} target="_blank" rel="noreferrer" style={{ display: 'contents' }}>
            <img src={l.gambar || l.kartu.gambar} alt={`Lembar karakter ${l.nama}`} loading="lazy" />
          </a>
        ) : (
          <span>
            Belum ada gambar. Simpan hasil Gemini atau Flow sebagai <code>{l.berkas}</code> di folder aset proyek.
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
        <h2 className="serif">{l.nama}</h2>
        <p className="kecil">
          Nama aset Flow: <code>{namaAsetFlow(l.nama)}</code> <Salin teks={namaAsetFlow(l.nama)} label="Salin nama" />
        </p>
        <p className="kecil redup">
          Berkas: <code>{l.berkas}</code> {l.gambar ? <span className="status-ada">ada</span> : <span className="status-kurang">belum ada</span>}
          {l.kartu && (
            <>
              <Pisah />Pustaka: <a href={`/pustaka?jenis=tokoh&kartu=${l.kartu.id}`}>{l.kartu.id}</a> <span className="pil">{l.kartu.status}</span>
            </>
          )}
        </p>
        <FotoRujukan l={l} />
        <pre className="prompt">{l.prompt}</pre>
        <div>
          <Salin teks={l.prompt} label="Salin prompt" />
        </div>
      </div>
    </div>
  ));
}

/** Foto rujukan tokoh nyata (baris "Foto rujukan:" di bawah prompt lembar): diunggah ke Gemini atau Flow bersama prompt lembar. */
function FotoRujukan({ l }) {
  const daftar = l.rujukan || [];
  if (!daftar.length) {
    return l.tanpaPotret ? <p className="kecil redup">Foto rujukan: tidak ada potret yang bisa dipakai; wajah rekaan.</p> : null;
  }
  return (
    <div className="rujukan">
      <p className="kecil">
        <b>Foto rujukan.</b> Simpan di folder aset proyek dengan nama berkas di bawah, lalu unggah ke Gemini atau Flow bersama prompt lembar ini. Hanya acuan wajah dan busana, bukan pose atau gaya foto.
      </p>
      <div className="rujukan-daftar">
        {daftar.map((r) => (
          <div key={r.berkas} className="rujukan-item">
            <div className="gbr-kecil">
              {r.gambar ? (
                <a href={r.gambar} target="_blank" rel="noreferrer" style={{ display: 'contents' }}>
                  <img src={r.gambar} alt={`Foto rujukan ${l.nama}`} loading="lazy" />
                </a>
              ) : (
                <span>belum ada</span>
              )}
            </div>
            <div className="kecil" style={{ minWidth: 0 }}>
              <div>{r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.judul}</a> : r.judul}</div>
              {(r.lisensi || r.unsur) && <div className="redup">{[r.lisensi, r.unsur].filter(Boolean).flatMap(selaPisah)}</div>}
              <div className="redup">
                Berkas: <code>{r.berkas}</code> {r.gambar ? <span className="status-ada">ada</span> : <span className="status-kurang">belum ada</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Audio ----------
function Audio({ data }) {
  const kanal = useKanalProyek(data);
  const k = data.konsep;
  const s = k.suara || {};
  const jj = useJjcore();
  const pustakaSfx = useSfxPustaka(data.slug);
  const [bukaSfx, setBukaSfx] = useState(null);
  return (
    <>
      <PanelJjcore data={data} status={jj} />
      <div className="blok">
        <h2 className="label">Suara narator</h2>
        <p className="kecil">
          Model {s.model || '-'}<Pisah />Voice {s.voice || '-'}<Pisah />Stability {s.stability || '-'}
        </p>
        {s.arahan && <p>{s.arahan}</p>}
      </div>
      {varianEpisode(kanal) && <DialogTokoh data={data} />}
      {Object.entries(k.namaBabak).map(([n, nama]) => (
        <div key={n} className="blok">
          <h2 className="label">
            Narasi babak {n}: {nama}
          </h2>
          {s.arahanBabak?.[n] && <p className="redup kecil">Arahan: {s.arahanBabak[n]}</p>}
          <StatusRekamanBabak data={data} babak={n} />
          <div>
            <TombolJjcore data={data} status={jj} jenis="narasi" nomor={n} label={`Buat narasi babak ${n} dengan jjcore`} perluSuara />
          </div>
          <NarasiBabak data={data} babak={n} jj={jj} />
        </div>
      ))}
      <div className="blok">
        <h2 className="label">Musik (Suno)</h2>
        {k.cueMusik.map((c) => (
          <div key={c.nomor} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 12, borderBottom: '1px solid var(--garis)' }}>
            <p>
              <b>
                Cue {c.nomor}: {c.nama}
              </b>{' '}
              <span className="redup kecil">
                babak {c.babakAwal}
                {c.babakAkhir !== c.babakAwal ? `–${c.babakAkhir}` : ''}<Pisah />{c.durasiTarget}<Pisah />{c.suasana}
              </span>
            </p>
            {data.aset.musik[c.nomor] ? <audio controls preload="none" src={data.aset.musik[c.nomor]} /> : <p className="status-kurang kecil">Berkas cue belum ada</p>}
            <pre className="prompt">{c.style}</pre>
            <p className="kecil">Exclude Styles: {c.exclude || '-'}</p>
            <div className="baris-tombol">
              <Salin teks={c.style} label="Salin Style of Music" />
              <TombolCekCue data={data} cue={c} />
              <TombolJjcore data={data} status={jj} jenis="musik" nomor={c.nomor} />
            </div>
          </div>
        ))}
        <p className="kecil redup">Adegan hening: {k.adeganHening?.length ? k.adeganHening.join(', ') : '-'}</p>
        {varianEpisode(kanal) && (
          <p className="kecil">
            <b>Motif bunyi seri:</b> {k.ringkasan?.['Motif bunyi'] || '-'}
            {k.adegan.some((a) => a.bunyiKunci) && <span className="redup"><Pisah />adegan bunyi kunci {k.adegan.filter((a) => a.bunyiKunci).map((a) => a.nomor).join(', ')}</span>}
          </p>
        )}
      </div>
      <div className="blok">
        <h2 className="label">Efek suara</h2>
        <div className="wadah-tabel">
          <table className="tabel">
            <thead>
              <tr>
                <th>#</th>
                <th>Adegan</th>
                <th>Bunyi</th>
                <th>Prompt</th>
                <th style={{ width: 240 }}>Berkas</th>
              </tr>
            </thead>
            <tbody>
              {k.sfx.map((x) => (
                <React.Fragment key={x.nomor}>
                <tr>
                  <td>{x.nomor}</td>
                  <td>{x.adegan}</td>
                  <td>
                    {x.bunyi}
                    <div className="redup kecil">{x.kataKunci}</div>
                  </td>
                  <td className="kecil">{x.prompt}</td>
                  <td>
                    {data.aset.sfx[x.nomor] ? <audio controls preload="none" src={data.aset.sfx[x.nomor]} /> : <span className="status-kurang kecil">belum ada</span>}
                    <div>
                      <div className="baris-tombol">
                        <TombolJjcore data={data} status={jj} jenis="sfx" nomor={x.nomor} label="Buat" />
                        <TombolSfxPustaka jumlah={pustakaSfx.data?.baris?.[x.nomor]?.length || 0} buka={bukaSfx === x.nomor} onUbah={() => setBukaSfx(bukaSfx === x.nomor ? null : x.nomor)} />
                      </div>
                    </div>
                  </td>
                </tr>
                {bukaSfx === x.nomor && (
                  <tr>
                    <td colSpan={5}>
                      <PanelSfxPustaka data={data} sfx={x} cocok={pustakaSfx.data?.baris?.[x.nomor]} adaBerkas={!!data.aset.sfx[x.nomor]} />
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/** Ulik Malam: dialog tokoh per kalimat dengan status rekaman narasi/dialog/adegan-NN-K. */
function DialogTokoh({ data }) {
  const k = data.konsep;
  const daftar = [];
  for (const a of k.adegan) (a.dialog || []).forEach((d, i) => daftar.push({ ...d, adegan: a.nomor, ke: i + 1 }));
  if (!daftar.length) return null;
  const arahan = (d) => (k.dialogTokoh || []).find((x) => x.adegan === d.adegan && x.tokoh === d.tokoh)?.arahan;
  const nn = (n) => String(n).padStart(2, '0');
  return (
    <div className="blok">
      <h2 className="label">Dialog tokoh</h2>
      <p className="kecil redup">
        Setiap kalimat direkam terpisah dengan voice tokohnya, disimpan <code>narasi/dialog/adegan-NN-K.mp3</code>, lalu dirakit dengan alat <a href={`/alat?alat=dialog&proyek=${data.slug}`}>Rakit dialog</a>
        {data.aset.waktuDialog ? ' (waktu.json ada).' : '.'}
      </p>
      <p className="kecil">
        {Object.entries(k.voiceTokoh || {}).map(([t, v]) => (
          <span key={t} style={{ marginRight: 16 }}>
            Voice {t}: <b>{v || '-'}</b>
          </span>
        ))}
      </p>
      <div className="wadah-tabel">
        <table className="tabel">
          <thead>
            <tr>
              <th>Adegan</th>
              <th>Tokoh</th>
              <th>Kalimat</th>
              <th>Arahan suara</th>
              <th style={{ width: 240 }}>Rekaman</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((d) => {
              const url = data.aset.dialog?.[`${d.adegan}-${d.ke}`];
              return (
                <tr key={`${d.adegan}-${d.ke}`}>
                  <td>
                    {d.adegan}<Pisah /><span className="redup kecil">{d.posisi}</span>
                  </td>
                  <td>{d.tokoh}</td>
                  <td>“{d.teks}”</td>
                  <td className="kecil">{arahan(d) || '-'}</td>
                  <td>
                    {url ? <audio controls preload="none" src={url} /> : <span className="status-kurang kecil">belum ada</span>}
                    <div className="redup kecil">
                      adegan-{nn(d.adegan)}-{d.ke}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Ulikan & caption ----------
function Ulikan({ k }) {
  return k.ulikan ? (
    <div className="kotak-ulikan">
      <span className="label">Ulikan</span>
      <p className="teks">{k.ulikan.teks}</p>
      {k.ulikan.sumber && k.ulikan.sumber !== '-' && <p className="redup kecil">{k.ulikan.sumber}</p>}
      <p className={`kecil ${k.ulikan.kata > 15 ? 'teks-bahaya' : 'redup'}`}>{k.ulikan.kata} kata<Pisah />batas ±15</p>
    </div>
  ) : (
    <p className="kosong">Kartu Ulikan belum diisi.</p>
  );
}

// ---------- Kartu penutup Bersambung/Jejak & caption ----------
const norm = (t) => (t || '').toString().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Pratinjau kartu Bersambung atau Jejak, lalu caption dengan cek baris pertama menyatakan jenis cerita. */
function KartuPenutup({ data, kanal }) {
  const k = data.konsep;
  const kp = k.kartuPenutup;
  const seri = k.seri;
  const ep = data.meta.episode ?? seri?.episode;
  const jenis = k.jenisCerita;
  const urutanSalah = kp && seri && ((kp.jenis === 'Bersambung' && ep >= seri.total) || (kp.jenis === 'Jejak' && ep < seri.total));
  return (
    <>
      {kp ? (
        <div className="kartu-penutup">
          <span className="garis-bara" aria-hidden="true" />
          <span className="penanda">{kp.jenis === 'Bersambung' ? `BERSAMBUNG - EPISODE ${(ep || 0) + 1}` : 'JEJAK'}</span>
          <p className="teks">{kp.teks}</p>
          {kp.jenis === 'Jejak' && kp.sumber && kp.sumber !== '-' && <p className="redup kecil">{kp.sumber}</p>}
          <p className="nama-seri">{seri?.nama}</p>
          {kanal?.logo?.gelap && <img src={kanal.logo.gelap} alt="" width="48" height="48" className="pendar-mata" />}
        </div>
      ) : (
        <p className="kosong">Kartu penutup belum diisi.</p>
      )}
      {urutanSalah && (
        <p className="kecil status-kurang">
          Kartu {kp.jenis} tidak sesuai urutan: episode {ep} dari {seri.total} {ep < seri.total ? 'harus ditutup kartu Bersambung' : 'adalah episode terakhir, jadi ditutup kartu Jejak'}.
        </p>
      )}
    </>
  );
}

// ---------- Verifikasi ----------
function Verifikasi({ data }) {
  const kanal = useKanalProyek(data);
  const v = data.konsep.validasi;
  return (
    <>
      {varianEpisode(kanal) && <PakemJenis k={data.konsep} />}
      {data.catatanGenre ? (
        <div className="blok md" dangerouslySetInnerHTML={{ __html: markdownKeHtml(data.catatanGenre) }} />
      ) : (
        <p className="kosong">Bagian Catatan genre tidak ada.</p>
      )}
      {data.sumberMd && (
        <div className="blok md">
          <h2 className="label">Sumber</h2>
          <div dangerouslySetInnerHTML={{ __html: markdownKeHtml(data.sumberMd) }} />
        </div>
      )}
    </>
  );
}

/** Ulik Malam: pakem dan sumber yang dituntut jenis cerita episode ini. */
const TUNTUTAN_JENIS = {
  Legenda: 'Pakem makhluk dari satu daerah, dengan sumber pakem di Catatan genre.',
  'Urban Legend': 'Diceritakan sebagai cerita yang beredar; tidak menuding tempat, usaha, atau orang nyata.',
  'Kisah Nyata': 'Wajib bersumber (Sumber dan kartu Jejak); korban tidak dieksploitasi.',
  Rekaan: 'Dinyatakan sebagai fiksi di baris pertama caption; tidak mengaku kisah nyata.',
};
function PakemJenis({ k }) {
  const j = k.jenisCerita;
  const sumberJejak = k.kartuPenutup?.jenis === 'Jejak' ? k.kartuPenutup.sumber : null;
  return (
    <div className="blok">
      <h2 className="label">Pakem dan sumber sesuai jenis cerita</h2>
      <div className="baris-chip" style={{ alignItems: 'center' }}>
        <JenisCerita nama={j} />
        <span className="kecil">{TUNTUTAN_JENIS[j] || 'Jenis cerita belum diisi.'}</span>
      </div>
      {j === 'Kisah Nyata' && (
        <p className={`kecil ${sumberJejak && sumberJejak !== '-' ? 'status-ada' : 'redup'}`}>
          Sumber kartu Jejak: {sumberJejak && sumberJejak !== '-' ? sumberJejak : 'belum (wajib di episode terakhir)'}
        </p>
      )}
    </div>
  );
}

// ---------- Aset ----------
const nn = (n) => String(n).padStart(2, '0');
/** Path berkas di disk dari URL /media/aset/... (untuk tombol Salin path). */
const pathDari = (url, asetDir) => (url && asetDir && url.startsWith('/media/aset/') ? asetDir + decodeURIComponent(url.split('?')[0].slice('/media/aset'.length)) : url || '');

function Aset({ data, info, lompat, muatUlang }) {
  const a = data.aset;
  const k = data.konsep;
  const [pilih, setPilih] = useState(null);
  const { data: fp } = useFlowProyek(data.slug);
  const folder = `${info?.asetDir || '$ASET_DIR'}/proyek/${data.slug}`;
  const lembarAda = data.lembar.filter((l) => l.gambar).length;
  const batang = (nama, { ada, total }) => (
    <div key={nama} className="batang-aset">
      <p className="kecil">
        <b>{nama}</b> <span className={ada === total ? 'teks-sukses' : 'redup'}>{ada}/{total}</span>
      </p>
      <div className="batang">
        <i style={{ width: `${total ? (100 * ada) / total : 100}%` }} />
      </div>
    </div>
  );
  const terpilih = pilih != null ? k.adegan.find((x) => x.nomor === pilih) : null;
  const sp = terpilih ? a.adegan[terpilih.nomor] || {} : null;
  return (
    <>
      <div className="kisi-batang">
        {batang('Ilustrasi', a.kelengkapan.ilustrasi)}
        {batang('Narasi', a.kelengkapan.narasi)}
        {batang('Musik', a.kelengkapan.musik)}
        {batang('SFX', a.kelengkapan.sfx)}
        {data.lembar.length > 0 && batang('Lembar karakter', { ada: lembarAda, total: data.lembar.length })}
        {batang('Sampul', { ada: a.sampul ? 1 : 0, total: 1 })}
        {a.kelengkapan.dialog && batang('Dialog', a.kelengkapan.dialog)}
      </div>
      <AlatProyek data={data} />
      {!a.adaFolder ? (
        <div className="kosong-baku">
          <p className="h3">Folder aset belum dibuat</p>
          <code className="kecil">{folder}</code>
          <TombolSalin teks={folder} label="Salin path" />
        </div>
      ) : (
        <RapikanAset slug={data.slug} data={data} muatUlang={muatUlang} />
      )}
      <SesiFlow data={data} fp={fp} />
      <div className="blok">
        <h2 className="label">Per adegan</h2>
        <div className="kisi-adegan">
          {k.adegan.map((x) => {
            const s = a.adegan[x.nomor] || {};
            const narasi = s.narasi || a.babak[x.babak];
            return (
              <button
                key={x.nomor}
                type="button"
                className={`kotak-adegan${pilih === x.nomor ? ' aktif' : ''}`}
                aria-pressed={pilih === x.nomor}
                onClick={() => {
                  setPilih(pilih === x.nomor ? null : x.nomor);
                  lompat(x);
                }}
              >
                <span className="gbr">{s.ilustrasi ? <MediaIlustrasi src={s.ilustrasi} alt="" /> : <span>Adegan {nn(x.nomor)}</span>}</span>
                <span className="kecil">
                  {nn(x.nomor)} <span className={narasi ? 'teks-sukses' : 'teks-bahaya'} title={narasi ? 'Narasi ada' : 'Narasi kurang'}>{narasi ? '♪ ada' : '♪ kurang'}</span>
                  {(() => {
                    const fa = fp?.adegan.find((y) => y.nomor === x.nomor);
                    return fa?.variasi.length && !fa.variasi.some((v) => v.berkas === fa.dipilih && v.putaran === fa.variasi[0].putaran) ? <span className="pil pelita" title="Variasi Flow menunggu dipilih">variasi</span> : null;
                  })()}
                </span>
              </button>
            );
          })}
        </div>
        {terpilih && (
          <div className="pratinjau-adegan">
            <div className="gbr-besar">{sp.ilustrasi ? <MediaIlustrasi src={sp.ilustrasi} alt={`Ilustrasi adegan ${terpilih.nomor}`} lazy={false} /> : <span className="redup">Belum ada ilustrasi</span>}</div>
            <div className="form-tegak">
              <p>
                <b>Adegan {nn(terpilih.nomor)}</b> <span className="redup kecil">babak {terpilih.babak}</span>
              </p>
              <p className="kecil">Ilustrasi: <code>{sp.ilustrasi ? pathDari(sp.ilustrasi, info?.asetDir) : `${folder}/ilustrasi/adegan-${nn(terpilih.nomor)}.png`}</code></p>
              <TombolSalin className="kecil" teks={sp.ilustrasi ? pathDari(sp.ilustrasi, info?.asetDir) : `${folder}/ilustrasi/adegan-${nn(terpilih.nomor)}.png`} label="Salin path" />
              <p className="kecil">
                Narasi: <code>{sp.narasi ? pathDari(sp.narasi, info?.asetDir) : a.babak[terpilih.babak] ? `babak-${terpilih.babak} (rekaman babak; jalankan Potong narasi)` : `${folder}/narasi/adegan-${nn(terpilih.nomor)}.mp3`}</code>
              </p>
              {(sp.narasi || a.babak[terpilih.babak]) && <audio controls preload="none" src={sp.narasi || a.babak[terpilih.babak]} />}
              <AksiFlowAdegan slug={data.slug} info={fp} nomor={terpilih.nomor} />
            </div>
          </div>
        )}
        <p className="redup kecil">Ilustrasi dicari sebagai ilustrasi/adegan-NN, narasi sebagai narasi/adegan-NN, narasi/potongan/adegan-NN, atau narasi/babak-N; musik cue-N-*; SFX sfx-NN-*{a.kelengkapan.dialog ? '; dialog narasi/dialog/adegan-NN-K' : ''}.</p>
      </div>
      {k.promptSampul && (
        <div className="blok">
          <h2 className="label">Prompt sampul dasar</h2>
          <p className="kecil redup">Adegan dasar sampul tanpa teks; simpan hasilnya sebagai ilustrasi/sampul.png. Label seri, judul, dan kata kunci ditambahkan komposisi Sampul.</p>
          <pre className="prompt">{k.promptSampul}</pre>
          <div>
            <Salin teks={k.promptSampul} label="Salin prompt sampul" />
          </div>
        </div>
      )}
    </>
  );
}

// ---------- Render ----------
// ---------- Pilih sampul ----------
const NAMA_PLATFORM = { tiktok: 'TikTok', youtube: 'YouTube' };

/**
 * Pratinjau komposisi Sampul yang gambarnya bisa diseret (geser) dan diperbesar (roda mouse atau penggeser).
 * Posisi dalam % kanvas, sama dengan transform di Sampul.tsx, jadi seretan 1:1 dengan hasil render.
 * Mode TikTok menampilkan garis potong 3:4 grid profil (hanya di pratinjau).
 */
function LayarSampul({ data, platform, posisi, onPosisi }) {
  const ref = useRef(null);
  const seret = useRef(null);
  const posisiRef = useRef(posisi);
  posisiRef.current = posisi;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Roda mouse untuk zoom; listener native agar preventDefault berlaku (halaman tidak ikut bergulir).
    const roda = (e) => {
      e.preventDefault();
      const p = posisiRef.current;
      onPosisi(jepitPosisi({ ...p, skala: p.skala + (e.deltaY < 0 ? 0.02 : -0.02) }));
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, [onPosisi]);
  const mulai = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    seret.current = { x: e.clientX, y: e.clientY, awal: posisi, kotak: e.currentTarget.getBoundingClientRect() };
  };
  const gerak = (e) => {
    const s = seret.current;
    if (!s) return;
    const dx = ((e.clientX - s.x) / s.kotak.width) * 100;
    const dy = ((e.clientY - s.y) / s.kotak.height) * 100;
    onPosisi(jepitPosisi({ ...s.awal, x: s.awal.x + dx, y: s.awal.y + dy }));
  };
  const selesai = () => {
    seret.current = null;
  };
  const potongAtas = (100 * POTONG_TIKTOK.atas) / KANVAS.tinggi;
  const potongBawah = (100 * POTONG_TIKTOK.bawah) / KANVAS.tinggi;
  return (
    <div className="layar layar-sampul">
      <Player
        component={Sampul}
        inputProps={{ data, platform, posisi }}
        durationInFrames={1}
        fps={KANVAS.fps}
        compositionWidth={KANVAS.lebar}
        compositionHeight={KANVAS.tinggi}
        acknowledgeRemotionLicense
        style={{ width: '100%', aspectRatio: '9 / 16' }}
      />
      {platform === 'tiktok' && (
        <>
          <div className="potong-sampul atas" style={{ height: `${potongAtas}%` }} />
          <div className="potong-sampul bawah" style={{ height: `${potongBawah}%` }} />
        </>
      )}
      <div
        ref={ref}
        className="seret-sampul"
        role="application"
        aria-label={`Seret untuk menggeser gambar sampul ${NAMA_PLATFORM[platform]}, gulir untuk memperbesar`}
        onPointerDown={mulai}
        onPointerMove={gerak}
        onPointerUp={selesai}
        onPointerCancel={selesai}
      />
    </div>
  );
}

/** Penggeser zoom, petunjuk seret, dan tombol kembalikan posisi di bawah LayarSampul. */
function AturPosisi({ platform, posisi, onPosisi }) {
  return (
    <>
      <label className="kecil" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        Zoom
        <input type="range" min={BATAS_SKALA[0]} max={BATAS_SKALA[1]} step={0.01} value={posisi.skala} onChange={(e) => onPosisi(jepitPosisi({ ...posisi, skala: +e.target.value }))} style={{ flex: 1 }} />
        <span style={{ minWidth: 40, textAlign: 'right' }}>{Math.round(posisi.skala * 100)}%</span>
      </label>
      <p className="redup kecil" style={{ margin: 0 }}>
        Seret gambar untuk menggeser, gulir untuk zoom.
        {platform === 'tiktok' && ' Area gelap terpotong di grid profil TikTok (3:4).'}{' '}
        {!posisiSama(posisi, POSISI_BAWAAN) && (
          <button type="button" onClick={() => onPosisi(POSISI_BAWAAN)} style={{ minHeight: 28, padding: '0 8px' }}>
            Kembalikan posisi
          </button>
        )}
      </p>
    </>
  );
}

/** Kisi gambar sampul (nomor adegan atau "khusus"); label grupnya elemen ber-id `label-adegan-sampul`. */
function KisiAdegan({ pilihan, adegan, onPilih, srcDari }) {
  return (
    <div className="kisi-sampul" role="radiogroup" aria-labelledby="label-adegan-sampul">
      {pilihan.map((n) => {
        const src = srcDari(n);
        const nama = n === 'khusus' ? 'Sampul khusus' : `Adegan ${n}`;
        return (
          <button key={n} type="button" role="radio" aria-checked={adegan === n} aria-label={nama} className={`opsi-sampul${adegan === n ? ' aktif' : ''}`} onClick={() => onPilih(n)} disabled={!src}>
            {src ? <MediaIlustrasi src={src} /> : <span className="redup kecil">belum ada</span>}
            <span className="nomor">{n === 'khusus' ? 'Khusus' : n}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Sampul TikTok proyek gabungan: gambar dari adegan bagian mana pun, posisi, dan render. Pilihan disimpan di proyek.yaml
 * gabungan (`sampul: {bagian, adegan, penanda, latar, judul, tiktok}`); tulisan bawaannya dari GABUNGAN.md.
 */
function SampulGabungan({ data, bagian, judulDari }) {
  const [dipilih, setDipilih] = useState(null); // slug bagian yang dilihat; null = pilihan tersimpan
  const [ketikan, setKetikan] = useState({}); // tulisan yang sedang diubah (tetap saat berpindah bagian)
  const { data: d, galat } = useData(`/api/proyek/${data.slug}/sampul-gabungan${dipilih ? `?bagian=${dipilih}` : ''}`, { jenis: ['proyek', 'aset'] });
  const tugas = useRender(data.slug);
  const jalan = !!tugas && ['jalan', 'tunggu'].includes(tugas.status);
  const terakhir = (data.render || []).find((x) => x.jenis === 'gambar' && /sampul/i.test(x.nama));
  const aktif = dipilih || d?.bagian;
  const mulai = async () => {
    try {
      await kirim(`/api/proyek/${data.slug}/render`, { jenis: 'sampul' }, 'POST');
      toast('Render sampul dimulai');
    } catch (e) {
      toast(`Gagal: ${e.message}`, { galat: true });
    }
  };
  const hasil = (
    <>
      {tugas && (
        <p className={`kecil ${tugas.status === 'gagal' ? 'teks-bahaya' : tugas.status === 'selesai' ? 'teks-sukses' : ''}`} role="status" style={{ wordBreak: 'break-word' }}>
          {tugas.status === 'tunggu' ? 'Menunggu render lain selesai' : tugas.pesan}
        </p>
      )}
      {terakhir && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 220 }}>
          <span className="label">Hasil terakhir</span>
          <img src={`${terakhir.url}?v=${encodeURIComponent(terakhir.tanggal)}`} alt="Sampul gabungan hasil render terakhir" style={{ width: '100%', borderRadius: 6 }} />
          <span className="redup kecil" style={{ wordBreak: 'break-all' }}>
            {terakhir.nama}
            <br />
            {tanggal(terakhir.tanggal)}
            <Pisah />
            {ukuran(terakhir.ukuran)}
          </span>
          <a className="kecil" href={terakhir.url} download>
            Unduh sampul
          </a>
        </div>
      )}
    </>
  );
  return (
    <div className="blok">
      <h2 className="label">Sampul TikTok</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="label" id="label-bagian-sampul">
          Ambil gambar dari
        </span>
        <div className="sakelar-sampul" role="radiogroup" aria-labelledby="label-bagian-sampul">
          {bagian.map((s, i) => (
            <button key={s} type="button" role="radio" aria-checked={aktif === s} title={judulDari(s) || s} className={aktif === s ? 'aktif' : ''} onClick={() => setDipilih(s)}>
              Bagian {i + 1}
            </button>
          ))}
        </div>
      </div>
      {d ? (
        <PilihSampulGabungan key={d.bagian} slug={data.slug} d={d} teks={{ ...d.teks, ...ketikan }} ubahTeks={(k, v) => setKetikan((x) => ({ ...x, [k]: v }))} sibuk={jalan} onRender={mulai}>
          {hasil}
        </PilihSampulGabungan>
      ) : galat ? (
        <p className="kecil teks-bahaya" role="alert">
          {galat}
        </p>
      ) : (
        <Memuat />
      )}
    </div>
  );
}

const KUNCI_TEKS_SAMPUL = ['penanda', 'latar', 'judul'];
/** Tulisan sampul tanpa spasi tepi; judul kosong kembali ke bawaan (penanda dan latar boleh kosong). */
const rapikanTeksSampul = (teks, bawaan) => ({ penanda: teks.penanda.trim(), latar: teks.latar.trim(), judul: teks.judul.trim() || bawaan.judul });
/** Hanya tulisan yang berbeda dari bawaan, untuk disimpan di proyek.yaml. */
const teksSampulDiubah = (bersih, bawaan) => Object.fromEntries(KUNCI_TEKS_SAMPUL.filter((k) => bersih[k] !== bawaan[k]).map((k) => [k, bersih[k]]));
/** Bagian `proyek` data pratinjau untuk tulisan sampul; tanpa latar = varian episode (label seri). */
const proyekSampul = (proyek, bersih, adaLatar) => ({ ...proyek, judulSampul: bersih.judul, latar: bersih.latar, ...(adaLatar ? { bagianSeri: bersih.penanda } : { labelSampul: bersih.penanda }) });

/** Isian penanda, baris kecil, dan judul sampul; dipakai proyek biasa dan gabungan. */
function TulisanSampul({ teks, bawaan, adaLatar, ubahTeks }) {
  const bersih = rapikanTeksSampul(teks, bawaan);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span className="label">Tulisan di sampul</span>
      {[['penanda', 'Penanda'], ...(adaLatar ? [['latar', 'Baris kecil']] : [])].map(([k, nama]) => (
        <label key={k} className="kecil" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {nama}
          <input type="text" value={teks[k]} maxLength={80} onChange={(e) => ubahTeks(k, e.target.value)} />
        </label>
      ))}
      <label className="kecil" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        Judul
        <textarea value={teks.judul} rows={2} maxLength={160} onChange={(e) => ubahTeks('judul', e.target.value)} style={{ minHeight: 64, fontFamily: 'var(--serif)', fontSize: 20, lineHeight: '26px' }} />
      </label>
      <p className="redup kecil">
        Judul maksimal tiga baris. {adaLatar ? 'Penanda dan baris kecil' : 'Penanda'} boleh dikosongkan agar tidak tampil. Hanya mengubah sampul, bukan tulisan di dalam video.{' '}
        {KUNCI_TEKS_SAMPUL.some((k) => bersih[k] !== bawaan[k]) && (
          <button type="button" onClick={() => KUNCI_TEKS_SAMPUL.forEach((k) => ubahTeks(k, bawaan[k]))} style={{ minHeight: 28, padding: '0 8px' }}>
            Kembalikan tulisan
          </button>
        )}
      </p>
    </div>
  );
}

/** Pratinjau, tulisan, pilihan gambar, dan tombol; `children` = status dan hasil render di bawah tombol. */
function PilihSampulGabungan({ slug, d, teks, ubahTeks, sibuk, onRender, children }) {
  const dv = d.data;
  const kunciPosisi = JSON.stringify(d.posisi);
  const [adegan, setAdegan] = useState(d.adegan);
  const [posisi, setPosisi] = useState(d.posisi);
  useEffect(() => setAdegan(d.adegan), [d.adegan]);
  useEffect(() => setPosisi(d.posisi), [kunciPosisi]); // eslint-disable-line react-hooks/exhaustive-deps
  const bersih = rapikanTeksSampul(teks, d.teksBawaan);
  const berubah = KUNCI_TEKS_SAMPUL.some((k) => bersih[k] !== d.teks[k]) || d.bagian !== d.tersimpan || adegan !== d.adegan || !posisiSama(posisi, d.posisi);
  const url = (rel) => (rel ? `${dv.basis}/${rel.split('/').map(encodeURIComponent).join('/')}` : null);
  const pilihan = [...(dv.aset.sampul.gambar ? ['khusus'] : []), ...dv.adegan.map((a) => a.nomor)];
  const pratinjau = useMemo(() => {
    const x = { ...dv, proyek: proyekSampul(dv.proyek, bersih, d.adaLatar) };
    return adegan === 'khusus' ? x : { ...x, setelan: { ...dv.setelan, SAMPUL_ADEGAN: adegan }, aset: { ...dv.aset, sampul: {} } };
  }, [dv, adegan, bersih.penanda, bersih.latar, bersih.judul]); // eslint-disable-line react-hooks/exhaustive-deps
  const simpan = () => kirim(`/api/proyek/${slug}`, { sampul: { bagian: d.bagian, adegan, ...teksSampulDiubah(bersih, d.teksBawaan), tiktok: posisi } });
  const simpanSaja = async () => {
    try {
      await simpan();
      toast('Pilihan sampul disimpan di proyek.yaml');
    } catch (e) {
      toast(`Gagal: ${e.message}`, { galat: true });
    }
  };
  const render = async () => {
    try {
      if (berubah) await simpan();
    } catch (e) {
      return toast(`Gagal: ${e.message}`, { galat: true });
    }
    await onRender();
  };
  return (
    <div className="pilih-sampul">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
        <LayarSampul data={pratinjau} platform="tiktok" posisi={posisi} onPosisi={setPosisi} />
        <AturPosisi platform="tiktok" posisi={posisi} onPosisi={setPosisi} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        <TulisanSampul teks={teks} bawaan={d.teksBawaan} adaLatar={d.adaLatar} ubahTeks={ubahTeks} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="label" id="label-adegan-sampul">
            Gambar
          </span>
          <KisiAdegan pilihan={pilihan} adegan={adegan} onPilih={setAdegan} srcDari={(n) => url(n === 'khusus' ? dv.aset.sampul.gambar : dv.aset.ilustrasi[n])} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <button type="button" className="utama" disabled={sibuk} onClick={render}>
            {berubah ? 'Simpan dan render sampul' : 'Render sampul'}
          </button>
          <button type="button" disabled={!berubah} onClick={simpanSaja}>
            Simpan pilihan
          </button>
          {berubah && <span className="pil pelita">Belum disimpan</span>}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Pilihan adegan, judul, dan posisi gambar per platform, disimpan di proyek.yaml (`sampul`), dengan pratinjau langsung. */
function PilihSampul({ data, dv, sibuk, onRender }) {
  const s = dv.sampul;
  const kunciPosisi = JSON.stringify(s.posisi || {});
  const posisiTersimpan = useMemo(() => ({ tiktok: jepitPosisi(s.posisi?.tiktok), youtube: jepitPosisi(s.posisi?.youtube) }), [kunciPosisi]);
  const [adegan, setAdegan] = useState(s.adegan);
  const [teks, setTeks] = useState(s.teks);
  const ubahTeks = (k, v) => setTeks((x) => ({ ...x, [k]: v }));
  const bersih = rapikanTeksSampul(teks, s.teksBawaan);
  const [platform, setPlatform] = useState('tiktok');
  const [posisi, setPosisi] = useState(posisiTersimpan);
  useEffect(() => {
    setAdegan(s.adegan);
    setTeks(s.teks);
  }, [s.adegan, s.teks.penanda, s.teks.latar, s.teks.judul]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPosisi(posisiTersimpan), [posisiTersimpan]);
  const ubahPosisi = useMemo(() => (p) => setPosisi((lama) => ({ ...lama, [platform]: p })), [platform]);
  const posisiBerubah = ['tiktok', 'youtube'].some((pl) => !posisiSama(posisi[pl], posisiTersimpan[pl]));
  const berubah = adegan !== s.adegan || KUNCI_TEKS_SAMPUL.some((k) => bersih[k] !== s.teks[k]) || posisiBerubah;
  const adaKhusus = !!data.aset.sampul || s.bawaan.adegan === 'khusus';
  const pratinjau = useMemo(() => {
    const d = { ...dv, proyek: proyekSampul(dv.proyek, bersih, s.adaLatar) };
    if (adegan === 'khusus') return d;
    return { ...d, setelan: { ...dv.setelan, SAMPUL_ADEGAN: adegan }, aset: { ...dv.aset, sampul: {} } };
  }, [dv, adegan, bersih.penanda, bersih.latar, bersih.judul]); // eslint-disable-line react-hooks/exhaustive-deps
  const simpan = async () => {
    const isi = {
      adegan: adegan === s.bawaan.adegan ? null : adegan,
      ...teksSampulDiubah(bersih, s.teksBawaan),
      tiktok: posisiSama(posisi.tiktok, POSISI_BAWAAN) ? null : posisi.tiktok,
      youtube: posisiSama(posisi.youtube, POSISI_BAWAAN) ? null : posisi.youtube,
    };
    const terisi = Object.fromEntries(Object.entries(isi).filter(([, v]) => v != null));
    await kirim(`/api/proyek/${data.slug}`, { sampul: Object.keys(terisi).length ? terisi : null });
  };
  const simpanSaja = async () => {
    try {
      await simpan();
      toast('Pilihan sampul disimpan di proyek.yaml');
    } catch (e) {
      toast(`Gagal: ${e.message}`);
    }
  };
  const renderSampul = async (pl) => {
    try {
      if (berubah) await simpan();
      await onRender(`sampul-${pl}`);
    } catch (e) {
      toast(`Gagal: ${e.message}`);
    }
  };
  const p = posisi[platform];
  const pilihan = [...(adaKhusus ? ['khusus'] : []), ...data.konsep.adegan.map((a) => a.nomor)];
  return (
    <div className="blok">
      <h2 className="label">Sampul</h2>
      <div className="pilih-sampul">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          <div className="sakelar-sampul" role="radiogroup" aria-label="Platform sampul">
            {['tiktok', 'youtube'].map((pl) => (
              <button key={pl} type="button" role="radio" aria-checked={platform === pl} className={platform === pl ? 'aktif' : ''} onClick={() => setPlatform(pl)}>
                {NAMA_PLATFORM[pl]}
              </button>
            ))}
          </div>
          <LayarSampul data={pratinjau} platform={platform} posisi={p} onPosisi={ubahPosisi} />
          <AturPosisi platform={platform} posisi={p} onPosisi={ubahPosisi} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <TulisanSampul teks={teks} bawaan={s.teksBawaan} adaLatar={s.adaLatar} ubahTeks={ubahTeks} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="label" id="label-adegan-sampul">
              Gambar
            </span>
            <KisiAdegan pilihan={pilihan} adegan={adegan} onPilih={setAdegan} srcDari={(n) => (n === 'khusus' ? data.aset.sampul : data.aset.adegan[n]?.ilustrasi)} />
            {s.bawaan.adegan !== 'khusus' && <p className="redup kecil">Bawaan: adegan {s.bawaan.adegan}. Pilih gambar yang memperlihatkan sudut pandang tokoh, bukan wajah dari depan.</p>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button type="button" className="utama" disabled={sibuk} onClick={() => renderSampul('tiktok')}>
              {berubah ? 'Simpan dan render sampul TikTok' : 'Render sampul TikTok'}
            </button>
            <button type="button" className="utama" disabled={sibuk} onClick={() => renderSampul('youtube')}>
              {berubah ? 'Simpan dan render sampul YouTube' : 'Render sampul YouTube'}
            </button>
            <button type="button" disabled={!berubah} onClick={simpanSaja}>
              Simpan pilihan
            </button>
            {berubah && <span className="pil pelita">Belum disimpan</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

const KARTU_RENDER = [
  ['draf', 'Draf', 'Render draf', 'Boleh dijalankan meski aset belum lengkap.'],
  ['video', 'Final', 'Render final', 'Butuh semua berkas wajib.'],
  ['sampul', 'Sampul', 'Render sampul', 'PNG TikTok dan YouTube dari posisi sampul di bawah.'],
];
/** Status Remotion Studio (port 3000). cek(true) memeriksa ulang tiap 2 detik sampai Studio menyala (paling lama 90 detik). */
function useStudio() {
  const [s, setS] = useState(null);
  const tunggu = useRef(null);
  const cek = async (sampaiJalan = false) => {
    clearTimeout(tunggu.current);
    const batas = Date.now() + 90000;
    const sekali = async () => {
      const h = await fetch('/api/studio').then((r) => r.json(), () => null);
      setS(h);
      if (sampaiJalan && !h?.jalan && Date.now() < batas) tunggu.current = setTimeout(sekali, 2000);
    };
    await sekali();
  };
  useEffect(() => {
    cek();
    const fokus = () => cek();
    window.addEventListener('focus', fokus);
    return () => {
      clearTimeout(tunggu.current);
      window.removeEventListener('focus', fokus);
    };
  }, []);
  return [s, cek];
}

function Render({ data, dataVideo }) {
  const t = useRender(data.slug);
  const r = data.aset.render;
  const jalan = t && ['jalan', 'tunggu'].includes(t.status);
  const kl = data.aset.kelengkapan;
  const kurang = kl.ilustrasi.total - kl.ilustrasi.ada + kl.narasi.total - kl.narasi.ada;
  const terakhir = {
    draf: r.find((x) => x.jenis === 'video' && x.draf),
    video: r.find((x) => x.jenis === 'video' && !x.draf && !x.mentah),
    sampul: r.find((x) => x.jenis === 'gambar' && /sampul/i.test(x.nama)),
  };
  const mulai = async (jenis) => {
    try {
      await kirim(`/api/proyek/${data.slug}/render`, { jenis }, 'POST');
      toast(`${KARTU_RENDER.find((k) => k[0] === jenis)?.[2] || 'Render'} dimulai`);
    } catch (e) {
      toast(`Gagal: ${e.message}`, { galat: true });
    }
  };
  const [studioJalan, cekStudio] = useStudio();
  const studio = async () => {
    try {
      const h = await kirim(`/api/proyek/${data.slug}/studio`, {}, 'POST');
      toast(h.pesan);
      cekStudio(true);
    } catch (e) {
      toast(`Gagal membuka Studio: ${e.message}`, { galat: true });
    }
  };
  const studioIni = studioJalan?.jalan && (!studioJalan.slug || studioJalan.slug === data.slug);
  const tontonan = terakhir.video || terakhir.draf;
  return (
    <>
      <div className="baris-judul-proyek">
        <p className="kecil redup">Hasil disimpan di aset/proyek/{data.slug}/render/. Hanya satu render berjalan sekaligus; render lain menunggu.</p>
        <div className="baris-tombol">
          <button type="button" onClick={studio} title="Menyalakan Studio baru untuk proyek ini; Studio lain di port 3000 dihentikan">
            {studioIni ? 'Buka ulang Remotion Studio' : 'Buka Remotion Studio'}
          </button>
          {studioIni ? (
            <a className="tombol utama" href={studioJalan.url} target="_blank" rel="noreferrer">
              Ke Remotion Studio
            </a>
          ) : (
            <button type="button" disabled title={studioJalan?.jalan ? `Studio sedang memuat proyek lain (${studioJalan.slug}). Klik Buka Remotion Studio.` : 'Studio belum berjalan. Klik Buka Remotion Studio dulu.'}>
              Ke Remotion Studio
            </button>
          )}
        </div>
      </div>
      <div className="kisi-render">
        {KARTU_RENDER.map(([jenis, nama, tombol, ket]) => {
          const x = terakhir[jenis];
          const tugasIni = t && (t.jenis === jenis || (jenis === 'sampul' && t.jenis.startsWith('sampul'))) ? t : null;
          const tolak = jenis === 'video' && kurang > 0;
          return (
            <section key={jenis} className="blok kartu-render" aria-label={nama}>
              <h2 className="label">{nama}</h2>
              <p className="kecil">{x ? <>{tanggal(x.tanggal)}<Pisah />{ukuran(x.ukuran)}</> : 'Belum ada'}</p>
              {x && <p className="kecil redup nama-berkas">{x.nama}</p>}
              {tugasIni && <ProgresRender t={tugasIni} />}
              {tolak ? (
                <p className="kecil teks-bahaya">
                  Render final butuh semua berkas wajib. Kurang {kurang} berkas. <a href={`/proyek/${data.slug}/aset`}>Buka aset</a>
                </p>
              ) : (
                <p className="kecil redup">{ket}</p>
              )}
              <div>
                <button type="button" className={jenis === 'video' ? 'utama' : ''} disabled={jalan || tolak} onClick={() => mulai(jenis)}>
                  {tombol}
                </button>
              </div>
            </section>
          );
        })}
      </div>
      {tontonan && (
        <div className="blok">
          <h2 className="label">Hasil {tontonan === terakhir.video ? 'final' : 'draf'} terakhir</h2>
          <video className="video-hasil" src={tontonan.url} controls preload="metadata" />
        </div>
      )}
      {dataVideo && data.konsep && <PilihSampul data={data} dv={dataVideo} sibuk={jalan} onRender={mulai} />}
      {!r.length ? (
        <p className="kosong">Belum ada hasil render.</p>
      ) : (
        <div className="kisi" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {r.map((x) => (
            <div key={x.url} className="kartu-kat" style={{ cursor: 'default' }}>
              <div className="gbr" style={{ aspectRatio: '9 / 16', background: 'var(--color-bg)' }}>
                {x.jenis === 'video' ? <video src={x.url} controls preload="metadata" style={{ width: '100%', height: '100%' }} /> : <img src={x.url} alt={x.nama} />}
              </div>
              <div className="badan">
                <span className="kecil" style={{ wordBreak: 'break-all' }}>
                  <b>{x.nama}</b>
                </span>
                <span className="redup kecil">
                  {tanggal(x.tanggal)}<Pisah />{ukuran(x.ukuran)}
                  {x.mentah ? <><Pisah />mentah</> : ''}
                </span>
                <a className="kecil" href={x.url} download>
                  Unduh
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
