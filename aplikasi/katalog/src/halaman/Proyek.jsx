// Daftar Proyek (PRD §6): tampilan Tabel, Papan, Kisi dengan saringan yang sama dan tersimpan di alamat.
import React, { useEffect, useMemo, useState } from 'react';
import { useData } from '../data.jsx';
import { useKanal, cocokKanal, DaftarTaksonomi, cariNilaiTaksonomi } from '../kanal.jsx';
import { Tautan, pergi, useLokasi, ubahKueri } from '../rute.jsx';
import { TAHAP, BATAS_SLOT, idTahap, tahapDariId, diSlot, waktuRelatif, tanggalLengkap, ribuan, usePindahTahap, MenuPindahTahap, KotakGalat, Kosong, Kerangka, Pisah } from '../ui.jsx';
import { urutAntrean } from './Beranda.jsx';

const SIMPAN = 'katalog-proyek';
const TAMPILAN = [
  ['tabel', 'Tabel'],
  ['papan', 'Papan'],
  ['kisi', 'Kisi'],
];
const FORMAT = [
  ['video', 'Video'],
  ['carousel', 'Carousel'],
  ['gabungan', 'Gabungan'],
];
const KUNCI = ['tampilan', 'tahap', 'tax', 'format', 'seri', 'masalah', 'cari', 'urut', 'arah'];
export const jenisFormat = (p) => (p.format === 'Gabungan' ? 'gabungan' : p.format === 'Carousel' || p.slide ? 'carousel' : 'video');
const daftarKueri = (v) => (v ? v.split(',').filter(Boolean) : []);

/** Saring proyek sesuai kueri (dipakai juga untuk uji). */
export function saringProyek(proyek, q, { aktif = 'semua', cari: cariKanal = () => null } = {}) {
  const tahap = daftarKueri(q.tahap).map(tahapDariId).filter(Boolean);
  const tax = daftarKueri(q.tax);
  const format = daftarKueri(q.format);
  const kata = (q.cari || '').trim().toLowerCase();
  return proyek.filter(
    (p) =>
      cocokKanal(p, aktif) &&
      (!tahap.length || tahap.includes(p.tahap)) &&
      (!tax.length || p.taksonomi.some((l) => tax.includes(cariNilaiTaksonomi(cariKanal(p.kanal), l)?.id || l.toLowerCase()))) &&
      (!format.length || format.includes(jenisFormat(p))) &&
      (!q.seri || (q.seri === 'dalam' ? !!p.seri : !p.seri)) &&
      (!q.masalah || p.masalah > 0) &&
      (!kata || [p.judul, p.slug, p.latar].some((s) => (s || '').toLowerCase().includes(kata))),
  );
}

const KOLOM = {
  judul: (a, b) => a.judul.localeCompare(b.judul, 'id'),
  kanal: (a, b) => a.kanal.localeCompare(b.kanal),
  tax: (a, b) => (a.taksonomi[0] || '').localeCompare(b.taksonomi[0] || ''),
  format: (a, b) => (a.format || '').localeCompare(b.format || ''),
  tahap: (a, b) => TAHAP.indexOf(a.tahap) - TAHAP.indexOf(b.tahap),
  seri: (a, b) => (a.seri || '~').localeCompare(b.seri || '~') || (a.part ?? 0) - (b.part ?? 0),
  prioritas: urutAntrean,
  diubah: (a, b) => (a.diubah || '').localeCompare(b.diubah || ''),
  views: (a, b) => (a.views ?? -1) - (b.views ?? -1),
};

/** Kueri efektif: parameter alamat menang; tanpa parameter memakai pilihan tersimpan (FR-PRY-005). */
function useKueriProyek() {
  const { kueri } = useLokasi();
  const ada = KUNCI.some((k) => kueri.has(k));
  useEffect(() => {
    if (ada) return;
    try {
      const s = JSON.parse(localStorage.getItem(SIMPAN) || 'null');
      if (s && Object.keys(s).length) ubahKueri(s);
    } catch {}
  }, [ada]);
  const q = Object.fromEntries(KUNCI.map((k) => [k, kueri.get(k) || '']));
  useEffect(() => {
    if (!ada) return;
    localStorage.setItem(SIMPAN, JSON.stringify(Object.fromEntries(Object.entries(q).filter(([, v]) => v))));
  });
  return q;
}

