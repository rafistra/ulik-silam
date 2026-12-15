import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DAFTAR_ADEGAN } from './data/adegan';
import { pasangData, type DataVideo } from './data/pasang';
import { SAMPUL_ADEGAN, TEPI_GELAP } from './data/setelan';
import { BAGIAN_SERI, JUDUL_SAMPUL, KATA_KUNCI, LABEL_SAMPUL, LAPISAN, LATAR, SERI } from './data/proyek';
import { TepiGelap } from './komponen/Efek';
import { Ilustrasi } from './komponen/Ilustrasi';
import { LabelLapisan } from './komponen/LabelLapisan';
import { teksLabelSeri } from './komponen/LabelSeri';
import { Tanda } from './komponen/Tanda';
import { ASET } from './lib/data';
import { muatFont } from './lib/font';
import { GAYA, BAYANGAN_TEKS, TIPE, WARNA, ZONA } from './lib/merek';
import { reUtuh } from './lib/subtitle';
import { jepitPosisi, POSISI_BAWAAN, POTONG_TIKTOK, type PlatformSampul, type PosisiSampul } from './lib/sampul';

/**
 * Sampul 1080 × 1920 per platform: gambar sampul khusus (`public/ilustrasi/sampul.*`) atau ilustrasi adegan SAMPUL_ADEGAN,
 * lalu teks per akun: Ulik Silam = label lapisan, di kiri bawah bagian seri (gaya label, pelita) + latar, judul, dan tanda logo
 * (tanpa wordmark); Ulik Malam = TeksSampulMalam (label seri + judul berkata kunci merah, tanpa label lapisan dan tanpa logo).
 *
 * `posisi`: gambar digeser (% kanvas) dan diperbesar sesuai seretan di katalog; celah yang terbuka diisi gambar yang sama
 * diburamkan. `platform` "tiktok": label lapisan turun ke dalam potongan 3:4 grid profil TikTok (POTONG_TIKTOK).
 */
/** Judul sampul dengan kemunculan pertama kata kunci episode dalam bara-teks (satu-satunya merah di sampul Ulik Malam). */
function judulBerkunci(judul: string, kunci: string | null): React.ReactNode {
  if (!kunci) return judul;
  const m = reUtuh([kunci]).exec(judul);
  if (!m) return judul;
  const a = m.index;
  const z = a + m[0].length;
  return (
    <>
      {judul.slice(0, a)}
      <span style={{ color: WARNA.aksenTeks }}>{judul.slice(a, z)}</span>
      {judul.slice(z)}
    </>
  );
}

/**
 * Bagian teks sampul Ulik Malam (README Thumbnail sistem desain): adegan bertepi gelap + gradasi gelap dari tengah ke bawah,
 * label seri (`label-seri`) tepat di atas judul (jarak 18 px), judul Oswald kapital 124/124 maks. 3 baris, berakhir 520 px
 * dari bawah, kiri `aman-kiri`, kanan `aman-kanan`. Tanpa label lapisan dan tanpa logo. Sama untuk TikTok dan YouTube:
 * teks berada di antara 1020 dan 1400 px, di dalam potongan 3:4 grid profil TikTok (POTONG_TIKTOK, 240–1680 px).
 */
