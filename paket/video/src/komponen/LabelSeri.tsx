import React from 'react';
import { SERI } from '../data/proyek';
import { TIPE, WARNA, ZONA } from '../lib/merek';

/** Teks label seri: `NAMA SERI - EPISODE N` (huruf kapital dari gaya); tanpa nomor episode = nama seri saja. */
export const teksLabelSeri = (seri: NonNullable<typeof SERI>) => (seri.episode != null ? `${seri.nama} - Episode ${seri.episode}` : seri.nama);

/**
 * Label seri Ulik Malam di 3 detik pertama (pengganti label lapisan; README LabelSeri sistem desain Ulik Malam):
 * tepat di bawah `aman-atas`, rata `aman-kiri`, gaya `label`, warna `tinta`, tanpa ikon dan tanpa kotak.
 * Pewaktuan pudar masuk/keluar dipasang pemanggil (sama dengan label lapisan).
 */
export const LabelSeri: React.FC<{ opacity?: number }> = ({ opacity = 1 }) =>
  SERI && SERI.nama ? (
    <div style={{ position: 'absolute', left: ZONA.kiri, right: ZONA.kanan, top: ZONA.atas, ...TIPE.label, color: WARNA.tinta, opacity }}>
      {teksLabelSeri(SERI)}
    </div>
  ) : null;
