// Beranda (PRD §5): slot kerja, antrean produksi, ringkasan tahap, belum ada metrik, terlaris, seri berjalan.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useData, kirim, toastTulis, toastGalat } from '../data.jsx';
import { useKanal, cocokKanal, DaftarTaksonomi } from '../kanal.jsx';
import { Tautan, pergi } from '../rute.jsx';
import { TAHAP, BATAS_SLOT, idTahap, diSlot, waktuRelatif, tanggalLengkap, hariSejak, ribuan, usePindahTahap, KotakGalat, Kosong, Kerangka, Pegangan, Pisah } from '../ui.jsx';

const JEDA_METRIK = 7;
const JEDA_SERI = 14;

/** Urutan antrean: prioritas naik, tanpa prioritas di bawah menurut judul. */
export const urutAntrean = (a, b) => (a.prioritas ?? Infinity) - (b.prioritas ?? Infinity) || a.judul.localeCompare(b.judul, 'id');

/** Naskah siap produksi, yang tampil di Antrean. */
const diAntrean = (p) => p.tahap === 'Naskah terverifikasi';

/** Dari slot kosong: gulir ke antrean lalu fokus ke naskah pertama; barisnya disorot lewat CSS selama terfokus. */
function keAntrean() {
  const judul = document.querySelector('.baris-antrean .judul-antrean');
  if (!judul) return;
  const tenang = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  judul.focus({ preventScroll: true });
  judul.closest('.baris-antrean').scrollIntoView({ block: 'center', behavior: tenang ? 'auto' : 'smooth' });
}

export default function Beranda() {
  const { data: proyek, galat, muatUlang } = useData('/api/proyek', { jenis: ['proyek', 'aset', 'kanal'] });
  const { data: seri } = useData('/api/seri', { jenis: ['seri', 'proyek'] });
  const { aktif, cari } = useKanal();
  if (!proyek) return galat ? <KotakGalat pesan={`Gagal memuat proyek: ${galat}`} onCoba={muatUlang} /> : <Kerangka baris={4} />;
  const milik = proyek.filter((p) => cocokKanal(p, aktif));
  return (
    <>
      {galat && <KotakGalat pesan={`Data mungkin usang: ${galat}`} onCoba={muatUlang} />}
      <h1 className="sr-only">Beranda</h1>
      <SlotKerja proyek={proyek} adaAntrean={milik.some(diAntrean)} cari={cari} />
      <RingkasanTahap proyek={milik} />
      {!milik.length ? (
        <Kosong judul="Belum ada proyek di kanal ini" keterangan="Proyek baru muncul di sini setelah skill menulis proyek.yaml." />
      ) : (
        <div className="dua-kolom">
          <Antrean proyek={proyek} milik={milik} aktif={aktif} cari={cari} />
          <div className="kolom-samping">
            <SeriBerjalan proyek={milik} seri={seri || []} cari={cari} />
            <BelumMetrik proyek={milik} cari={cari} />
            <Terlaris proyek={milik} />
          </div>
        </div>
      )}
    </>
  );
}

function LencanaKanal({ id, cari }) {
  const k = cari(id);
  return <span className="lencana-kanal">{k?.nama || id}</span>;
}