const TeksSampulMalam: React.FC = () => {
  const label = LABEL_SAMPUL ?? (SERI?.nama ? teksLabelSeri(SERI) : '');
  return (
    <>
      {TEPI_GELAP > 0 ? <TepiGelap kuat={TEPI_GELAP} /> : null}
      {/* Gradasi pratinjau Thumbnail: transparan sampai 45% tinggi, lalu ke latar 0,9 (E6) di bawah. */}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to bottom, transparent 45%, ${WARNA.latar}E6)` }} />
      <div style={{ position: 'absolute', left: ZONA.kiri, right: ZONA.kanan, bottom: 520, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {label ? <div style={{ ...TIPE.labelSeri, color: WARNA.tinta }}>{label}</div> : null}
        <div
          style={{
            ...TIPE.judulSampul,
            color: WARNA.tinta,
            textShadow: BAYANGAN_TEKS,
            textWrap: 'balance',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {judulBerkunci(JUDUL_SAMPUL, KATA_KUNCI)}
        </div>
      </div>
    </>
  );
};

export const Sampul: React.FC<{ data: DataVideo; platform?: PlatformSampul; posisi?: PosisiSampul }> = ({ data, platform = 'youtube', posisi = POSISI_BAWAAN }) => {
  pasangData(data);
  // Font dimuat di halaman render itu sendiri (calculateMetadata berjalan di halaman lain saat render still).
  muatFont(data.basisFont, data.proyek.gaya);
  const a = DAFTAR_ADEGAN.find((x) => x.nomor === SAMPUL_ADEGAN) ?? DAFTAR_ADEGAN[0];
  const src = ASET.sampul ?? ASET.ilustrasi(a.nomor);
  // Adegan berklip video: sampul memakai frame pertama klip.
  const detikKlip = ASET.sampul ? null : ASET.klip(a.nomor);
  const klip = detikKlip ? { detik: detikKlip, frameAwal: 0 } : null;
  const p = jepitPosisi(posisi);
  return (
    <AbsoluteFill style={{ background: WARNA.latar }}>
      <Ilustrasi nomor={a.nomor} src={src} gerak="zoom-masuk" kemajuan={0} visual={a.visual} blur={32} klip={klip} />
      <AbsoluteFill style={{ background: WARNA.latar, opacity: 0.5 }} />
      <AbsoluteFill style={{ transform: `translate(${p.x}%, ${p.y}%) scale(${p.skala})` }}>
        <Ilustrasi nomor={a.nomor} src={src} gerak="zoom-masuk" kemajuan={0} visual={a.visual} klip={klip} />
      </AbsoluteFill>
      {GAYA === 'nyala-pucat' ? <TeksSampulMalam /> : <TeksSampulSilam platform={platform} />}
    </AbsoluteFill>
  );
};

/**
 * Bagian teks sampul Ulik Silam: gradasi bayang, label lapisan, bagian seri + latar, judul, tanda logo. Margin kanan sama dengan
 * kiri (bukan `aman-kanan`): kolom tombol TikTok dan Shorts hanya ada saat video diputar, tidak di sampul.
 */
const TeksSampulSilam: React.FC<{ platform: PlatformSampul }> = ({ platform }) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 1400,
        background: `linear-gradient(to top, ${WARNA.bayang} 0%, ${WARNA.bayang} 60%, transparent 100%)`,
      }}
    />
    <LabelLapisan lapisan={LAPISAN} atas={platform === 'tiktok' ? POTONG_TIKTOK.labelAtas : undefined} />
    <div style={{ position: 'absolute', left: ZONA.kiri, right: ZONA.kiri, bottom: 520, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {BAGIAN_SERI || LATAR ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
          {BAGIAN_SERI ? <span style={{ ...TIPE.label, color: WARNA.pelita }}>{BAGIAN_SERI}</span> : null}
          {LATAR ? <span style={{ ...TIPE.keterangan, color: WARNA.tintaRedup }}>{LATAR}</span> : null}
        </div>
      ) : null}
      <div
        style={{
          ...TIPE.judulSampul,
          color: WARNA.tinta,
          textWrap: 'balance',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          // Ruang ekor huruf (g, p, y) baris terakhir: tinggi baris sama dengan ukuran huruf, jadi tanpa ini terpotong.
          paddingBottom: 28,
          marginBottom: -28,
        }}
      >
        {JUDUL_SAMPUL}
      </div>
    </div>
    <div style={{ position: 'absolute', left: ZONA.kiri, bottom: 420 }}>
      <Tanda ukuran={64} />
    </div>
  </>
);
