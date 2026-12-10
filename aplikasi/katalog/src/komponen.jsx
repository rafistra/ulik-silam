import React, { useCallback, useEffect, useRef, useState } from 'react';

// ---------- data ----------
const pendengar = new Set();
const pendengarRender = new Set();
const pendengarAlat = new Set();
const pendengarRapikanClaude = new Set();

/** Dengarkan kabar keluaran alat dari server; kembalikan fungsi untuk berhenti. */
export function dengarAlat(f) {
  pantau();
  pendengarAlat.add(f);
  return () => pendengarAlat.delete(f);
}
/** Dengarkan kabar pemeriksaan Claude untuk rapikan aset; kembalikan fungsi untuk berhenti. */
export function dengarRapikanClaude(f) {
  pantau();
  pendengarRapikanClaude.add(f);
  return () => pendengarRapikanClaude.delete(f);
}
let sumber = null;
function pantau() {
  if (sumber) return;
  sumber = new EventSource('/api/peristiwa');
  sumber.addEventListener('ubah', (e) => {
    const d = JSON.parse(e.data);
    pendengar.forEach((f) => f(d));
  });
  sumber.addEventListener('alat', (e) => {
    const d = JSON.parse(e.data);
    pendengarAlat.forEach((f) => f(d));
  });
  sumber.addEventListener('rapikan-claude', (e) => {
    const d = JSON.parse(e.data);
    pendengarRapikanClaude.forEach((f) => f(d));
  });
  sumber.addEventListener('render', (e) => {
    const d = JSON.parse(e.data);
    pendengarRender.forEach((f) => f(d));
    if (d.status !== 'jalan') pendengar.forEach((f) => f(d));
  });
}

/** Status render per proyek, diperbarui lewat kabar dari server. */
export function useRender(slug) {
  const [t, setT] = useState(null);
  useEffect(() => {
    pantau();
    fetch('/api/render')
      .then((r) => r.json())
      .then((d) => setT(d.find((x) => x.slug === slug) || null));
    const f = (d) => d.slug === slug && setT({ ...d });
    pendengarRender.add(f);
    return () => pendengarRender.delete(f);
  }, [slug]);
  return t;
}

/** Ambil JSON dan muat ulang otomatis saat berkas di repo atau ASET_DIR berubah. */
export function useData(url) {
  const [state, setState] = useState({ data: null, galat: null, muat: true });
  const urlRef = useRef(url);
  urlRef.current = url;
  const muat = useCallback(async () => {
    // url null = tidak perlu memuat apa pun (misalnya data seri saat akun Ulik Silam).
    if (!urlRef.current) return setState({ data: null, galat: null, muat: false });
    try {
      const r = await fetch(urlRef.current);
      const d = await r.json();
      if (!r.ok) throw new Error(d.galat || r.statusText);
      setState({ data: d, galat: null, muat: false });
    } catch (e) {
      setState((s) => ({ ...s, galat: e.message, muat: false }));
    }
  }, []);
  useEffect(() => {
    setState({ data: null, galat: null, muat: true });
    muat();
  }, [url, muat]);
  useEffect(() => {
    pantau();
    pendengar.add(muat);
    return () => pendengar.delete(muat);
  }, [muat]);
  return { ...state, muatUlang: muat };
}