function SlotKerja({ proyek, adaAntrean, cari }) {
  const slot = proyek.filter(diSlot);
  const kosong = Math.max(0, BATAS_SLOT - slot.length);
  return (
    <section aria-labelledby="j-slot" className="seksi">
      <h2 id="j-slot" className="judul-seksi">
        Slot kerja<Pisah /><span className="redup">{slot.length} dari {BATAS_SLOT} terpakai</span>
      </h2>
      {slot.length > BATAS_SLOT && (
        <p className="peringatan" role="status">
          {slot.length} proyek di slot kerja, batasnya {BATAS_SLOT}. Kembalikan salah satunya ke Naskah terverifikasi.
        </p>
      )}
      <div className="kisi-slot">
        {slot.map((p) => {
          const a = p.asetWajib;
          return (
            <article key={p.slug} className="kartu-slot">
              <div className="baris-label">
                <LencanaKanal id={p.kanal} cari={cari} />
                <span className="pil-tahap">{p.tahap}</span>
              </div>
              <h3 className="h3">{p.judul}</h3>
              {a && (
                <>
                  <div className="batang" role="progressbar" aria-valuemin={0} aria-valuemax={a.wajib} aria-valuenow={a.ada} aria-label="Berkas wajib">
                    <i style={{ width: `${a.wajib ? (100 * a.ada) / a.wajib : 0}%` }} />
                  </div>
                  <p className="kecil">
                    {a.ada}/{a.wajib} berkas wajib
                  </p>
                </>
              )}
              <p className="kecil redup" title={tanggalLengkap(p.diubah)}>
                Diubah {waktuRelatif(p.diubah)}
              </p>
              <div>
                <Tautan href={`/proyek/${p.slug}`} className="tombol utama">
                  Lanjutkan
                </Tautan>
              </div>
            </article>
          );
        })}
        {Array.from({ length: kosong }, (_, i) => (
          <article key={`kosong-${i}`} className="kartu-slot kosong">
            <p className="h3 redup">Slot kosong</p>
            {adaAntrean ? (
              <div>
                <button type="button" onClick={keAntrean}>
                  Ambil dari antrean
                </button>
              </div>
            ) : (
              <p className="kecil redup">Belum ada naskah di antrean kanal ini.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function RingkasanTahap({ proyek }) {
  return (
    <nav aria-label="Ringkasan tahap" className="ringkasan-tahap">
      {TAHAP.map((t) => (
        <Tautan key={t} href={`/proyek?tahap=${idTahap(t)}`} className="pil-ringkas">
          <span>{t}</span>
          <b>{proyek.filter((p) => p.tahap === t).length}</b>
        </Tautan>
      ))}
    </nav>
  );
}

function Antrean({ proyek, milik, aktif, cari }) {
  const asli = useMemo(() => milik.filter(diAntrean).sort(urutAntrean), [milik]);
  const [urutan, setUrutan] = useState(null); // urutan lokal saat seret atau menunggu simpan
  const [seret, setSeret] = useState(null);
  const sibuk = useRef(false);
  useEffect(() => {
    if (!seret && !sibuk.current) setUrutan(null);
  }, [asli]); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = urutan ? urutan.map((s) => asli.find((p) => p.slug === s)).filter(Boolean) : asli;
  const slotTerpakai = proyek.filter(diSlot).length;
  const [pindah, dialog] = usePindahTahap();

  const simpan = async (baru) => {
    const lama = urutan;
    setUrutan(baru);
    sibuk.current = true;
    try {
      const r = await kirim('/api/antrean', { urutan: baru, semua: aktif === 'semua' }, 'POST');
      toastTulis(`Urutan antrean disimpan, ${r.jumlah} proyek.yaml`, r);
    } catch (e) {
      setUrutan(lama);
      toastGalat(e);
    }
    sibuk.current = false;
  };
  const geser = (i, d) => {
    const s = daftar.map((p) => p.slug);
    [s[i], s[i + d]] = [s[i + d], s[i]];
    simpan(s);
  };
  const tampil = daftar.slice(0, 10);

  return (
    <section aria-labelledby="j-antrean" className="seksi">
      <h2 id="j-antrean" className="judul-seksi">
        Antrean produksi <span className="redup">({daftar.length})</span>
      </h2>
      {dialog}
      {!daftar.length ? (
        <Kosong judul="Belum ada naskah siap produksi" keterangan="Naskah masuk ke sini saat tahapnya Naskah terverifikasi." />
      ) : (
        <ol className="daftar-antrean">
          {tampil.map((p, i) => {
            const alasan = slotTerpakai >= BATAS_SLOT ? 'Slot kerja penuh' : p.masalah ? `Perbaiki ${p.masalah} masalah kontrak dulu` : null;
            return (
              <li
                key={p.slug}
                className={`baris-antrean${seret === p.slug ? ' diseret' : ''}`}
                draggable
                onDragStart={(e) => {
                  setSeret(p.slug);
                  setUrutan(daftar.map((x) => x.slug));
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!seret || seret === p.slug) return;
                  const s = daftar.map((x) => x.slug).filter((x) => x !== seret);
                  s.splice(s.indexOf(p.slug) + (daftar.findIndex((x) => x.slug === seret) < i ? 1 : 0), 0, seret);
                  setUrutan(s);
                }}
                onDragEnd={() => {
                  const s = daftar.map((x) => x.slug);
                  setSeret(null);
                  if (s.join() !== asli.map((x) => x.slug).join()) simpan(s);
                  else setUrutan(null);
                }}
              >
                <Pegangan />
                <span className="nomor">{i + 1}</span>
                <div className="isi-antrean">
                  <Tautan href={`/proyek/${p.slug}`} className="judul-antrean">
                    {p.judul}
                  </Tautan>
                  <span className="baris-label">
                    <LencanaKanal id={p.kanal} cari={cari} />
                    <DaftarTaksonomi kanal={cari(p.kanal)} nilai={p.taksonomi} />
                    <span className="kecil redup">{p.adegan ? `${p.adegan} adegan` : p.slide ? `${p.slide} slide` : ''}</span>
                    {p.masalah > 0 && (
                      <Tautan href={`/proyek/${p.slug}#kontrak`} className="lencana-bahaya">
                        {p.masalah} masalah kontrak
                      </Tautan>
                    )}
                  </span>
                </div>
                <div className="aksi-antrean">
                  <button type="button" className="kecil tombol-ikon" aria-label="Naikkan" disabled={i === 0} onClick={() => geser(i, -1)}>
                    ↑
                  </button>
                  <button type="button" className="kecil tombol-ikon" aria-label="Turunkan" disabled={i === daftar.length - 1 || i === tampil.length - 1} onClick={() => geser(i, 1)}>
                    ↓
                  </button>
                  <button type="button" className="kecil utama" disabled={!!alasan} title={alasan || undefined} onClick={() => pindah(p, 'Aset', { sesudah: () => pergi(`/proyek/${p.slug}/aset`) })}>
                    Mulai produksi
                  </button>
                  {alasan && <span className="kecil redup">{alasan}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {daftar.length > 10 && (
        <Tautan href="/proyek?tahap=naskah-terverifikasi&urut=prioritas">Lihat semua ({daftar.length})</Tautan>
      )}
    </section>
  );
}

function BelumMetrik({ proyek, cari }) {
  const d = proyek
    .filter((p) => p.tahap === 'Tayang' && p.tanggalTayang && !p.metrikTiktok && !p.metrikShorts && hariSejak(p.tanggalTayang) >= JEDA_METRIK)
    .sort((a, b) => a.tanggalTayang.localeCompare(b.tanggalTayang));
  if (!d.length) return null;
  return (
    <section aria-labelledby="j-metrik" className="seksi blok">
      <h2 id="j-metrik" className="judul-seksi kecil-seksi">
        Belum ada metrik <span className="redup">({d.length})</span>
      </h2>
      <ul className="daftar-ringkas">
        {d.map((p) => (
          <li key={p.slug}>
            <Tautan href={`/proyek/${p.slug}/metrik`}>{p.judul}</Tautan>
            <span className="baris-label">
              <LencanaKanal id={p.kanal} cari={cari} />
              <span className="kecil redup">Tayang {hariSejak(p.tanggalTayang)} hari lalu</span>
            </span>
          </li>
        ))}
      </ul>
      <div>
        <Tautan href="/alat?alat=impor-metrik" className="tombol">
          Impor metrik
        </Tautan>
      </div>
    </section>
  );
}

function Terlaris({ proyek }) {
  const d = proyek.filter((p) => p.views != null).sort((a, b) => b.views - a.views).slice(0, 5);
  if (!d.length) return null;
  return (
    <section aria-labelledby="j-terlaris" className="seksi blok">
      <h2 id="j-terlaris" className="judul-seksi kecil-seksi">
        Terlaris
      </h2>
      <ol className="daftar-ringkas">
        {d.map((p, i) => (
          <li key={p.slug}>
            <Tautan href={`/proyek/${p.slug}/metrik`}>
              {i + 1}. {p.judul}
            </Tautan>
            <span className="kecil">
              <b>{ribuan(p.views)}</b><Pisah /><span className="redup">TikTok {ribuan(p.metrikTiktok?.views || 0)}<Pisah />Shorts {ribuan(p.metrikShorts?.views || 0)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Seri yang sudah punya bagian Tayang tetapi belum semua bagiannya Tayang. */
export function seriBerjalan(proyek, seri) {
  const grup = {};
  for (const p of proyek) if (p.seri && p.format !== 'Gabungan') (grup[p.seri] ||= []).push(p);
  return Object.entries(grup)
    .map(([slug, bagian]) => {
      const s = seri.find((x) => x.slug === slug);
      bagian.sort((a, b) => (a.part ?? 0) - (b.part ?? 0));
      const tayang = bagian.filter((p) => ['Tayang', 'Evaluasi'].includes(p.tahap));
      const total = Math.max(s?.jumlah || 0, bagian.length);
      const terakhir = tayang.map((p) => p.tanggalTayang).filter(Boolean).sort().pop() || null;
      return { slug, nama: s?.nama || slug, kanal: bagian[0].kanal, bagian, tayang: tayang.length, total, terakhir };
    })
    .filter((s) => s.tayang > 0 && s.tayang < s.total)
    .sort((a, b) => (a.terakhir || '').localeCompare(b.terakhir || ''));
}

function SeriBerjalan({ proyek, seri, cari }) {
  const d = seriBerjalan(proyek, seri).slice(0, 4);
  if (!d.length) return null;
  return (
    <section aria-labelledby="j-seri" className="seksi blok">
      <h2 id="j-seri" className="judul-seksi kecil-seksi">
        Seri berjalan
      </h2>
      {d.map((s) => {
        const k = cari(s.kanal);
        const tunda = hariSejak(s.terakhir);
        return (
          <Tautan key={s.slug} href={`/seri/${s.slug}`} className="kartu-seri-ringkas">
            <b>{s.nama}</b>
            <span className="bilah-bagian" aria-hidden="true">
              {Array.from({ length: s.total }, (_, i) => {
                const p = s.bagian[i];
                return <i key={i} className={`tahap-${p ? idTahap(p.tahap) : 'belum'}`} title={p ? `${k?.sebutanBagian || 'Part'} ${p.part ?? i + 1}: ${p.tahap}` : 'Belum ada'} />;
              })}
            </span>
            <span className="kecil">
              {s.tayang} dari {s.total} {k?.sebutanBagian || 'Part'} tayang
            </span>
            {tunda != null && tunda >= JEDA_SERI && <span className="kecil teks-peringatan">Bagian berikutnya tertunda {tunda} hari</span>}
          </Tautan>
        );
      })}
    </section>
  );
}
