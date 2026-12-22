// Komponen dan pembantu bersama halaman baru: tahap, waktu, salin, dialog, menu pindah tahap.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Menu } from '@base-ui/react/menu';
import { kirim, toast, toastTulis, toastGalat } from './data.jsx';
import { pergi, Tautan } from './rute.jsx';

export const TAHAP = ['Bank ide', 'Brief', 'Naskah terverifikasi', 'Aset', 'Rakit & render', 'Tayang', 'Evaluasi'];
export const TAHAP_SLOT = ['Aset', 'Rakit & render'];
export const BATAS_SLOT = 2;
/** id alamat tahap: "Rakit & render" → "rakit-render". */
export const idTahap = (t) => t.toLowerCase().replace(/&/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
export const tahapDariId = (id) => TAHAP.find((t) => idTahap(t) === id) || null;
export const diSlot = (p) => TAHAP_SLOT.includes(p.tahap) && p.format !== 'Gabungan';

/** "3 hari lalu" dan sejenisnya. */
export function waktuRelatif(iso, kini = Date.now()) {
  if (!iso) return 'belum ada';
  const d = (kini - new Date(iso).getTime()) / 1000;
  if (d < 60) return 'baru saja';
  if (d < 3600) return `${Math.floor(d / 60)} menit lalu`;
  if (d < 86400) return `${Math.floor(d / 3600)} jam lalu`;
  const h = Math.floor(d / 86400);
  if (h < 31) return `${h} hari lalu`;
  if (h < 365) return `${Math.floor(h / 30)} bulan lalu`;
  return `${Math.floor(h / 365)} tahun lalu`;
}
export const tanggalLengkap = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) : '');
/** Selisih hari dari tanggal YYYY-MM-DD ke hari ini. */
export const hariSejak = (tgl, kini = Date.now()) => (tgl ? Math.floor((kini - new Date(`${tgl}T00:00:00`).getTime()) / 86400000) : null);
/** Keterangan sejak tayang: "hari ini", "kemarin", "5 hari lalu", atau "3 hari lagi" bila tanggalnya belum tiba. */
export const sejakHari = (n) => (n === 0 ? 'hari ini' : n === 1 ? 'kemarin' : n > 0 ? `${n} hari lalu` : `${-n} hari lagi`);
/** Angka dengan pemisah ribuan titik ("12.480"). */
/** Pemisah tipis antarinformasi dalam satu baris (garis tegak, bukan karakter). */
export const Pisah = () => <span className="pisah" aria-hidden="true" />;
/** Untuk flatMap: selipkan Pisah di antara butir larik. */
export const selaPisah = (x, i) => (i ? [<Pisah key={`pisah-${i}`} />, x] : [x]);
export const ribuan = (v) => (v == null ? 'belum ada' : Number(v).toLocaleString('id-ID'));

/** Tombol salin: label "Tersalin" 2 detik; gagal → toast petunjuk salin manual. */
export function TombolSalin({ teks, label = 'Salin', className = '', ...sisa }) {
  const [ok, setOk] = useState(false);
  const t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button
      type="button"
      className={className}
      {...sisa}
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(typeof teks === 'function' ? teks() : teks);
          setOk(true);
          clearTimeout(t.current);
          t.current = setTimeout(() => setOk(false), 2000);
        } catch {
          toast('Tidak bisa menyalin. Pilih teks lalu salin manual.', { galat: true });
        }
      }}
    >
      {ok ? 'Tersalin' : label}
    </button>
  );
}

