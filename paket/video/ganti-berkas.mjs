import fs from 'node:fs';

/**
 * Pindahkan `dari` ke `ke`, menggantikan berkas lama.
 * Windows menolak rename yang menimpa berkas yang sedang dibuka program lain (EPERM), jadi yang lama dihapus dulu.
 */
export function gantiBerkas(dari, ke) {
  fs.rmSync(ke, { force: true });
  try {
    fs.renameSync(dari, ke);
  } catch (e) {
    if (e.code !== 'EXDEV') throw e;
    fs.copyFileSync(dari, ke);
    fs.rmSync(dari);
  }
}
