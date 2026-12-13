// Header di semua halaman (FR-KRG-001…004, FR-KRG-007, FR-KNL-002).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useData, dengar, dengarGit, kirim, toast, toastGalat } from '../data.jsx';
import { Tautan, pergi } from '../rute.jsx';
import { useKanal, TandaKanal } from '../kanal.jsx';
import { menuAktif } from '../rute-dasar.js';
import { Pisah } from '../ui.jsx';

const MENU = [
  ['/', 'Beranda', 'beranda'],
  ['/proyek', 'Proyek', 'proyek'],
  ['/seri', 'Seri', 'seri'],
  ['/pustaka', 'Pustaka', 'pustaka'],
  ['/alat', 'Alat', 'alat'],
];

export default function Kepala({ halaman }) {
  const { kanalTema, daftar, aktif, pilihAktif } = useKanal();
  const menu = menuAktif(halaman);
  const [panel, setPanel] = useState(null); // 'git' | 'tugas' | null: hanya satu yang terbuka
  // Halaman detail memakai tema kanal objeknya; bila berbeda dari saringan kanal, sebutkan agar tidak membingungkan.
  const beda = aktif !== 'semua' && kanalTema && kanalTema.id !== aktif;
  return (
    <header className="kepala">
      <Tautan className="merek" href="/" aria-label={`${kanalTema?.nama || 'Katalog'}, Beranda`}>
        <TandaKanal kanal={kanalTema} ukuran={32} />
        <b>{kanalTema?.nama || 'Katalog'}</b>
      </Tautan>
      <nav className="navigasi" aria-label="Navigasi utama">
        {MENU.map(([href, nama, kunci]) => (
          <Tautan key={href} href={href} aria-current={menu === kunci ? 'page' : undefined}>
            {nama}
          </Tautan>
        ))}
      </nav>
      <div className="kepala-kanan">
        <label className="pilih-kanal">
          <span>Kanal</span>
          <select value={aktif} onChange={(e) => pilihAktif(e.target.value)}>
            <option value="semua">Semua kanal</option>
            {daftar.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
          {beda && (
            <span className="catatan-kanal" title={`Saringan daftar: ${daftar.find((k) => k.id === aktif)?.nama || aktif}. Halaman ini milik ${kanalTema.nama}.`}>
              halaman ini {kanalTema.nama}
            </span>
          )}
        </label>
        <Cari />
        <div className="status-kepala">
          <PilTugas buka={panel === 'tugas'} setBuka={(b) => setPanel(b ? 'tugas' : null)} />
          <PilGit buka={panel === 'git'} setBuka={(b) => setPanel(b ? 'git' : null)} />
        </div>
        <Tautan href="/pengaturan" className="tombol-ikon" aria-label="Pengaturan" aria-current={menu === 'pengaturan' ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </Tautan>
      </div>
    </header>
  );
}

// ---------- cari global (FR-KRG-002) ----------
const normal = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

function Cari() {
  const { aktif } = useKanal();
  const [q, setQ] = useState('');
  const [kata, setKata] = useState('');
  const [buka, setBuka] = useState(false);
  const [pilih, setPilih] = useState(-1);
  const [perlu, setPerlu] = useState(false);
  const ref = useRef(null);
  const proyek = useData(perlu ? '/api/proyek' : null, { jenis: ['proyek'] });
  const seri = useData(perlu ? '/api/seri' : null, { jenis: ['seri', 'proyek'] });
  const pustaka = useData(perlu ? '/api/pustaka' : null, { jenis: ['pustaka'] });

  useEffect(() => {
    const t = setTimeout(() => setKata(q.trim()), 150);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const f = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const hasil = useMemo(() => {
    if (kata.length < 2) return [];
    const n = normal(kata);
    const kena = (...isi) => isi.some((x) => normal(x).includes(n));
    const k = (x) => aktif === 'semua' || x.kanal === aktif;
    const grup = [
      ['Proyek', (proyek.data || []).filter((p) => k(p) && kena(p.judul, p.slug, p.latar)).slice(0, 5).map((p) => ({ href: `/proyek/${p.slug}`, judul: p.judul, sub: p.slug }))],
      ['Seri', (seri.data?.seri || seri.data || []).filter?.((s) => k(s) && kena(s.nama, s.slug)).slice(0, 5).map((s) => ({ href: `/seri/${s.slug}`, judul: s.nama, sub: s.slug })) || []],
      ['Pustaka', (pustaka.data || []).filter((a) => kena(a.judul, a.id)).slice(0, 5).map((a) => ({ href: `/pustaka?jenis=${a.jenis}&kartu=${a.id}`, judul: a.judul || a.id, sub: a.jenis }))],
    ].filter(([, d]) => d.length);
    return grup;
  }, [kata, proyek.data, seri.data, pustaka.data, aktif]);
  const rata = hasil.flatMap(([, d]) => d);

  const tutup = () => {
    setBuka(false);
    setPilih(-1);
  };
  const buka2 = (href) => {
    tutup();
    setQ('');
    pergi(href);
  };
  return (
    <div className="cari" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && tutup()}>
      <label htmlFor="cari-global" className="sr">
        Cari
      </label>
      <input
        ref={ref}
        id="cari-global"
        type="search"
        value={q}
        placeholder="Cari proyek, tokoh, latar…"
        autoComplete="off"
        role="combobox"
        aria-expanded={buka && kata.length >= 2}
        aria-controls="hasil-cari"
        aria-activedescendant={pilih >= 0 ? `hasil-cari-${pilih}` : undefined}
        onFocus={() => {
          setPerlu(true);
          setBuka(true);
        }}
        onChange={(e) => {
          setQ(e.target.value);
          setBuka(true);
          setPilih(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setPilih((i) => Math.min(rata.length - 1, i + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setPilih((i) => Math.max(-1, i - 1));
          } else if (e.key === 'Escape') tutup();
          else if (e.key === 'Enter') {
            e.preventDefault();
            if (pilih >= 0 && rata[pilih]) buka2(rata[pilih].href);
            else if (q.trim()) buka2(`/proyek?cari=${encodeURIComponent(q.trim())}`);
          }
        }}
      />
      {buka && kata.length >= 2 && (
        <div className="hasil-cari" id="hasil-cari" role="listbox">
          {!hasil.length ? (
            <p className="redup kecil">Tidak ada yang cocok dengan "{kata}"</p>
          ) : (
            hasil.map(([nama, d]) => (
              <div key={nama} role="group" aria-label={nama}>
                <p className="label">{nama}</p>
                {d.map((x) => {
                  const i = rata.indexOf(x);
                  return (
                    <a
                      key={x.href}
                      id={`hasil-cari-${i}`}
                      role="option"
                      aria-selected={pilih === i}
                      href={x.href}
                      tabIndex={-1}
                      className={pilih === i ? 'aktif' : ''}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.preventDefault();
                        buka2(x.href);
                      }}
                    >
                      <span>{x.judul}</span>
                      <span className="redup kecil">{x.sub}</span>
                    </a>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---------- tugas (FR-KRG-007) ----------
const NAMA_STATUS = { menunggu: 'Menunggu', berjalan: 'Berjalan', selesai: 'Selesai', gagal: 'Gagal', dibatalkan: 'Dibatalkan' };
const jam = (t) => (t ? new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '');

export function useTugas() {
  const [daftar, setDaftar] = useState([]);
  const ref = useRef([]);
  useEffect(() => {
    const set = (d) => {
      ref.current = d;
      setDaftar(d);
    };
    fetch('/api/tugas')
      .then((r) => r.json())
      .then(set)
      .catch(() => {});
    return dengar('tugas', (t) => {
      const d = ref.current;
      const lama = d.find((x) => x.id === t.id);
      // Toast di luar updater setState agar tidak memperbarui komponen lain saat render.
      if (['berjalan', 'menunggu'].includes(lama?.status) && !['berjalan', 'menunggu'].includes(t.status)) {
        if (t.status === 'selesai') toast(`${t.nama} selesai`, { tautan: t.tautan ? { href: t.tautan, label: 'Lihat hasil' } : null });
        if (t.status === 'gagal') toast(`${t.nama} gagal`, { galat: true, tautan: { href: `#log-${t.id}`, label: 'Lihat log', log: t.id } });
      }
      set(lama ? d.map((x) => (x.id === t.id ? t : x)) : [t, ...d]);
    });
  }, []);
  return daftar;
}

function PilTugas({ buka, setBuka }) {
  const daftar = useTugas();
  const [log, setLog] = useState(null);
  const jalan = daftar.filter((t) => ['berjalan', 'menunggu'].includes(t.status));
  if (!jalan.length && !buka) return null;
  const lihatLog = async (id) => {
    try {
      const t = await (await fetch(`/api/tugas/${id}`)).json();
      setLog(t);
    } catch (e) {
      toastGalat(e);
    }
  };
  return (
    <Popover.Root open={buka} onOpenChange={setBuka}>
      <Popover.Trigger className="pil-kepala" aria-label={`${jalan.length} tugas berjalan`}>
        <i className="titik" aria-hidden="true" />
        {jalan.length} <span className="teks-pil">tugas berjalan</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end">
          <Popover.Popup className="panel-melayang">
            <Popover.Title className="label">Tugas</Popover.Title>
            {!daftar.length && <p className="redup kecil">Belum ada tugas sejak katalog dijalankan.</p>}
            <ul className="daftar-tugas">
              {daftar.slice(0, 20).map((t) => (
                <li key={t.id}>
                  <div>
                    <b>{t.nama}</b> {t.slug && <><Pisah /><span className="redup kecil">{t.slug}</span></>}
                    <div className="kecil">
                      <span className={`status-tugas ${t.status}`}>{NAMA_STATUS[t.status]}</span><Pisah /><span className="redup">mulai {jam(t.mulai)}</span>
                      {t.pesan && <span className="redup"><Pisah />{t.pesan}</span>}
                    </div>
                  </div>
                  <div className="aksi-tugas">
                    <button type="button" className="kecil" onClick={() => lihatLog(t.id)}>
                      Lihat log
                    </button>
                    {['berjalan', 'menunggu'].includes(t.status) && (
                      <button type="button" className="kecil" onClick={() => kirim(`/api/tugas/${t.id}/batal`, {}, 'POST').catch(toastGalat)}>
                        Batalkan
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {log && (
              <div>
                <p className="label">Log: {log.nama}</p>
                <pre className="prompt">{log.log.join('\n') || '(kosong)'}</pre>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// ---------- git (FR-KRG-003, FR-KRG-004) ----------
function PilGit({ buka, setBuka }) {
  const g = useData('/api/git');
  const [tersalin, setTersalin] = useState(false);
  useEffect(() => dengarGit(g.muatUlang), [g.muatUlang]);
  if (!g.data?.ada) return null;
  const berkas = g.data.berkas;
  const tambahkan = berkas.map((b) => b.path);
  const kutip = (p) => (/[\s"'$`\\]/.test(p) ? `"${p.replace(/(["\\$`])/g, '\\$1')}"` : p);
  const perintah = [`git add ${tambahkan.map(kutip).join(' ')}`, 'git commit -m ""', 'git push'].join('\n');
  return (
    <Popover.Root open={buka} onOpenChange={setBuka}>
      <Popover.Trigger className={`pil-kepala${berkas.length ? '' : ' bersih'}`} aria-label={berkas.length ? `${berkas.length} berkas belum di-commit` : 'Tersimpan di git'}>
        {berkas.length ? (
          <>
            <i className="titik" aria-hidden="true" />
            {berkas.length} <span className="teks-pil">belum di-commit</span>
          </>
        ) : (
          'Tersimpan di git'
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end">
          <Popover.Popup className="panel-melayang">
            <Popover.Title className="label">Perubahan belum di-commit</Popover.Title>
            {!berkas.length ? (
              <p className="redup kecil">Tidak ada perubahan.</p>
            ) : (
              <>
                <ul className="daftar-git">
                  {berkas.map((b) => (
                    <li key={b.path}>
                      <code className="status-git">{b.status}</code> <span>{b.path}</span>
                    </li>
                  ))}
                </ul>
                <pre className="prompt">{perintah}</pre>
                <div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(perintah);
                      setTersalin(true);
                      setTimeout(() => setTersalin(false), 2000);
                    }}
                  >
                    {tersalin ? 'Tersalin' : 'Salin perintah'}
                  </button>
                </div>
              </>
            )}
            <p className="redup kecil">Katalog tidak menjalankan git. Jalankan perintah ini di terminal.</p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
