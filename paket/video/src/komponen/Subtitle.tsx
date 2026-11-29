import React from 'react';
import { AKUN, BAYANGAN_TEKS, TIPE, WARNA, ZONA } from '../lib/merek';
import { reUtuh } from '../lib/subtitle';

/**
 * Kata kunci (utuh, bukan bagian kata lain) diwarnai aksenTeks (Silam: pelita; Malam: bara-teks).
 * `satu`: hanya kemunculan pertama yang diwarnai (Ulik Malam: paling banyak satu kata merah per layar).
 */
function warnai(teks: string, kataKunci: string[], satu = false): React.ReactNode {
  if (!kataKunci.length) return teks;
  return teks.split(reUtuh(kataKunci)).map((bag, i) =>
    i % 2 === 1 && (!satu || i === 1) ? (
      <span key={i} style={{ color: WARNA.aksenTeks }}>
        {bag}
      </span>
    ) : (
      bag
    ),
  );
}

/** Tanda hubung di antara huruf (kata ulang: kampung-kampung) diapit word joiner agar baris tidak putus di situ. */
const sambungKataUlang = (teks: string) => teks.replace(/(?<=\p{L})-(?=\p{L})/gu, '⁠-⁠');

/**
 * Potongan dialog Ulik Malam berbentuk `Nama: "kalimat"` (format kolom Narasi di skill ulik-malam-konsep; nama 1–3 kata
 * berhuruf kapital, kutip lurus atau lengkung). Potongan dialog dibuat Task 7 (subtitle.ts); di sini hanya dikenali dari bentuk teksnya.
 * Kutip penutup tidak diwajibkan, agar potongan pertama dialog panjang yang terbelah tetap menampilkan nama tokoh dengan benar.
 */
const RE_DIALOG = /^(\p{Lu}[\p{L}.'’-]*(?: \p{Lu}[\p{L}.'’-]*){0,2}):\s*(["“].*)$/u;

/** Isi subtitle: Ulik Malam menampilkan nama tokoh dialog dalam tinta-redup, kalimatnya dalam tinta. */
function isi(teks: string, kataKunci: string[]): React.ReactNode {
  if (AKUN !== 'ulik-malam') return warnai(teks, kataKunci);
  const m = teks.match(RE_DIALOG);
  if (!m) return warnai(teks, kataKunci, true);
  return (
    <>
      <span style={{ color: WARNA.tintaRedup }}>{m[1]}:</span> {warnai(m[2], kataKunci, true)}
    </>
  );
}

/** Subtitle narasi: tepat di tengah horizontal (kiri = kanan = 180 px), berakhir 460 px dari bawah. */
export const Subtitle: React.FC<{ teks: string; kataKunci: string[]; opacity?: number }> = ({ teks, kataKunci, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: ZONA.kanan,
      right: ZONA.kanan,
      bottom: ZONA.bawah,
      ...TIPE.subtitle,
      color: WARNA.tinta,
      textAlign: 'center',
      textWrap: 'balance',
      textShadow: BAYANGAN_TEKS,
      opacity,
    }}
  >
    {isi(sambungKataUlang(teks), kataKunci)}
  </div>
);
