// Komposisi Remotion carousel: satu frame per slide, ditambah satu frame lembar kontak di akhir.
import React from 'react';
import { AbsoluteFill, Composition, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { Slide, LembarKontak, PLATFORM } from './Slide.jsx';

// Font dan logo kanal proyek dari data.merek (siapkan.mjs: merekCarousel), disalin ke font/ dan merek/ aset proyek.
let font = null;
const muatFont = (daftar) => (font ??= Promise.all(daftar.map((x) => loadFont({ family: x.family, url: staticFile(`font/${x.berkas}`), weight: x.weight, style: x.style, format: 'woff2' }))));
const mediaDari = (merek) => ({
  url: (rel) => staticFile(rel),
  Img,
  nama: merek.nama,
  akar: merek.akar,
  get tanda() {
    return staticFile(`merek/${merek.logo.tanda}`);
  },
  get wordmark() {
    return staticFile(`merek/${merek.logo.wordmark}`);
  },
});

function Carousel({ data, platform, draf }) {
  muatFont(data.merek.font);
  const media = mediaDari(data.merek);
  const f = useCurrentFrame();
  const c = data.carousel;
  const s = c.slide[f];
  return (
    <AbsoluteFill>
      {s ? (
        <Slide s={s} c={c} a={data.aset[s.nomor]} pl={platform} total={c.slide.length} media={media} draf={draf} />
      ) : (
        <LembarKontak c={c} aset={data.aset} pl={platform} media={media} draf={draf} />
      )}
    </AbsoluteFill>
  );
}

const metadata = async ({ props }) => {
  if (!props.data) throw new Error('Data carousel belum dikirim. Jalankan lewat: npm run carousel -- <slug>');
  await muatFont(props.data.merek.font);
  const P = PLATFORM[props.platform] || PLATFORM.tiktok;
  return { width: P.w, height: P.h, durationInFrames: props.data.carousel.slide.length + 1, fps: 1 };
};

export const Root = () => (
  <Composition id="Carousel" component={Carousel} width={1080} height={1920} fps={1} durationInFrames={1} defaultProps={{ data: null, platform: 'tiktok', draf: false }} calculateMetadata={metadata} />
);
