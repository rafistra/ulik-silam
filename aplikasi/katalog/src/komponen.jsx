import React, { useEffect, useState } from 'react';

// ---------- data dan toast (dari data.jsx) ----------
export { useData, useRender, kirim, toast, dengarAlat, dengarRapikanClaude } from './data.jsx';
// ---------- jenis cerita (varian kontrak episode) ----------
// Warna dari token lapis-* merek kanal (variabel --jenis-* di gaya.css).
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

/** Pil jenis cerita (pengganti label lapisan di katalog; tidak tampil di video). */
export function JenisCerita({ nama }) {
  if (!nama) return null;
  return (
    <span className="chip" style={{ color: WARNA_JENIS[nama] || 'var(--color-text-muted)' }}>
      {IKON_JENIS[nama] && (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
          {IKON_JENIS[nama]}
        </svg>
      )}
      {nama}
    </span>
  );
}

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
export const tanggal = (s) => (s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

/** 80 dtk → "1 menit 20 detik". */
export const lamaWaktu = (ms) => {
  const d = Math.max(0, Math.floor(ms / 1000));
  return d < 60 ? `${d} detik` : `${Math.floor(d / 60)} menit ${d % 60} detik`;
};

/**
 * Pesan dan bilah satu tugas render (dari useRender). Sebelum jumlah frame diketahui (merenggangkan klip, bundling)
 * bilahnya bergerak tanpa persentase, dan lama waktu terus berdetak supaya terlihat bahwa render berjalan.
 */
export function ProgresRender({ t }) {
  const jalan = t.status === 'jalan';
  const [kini, setKini] = useState(Date.now());
  useEffect(() => {
    if (!jalan) return undefined;
    setKini(Date.now());
    const id = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(id);
  }, [jalan, t.mulai]);
  const persen = t.total > 0 ? Math.round((100 * t.selesai) / t.total) : null;
  const siap = jalan && persen === null;
  const pesan = t.status === 'tunggu' ? 'Menunggu' : siap && !/^menyiapkan/i.test(t.pesan) ? `Menyiapkan: ${t.pesan}` : t.pesan;
  return (
    <div className="form-tegak">
      <p className={`kecil ${t.status === 'gagal' ? 'teks-bahaya' : t.status === 'selesai' ? 'teks-sukses' : ''}`} role="status">{pesan}</p>
      {jalan && (
        <div className={`batang${siap ? ' tak-tentu' : ''}`} role="progressbar" aria-label="Progres render" aria-valuemin={0} aria-valuemax={100} aria-valuenow={persen ?? undefined}>
          <i style={siap ? undefined : { width: `${persen}%` }} />
        </div>
      )}
      {jalan && <p className="kecil redup" style={{ fontVariantNumeric: 'tabular-nums' }}>{lamaWaktu(kini - t.mulai)} sejak tombol ditekan</p>}
    </div>
  );
}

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