/** Dialog konfirmasi (§2.4). `aksi`: label tombol utama; `bahaya`: tombol berwarna danger. */
export function DialogKonfirmasi({ buka, judul, isi, aksi, batal = 'Batal', bahaya = false, onAksi, onTutup, sibuk = false, tanpaAksi = false, lebar = false }) {
  return (
    <AlertDialog.Root open={buka} onOpenChange={(v) => !v && onTutup?.()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="latar-dialog" />
        <AlertDialog.Popup className={lebar ? 'dialog lebar' : 'dialog'}>
          <AlertDialog.Title>{judul}</AlertDialog.Title>
          {isi && <AlertDialog.Description render={<div />}>{isi}</AlertDialog.Description>}
          <div className="aksi-dialog">
            <AlertDialog.Close render={<button type="button" />}>{tanpaAksi ? 'Tutup' : batal}</AlertDialog.Close>
            {!tanpaAksi && (
              <button type="button" className={bahaya ? 'bahaya' : 'utama'} disabled={sibuk} onClick={onAksi}>
                {aksi}
              </button>
            )}
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/**
 * Alur pindah tahap lewat gerbang server (§1.10). Mengembalikan [pindah, elemenDialog].
 * pindah(proyek, ke, { tambahan, sesudah, gagal }) → Promise<boolean>.
 */
export function usePindahTahap() {
  const [dialog, setDialog] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const kirimTahap = useCallback(async (p, ke, opsi, konfirmasi) => {
    const r = await fetch(`/api/proyek/${p.slug}/tahap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ke, konfirmasi, ...(opsi.tambahan || {}) }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) {
      toastTulis(`${p.judul} dipindah ke ${ke}`, d);
      opsi.sesudah?.(d);
      return true;
    }
    if (d.tolak) {
      setDialog({ tolak: true, judul: `Tidak bisa pindah ke ${ke}`, isi: d.tolak, p });
      opsi.gagal?.();
      return false;
    }
    if (d.konfirmasi) {
      setDialog({ judul: d.konfirmasi.kode === 'mundur' ? d.konfirmasi.pesan : `Pindahkan ${p.judul} ke ${ke}?`, isi: d.konfirmasi.kode === 'mundur' ? null : { pesan: d.konfirmasi.pesan }, aksi: d.konfirmasi.label, lanjut: () => kirimTahap(p, ke, opsi, true), batal: opsi.gagal });
      return false;
    }
    throw Object.assign(new Error(d.galat || r.statusText), { konflik: !!d.konflik });
  }, []);
  const pindah = useCallback(
    async (p, ke, opsi = {}) => {
      try {
        return await kirimTahap(p, ke, opsi, false);
      } catch (e) {
        toastGalat(e);
        opsi.gagal?.();
        return false;
      }
    },
    [kirimTahap],
  );
  const el = dialog && (
    <DialogKonfirmasi
      buka
      judul={dialog.judul}
      tanpaAksi={dialog.tolak}
      isi={
        dialog.isi && (
          <>
            <p>{dialog.isi.pesan}</p>
            {dialog.isi.tautan && (
              <p>
                <Tautan href={dialog.isi.tautan} onClick={() => setDialog(null)}>
                  Lihat masalah
                </Tautan>
              </p>
            )}
          </>
        )
      }
      aksi={dialog.aksi}
      sibuk={sibuk}
      onTutup={() => {
        dialog.batal?.();
        setDialog(null);
      }}
      onAksi={async () => {
        setSibuk(true);
        try {
          await dialog.lanjut();
        } catch (e) {
          toastGalat(e);
        }
        setSibuk(false);
        setDialog(null);
      }}
    />
  );
  return [pindah, el];
}

/** Menu "Pindah tahap": tujuh tahap, tahap sekarang ditandai dan disabled. */
export function MenuPindahTahap({ proyek, onPilih, label = 'Pindah tahap', kecil = true, ikon = false, sebagaiTahap = false }) {
  // sebagaiTahap: pemicu berupa pil tahap sekarang (dengan panah), jadi status dan cara mengubahnya satu kontrol.
  if (sebagaiTahap)
    return (
      <Menu.Root>
        <Menu.Trigger render={<button type="button" className="pil-tahap besar pemicu-tahap" aria-label={`Tahap: ${proyek.tahap}. ${label}`} title={label} />}>
          {proyek.tahap}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="end">
            <Menu.Popup className="menu-melayang">
              {TAHAP.map((t) => (
                <Menu.Item key={t} disabled={t === proyek.tahap} className="item-menu" onClick={() => onPilih(t)}>
                  {t === proyek.tahap ? `✓ ${t}` : t}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    );
  const pemicu = ikon ? (
    <button type="button" className="tombol-ikon kecil" aria-label={`${label}: ${proyek.judul || proyek.slug}`} title={label} onClick={(e) => e.stopPropagation()} />
  ) : (
    <button type="button" className={kecil ? 'kecil' : ''} onClick={(e) => e.stopPropagation()} />
  );
  return (
    <Menu.Root>
      <Menu.Trigger render={pemicu}>
        {ikon ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
          </svg>
        ) : (
          label
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align="end">
          <Menu.Popup className="menu-melayang">
            {TAHAP.map((t) => (
              <Menu.Item key={t} disabled={t === proyek.tahap} className="item-menu" onClick={() => onPilih(t)}>
                {t === proyek.tahap ? `✓ ${t}` : t}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Pegangan seret (enam titik). Tanpa `aktif` hanya mengisi tempat agar baris tetap sejajar. */
export function Pegangan({ aktif = true }) {
  return (
    <span className={`pegangan${aktif ? '' : ' mati'}`} aria-hidden="true">
      <svg viewBox="0 0 12 18">
        {[3, 9].flatMap((x) => [3, 9, 15].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
      </svg>
    </span>
  );
}

/** Tombol tutup panel dan pemberitahuan. */
export function TombolTutup({ label = 'Tutup', onClick }) {
  return (
    <button type="button" className="tombol-ikon tombol-tutup" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

/** Pilihan satu dari beberapa: `pilihan` = [[id, label, title?], ...]. */
export function Pengalih({ label, labelledby, pilihan, nilai, onPilih, penuh = false, disabled = false }) {
  return (
    <div role="radiogroup" aria-label={label} aria-labelledby={labelledby} className={`pengalih${penuh ? ' penuh' : ''}`}>
      {pilihan.map(([id, nama, title]) => (
        <button key={id} type="button" role="radio" aria-checked={nilai === id} title={title} disabled={disabled} className={nilai === id ? 'aktif' : ''} onClick={() => onPilih(id)}>
          {nama}
        </button>
      ))}
    </div>
  );
}

/** Muat, kosong, galat baku (§2.4). */
export function KotakGalat({ pesan, onCoba }) {
  return (
    <div className="kotak-galat" role="alert">
      <span>{pesan}</span>
      {onCoba && (
        <button type="button" onClick={onCoba}>
          Coba Lagi
        </button>
      )}
    </div>
  );
}
export function Kosong({ judul, keterangan, children }) {
  return (
    <div className="kosong-baku">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M4 9h16" />
      </svg>
      <p className="h3">{judul}</p>
      {keterangan && <p className="redup">{keterangan}</p>}
      {children}
    </div>
  );
}
export function Kerangka({ baris = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }} aria-busy="true" aria-label="Memuat">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="kerangka-abu" />
      ))}
    </div>
  );
}

/** Perintah claude untuk merevisi KONSEP.md dengan skill kanal (FR-DTL-011). */
export function perintahSkill(skill, slug, masalah) {
  const daftar = masalah.map((m, i) => `${i + 1}. ${m.pesan}${m.baris ? ` (baris ${m.baris})` : ''}`).join('\n');
  const tugas = `Pakai skill ${skill} untuk merevisi proyek/${slug}/KONSEP.md agar lolos kontrak. Masalah:\n${daftar}`;
  return `claude '${tugas.replace(/'/g, `'\\''`)}'`;
}

export { pergi };
