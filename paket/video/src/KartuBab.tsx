import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { DURASI_BAB, PUDAR_BAB } from './lib/gabungan';
import { muatFont } from './lib/font';
import { AKUN, pasangMerek, TIPE, WARNA, ZONA, type Akun } from './lib/merek';

export type PropsBab = {
  akun: Akun;
  penanda: string;
  judul: string;
  keterangan: string;
  basisFont: string | null;
};

/** Kartu bab 2 detik tanpa suara di antara bagian video gabungan: penanda, judul, keterangan; tanpa logo. */
export const KartuBab: React.FC<PropsBab> = ({ akun, penanda, judul, keterangan, basisFont }) => {
  pasangMerek(akun);
  muatFont(basisFont, akun);
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, PUDAR_BAB, DURASI_BAB - PUDAR_BAB, DURASI_BAB], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const malam = AKUN === 'ulik-malam';
  return (
    <AbsoluteFill style={{ background: WARNA.latar }}>
      <div
        style={{
          position: 'absolute',
          left: ZONA.kiri,
          right: ZONA.kanan,
          top: ZONA.atas,
          bottom: ZONA.bawah,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: malam ? 18 : 20,
          opacity,
        }}
      >
        {malam ? <div style={{ width: 96, height: 4, background: WARNA.bara, marginBottom: 16 }} /> : null}
        <div style={{ ...TIPE.label, color: malam ? WARNA.tinta : WARNA.pelita }}>{penanda}</div>
        <div
          style={{
            ...TIPE.judulSampul,
            color: WARNA.tinta,
            textWrap: 'balance',
            ...(malam ? {} : { paddingBottom: 28, marginBottom: -28 }),
          }}
        >
          {judul}
        </div>
        <div style={{ ...TIPE.keterangan, color: WARNA.tintaRedup }}>{keterangan}</div>
      </div>
    </AbsoluteFill>
  );
};