export default function Proyek() {
  const { data: proyek, galat, muatUlang } = useData('/api/proyek', { jenis: ['proyek', 'aset', 'kanal'] });
  const { data: seri } = useData('/api/seri', { jenis: ['seri'] });
  const { aktif, cari, daftar: semuaKanal } = useKanal();
  const q = useKueriProyek();
  const [ketik, setKetik] = useState(q.cari);
  useEffect(() => setKetik(q.cari), [q.cari]);
  useEffect(() => {
    if (ketik === q.cari) return;
    const t = setTimeout(() => ubahKueri({ cari: ketik || null }), 150);
    return () => clearTimeout(t);
  }, [ketik]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pindah, dialog] = usePindahTahap();
  const tampilan = TAMPILAN.some(([id]) => id === q.tampilan) ? q.tampilan : 'tabel';

  const milik = useMemo(() => (proyek || []).filter((p) => cocokKanal(p, aktif)), [proyek, aktif]);
  const hasil = useMemo(() => saringProyek(proyek || [], q, { aktif, cari }), [proyek, q.tahap, q.tax, q.format, q.seri, q.masalah, q.cari, aktif]); // eslint-disable-line react-hooks/exhaustive-deps
  const adaSaringan = ['tahap', 'tax', 'format', 'seri', 'masalah', 'cari'].some((k) => q[k]);
  const hapusSaringan = () => {
    setKetik('');
    ubahKueri({ tahap: null, tax: null, format: null, seri: null, masalah: null, cari: null });
  };
  const kanalTampil = aktif === 'semua' ? semuaKanal : semuaKanal.filter((k) => k.id === aktif);
  const satuTaksonomi = new Set(kanalTampil.map((k) => k.taksonomi?.kunci)).size === 1 && kanalTampil.every((k) => k.taksonomi);
  const taksonomi = satuTaksonomi ? kanalTampil[0].taksonomi : null;
  const namaSeri = (s) => seri?.find((x) => x.slug === s)?.nama || s;

  if (!proyek) return galat ? <KotakGalat pesan={`Gagal memuat proyek: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={6} />;

  return (
    <>
      {galat && <KotakGalat pesan={`Data mungkin usang: ${galat}`} onCoba={muatUlang} />}
      {dialog}
      <div className="judul-halaman">
        <h1>
          Proyek <span className="redup jumlah-judul">{milik.length}</span>
        </h1>
        <div role="radiogroup" aria-label="Tampilan" className="pengalih">
          {TAMPILAN.map(([id, nama]) => (
            <button key={id} type="button" role="radio" aria-checked={tampilan === id} className={tampilan === id ? 'aktif' : ''} onClick={() => ubahKueri({ tampilan: id === 'tabel' ? null : id })}>
              {nama}
            </button>
          ))}
        </div>
        <Tautan href="/proyek/baru" className="tombol utama">
          Ide baru
        </Tautan>
      </div>

      <div className="bilah-saringan" role="search">
        <PilihBanyak label="Tahap" pilihan={TAHAP.map((t) => [idTahap(t), t])} nilai={daftarKueri(q.tahap)} onUbah={(v) => ubahKueri({ tahap: v.join(',') || null })} />
        {taksonomi && <PilihBanyak label={taksonomi.nama} pilihan={taksonomi.nilai.map((v) => [v.id, v.label])} nilai={daftarKueri(q.tax)} onUbah={(v) => ubahKueri({ tax: v.join(',') || null })} />}
        <PilihBanyak label="Format" pilihan={FORMAT} nilai={daftarKueri(q.format)} onUbah={(v) => ubahKueri({ format: v.join(',') || null })} />
        <label className="saringan">
          <span>Seri</span>
          <select value={q.seri} onChange={(e) => ubahKueri({ seri: e.target.value || null })}>
            <option value="">Semua</option>
            <option value="dalam">Dalam seri</option>
            <option value="bukan">Bukan seri</option>
          </select>
        </label>
        <label className="saringan centang">
          <input type="checkbox" checked={!!q.masalah} onChange={(e) => ubahKueri({ masalah: e.target.checked ? '1' : null })} />
          <span>Masalah kontrak</span>
        </label>
        <label className="saringan cari-proyek">
          <span className="sr-only">Cari proyek</span>
          <input type="search" placeholder="Cari judul, slug, latar" value={ketik} onChange={(e) => setKetik(e.target.value)} />
        </label>
        {adaSaringan && (
          <button type="button" className="kecil" onClick={hapusSaringan}>
            Hapus saringan
          </button>
        )}
        <span className="kecil redup jumlah-hasil" aria-live="polite">
          {hasil.length} dari {milik.length} proyek
        </span>
      </div>

      {!hasil.length ? (
        milik.length ? (
          <Kosong judul="Tidak ada proyek yang cocok">
            <button type="button" onClick={hapusSaringan}>
              Hapus saringan
            </button>
          </Kosong>
        ) : (
          <Kosong judul="Belum ada proyek di kanal ini" keterangan="Proyek baru muncul di sini setelah skill menulis proyek.yaml." />
        )
      ) : tampilan === 'tabel' ? (
        <Tabel hasil={hasil} q={q} aktif={aktif} cari={cari} taksonomi={taksonomi} namaSeri={namaSeri} pindah={pindah} />
      ) : tampilan === 'papan' ? (
        <Papan hasil={hasil} semua={proyek} cari={cari} pindah={pindah} />
      ) : (
        <Kisi hasil={hasil} cari={cari} />
      )}
    </>
  );
}

/** Select banyak pilihan sederhana: tombol yang membuka daftar centang. */
function PilihBanyak({ label, pilihan, nilai, onUbah }) {
  const ringkas = nilai.length ? (nilai.length === 1 ? pilihan.find(([id]) => id === nilai[0])?.[1] : `${nilai.length} dipilih`) : 'Semua';
  return (
    <details className="saringan pilih-banyak">
      <summary>
        <span>{label}</span> <b>{ringkas}</b>
      </summary>
      <fieldset>
        <legend className="sr-only">{label}</legend>
        {pilihan.map(([id, nama]) => (
          <label key={id}>
            <input type="checkbox" checked={nilai.includes(id)} onChange={(e) => onUbah(e.target.checked ? [...nilai, id] : nilai.filter((x) => x !== id))} />
            {nama}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

function LencanaKanal({ id, cari }) {
  return <span className="lencana-kanal">{cari(id)?.nama || id}</span>;
}

function Tabel({ hasil, q, aktif, cari, taksonomi, namaSeri, pindah }) {
  const urut = KOLOM[q.urut] ? q.urut : 'diubah';
  const arah = q.arah === 'naik' ? 1 : q.arah === 'turun' ? -1 : KOLOM[q.urut] ? 1 : -1;
  const baris = useMemo(() => [...hasil].sort((a, b) => arah * KOLOM[urut](a, b)), [hasil, urut, arah]);
  const kepala = [
    ['judul', 'Judul'],
    ...(aktif === 'semua' ? [['kanal', 'Kanal']] : []),
    ['tax', taksonomi?.nama || 'Label'],
    ['format', 'Format'],
    ['tahap', 'Tahap'],
    ['seri', 'Seri'],
    ['prioritas', 'Prioritas'],
    ['diubah', 'Diubah'],
    ['views', 'Views'],
  ];
  const klikKepala = (k) => ubahKueri({ urut: k, arah: urut === k && arah === 1 ? 'turun' : 'naik' });
  return (
    <div className="wadah-tabel">
      <table className="tabel tabel-proyek">
        <thead>
          <tr>
            {kepala.map(([k, nama]) => (
              <th key={k} aria-sort={urut === k ? (arah === 1 ? 'ascending' : 'descending') : undefined}>
                <button type="button" className="kepala-urut" onClick={() => klikKepala(k)}>
                  {nama}
                  {urut === k ? (arah === 1 ? ' ↑' : ' ↓') : ''}
                </button>
              </th>
            ))}
            <th>
              <span className="sr-only">Aksi</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {baris.map((p) => {
            const k = cari(p.kanal);
            return (
              <tr key={p.slug} tabIndex={0} className="baris-klik" onClick={() => pergi(`/proyek/${p.slug}`)} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && pergi(`/proyek/${p.slug}`)}>
                <td>
                  <Tautan href={`/proyek/${p.slug}`} onClick={(e) => e.stopPropagation()} className="judul-baris">
                    {p.judul}
                  </Tautan>
                  {p.masalah > 0 && (
                    <>
                      {' '}
                      <Tautan href={`/proyek/${p.slug}#kontrak`} className="lencana-bahaya" onClick={(e) => e.stopPropagation()}>
                        {p.masalah} masalah
                      </Tautan>
                    </>
                  )}
                </td>
                {aktif === 'semua' && (
                  <td>
                    <LencanaKanal id={p.kanal} cari={cari} />
                  </td>
                )}
                <td>
                  <DaftarTaksonomi kanal={k} nilai={p.taksonomi} />
                </td>
                <td className={`kecil${p.format ? '' : ' sel-kosong'}`}>{p.format}</td>
                <td>
                  <span className="pil-tahap">{p.tahap}</span>
                </td>
                <td className={`kecil${p.seri ? '' : ' sel-kosong'}`}>
                  {p.seri ? (
                    <Tautan href={`/seri/${p.seri}`} onClick={(e) => e.stopPropagation()}>
                      {namaSeri(p.seri)}
                      {p.part != null ? <><Pisah />{k?.sebutanBagian || 'Part'} {p.part}</> : ''}
                    </Tautan>
                  ) : null}
                </td>
                <td className={`kecil angka-sel${p.prioritas == null ? ' sel-kosong' : ''}`} data-label="Prioritas">
                  {p.prioritas}
                </td>
                <td className="kecil sel-diubah" title={tanggalLengkap(p.diubah)}>
                  {waktuRelatif(p.diubah)}
                </td>
                <td className={`kecil angka-sel${p.views == null ? ' sel-kosong' : ''}`} data-label="Views">
                  {p.views != null && ribuan(p.views)}
                </td>
                <td className="sel-aksi" onClick={(e) => e.stopPropagation()}>
                  <MenuPindahTahap proyek={p} onPilih={(t) => pindah(p, t)} ikon />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Gerbang yang pasti menolak, dihitung di klien untuk menandai kolom saat seret. */
