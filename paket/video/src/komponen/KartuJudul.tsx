import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { DURASI_KARTU_JUDUL, PUDAR_JUDUL, type KartuJudulGabungan } from '../lib/gabungan';
import { GAYA, TIPE, WARNA, ZONA } from '../lib/merek';

/** Tulisan kartu judul video gabungan (penanda opsional, judul, keterangan) di atas ilustrasi yang diredupkan; tanpa logo. */
export const KartuJudul: React.FC<{ kartu: KartuJudulGabungan }> = ({ kartu }) => {
  const f = useCurrentFrame();
  const lama = kartu.durasi ?? DURASI_KARTU_JUDUL;
  const opacity = interpolate(
    f,
    [0, PUDAR_JUDUL, lama - PUDAR_JUDUL * 2, lama - PUDAR_JUDUL],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const malam = GAYA === 'nyala-pucat';
  return (
    <AbsoluteFill>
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
        {kartu.penanda ? <div style={{ ...TIPE.label, color: malam ? WARNA.tinta : WARNA.pelita }}>{kartu.penanda}</div> : null}
        <div
          style={{
            ...TIPE.judulSampul,
            color: WARNA.tinta,
            textWrap: 'balance',
            ...(malam ? {} : { paddingBottom: 28, marginBottom: -28 }),
          }}
        >
          {kartu.judul}
        </div>
        {kartu.keterangan ? <div style={{ ...TIPE.keterangan, color: WARNA.tinta }}>{kartu.keterangan}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
