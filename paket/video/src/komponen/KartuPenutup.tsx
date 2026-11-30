import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import type { Gerak } from '../data/adegan';
import { KARTU_PENUTUP, SERI } from '../data/proyek';
import { TEPI_GELAP } from '../data/setelan';
import { CAHAYA_FILTER, KARTU as K, TIPE, WARNA, ZONA } from '../lib/merek';
import { TepiGelap } from './Efek';
import { GradasiBawah } from './GradasiBawah';
import { Ilustrasi } from './Ilustrasi';
import { Tanda } from './Tanda';

const tanpaTautan = (s: string) => s.replace(/\[([^\]]+)\]\((?:<[^>]*>|[^)]*)\)/g, '$1');

/**
 * Kartu penutup Ulik Malam (3,5 dtk, README KartuBersambung/KartuJejak sistem desain): ilustrasi adegan terakhir terus
 * bergerak pelan, diberi tepi gelap (selalu menyala), diredupkan `latar` 0,8 dan diburamkan 8 px; di atasnya tanpa kotak:
 * garis bara 96 × 4 → penanda (`label`, bara-teks) → teks (`isi`, tinta) → sumber Jejak (`keterangan`, tinta-redup) →
 * nama seri (`label`, tinta-redup). Tanda Nyala Pucat 120 px dengan pendar-mata di tengah, 520 px dari bawah, tanpa wordmark.
 * Seluruh layar memudar ke latar di 1 detik terakhir.
 *
 * Bersambung: `BERSAMBUNG - EPISODE N+1` (episode berikutnya). Jejak: `JEJAK` (episode terakhir).
 */
export const KartuPenutup: React.FC<{
  ilustrasi: {
    nomor: number;
    src: string | null;
    gerak: Gerak;
    visual: string;
    kbMulai: number;
    kbAkhir: number;
    klip?: { detik: number; frameAwal?: number } | null;
  };
  /** Frame global saat kartu mulai, untuk melanjutkan Ken Burns. */
  mulai: number;
}> = ({ ilustrasi, mulai }) => {
  const f = useCurrentFrame();
  const kemajuan = (mulai + f - ilustrasi.kbMulai) / (ilustrasi.kbAkhir - ilustrasi.kbMulai);
  const redup = interpolate(f, [0, K.framePeredup], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const masuk = interpolate(f, [0, K.frameMasuk], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const pudar = interpolate(f, [K.durasi - K.pudarAkhir, K.durasi], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  // Gradasi bawah adegan berhenti saat kartu mulai; dipudarkan seiring peredup naik (sama dengan KartuUlikan).
  const alfaBayang = parseInt(WARNA.bayang.slice(7, 9), 16) / 255;
  const p = K.peredup * redup;
  const gradasi = Math.min(1, Math.max(0, (1 - (1 - alfaBayang) / (1 - p)) / alfaBayang));

  const kartu = KARTU_PENUTUP;
  const jejak = kartu?.jenis === 'Jejak';
  const berikut = SERI?.episode != null ? SERI.episode + 1 : null;
  const penanda = jejak ? 'Jejak' : berikut != null ? `Bersambung - Episode ${berikut}` : 'Bersambung';
  const sumber = kartu?.sumber?.trim() ?? '';
  const adaSumber = jejak && sumber !== '' && sumber !== '-';
  return (
    <AbsoluteFill>
      <Ilustrasi {...ilustrasi} kemajuan={kemajuan} blur={K.blur * redup} />
      {TEPI_GELAP > 0 ? <TepiGelap kuat={TEPI_GELAP} /> : null}
      <GradasiBawah opacity={gradasi} />
      <AbsoluteFill style={{ background: WARNA.latar, opacity: p }} />
      <div
        style={{
          position: 'absolute',
          left: ZONA.kiri,
          right: ZONA.kanan,
          top: K.atas,
          display: 'flex',
          flexDirection: 'column',
          gap: K.jarak,
          opacity: masuk,
          transform: `translateY(${(1 - masuk) * K.naik}px)`,
        }}
      >
        <div style={{ width: K.lebarGaris, height: K.tebalGaris, background: WARNA.bara, marginBottom: K.jarakGaris }} />
        <div style={{ ...TIPE.label, color: WARNA.aksenTeks }}>{penanda}</div>
        {kartu?.teks ? <div style={{ ...TIPE.isi, color: WARNA.tinta, textWrap: 'pretty' }}>{kartu.teks}</div> : null}
        {adaSumber ? <div style={{ ...TIPE.keterangan, color: WARNA.tintaRedup }}>Sumber: {tanpaTautan(sumber)}</div> : null}
        {SERI?.nama ? <div style={{ ...TIPE.label, color: WARNA.tintaRedup }}>{SERI.nama}</div> : null}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: K.logoDariBawah, display: 'flex', justifyContent: 'center', opacity: masuk }}>
        <Tanda ukuran={K.tanda} style={{ filter: CAHAYA_FILTER }} />
      </div>
      <AbsoluteFill style={{ background: WARNA.latar, opacity: pudar }} />
    </AbsoluteFill>
  );
};
