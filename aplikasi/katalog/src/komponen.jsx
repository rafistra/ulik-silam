import React from 'react';

// ---------- data, toast, kanal (dipindah ke data.jsx dan kanal.jsx) ----------
export { useData, useRender, kirim, toast, dengarAlat, dengarRapikanClaude } from './data.jsx';
import { useKanal } from './kanal.jsx';

/** Kanal aktif sebagai [id, pilih]; 'semua' untuk semua kanal. */
export function useAkun() {
  const { aktif, pilihAktif } = useKanal();
  return [aktif, pilihAktif];
}
/** Nama kanal dari registri. */
export function useNamaKanal() {
  const { cari } = useKanal();
  return (id) => cari(id)?.nama || id;
}
// Sementara untuk halaman lama (Papan, Katalog, Identitas) sampai diganti halaman baru.
export const AKUN = [
  ['semua', 'Semua'],
  ['ulik-silam', 'Ulik Silam'],
  ['ulik-malam', 'Ulik Malam'],
];
export const NAMA_AKUN = { 'ulik-silam': 'Ulik Silam', 'ulik-malam': 'Ulik Malam' };
export function Toast() {
  return null;
}

/** Proyek cocok dengan pilihan kanal. */
export const cocokAkun = (p, akun) => akun === 'semua' || p.kanal === akun || p.akun === akun;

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
