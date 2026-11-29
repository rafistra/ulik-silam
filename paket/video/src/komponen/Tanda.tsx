import React from 'react';
import { Img } from 'remotion';
import { ASET } from '../lib/data';
import { WARNA } from '../lib/merek';

/**
 * Tanda logo akun aktif: berkas dari `merek/<akun>/logo` yang disalin siapkan.mjs (LOGO_AKUN) ke `merek/` di folder aset
 * proyek. Ulik Silam: Mata Nyala; Ulik Malam: Nyala Pucat (tulang). Bila berkasnya hilang, tampil lingkaran bara sederhana
 * (Silam: pelita) (dan tercatat di `npm run cek`).
 */
export const Tanda: React.FC<{ ukuran: number; style?: React.CSSProperties }> = ({ ukuran, style }) =>
  ASET.tanda ? (
    <Img src={ASET.tanda} style={{ width: ukuran, height: ukuran, display: 'block', ...style }} />
  ) : (
    <div style={{ width: ukuran, height: ukuran, borderRadius: 9999, background: WARNA.bara, ...style }} />
  );

/** Wordmark akun aktif (berkas merek; tidak diketik ulang dengan font). Tanpa berkas: tidak tampil. */
export const Wordmark: React.FC<{ tinggi: number }> = ({ tinggi }) =>
  ASET.wordmark ? <Img src={ASET.wordmark} style={{ height: tinggi, width: 'auto', display: 'block' }} /> : null;
