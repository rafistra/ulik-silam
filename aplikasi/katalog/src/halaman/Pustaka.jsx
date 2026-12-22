// Pustaka (PRD §11): kartu aset pakai ulang per jenis, saringan status dan cari, panel detail, status kartu.
// Sumber: pustaka/<jenis>/<id>/aset.json (+ prompt.txt, deskripsi.txt); berkas di $ASET_DIR/pustaka/.
import React, { useEffect, useMemo, useState } from 'react';
import { useData, kirim, toastTulis, toastGalat } from '../data.jsx';
import { useKanal, cocokKanal } from '../kanal.jsx';
import { Tautan, useLokasi, ubahKueri } from '../rute.jsx';
import { TombolSalin, TombolTutup, Pengalih, DialogKonfirmasi, KotakGalat, Kosong, Kerangka, Pisah, selaPisah } from '../ui.jsx';

const JENIS = [
  ['tokoh', 'Tokoh'],
  ['busana', 'Busana'],
  ['latar', 'Latar'],
  ['musik', 'Musik'],
  ['sfx', 'SFX'],
  ['arsip', 'Arsip'],
];
const IKON = { musik: '♪', sfx: '∿', arsip: '▤', latar: '⛰', busana: '◇', tokoh: '☺' };
const STATUS = [
  ['', 'Semua'],
  ['disetujui', 'Disetujui'],
  ['draf', 'Draf'],
];
const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
const gambar = (a) => a.berkas.find((b) => b.ada && /\.(png|jpe?g|webp)$/i.test(b.nama));
const audio = (a) => a.berkas.find((b) => b.ada && /\.(mp3|wav|ogg|m4a)$/i.test(b.nama));