export async function kirim(url, isi, metode = 'PATCH') {
  const r = await fetch(url, { method: metode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.galat || r.statusText);
  return d;
}

// ---------- toast ----------
let pasangToast = () => {};
export const toast = (pesan) => pasangToast(pesan);
export function Toast() {
  const [pesan, setPesan] = useState(null);
  useEffect(() => {
    let t;
    pasangToast = (p) => {
      setPesan(p);
      clearTimeout(t);
      t = setTimeout(() => setPesan(null), 3500);
    };
  }, []);
  return pesan ? (
    <div className="toast" role="status">
      {pesan}
    </div>
  ) : null;
}

// ---------- akun ----------
// Pilihan akun katalog: semua, ulik-silam, atau ulik-malam. Disimpan di localStorage dan alamat (?akun=).
export const AKUN = [
  ['semua', 'Semua'],
  ['ulik-silam', 'Ulik Silam'],
  ['ulik-malam', 'Ulik Malam'],
];
export const NAMA_AKUN = { 'ulik-silam': 'Ulik Silam', 'ulik-malam': 'Ulik Malam' };
const KUNCI_AKUN = 'katalog-akun';
const sahAkun = (a) => AKUN.some(([id]) => id === a);
function akunAwal() {
  const dariAlamat = new URLSearchParams(location.search).get('akun');
  if (sahAkun(dariAlamat)) return dariAlamat;
  try {
    const t = localStorage.getItem(KUNCI_AKUN);
    if (sahAkun(t)) return t;
  } catch {
    // localStorage tidak tersedia: pakai bawaan
  }
  return 'semua';
}
let akunKini = akunAwal();
const pendengarAkun = new Set();
function terapkanAkun(a) {
  // Tema mengikuti akun: hanya Ulik Malam yang menimpa variabel di gaya.css; Semua dan Ulik Silam memakai tema sekarang.
  if (a === 'ulik-malam') document.documentElement.dataset.akun = 'ulik-malam';
  else delete document.documentElement.dataset.akun;
  const ikon = document.querySelector('link[rel="icon"]');
  if (ikon) ikon.href = a === 'ulik-malam' ? '/media/merek/ulik-malam/logo/nyala-pucat-tulang.svg' : '/media/merek/ulik-silam/logo/mata-nyala.svg';
  const u = new URL(location.href);
  if (u.searchParams.get('akun') !== a) {
    u.searchParams.set('akun', a);
    history.replaceState(history.state, '', u);
  }
}
terapkanAkun(akunKini);
export function pasangAkun(a) {
  if (!sahAkun(a) || a === akunKini) return;
  akunKini = a;
  try {
    localStorage.setItem(KUNCI_AKUN, a);
  } catch {
    // abaikan
  }
  terapkanAkun(a);
  pendengarAkun.forEach((f) => f(a));
}
/** Akun yang dipilih di kepala katalog: 'semua', 'ulik-silam', atau 'ulik-malam'. */
export function useAkun() {
  const [a, setA] = useState(akunKini);
  useEffect(() => {
    pendengarAkun.add(setA);
    setA(akunKini);
    return () => pendengarAkun.delete(setA);
  }, []);
  return [a, pasangAkun];
}
/** Proyek cocok dengan pilihan akun. */
export const cocokAkun = (p, akun) => akun === 'semua' || (p.akun || 'ulik-silam') === akun;

// ---------- merek ----------
export function Tanda({ ukuran = 28, akun = 'ulik-silam' }) {
  const src = akun === 'ulik-malam' ? '/media/merek/ulik-malam/logo/nyala-pucat-tulang.svg' : '/media/merek/ulik-silam/logo/mata-nyala.svg';
  return <img src={src} width={ukuran} height={ukuran} alt="" style={{ display: 'block' }} />;
}

/** Pemilih akun (Semua · Ulik Silam · Ulik Malam). `pilihan` membatasi daftar, misalnya tanpa Semua di Identitas. */
export function PilihAkun({ pilihan = AKUN, label = 'Akun', nilai, onPilih }) {
  const [akun, setAkun] = useAkun();
  const kini = nilai ?? akun;
  return (
    <div className="pilih-akun" role="radiogroup" aria-label={label}>
      {pilihan.map(([id, nama]) => (
        <button key={id} type="button" role="radio" aria-checked={kini === id} className={kini === id ? 'aktif' : ''} onClick={() => (onPilih || setAkun)(id)}>
          {nama}
        </button>
      ))}
    </div>
  );
}

export function Kepala({ aktif, cari, onCari }) {
  const [q, setQ] = useState(cari);
  const [akun] = useAkun();
  useEffect(() => setQ(cari), [cari]);
  const link = (href, teks, kunci) => (
    <a href={href} aria-current={aktif === kunci ? 'page' : undefined}>
      {teks}
    </a>
  );
  const malam = akun === 'ulik-malam';
  const nama = malam ? 'Ulik Malam' : 'Ulik Silam';
  return (
    <header className="kepala">
      <a className="merek" href="#/papan" aria-label={`${nama}, papan produksi`}>
        <Tanda ukuran={30} akun={malam ? 'ulik-malam' : 'ulik-silam'} />
        <b>{nama}</b>
        <span>Katalog</span>
      </a>
      <nav className="navigasi" aria-label="Navigasi utama">
        {link('#/papan', 'Papan', 'papan')}
        {link('#/katalog', 'Katalog', 'katalog')}
        {akun !== 'ulik-silam' && link('#/seri', 'Seri', 'seri')}
        {link('#/pustaka', 'Pustaka', 'pustaka')}
        {link('#/alat', 'Alat', 'alat')}
        {link('#/identitas', 'Identitas', 'identitas')}
      </nav>
      <PilihAkun />
      <div style={{ flex: '1 1 40px' }} />
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          onCari(q);
        }}
      >
        <label htmlFor="cari" className="sr">
          Cari konsep atau aset
        </label>
        <input
          id="cari"
          type="search"
          value={q}
          placeholder="Cari judul, tokoh, tempat"
          onChange={(e) => {
            setQ(e.target.value);
            if (aktif === 'katalog' || aktif === 'pustaka') onCari(e.target.value);
          }}
          style={{ minWidth: 200, width: 260, maxWidth: "100%" }}
        />
      </form>
    </header>
  );
}