function ditolak(p, ke, semua) {
  const i = TAHAP.indexOf(p.tahap);
  const j = TAHAP.indexOf(ke);
  if (j <= i || p.format === 'Gabungan') return false;
  if (['Aset', 'Rakit & render'].includes(ke) && !diSlot(p) && semua.filter((x) => x.slug !== p.slug && diSlot(x)).length >= BATAS_SLOT) return true;
  return i < TAHAP.indexOf('Aset') && j >= TAHAP.indexOf('Aset') && p.masalah > 0;
}

function Papan({ hasil, semua, cari, pindah }) {
  const [buka, setBuka] = useState({ Tayang: false, Evaluasi: false });
  const [seret, setSeret] = useState(null);
  const [atas, setAtas] = useState(null);
  const [lokal, setLokal] = useState({}); // tahap sementara saat menunggu server
  const slot = semua.filter(diSlot).length;
  const tahapDari = (p) => lokal[p.slug] || p.tahap;
  const lepas = (ke) => {
    const p = seret;
    setSeret(null);
    setAtas(null);
    if (!p || tahapDari(p) === ke) return;
    setLokal((l) => ({ ...l, [p.slug]: ke }));
    const kembali = () =>
      setLokal((l) => {
        const { [p.slug]: _, ...sisa } = l;
        return sisa;
      });
    pindah(p, ke, { sesudah: kembali, gagal: kembali });
  };
  return (
    <div className="papan">
      {TAHAP.map((t) => {
        const isi = hasil.filter((p) => tahapDari(p) === t).sort(urutAntrean);
        const ciut = t in buka && !buka[t];
        const tolak = seret && ditolak(seret, t, semua);
        return (
          <section
            key={t}
            aria-label={t}
            className={`kolom${tolak ? ' ditolak' : ''}${atas === t && !tolak ? ' seret' : ''}${ciut ? ' ciut' : ''}`}
            onDragOver={(e) => {
              if (!seret || tolak) return;
              e.preventDefault();
              setAtas(t);
            }}
            onDragLeave={() => setAtas((a) => (a === t ? null : a))}
            onDrop={(e) => {
              e.preventDefault();
              lepas(t);
            }}
          >
            <h2>
              <span>{t}</span> <span className="redup">{isi.length}</span>
            </h2>
            {['Aset', 'Rakit & render'].includes(t) && <p className={`kecil ${slot > BATAS_SLOT ? 'teks-bahaya' : 'redup'}`}>Slot {slot}/{BATAS_SLOT}</p>}
            {ciut ? (
              <button type="button" className="kecil" onClick={() => setBuka((b) => ({ ...b, [t]: true }))}>
                Tampilkan
              </button>
            ) : (
              <>
                {t in buka && (
                  <button type="button" className="kecil" onClick={() => setBuka((b) => ({ ...b, [t]: false }))}>
                    Ciutkan
                  </button>
                )}
                {isi.map((p) => (
                  <article key={p.slug} className="kartu-papan" draggable onDragStart={() => setSeret(p)} onDragEnd={() => (setSeret(null), setAtas(null))}>
                    <Tautan href={`/proyek/${p.slug}`} className="jdl">
                      {p.judul}
                    </Tautan>
                    <span className="baris-label">
                      <LencanaKanal id={p.kanal} cari={cari} />
                      <DaftarTaksonomi kanal={cari(p.kanal)} nilai={p.taksonomi} />
                    </span>
                    {p.masalah > 0 && (
                      <Tautan href={`/proyek/${p.slug}#kontrak`} className="lencana-bahaya">
                        {p.masalah} masalah kontrak
                      </Tautan>
                    )}
                    <div>
                      <MenuPindahTahap proyek={{ ...p, tahap: tahapDari(p) }} onPilih={(ke) => pindah(p, ke)} />
                    </div>
                  </article>
                ))}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Kisi: proyek bergambar di atas; yang tanpa gambar di laptop ini tampil sebagai kartu pendek, bukan kotak 9:16 kosong. */
function Kisi({ hasil, cari }) {
  const urut = [...hasil].sort(KOLOM.diubah).reverse();
  const bergambar = urut.filter((p) => p.gambar);
  const tanpa = urut.filter((p) => !p.gambar);
  return (
    <>
      {bergambar.length > 0 && <KartuKisi daftar={bergambar} cari={cari} bergambar />}
      {tanpa.length > 0 && (
        <section className="seksi" aria-labelledby="j-tanpa-gambar">
          <h2 id="j-tanpa-gambar" className="judul-seksi">
            Tanpa gambar di komputer ini <span className="redup">({tanpa.length})</span>
          </h2>
          <KartuKisi daftar={tanpa} cari={cari} />
        </section>
      )}
    </>
  );
}

function KartuKisi({ daftar, cari, bergambar = false }) {
  return (
    <div className={`kisi-kartu${bergambar ? ' bergambar' : ''}`}>
      {daftar.map((p) => (
        <Tautan key={p.slug} href={`/proyek/${p.slug}`} className="kartu-sampul">
          {p.gambar && (
            <div className="sampul-9-16">
              <img src={p.gambar} alt="" loading="lazy" />
            </div>
          )}
          <div className="badan">
            <span className="jdl">{p.judul}</span>
            <span className="baris-label">
              <LencanaKanal id={p.kanal} cari={cari} />
              <span className="pil-tahap">{p.tahap}</span>
              <DaftarTaksonomi kanal={cari(p.kanal)} nilai={p.taksonomi} />
            </span>
          </div>
        </Tautan>
      ))}
    </div>
  );
}
