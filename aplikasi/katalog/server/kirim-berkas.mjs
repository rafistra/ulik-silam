// Pengirim berkas media katalog, dengan dukungan Range.
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.opus': 'audio/ogg',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.woff2': 'font/woff2', '.json': 'application/json',
};

// pipeline menutup berkas saat pemutar memutus sambungan; dengan .pipe() berkas tetap terkunci dan render ulang gagal (EPERM).
const alirkan = (aliran, res) => pipeline(aliran, res, () => {});

export function kirimBerkas(req, res, file) {
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.statusCode = 404;
    return res.end('Tidak ditemukan');
  }
  const st = fs.statSync(file);
  const tipe = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.setHeader('Content-Type', tipe);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Last-Modified', new Date(st.mtimeMs).toUTCString());
  const range = req.headers.range && req.headers.range.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const awal = range[1] ? +range[1] : 0;
    const akhir = range[2] ? Math.min(+range[2], st.size - 1) : st.size - 1;
    if (awal >= st.size) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${st.size}`);
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${awal}-${akhir}/${st.size}`);
    res.setHeader('Content-Length', akhir - awal + 1);
    return alirkan(fs.createReadStream(file, { start: awal, end: akhir }), res);
  }
  res.setHeader('Content-Length', st.size);
  alirkan(fs.createReadStream(file), res);
}
