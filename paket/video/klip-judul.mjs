// Klip video adegan pertama yang harus terus bergerak di bawah kartu judul (gabung.mjs dan render.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from './ffmpeg.mjs';
import { detikKlipJudul } from './gabungan.mjs';

const mtime = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
const durasi = (f) => {
  const m = ffmpeg(['-hide_banner', '-i', f]).stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
};

/**
 * Klip adegan pertama harus cukup panjang untuk adegannya plus kartu judul. Bila kurang, dibuat versi renggang di
 * `ilustrasi/gabungan/adegan-NN.mp4` (klip aslinya tidak diubah); versi yang sudah ada dan cukup panjang dipakai lagi.
 * Mengubah `data.aset` di tempat; melempar galat bila ffmpeg gagal.
 */
export function renggangkanKlipPertama(data, akar, info = () => {}) {
  const a = data.adegan[0];
  const detik = data.aset.klip[a.nomor];
  if (!detik || !data.aset.narasi[a.nomor]) return;
  const butuh = detikKlipJudul(durasi(path.join(akar, data.aset.narasi[a.nomor])), data.setelan.JEDA_ADEGAN, a.hening, (data.proyek.gabungan?.kartu?.durasi ?? 60) / 30);
  if (!(detik < butuh)) return;
  const sumber = path.join(akar, data.aset.ilustrasi[a.nomor]);
  const rel = `ilustrasi/gabungan/adegan-${String(a.nomor).padStart(2, '0')}.mp4`;
  const tujuan = path.join(akar, rel);
  if (!(mtime(tujuan) > mtime(sumber) && durasi(tujuan) >= butuh - 0.1)) {
    fs.mkdirSync(path.dirname(tujuan), { recursive: true });
    info(`klip adegan ${a.nomor} direnggangkan ${detik.toFixed(1)} → ${butuh.toFixed(1)} dtk untuk kartu judul.`);
    // minterpolate membuang beberapa frame di ujung klip; tanpa cadangan hasilnya kurang dari `butuh` dan direnggangkan ulang di setiap render dan Studio.
    const r = ffmpeg(['-hide_banner', '-y', '-i', sumber, '-an', '-vf', `setpts=${((butuh + 0.4) / detik).toFixed(4)}*PTS,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`, '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', tujuan]);
    if (r.kode !== 0) throw new Error(`Merenggangkan klip adegan ${a.nomor} gagal:\n${r.stderr.slice(-800)}`);
  }
  data.aset.ilustrasi[a.nomor] = rel;
  data.aset.klip[a.nomor] = durasi(tujuan);
}