// ---------- lapisan ----------
export const WARNA_LAPISAN = { Sejarah: 'var(--sejarah)', Legenda: 'var(--legenda)', Mitos: 'var(--mitos)', Rekaan: 'var(--rekaan)' };
export const IKON = {
  Sejarah: (
    <>
      <path d="M8 4h10a2 2 0 0 1 0 4H8" />
      <path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8" />
      <path d="M9.5 12h6M9.5 15.5h4" />
    </>
  ),
  Legenda: (
    <>
      <path d="M6 12.5a3.3 3.3 0 0 1 .4-6.5 4.6 4.6 0 0 1 8.6-1.4 3.6 3.6 0 0 1 4.6 3.6A2.6 2.6 0 0 1 18.5 12.5z" />
      <path d="M12 12.5V20M12 15.5l-2.2-3M12 15.5l2.2-3M7.5 12.5v4.5M16.5 12.5v4.5M9.5 20h5" />
    </>
  ),
  Mitos: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  Rekaan: (
    <>
      <path d="M20 4C13 4 8 9 7 16l-2.5 4" />
      <path d="M20 4c0 6.5-4.5 11.5-12.5 12" />
      <path d="M10 14l5-5" />
    </>
  ),
};

/** Label lapisan. Rekaan tidak boleh disembunyikan atau dikecilkan. */
export function Lapisan({ nama }) {
  return (
    <span className="chip" style={{ color: WARNA_LAPISAN[nama] || 'var(--redup)' }}>
      {IKON[nama] && (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
          {IKON[nama]}
        </svg>
      )}
      {nama}
    </span>
  );
}

export function DaftarLapisan({ lapisan }) {
  return (
    <span className="baris-chip">
      {(lapisan || []).map((l) => (
        <Lapisan key={l} nama={l} />
      ))}
    </span>
  );
}

// ---------- jenis cerita (Ulik Malam) ----------
// Warna dari token lapis-* merek/ulik-malam/tokens.json (variabel --jenis-* di gaya.css).
export const WARNA_JENIS = { Legenda: 'var(--jenis-legenda)', 'Urban Legend': 'var(--jenis-urban)', 'Kisah Nyata': 'var(--jenis-nyata)', Rekaan: 'var(--jenis-rekaan)' };
export const IKON_JENIS = {
  // pohon mati
  Legenda: <path d="M12 21V11M12 11 8 7M12 11l3.5-3.5M8 7 6.5 4M8 7 5 7.5M15.5 7.5 17 4.5M15.5 7.5 19 8M12 15l2.5-2M9 21h6" />,
  // gedung dengan satu jendela menyala
  'Urban Legend': (
    <>
      <path d="M6 21V4h12v17M4 21h16" />
      <path d="M9 8h1M14 8h1M9 12h1M9 16h1M14 16h1" />
      <rect x="13.5" y="11.2" width="2" height="2" fill="currentColor" stroke="none" />
    </>
  ),
  // berkas arsip
  'Kisah Nyata': (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 11h6M9 14.5h6M9 18h4" />
    </>
  ),
  // pena
  Rekaan: (
    <>
      <path d="M20 4C13 4 8 9 7 16l-2.5 4" />
      <path d="M20 4c0 6.5-4.5 11.5-12.5 12" />
      <path d="M10 14l5-5" />
    </>
  ),
};

/** Pil jenis cerita Ulik Malam (pengganti label lapisan di katalog; tidak tampil di video). */
export function JenisCerita({ nama }) {
  if (!nama) return null;
  return (
    <span className="chip" style={{ color: WARNA_JENIS[nama] || 'var(--redup)' }}>
      {IKON_JENIS[nama] && (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
          {IKON_JENIS[nama]}
        </svg>
      )}
      {nama}
    </span>
  );
}

/** Lencana akun untuk tampilan Semua. */
export function LencanaAkun({ akun }) {
  const a = akun || 'ulik-silam';
  return <span className={`lencana-akun ${a}`}>{NAMA_AKUN[a] || a}</span>;
}

/** Label seri `NAMA SERI · EP n/N`. */
export const labelSeri = (p) => (p.seriNama ? `${p.seriNama.toUpperCase()} · EP ${p.episode ?? '?'}${p.seriTotal ? `/${p.seriTotal}` : ''}` : '');

/** Judul dengan kata kunci ditandai merah (bara-teks); satu kemunculan saja. */
export function JudulKataKunci({ judul, kataKunci }) {
  if (!kataKunci || !judul) return judul || null;
  const i = judul.toLowerCase().indexOf(kataKunci.toLowerCase());
  if (i < 0) return judul;
  return (
    <>
      {judul.slice(0, i)}
      <span className="kata-kunci">{judul.slice(i, i + kataKunci.length)}</span>
      {judul.slice(i + kataKunci.length)}
    </>
  );
}

// ---------- angka ----------
export const angka = (v) => (typeof v === 'number' ? v.toLocaleString('id-ID') : '-');
export const ringkasAngka = (v) => {
  if (typeof v !== 'number') return '-';
  if (v >= 1e6) return (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  if (v >= 1e3) return (v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' rb';
  return String(v);
};
export const tanggal = (s) => (s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

export function Salin({ teks, label = 'Salin' }) {
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(teks);
        toast('Disalin ke papan klip');
      }}
    >
      {label}
    </button>
  );
}

export function Memuat({ galat }) {
  return <p className="redup">{galat ? `Gagal memuat: ${galat}` : 'Memuat...'}</p>;
}
