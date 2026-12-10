// Normalisasi kenyaringan audio ke −16 LUFS (puncak −1,5 dBTP), dua lintasan loudnorm.
import { ffmpeg } from './ffmpeg.mjs';

const targetTp = (tp) => `I=-16:TP=${tp}:LRA=11`;
const ambilJson = (s) => JSON.parse(s.slice(s.lastIndexOf('{'), s.lastIndexOf('}') + 1));

/**
 * Lintasan pertama: ukur kenyaringan audio sebuah berkas.
 * @param {string} berkas
 * @returns {{ input_i: string, input_tp: string, input_lra: string, input_thresh: string, target_offset: string }}
 */
export function ukurKenyaringan(berkas, tp = -1.5) {
  return ambilJson(ffmpeg(['-hide_banner', '-i', berkas, '-vn', '-af', `loudnorm=${targetTp(tp)}:print_format=json`, '-f', 'null', '-']).stderr);
}

/**
 * Normalkan audio `masuk` ke −16 LUFS dan tulis ke `keluar` (AAC 256k, 48 kHz, +faststart).
 * @param {string} masuk
 * @param {string} keluar
 * @param {{ salinVideo?: boolean, tp?: number, audio?: 'aac'|'pcm' }} [opsi] salinVideo true: video disalin tanpa encode ulang;
 *   false: video di-encode ulang libx264 CRF 18 yuv420p. tp: batas true peak (dBTP, bawaan -1.5).
 *   audio 'pcm': pcm_s16le 48 kHz (antara lossless; keluar harus .mkv/.mov); 'aac' (bawaan): AAC 256k + faststart.
 * @returns {{ kode: number, stderr: string }}
 */
export function normalkan(masuk, keluar, { salinVideo = true, tp = -1.5, audio = 'aac' } = {}) {
  const u = ukurKenyaringan(masuk, tp);
  const filter = `loudnorm=${targetTp(tp)}:measured_I=${u.input_i}:measured_TP=${u.input_tp}:measured_LRA=${u.input_lra}:measured_thresh=${u.input_thresh}:offset=${u.target_offset}:linear=true:print_format=json`;
  const video = salinVideo ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p'];
  const r = ffmpeg(['-hide_banner', '-y', '-i', masuk, '-map', '0:v', '-map', '0:a', ...video, '-af', filter, '-ar', '48000', ...(audio === 'pcm' ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart']), keluar]);
  return { kode: r.kode, stderr: r.stderr };
}
