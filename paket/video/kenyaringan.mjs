// Normalisasi kenyaringan audio ke −16 LUFS (puncak −1,5 dBTP), dua lintasan loudnorm.
import { ffmpeg } from './ffmpeg.mjs';

const TARGET = 'I=-16:TP=-1.5:LRA=11';
const ambilJson = (s) => JSON.parse(s.slice(s.lastIndexOf('{'), s.lastIndexOf('}') + 1));

/**
 * Lintasan pertama: ukur kenyaringan audio sebuah berkas.
 * @param {string} berkas
 * @returns {{ input_i: string, input_tp: string, input_lra: string, input_thresh: string, target_offset: string }}
 */
export function ukurKenyaringan(berkas) {
  return ambilJson(ffmpeg(['-hide_banner', '-i', berkas, '-vn', '-af', `loudnorm=${TARGET}:print_format=json`, '-f', 'null', '-']).stderr);
}

/**
 * Normalkan audio `masuk` ke −16 LUFS dan tulis ke `keluar` (AAC 256k, 48 kHz, +faststart).
 * @param {string} masuk
 * @param {string} keluar
 * @param {{ salinVideo?: boolean }} [opsi] salinVideo true: video disalin tanpa encode ulang;
 *   false: video di-encode ulang libx264 CRF 18 yuv420p.
 * @returns {{ kode: number, stderr: string }}
 */
export function normalkan(masuk, keluar, { salinVideo = true } = {}) {
  const u = ukurKenyaringan(masuk);
  const filter = `loudnorm=${TARGET}:measured_I=${u.input_i}:measured_TP=${u.input_tp}:measured_LRA=${u.input_lra}:measured_thresh=${u.input_thresh}:offset=${u.target_offset}:linear=true:print_format=json`;
  const video = salinVideo ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p'];
  const r = ffmpeg(['-hide_banner', '-y', '-i', masuk, '-map', '0:v', '-map', '0:a', ...video, '-af', filter, '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', keluar]);
  return { kode: r.kode, stderr: r.stderr };
}
