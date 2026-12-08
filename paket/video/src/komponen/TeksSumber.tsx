import React from 'react';

/** Tautan markdown di Sumber (`[Kontan](https://...)`) tampil sebagai teksnya saja; URL tidak muat di kartu. */
const tanpaTautan = (s: string) => s.replace(/\[([^\]]+)\]\((?:<[^>]*>|[^)]*)\)/g, '$1');

/**
 * Teks Sumber kartu (Ulikan, Jejak): tautan markdown jadi teksnya, dan judul berkala bertanda `*...*`
 * (misalnya `*Jurnal Analisis Sosial*`) tampil miring tanpa tanda bintangnya.
 */
export const TeksSumber: React.FC<{ teks: string }> = ({ teks }) => {
  const bagian = tanpaTautan(teks).split(/\*([^*\n]+)\*/g);
  return (
    <>
      {bagian.map((b, i) => (i % 2 === 1 ? <em key={i} style={{ fontStyle: 'italic', paddingRight: '0.06em' }}>{b}</em> : <React.Fragment key={i}>{b}</React.Fragment>))}
    </>
  );
};
