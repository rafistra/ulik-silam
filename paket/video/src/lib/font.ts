// Font lokal (woff2 dari @fontsource, lisensi OFL). Tidak memakai @remotion/google-fonts agar render tanpa internet.
// Berkas font berasal dari merek/<kanal>/font dan disalin siapkan.mjs ke font/ di aset proyek. Daftar per gaya video.
import { loadFont } from '@remotion/fonts';
import { urlAset } from './data';
import { GAYA_BAWAAN, type Gaya } from './merek';

type Font = { family: string; berkas: string; weight: string; style: string };

const FONT: Record<Gaya, Font[]> = {
  pelita: [
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  'nyala-pucat': [
    { family: 'IM Fell English', berkas: 'im-fell-english-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { family: 'IM Fell English', berkas: 'im-fell-english-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { family: 'Oswald', berkas: 'oswald-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Oswald', berkas: 'oswald-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-700-italic.woff2', weight: '700', style: 'italic' },
    { family: 'Archivo', berkas: 'archivo-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
};

/** Daftar font satu gaya (tanpa gaya = gaya bawaan). */
export function daftarFont(gaya?: string | null): Font[] {
  const d = FONT[(gaya || GAYA_BAWAAN) as Gaya];
  if (!d) throw new Error(`Gaya video tidak dikenal: ${gaya}`);
  return d;
}

const dimuat = new Map<string, Promise<unknown>>();
/**
 * Muat font gaya dari folder font/ di aset proyek (atau dari `basisFont` bila diisi, misalnya /media/merek/<kanal>/font
 * di katalog).
 */
export function muatFont(basisFont?: string | null, gaya?: string | null) {
  const kunci = `${gaya || GAYA_BAWAAN}|${basisFont || ''}`;
  if (!dimuat.has(kunci))
    dimuat.set(
      kunci,
      Promise.all(
        daftarFont(gaya).map((x) =>
          loadFont({ family: x.family, url: basisFont ? `${basisFont}/${x.berkas}` : urlAset(`font/${x.berkas}`), weight: x.weight, style: x.style, format: 'woff2' }),
        ),
      ),
    );
  return dimuat.get(kunci)!;
}
