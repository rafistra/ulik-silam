// Pemanggil Remotion CLI (npx remotion ...) dengan penguraian progres; dipakai render.mjs dan gabung.
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

/**
 * Jalankan `npx remotion <args>` di folder paket/video.
 * @param {string[]} args argumen Remotion (mis. ['render', 'src/index.ts', ...])
 * @param {{ json?: boolean, lapor?: (jenis: string, isi: object) => void, browser?: string }} [opsi]
 *   json: progres dilaporkan lewat `lapor` sebagai baris JSON; tanpa json, keluaran Remotion dicetak apa adanya.
 *   browser: path Chrome (--browser-executable).
 * @returns {Promise<number>} kode keluar proses
 */
export function jalankanRemotion(args, { json = false, lapor = () => {}, browser } = {}) {
  const tambahan = browser ? [`--browser-executable=${browser}`] : [];
  return new Promise((ok) => {
    const p = spawn(npx, ['remotion', ...args, ...tambahan], { cwd: DIR, shell: process.platform === 'win32' });
    let sisa = '';
    const baca = (b) => {
      sisa += b.toString();
      const baris = sisa.split(/\r?\n|\r/);
      sisa = baris.pop();
      for (const l of baris) {
        const m = l.match(/Rendered (\d+)\/(\d+)|Rendering frames.*?(\d+)\/(\d+)/i) || l.match(/(\d+)\/(\d+)/);
        if (json && m) lapor('progres', { selesai: +(m[1] || m[3]), total: +(m[2] || m[4]) });
        else if (!json && l.trim()) console.log(l);
        else if (json && /error|galat|peringatan|warning/i.test(l)) lapor('log', { pesan: l });
      }
    };
    p.stdout.on('data', baca);
    p.stderr.on('data', baca);
    p.on('close', ok);
  });
}