export default function Pustaka() {
  const { kueri } = useLokasi();
  const { data, galat, muatUlang } = useData('/api/pustaka', { jenis: ['pustaka'] });
  const { data: proyek } = useData('/api/proyek', { jenis: ['proyek'] });
  const { data: info } = useData('/api/info');
  const { aktif, cari: cariKanal } = useKanal();
  const jenisQ = kueri.get('jenis');
  const jenis = JENIS.some(([j]) => j === jenisQ) ? jenisQ : 'tokoh';
  const status = kueri.get('status') || '';
  const kartuId = kueri.get('kartu');
  const [cari, setCari] = useState(kueri.get('cari') || '');
  useEffect(() => {
    const t = setTimeout(() => ubahKueri({ cari }), 150);
    return () => clearTimeout(t);
  }, [cari]);

  const peta = useMemo(() => Object.fromEntries((proyek || []).map((p) => [p.slug, p])), [proyek]);
  const kanalKartu = (a) => [...new Set((a.dipakai_di || []).map((s) => peta[s]?.kanal).filter(Boolean))];
  const sesuaiKanal = (a) => aktif === 'semua' || !(a.dipakai_di || []).length || kanalKartu(a).includes(aktif);
  const dalamKanal = useMemo(() => (data || []).filter(sesuaiKanal), [data, aktif, peta]); // eslint-disable-line react-hooks/exhaustive-deps
  const hasil = useMemo(() => {
    const q = norm(kueri.get('cari'));
    return dalamKanal.filter((a) => a.jenis === jenis && (!status || a.status === status) && (!q || norm([a.id, a.judul, a.era, a.wilayah, a.deskripsi, ...(a.kata_kunci || [])].join(' ')).includes(q)));
  }, [dalamKanal, jenis, status, kueri]);

  if (!data) return galat ? <KotakGalat pesan={`Gagal memuat pustaka: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={4} />;
  const terpilih = kartuId ? data.find((a) => a.jenis === jenis && a.id === kartuId) : null;
  const namaJenis = JENIS.find(([j]) => j === jenis)[1];

  // Kartu bergambar dikelompokkan lebih dulu supaya kartu pendek tidak meregang setinggi gambar di barisnya.
  const bergambar = hasil.filter(gambar);
  const tanpaGambar = hasil.filter((a) => !gambar(a));
  const kartu = (a) => {
    const g = gambar(a);
    // Lencana kanal hanya berguna saat semua kanal tampil; di satu kanal isinya selalu sama.
    const kanal = aktif === 'semua' ? kanalKartu(a) : [];
    return (
      <button key={a.id} type="button" className={`kartu-pustaka${g ? '' : ' tanpa-gambar'}${terpilih?.id === a.id ? ' aktif' : ''}`} aria-pressed={terpilih?.id === a.id} onClick={() => ubahKueri({ kartu: terpilih?.id === a.id ? null : a.id }, { ganti: false })}>
        {g ? (
          <span className="sampul-pustaka">
            <img src={g.url} alt="" loading="lazy" />
          </span>
        ) : (
          <span className="ikon-pustaka" aria-hidden="true">
            {IKON[a.jenis] || '•'}
          </span>
        )}
        <span className="badan-pustaka">
          <b className="nama-pustaka">{a.judul || a.id}</b>
          <span className="meta-pustaka">
            <span className={`pil-status ${a.status}`}>{a.status}</span>
            <span className="redup">{(a.dipakai_di || []).length} proyek</span>
          </span>
          {kanal.length > 0 && (
            <span className="baris-label">
              {kanal.map((k) => (
                <span key={k} className="lencana-kanal">
                  {cariKanal(k)?.nama || k}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>
    );
  };
  return (
    <div className={terpilih ? 'pustaka dengan-panel' : 'pustaka'}>
      <div className="kolom-pustaka">
        <div className="judul-halaman">
          <h1>Pustaka</h1>
        </div>
        <nav className="nav-bagian" aria-label="Jenis pustaka">
          {JENIS.filter(([j]) => j !== 'arsip' || data.some((a) => a.jenis === 'arsip')).map(([j, nama]) => {
            const isi = dalamKanal.filter((a) => a.jenis === j);
            const draf = isi.filter((a) => a.status === 'draf').length;
            return (
              <Tautan key={j} href={`/pustaka?jenis=${j}`} aria-current={jenis === j ? 'page' : undefined}>
                {nama} <span className="redup">{isi.length}</span>
                {draf > 0 && (
                  <span className="lencana" title={`${draf} draf`} aria-label={`${draf} draf`}>
                    {draf}
                  </span>
                )}
              </Tautan>
            );
          })}
        </nav>
        <div className="bilah-saringan">
          <Pengalih label="Status" pilihan={STATUS} nilai={status} onPilih={(id) => ubahKueri({ status: id, kartu: null })} />
          <label className="sr-only" htmlFor="cari-pustaka">
            Cari pustaka
          </label>
          <input id="cari-pustaka" type="search" placeholder="Cari nama, id, kata kunci…" value={cari} onChange={(e) => setCari(e.target.value)} />
          <span className="kecil redup jumlah-saringan">{hasil.length} kartu</span>
        </div>
        {!hasil.length ? (
          <Kosong judul={kueri.get('cari') || status ? 'Tidak ada kartu yang cocok' : `Belum ada kartu ${namaJenis.toLowerCase()}`} />
        ) : (
          <>
            {bergambar.length > 0 && <div className="kisi-kartu kisi-pustaka-baru bergambar">{bergambar.map(kartu)}</div>}
            {bergambar.length > 0 && tanpaGambar.length > 0 && (
              <h2 className="judul-seksi">
                Tanpa gambar di komputer ini <span className="redup">({tanpaGambar.length})</span>
              </h2>
            )}
            {tanpaGambar.length > 0 && <div className="kisi-kartu kisi-pustaka-baru">{tanpaGambar.map(kartu)}</div>}
          </>
        )}
      </div>
      {terpilih && <PanelKartu a={terpilih} peta={peta} asetDir={info?.asetDir} onTutup={() => ubahKueri({ kartu: null }, { ganti: false })} muatUlang={muatUlang} />}
    </div>
  );
}

function PanelKartu({ a, peta, asetDir, onTutup, muatUlang }) {
  const [status, setStatus] = useState(a.status);
  const [tanya, setTanya] = useState(false);
  const [gagal, setGagal] = useState(null);
  useEffect(() => setStatus(a.status), [a.status, a.id]);
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && !tanya && onTutup();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [onTutup, tanya]);
  const ubah = async (ke) => {
    const lama = status;
    setStatus(ke);
    setGagal(null);
    try {
      const r = await kirim(`/api/pustaka/${a.jenis}/${a.id}`, { status: ke });
      toastTulis(ke === 'disetujui' ? `${a.judul || a.id} disetujui` : `${a.judul || a.id} dikembalikan ke draf`, r);
      muatUlang();
    } catch (e) {
      setStatus(lama);
      setGagal(e.message);
      toastGalat(e);
    }
  };
  const g = gambar(a);
  const au = audio(a);
  const hilang = a.berkas.filter((b) => !b.ada);
  const pathAset = (b) => `${asetDir || '$ASET_DIR'}/pustaka/${a.jenis}/${a.id}/${b.nama}`;
  return (
    <aside className="panel-pustaka" aria-label={`Detail ${a.judul || a.id}`}>
      <div className="baris-judul-proyek">
        <h2 className="h3">{a.judul || a.id}</h2>
        <TombolTutup label="Tutup detail kartu" onClick={onTutup} />
      </div>
      {gagal && <KotakGalat pesan={`Status tidak tersimpan: ${gagal}`} />}
      {g && <img className="gbr-pustaka" src={g.url} alt={a.judul || a.id} />}
      {au && <audio controls preload="none" src={au.url} style={{ width: '100%' }} />}
      {hilang.map((b) => (
        <div key={b.nama} className="kotak-peringatan">
          <p className="kecil">Berkas belum ada di {pathAset(b)}</p>
          <TombolSalin teks={pathAset(b)} label="Salin path" />
        </div>
      ))}
      <p className="kecil redup">
        <code>{a.id}</code><Pisah /><span className={`pil-status ${status}`}>{status}</span>
        {[a.era, a.wilayah].filter(Boolean).flatMap((x, i) => [<Pisah key={i} />, x])}
      </p>
      <div className="baris-chip">
        {status === 'draf' && (
          <button type="button" className="utama" onClick={() => ubah('disetujui')}>
            Setujui
          </button>
        )}
        {status === 'disetujui' && (
          <button type="button" onClick={() => setTanya(true)}>
            Kembalikan ke draf
          </button>
        )}
      </div>
      {a.deskripsi && <p className="kecil">{a.deskripsi}</p>}
      {a.prompt && (
        <section className="form-tegak">
          <h3 className="label">Prompt</h3>
          <pre className="prompt">{a.prompt}</pre>
          <div>
            <TombolSalin teks={a.prompt} label="Salin prompt" />
          </div>
        </section>
      )}
      {a.akurasi?.length > 0 && (
        <section>
          <h3 className="label">Riset</h3>
          <ul className="daftar-ringkas kecil">
            {a.akurasi.map((x, i) => (
              <li key={i}>
                <span>
                  <b>{x.unsur}</b>: {x.pilihan} {x.status && <span className="redup">({x.status})</span>}
                  {x.sumber && <span className="redup"><Pisah />{x.sumber}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(a.lisensi || a.alat) && <p className="kecil redup">{[a.alat, a.lisensi].filter(Boolean).flatMap(selaPisah)}</p>}
      {a.catatan && <p className="kecil redup">{a.catatan}</p>}
      <section>
        <h3 className="label">Dipakai di</h3>
        {(a.dipakai_di || []).length ? (
          <ul className="daftar-ringkas kecil">
            {a.dipakai_di.map((s) => (
              <li key={s}>
                <Tautan href={`/proyek/${s}`}>{peta[s]?.judul || s}</Tautan>
              </li>
            ))}
          </ul>
        ) : (
          <p className="kecil redup">Belum dipakai proyek mana pun</p>
        )}
      </section>
      <DialogKonfirmasi
        buka={tanya}
        judul={`Kembalikan ${a.judul || a.id} ke draf?`}
        isi={<p>Kartu draf tidak dipakai untuk proyek baru sampai disetujui lagi.</p>}
        aksi="Kembalikan ke draf"
        onTutup={() => setTanya(false)}
        onAksi={() => {
          setTanya(false);
          ubah('draf');
        }}
      />
    </aside>
  );
}
