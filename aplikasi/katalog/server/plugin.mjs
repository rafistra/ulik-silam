// Plugin Vite: API katalog, berkas media (dengan Range), dan kabar perubahan (SSE).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import * as data from './data.mjs';
import { buatPenjalan, skemaAlat } from './alat.mjs';
import { buatPemeriksa, perintahClaude, pembandingClaude, programClaude } from './claude.mjs';
import { siapkan, folderProyek } from '../../../paket/video/siapkan.mjs';
import { siapkanSampulGabungan } from '../../../paket/video/sampul-gabungan.mjs';
import { muatUlangKanal, ringkasRegistri, cssKanal, kanalProyek, cariKanal, semuaKanal } from './kanal.mjs';
import { bacaPengaturan, ubahPengaturan } from './pengaturan.mjs';
import { statusGit } from './git.mjs';
import { buatRegistriTugas } from './tugas.mjs';
import { pindahTahap, aturAntrean, periksaTautan, faktaProyek } from './tahap.mjs';
import * as seri from './seri.mjs';
import { buatAgen, daftarMasalah } from './agen.mjs';
import { buatJjcore, cadangkan } from './jjcore.mjs';
import * as sfxPustaka from './sfx-pustaka.mjs';
import { cekCue } from './musik-cek.mjs';
import { buatFlow } from './flow.mjs';
import { buatSesiFlow } from './flow-manual.mjs';
import { buatIde, PENANDA_BROWSER } from './ide.mjs';
import { skillProyek } from '../src/skill.js';

const RENDER = path.join(data.AKAR, 'paket', 'video', 'render.mjs');
const GABUNG = path.join(data.AKAR, 'paket', 'video', 'gabung.mjs');
const RENDER_CAROUSEL = path.join(data.AKAR, 'paket', 'carousel', 'render.mjs');

/** Awalan URL /media untuk folder aset proyek yang dipakai komposisi. */
function basisMedia(slug, folder) {
  const rel = path.relative(data.asetDir(), folder);
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) return '/media/aset/' + rel.split(path.sep).map(encodeURIComponent).join('/');
  return `/media/arsip/${encodeURIComponent(slug)}/public`;
}

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.opus': 'audio/ogg',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.woff2': 'font/woff2', '.json': 'application/json',
};

/** Alamat Remotion Studio (render.mjs --studio memakai port bawaan Remotion). */
const STUDIO_URL = 'http://localhost:3000';

/** Permintaan tulis hanya boleh dari halaman katalog sendiri (NFR-002); tanpa Origin (alat baris perintah) diizinkan. */
export function originSah(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = req.headers.host || '';
  return /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) && origin === `http://${host}`;
}

/** Jenis peristiwa dari path berkas yang berubah (relatif terhadap folder pantau). */
export function jenisPeristiwa(berkas) {
  const [akar, kedua] = berkas.split(/[\\/]/);
  if (akar === 'proyek') return { jenis: 'proyek', slug: kedua || null };
  if (akar === 'seri') return { jenis: 'seri', slug: kedua || null };
  if (akar === 'pustaka') return { jenis: 'pustaka', slug: null };
  if (akar === 'kanal' || akar === 'merek') return { jenis: 'kanal', slug: kedua || null };
  return { jenis: 'aset', slug: null };
}

function kirimJson(res, kode, isi) {
  res.statusCode = kode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(isi));
}

function bacaBody(req) {
  return new Promise((ok, gagal) => {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', () => {
      try {
        ok(b ? JSON.parse(b) : {});
      } catch (e) {
        gagal(e);
      }
    });
  });
}

/** Isi permintaan mentah (unggahan berkas), dibatasi `maks` byte. */
function bacaMentah(req, maks) {
  return new Promise((ok, gagal) => {
    const bagian = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > maks) {
        gagal(Object.assign(new Error('Berkas terlalu besar.'), { status: 413 }));
        req.destroy();
      } else bagian.push(c);
    });
    req.on('end', () => ok(Buffer.concat(bagian)));
    req.on('error', gagal);
  });
}

function kirimBerkas(req, res, file) {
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
    return fs.createReadStream(file, { start: awal, end: akhir }).pipe(res);
  }
  res.setHeader('Content-Length', st.size);
  fs.createReadStream(file).pipe(res);
}

/**
 * Hentikan semua Remotion Studio yang masih berjalan (dibuka dari katalog, terminal, atau sesi lain), agar port 3000
 * bebas untuk Studio proyek yang diminta. Hanya proses node yang baris perintahnya memuat `remotion ... studio` atau
 * `render.mjs ... --studio`; server katalog sendiri tidak tersentuh. Mengembalikan jumlah proses yang dihentikan.
 */
function hentikanStudio() {
  if (process.platform === 'win32') {
    const ps =
      "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | " +
      "Where-Object { ($_.CommandLine -match 'remotion' -and $_.CommandLine -match '\\sstudio\\s') -or $_.CommandLine -match 'render\\.mjs\\s.*--studio' } | " +
      'ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; $_.ProcessId }';
    const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
    return (r.stdout || '').split(/\s+/).filter(Boolean).length;
  }
  const r = spawnSync('pgrep', ['-f', 'remotion.* studio |render\\.mjs .*--studio'], { encoding: 'utf8' });
  const pid = (r.stdout || '').split(/\s+/).filter(Boolean);
  for (const p of pid) spawnSync('kill', ['-9', p]);
  return pid.length;
}

export default function katalogPlugin() {
  const pendengar = new Set();
  const tugas = new Map(); // slug -> { jenis, status, selesai, total, pesan, keluar, log }
  const siarkan = (peristiwa, isi) => {
    for (const res of pendengar) res.write(`event: ${peristiwa}\ndata: ${JSON.stringify(isi)}\n\n`);
  };
  const registri = buatRegistriTugas({ siarkan });
  // Konteks panel Agen untuk proyek atau seri.
  const konteksAgen = (jenis, slug) => {
    if (jenis === 'seri') {
      const d = seri.detailSeri(slug);
      if (!d) return null;
      const kanal = cariKanal(d.kanal);
      const skillS = d.skill || kanal?.skill?.seri || null;
      const berkasUtama = path.join(data.AKAR, 'seri', slug, 'SERI.md');
      return { jenis, slug, judul: d.nama, kanal, kanalId: d.kanal, tahap: null, masalah: [], skill: skillS, berkasUtama, akar: data.AKAR, pola: { skill: skillS || 'kanal', konsep: berkasUtama, sebutan: String(d.sebutanBagian).toLowerCase(), masalah: '' } };
    }
    const f = faktaProyek(slug);
    if (!f) return null;
    const d = f.d;
    const kanal = kanalProyek(d.meta);
    const masalah = d.konsep?.validasi?.rincian?.masalah || d.carousel?.validasi?.rincian?.masalah || [];
    const berkasUtama = path.join(data.AKAR, 'proyek', slug, d.jenis === 'carousel' ? 'CAROUSEL.md' : 'KONSEP.md');
    const folderAset = path.join(data.asetDir(), 'proyek', slug);
    const skillP = skillProyek(kanal, d);
    return { jenis, slug, judul: f.proyek.judul, kanal, kanalId: kanal?.id, tahap: f.proyek.tahap, masalah, skill: skillP, berkasUtama, folderAset, akar: data.AKAR, pola: { skill: skillP || 'kanal', konsep: berkasUtama, aset: folderAset, masalah: daftarMasalah(masalah), sebutan: String(kanal?.sebutanBagian || 'Part').toLowerCase() } };
  };
  const jjcore = buatJjcore({ bacaEnv: data.nilaiEnv, data, registri, folderAset: (slug) => folderProyek(slug).aset });
  const flow = buatFlow({ data, folderAset: (slug) => folderProyek(slug).aset });
  const ide = buatIde({ akar: data.AKAR, aset: data.asetDir, cariKanal, seri, data, pindahTahap, siarkan, registri, pengaturan: () => bacaPengaturan(), dirIde: () => (data.nilaiEnv().IDE_DIR ? path.resolve(data.AKAR, data.nilaiEnv().IDE_DIR) : path.join(os.homedir(), '.local', 'share', 'katalog-ulik', 'ide')) });
  const sesiFlow = buatSesiFlow({ data, flow, bacaEnv: data.nilaiEnv });
  const agen = buatAgen({ akar: data.AKAR, aset: data.asetDir(), konteks: konteksAgen, fileTugas: path.join(data.AKAR, 'aplikasi', 'katalog', 'tugas-agen.json'), siarkan, registri });
  const NAMA_RENDER = { video: 'Render final', draf: 'Render draf', sampul: 'Render sampul', 'sampul-tiktok': 'Render sampul TikTok', 'sampul-youtube': 'Render sampul YouTube', carousel: 'Render carousel', 'carousel-draf': 'Render draf carousel' };
  // Satu render sekaligus di seluruh katalog (FR-PRO-004); render lain menunggu di antrean ini.
  const antreanRender = [];
  let renderJalan = null;
  const lanjutRender = () => {
    if (renderJalan || !antreanRender.length) return;
    renderJalan = antreanRender.shift();
    renderJalan();
  };
  const mulaiRender = (slug, jenis) => {
    const ada = tugas.get(slug);
    if (ada && ['jalan', 'tunggu'].includes(ada.status)) throw new Error('Render proyek ini masih berjalan atau menunggu.');
    const gabungan = data.bacaYaml(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml')).format === 'Gabungan';
    // render.mjs tidak mengenal proyek gabungan; videonya dirender gabung.mjs dari terminal.
    if (gabungan && jenis !== 'sampul') throw Object.assign(new Error('Proyek gabungan hanya bisa merender sampul dari katalog. Render videonya lewat perintah npm run gabung.'), { status: 400 });
    if (jenis === 'video') {
      const f = faktaProyek(slug);
      if (f && f.asetKurang > 0) throw Object.assign(new Error(`Render final butuh semua berkas wajib. Kurang ${f.asetKurang} berkas.`), { status: 409 });
    }
    const menunggu = !!renderJalan;
    const t = { slug, jenis, status: menunggu ? 'tunggu' : 'jalan', selesai: 0, total: 0, pesan: menunggu ? 'Menunggu render lain selesai...' : 'Menyiapkan...', keluar: null, log: [], mulai: Date.now() };
    tugas.set(slug, t);
    let p;
    let dibatalkan = false;
    const h = registri.daftarkan({
      jenis: 'render',
      nama: NAMA_RENDER[jenis] || 'Render',
      slug,
      kunci: `render:${slug}`,
      tautan: `/proyek/${slug}/render`,
      menunggu,
      batal: () => {
        dibatalkan = true;
        if (p) return p.kill();
        // Masih menunggu: keluarkan dari antrean.
        const i = antreanRender.indexOf(jalankan);
        if (i >= 0) antreanRender.splice(i, 1);
        t.status = 'gagal';
        t.pesan = 'Render dibatalkan.';
        h.akhiri('dibatalkan', t.pesan);
        siarkan('render', t);
      },
    });
    const tanggal = new Date().toISOString().slice(0, 10);
    const args = gabungan
      ? [GABUNG, slug, '--sampul', '--json']
      : jenis.startsWith('carousel')
      ? [RENDER_CAROUSEL, slug, '--json', ...(jenis === 'carousel-draf' ? ['--draf'] : [])]
      : jenis === 'draf'
        ? [RENDER, slug, '--json', `--keluar=${path.join(data.asetDir(), 'proyek', slug, 'render', `${slug}-${tanggal}-draf.mp4`)}`]
        : [RENDER, slug, '--json', ...(jenis === 'sampul' ? ['--sampul'] : jenis.startsWith('sampul-') ? [`--sampul=${jenis.slice(7)}`] : [])];
    function jalankan() {
      t.status = 'jalan';
      t.pesan = 'Menyiapkan...';
      h.mulaikan();
      siarkan('render', t);
      if (jenis === 'draf') fs.mkdirSync(path.join(data.asetDir(), 'proyek', slug, 'render'), { recursive: true });
      p = spawn(process.execPath, args, { cwd: data.AKAR });
      let sisa = '';
      p.stdout.on('data', (b) => {
        sisa += b.toString();
        const baris = sisa.split(/\r?\n/);
        sisa = baris.pop();
        for (const l of baris) {
          let x;
          try {
            x = JSON.parse(l);
          } catch {
            continue;
          }
          if (x.jenis === 'progres') Object.assign(t, { selesai: x.selesai, total: x.total, pesan: `Render ${x.selesai}/${x.total} ${jenis.startsWith('carousel') ? 'gambar' : 'frame'}` });
          else if (x.pesan) {
            t.pesan = x.pesan;
            t.log.push(x.pesan);
          }
          if (x.keluar) t.keluar = x.keluar;
          h.perbarui({ pesan: t.pesan, selesai: t.selesai, total: t.total, ...(x.pesan ? { log: x.pesan } : {}) });
          siarkan('render', t);
        }
      });
      p.stderr.on('data', (b) => {
        t.log.push(b.toString().slice(0, 500));
        h.perbarui({ log: b.toString().slice(0, 500) });
      });
      p.on('close', (kode) => {
        t.status = kode === 0 ? 'selesai' : 'gagal';
        if (dibatalkan) t.pesan = 'Render dibatalkan.';
        else if (kode !== 0 && !/gagal/i.test(t.pesan)) t.pesan = `Render gagal (kode ${kode}). ${t.log.slice(-2).join(' ')}`;
        // Render final selesai: catat berkas dan tanggalnya di proyek.yaml (Data katalog §1.4).
        if (kode === 0 && !dibatalkan && jenis === 'video' && t.keluar) {
          try {
            const rel = path.relative(path.join(data.asetDir(), 'proyek', slug), t.keluar).split(path.sep).join('/');
            data.tulisKunciBerkas(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml'), { render: rel, tanggal_render: tanggal });
          } catch (e) {
            t.log.push(`proyek.yaml tidak diperbarui: ${e.message}`);
          }
        }
        h.akhiri(dibatalkan ? 'dibatalkan' : t.status, t.pesan);
        siarkan('render', t);
        renderJalan = null;
        lanjutRender();
      });
    }
    antreanRender.push(jalankan);
    lanjutRender();
    return t;
  };
  const tugasClaude = new Map(); // slug -> pengendali registri
  const periksa = buatPemeriksa({
    siarkan: (peristiwa, isi) => {
      siarkan(peristiwa, isi);
      const h = tugasClaude.get(isi.slug);
      if (!h) return;
      if (isi.status === 'jalan') h.perbarui({ pesan: isi.pesan, selesai: isi.kelompok, total: isi.totalKelompok, log: isi.pesan });
      else {
        h.akhiri({ selesai: 'selesai', gagal: 'gagal', batal: 'dibatalkan' }[isi.status] || 'selesai', isi.pesan);
        tugasClaude.delete(isi.slug);
      }
    },
    cwd: data.AKAR,
    perintah: (akarAset) => perintahClaude({ akarAset, akarRepo: data.AKAR }),
  });
  const alat = buatPenjalan({ akar: data.AKAR, siarkan, registri, slugProyek: data.slugProyek, kanalSah: () => semuaKanal().map((k) => k.id), sesudah: () => data.bersihkanSimpanan() });
  let tunda = null;
  const antre = new Map();
  const kabari = (berkas) => {
    // Berkas simpanan dan render yang sedang ditulis tidak perlu memuat ulang halaman; kabar render dikirim terpisah.
    if (/_cache/.test(berkas) || (/[\\/]render[\\/]/.test(berkas) && [...tugas.values()].some((t) => ['jalan', 'tunggu'].includes(t.status)))) return;
    data.bersihkanSimpanan();
    const jp = jenisPeristiwa(berkas);
    if (jp.jenis === 'kanal') muatUlangKanal();
    antre.set(`${jp.jenis}:${jp.slug}`, { berkas, ...jp });
    clearTimeout(tunda);
    tunda = setTimeout(() => {
      const isi = [...antre.values()];
      antre.clear();
      for (const p of isi) siarkan('ubah', p);
    }, 400);
  };
  const pengamat = [];
  // Proyek yang terakhir dibuka di Remotion Studio lewat katalog (null bila Studio dibuka dari luar katalog).
  let studioSlug = null;

  return {
    name: 'katalog-ulik',
    configureServer(server) {
      for (const dir of data.folderPantau()) {
        try {
          pengamat.push(fs.watch(dir, { recursive: true }, (_, f) => kabari(f ? path.join(path.basename(dir), String(f)) : dir)));
        } catch (e) {
          console.warn(`Tidak bisa memantau ${dir}: ${e.message}`);
        }
      }
      const berhentiUnduhan = sesiFlow.mulaiPantau();
      server.httpServer?.on('close', () => {
        pengamat.forEach((w) => w.close());
        berhentiUnduhan();
      });

      // Browser agen brainstorming (user agent bertanda) tidak boleh membuka atau mengubah katalog.
      server.middlewares.use((req, res, lanjut) => {
        if (String(req.headers['user-agent'] || '').includes(PENANDA_BROWSER)) {
          res.statusCode = 403;
          res.end('Ditolak: browser agen tidak boleh membuka katalog.');
          return;
        }
        lanjut();
      });
      server.middlewares.use(async (req, res, lanjut) => {
        const url = new URL(req.url, 'http://lokal');
        const p = url.pathname;
        try {
          if (p.startsWith('/media/')) return kirimBerkas(req, res, data.pathMedia(p));
          if (p === '/tema.css') {
            res.setHeader('Content-Type', 'text/css; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            return res.end(cssKanal());
          }
          if (!p.startsWith('/api/')) return lanjut();
          if (!['GET', 'HEAD'].includes(req.method) && !originSah(req)) return kirimJson(res, 403, { galat: 'Permintaan ditolak: asal permintaan bukan katalog.' });

          if (p === '/api/peristiwa') {
            res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
            res.write('retry: 2000\n\n');
            pendengar.add(res);
            const detak = setInterval(() => res.write(': detak\n\n'), 25000);
            req.on('close', () => {
              clearInterval(detak);
              pendengar.delete(res);
            });
            return;
          }
          if (p === '/api/info' && req.method === 'GET') {
            return kirimJson(res, 200, { tahap: data.TAHAP, batas: data.BATAS, asetDir: data.asetDir(), akar: data.AKAR, asetAda: fs.existsSync(data.asetDir()) });
          }
          if (p === '/api/kanal' && req.method === 'GET') return kirimJson(res, 200, ringkasRegistri());
          if (p === '/api/pengaturan' && req.method === 'GET') return kirimJson(res, 200, bacaPengaturan());
          if (p === '/api/lokasi' && req.method === 'GET') {
            const pc = programClaude();
            const r = spawnSync(pc.prog, ['--version'], { encoding: 'utf8', shell: pc.shell, timeout: 10000, windowsHide: true });
            const claude = r.status === 0 ? (r.stdout || '').trim().split('\n')[0] : null;
            return kirimJson(res, 200, { akar: data.AKAR, asetDir: data.asetDir(), asetAda: fs.existsSync(data.asetDir()), claude });
          }
          if (p === '/api/pengaturan' && req.method === 'PATCH') {
            try {
              return kirimJson(res, 200, { pengaturan: ubahPengaturan(await bacaBody(req)), berkas: ['pengaturan.local.json'] });
            } catch (e) {
              return kirimJson(res, 400, { galat: e.message });
            }
          }
          if (p === '/api/git' && req.method === 'GET') return kirimJson(res, 200, statusGit(data.AKAR));
          if (p === '/api/tugas' && req.method === 'GET') return kirimJson(res, 200, registri.semua());
          const mt = p.match(/^\/api\/tugas\/(t\d+)(\/batal)?$/);
          if (mt && req.method === 'GET' && !mt[2]) {
            const t = registri.satu(mt[1]);
            return t ? kirimJson(res, 200, t) : kirimJson(res, 404, { galat: 'Tugas tidak ditemukan' });
          }
          if (mt && mt[2] && req.method === 'POST') {
            try {
              return kirimJson(res, 200, { ok: registri.batalkan(mt[1]) });
            } catch (e) {
              return kirimJson(res, 400, { galat: e.message });
            }
          }
          if (p === '/api/proyek' && req.method === 'GET') return kirimJson(res, 200, data.daftarProyek());
          if (p === '/api/pustaka' && req.method === 'GET') return kirimJson(res, 200, data.pustaka());
          if (p === '/api/merek' && req.method === 'GET') {
            try {
              return kirimJson(res, 200, data.merek(url.searchParams.get('kanal') || url.searchParams.get('akun') || undefined));
            } catch (e) {
              return kirimJson(res, 400, { galat: e.message });
            }
          }

          // Seri semua kanal (server/seri.mjs).
          if (p === '/api/seri' && req.method === 'GET') return kirimJson(res, 200, seri.daftarSeri());
          if (p === '/api/seri' && req.method === 'POST') {
            const body = await bacaBody(req);
            if (body.pratinjau) {
              const r = seri.rencanakanSeri(body);
              return kirimJson(res, 200, { galat: r.galat, bagian: r.bagian, berkas: r.berkas });
            }
            try {
              return kirimJson(res, 200, seri.buatSeri(body));
            } catch (e) {
              return kirimJson(res, e.status || 500, { galat: e.message, rincian: e.rincian || null });
            }
          }
          if (p === '/api/seri/kandidat' && req.method === 'GET') return kirimJson(res, 200, seri.kandidatSeri());
          const ms = p.match(/^\/api\/seri\/([a-z0-9-]+)(?:\/(urutan|bagian|lepas|gabungan|rencana-gabungan))?$/);
          if (ms && !ms[2] && req.method === 'GET') {
            const d = seri.detailSeri(ms[1]);
            return d ? kirimJson(res, 200, d) : kirimJson(res, 404, { galat: 'Seri tidak ditemukan' });
          }
          if (ms && ms[2] && req.method === 'POST') {
            const body = await bacaBody(req);
            const f = { urutan: () => seri.aturUrutan(ms[1], body.urutan), bagian: () => seri.tambahBagian(ms[1], body), lepas: () => seri.lepasBagian(ms[1], body.slug), gabungan: () => seri.buatGabungan(ms[1]), 'rencana-gabungan': () => seri.rencanakanGabungan(ms[1]) }[ms[2]];
            return kirimJson(res, 200, f());
          }

          // Brainstorming seri atau proyek baru dengan agen (server/ide.mjs).
          if (p === '/api/ide' && req.method === 'GET') return kirimJson(res, 200, ide.daftar(url.searchParams.get('jenis')));
          if (p === '/api/ide' && req.method === 'POST') return kirimJson(res, 200, ide.mulai(await bacaBody(req)));
          const mi = p.match(/^\/api\/ide\/([a-z0-9]+)(?:\/(kirim|hentikan|buang|berkas|buat|atur))?$/);
          if (mi) {
            const [, id, aksi] = mi;
            if (!aksi && req.method === 'GET') return kirimJson(res, 200, ide.keadaan(id));
            if (aksi === 'berkas' && req.method === 'GET') return kirimJson(res, 200, ide.berkas(id, url.searchParams.get('path')));
            if (req.method !== 'POST') return kirimJson(res, 405, { galat: 'Metode tidak didukung.' });
            const body = await bacaBody(req);
            if (aksi === 'buat') {
              const st = ide.keadaan(id);
              try {
                return kirimJson(res, 200, st.jenis === 'seri' ? ide.buatSeri(id, body) : ide.buatProyek(id, body));
              } catch (e) {
                if (e.rincian) return kirimJson(res, 400, { galat: e.message, rincian: e.rincian });
                throw e;
              }
            }
            return kirimJson(res, 200, { kirim: () => ide.kirim(id, body), atur: () => ide.atur(id, body), hentikan: () => ide.hentikan(id), buang: () => ide.buang(id) }[aksi]());
          }
          // Panel Agen (server/agen.mjs).
          const mg = p.match(/^\/api\/agen\/(proyek|seri)\/([a-z0-9-]+)(?:\/(kirim|hentikan|terapkan|tolak|urungkan|tutup|terminal))?$/);
          if (mg && !mg[3] && req.method === 'GET') {
            const k = agen.keadaan(mg[1], mg[2]);
            return k ? kirimJson(res, 200, k) : kirimJson(res, 404, { galat: 'Tidak ditemukan' });
          }
          if (mg && mg[3] && req.method === 'POST') {
            const body = await bacaBody(req);
            const [, jenis, slug, aksi] = mg;
            const hasil = {
              kirim: () => agen.kirim(jenis, slug, body),
              hentikan: () => ({ ok: agen.hentikan(jenis, slug) }),
              terapkan: () => agen.terapkan(jenis, slug, body.path),
              tolak: () => agen.tolak(jenis, slug, body.path),
              urungkan: () => agen.urungkan(jenis, slug, body.path),
              tutup: () => agen.tutup(jenis, slug),
              terminal: () => ({ perintah: agen.perintahTerminal(jenis, slug, body) }),
            }[aksi]();
            return kirimJson(res, 200, hasil);
          }

          if (p === '/api/render' && req.method === 'GET') return kirimJson(res, 200, [...tugas.values()]);
          if (p === '/api/alat' && req.method === 'GET') return kirimJson(res, 200, { daftar: skemaAlat(), tugas: Object.fromEntries(alat.tugas) });
          const ma = p.match(/^\/api\/alat\/([a-z0-9-]+)$/);
          if (ma && req.method === 'POST') {
            try {
              const t = alat.jalankan(ma[1], await bacaBody(req));
              return kirimJson(res, 200, t);
            } catch (e) {
              return kirimJson(res, 400, { galat: e.message });
            }
          }
          const mc = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/rapikan\/claude(\/batal)?$/);
          if (mc && req.method === 'POST') {
            const d = data.pindaiRapikan(mc[1]);
            if (!d) return kirimJson(res, 404, { galat: 'Proyek tidak ditemukan' });
            if (mc[2]) return kirimJson(res, 200, { ok: periksa.batal(mc[1]) });
            try {
              const body = await bacaBody(req);
              const r = data.rapikanProyek(mc[1]);
              if (!d.didukung || !r?.akarAset) return kirimJson(res, 400, { galat: 'Proyek ini tidak punya folder aset yang bisa diperiksa.' });
              if (!d.konsepTerbaca) return kirimJson(res, 400, { galat: 'Konsep proyek belum terbaca.' });
              if (!Array.isArray(body.berkas) || !body.berkas.length || body.berkas.some((b) => typeof b !== 'string')) return kirimJson(res, 400, { galat: 'Daftar berkas tidak valid.' });
              const ada = new Map(d.berkas.map((b) => [`${b.folder}/${b.nama}`, b]));
              const berkasSah = new Map();
              for (const rel of body.berkas) {
                const b = ada.get(rel);
                if (!b || b.folder !== 'ilustrasi' || !/\.(png|jpe?g|webp)$/i.test(b.nama)) return kirimJson(res, 400, { galat: `Hanya gambar di folder ilustrasi yang bisa diperiksa: ${rel}` });
                berkasSah.set(path.join(r.akarAset, b.folder, b.nama), { folder: b.folder, nama: b.nama });
              }
              const pembanding = pembandingClaude(r.akarAset, d.terisi);
              tugasClaude.set(
                mc[1],
                registri.daftarkan({ jenis: 'claude', nama: 'Periksa aset dengan Claude', slug: mc[1], kunci: `claude:${mc[1]}`, tautan: `/proyek/${mc[1]}/aset`, batal: () => periksa.batal(mc[1]) }),
              );
              periksa.mulai({
                slug: mc[1],
                akarAset: r.akarAset,
                konsepPath: path.join(data.AKAR, 'proyek', mc[1], 'KONSEP.md'),
                slot: d.slot,
                berkasSah,
                pembanding,
              });
              return kirimJson(res, 200, { ok: true });
            } catch (e) {
              return kirimJson(res, e.status || 400, { galat: e.message });
            }
          }
          // jjcore: narasi, musik, dan SFX di tab Audio (server/jjcore.mjs).
          if (p === '/api/jjcore' && req.method === 'GET') return kirimJson(res, 200, jjcore.status());
          if (p === '/api/jjcore/suara' && req.method === 'GET') return kirimJson(res, 200, await jjcore.suara({ cari: url.searchParams.get('cari') || '' }));
          const mn = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/narasi-suara$/);
          if (mn && req.method === 'POST') {
            const body = await bacaBody(req);
            return kirimJson(res, 200, data.simpanNarasiSuara(mn[1], body.nomor, body.teks, { versi: body.versi }));
          }
          // Cek cue musik: unduhan berawalan c1, cue2, ... di musik/ dipasang dengan nama baku (server/musik-cek.mjs).
          const mmc = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/musik-cek$/);
          if (mmc && req.method === 'POST') {
            const body = await bacaBody(req);
            const k = data.konsep(mmc[1])?.hasil;
            const hasil = cekCue({ akar: path.join(data.asetDir(), 'proyek', mmc[1]), k, nomor: body.nomor, cadangkan });
            data.bersihkanSimpanan();
            return kirimJson(res, 200, hasil);
          }
          // SFX pustaka: kartu yang cocok per baris Efek suara, pencarian bebas, dan salin ke proyek (server/sfx-pustaka.mjs).
          const msp = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/sfx-pustaka$/);
          if (msp && req.method === 'GET') {
            const k = data.konsep(msp[1])?.hasil;
            if (!k) return kirimJson(res, 404, { galat: 'KONSEP.md tidak terbaca.' });
            const cari = (url.searchParams.get('cari') || '').trim();
            if (cari) return kirimJson(res, 200, { hasil: sfxPustaka.urutkan([[cari, 1]], sfxPustaka.kartuSfx(data.pustaka()), { batas: 12, ambang: 0.01 }) });
            return kirimJson(res, 200, { baris: sfxPustaka.cocokSemua(k, data.pustaka()) });
          }
          if (msp && req.method === 'POST') {
            const body = await bacaBody(req);
            const k = data.konsep(msp[1])?.hasil;
            const hasil = sfxPustaka.pakai({ slug: msp[1], k, nomor: body.nomor, id: body.id, nama: body.nama, akarRepo: data.AKAR, asetDir: data.asetDir(), cadangkan });
            data.bersihkanSimpanan();
            return kirimJson(res, 200, hasil);
          }
          const mj = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/jjcore\/(suara|perkiraan|buat)$/);
          if (mj && req.method === 'POST') {
            const body = await bacaBody(req);
            const [, slug, aksi] = mj;
            if (aksi === 'suara') return kirimJson(res, 200, jjcore.simpanSuara(slug, body));
            if (aksi === 'perkiraan') return kirimJson(res, 200, await jjcore.perkiraan(slug, body));
            return kirimJson(res, 200, jjcore.buat(slug, body));
          }
          // Flow setengah otomatis (gratis): sesi per adegan, folder unduhan, impor banyak (server/flow-manual.mjs).
          if (p === '/api/flow/unduhan' && req.method === 'GET') return kirimJson(res, 200, sesiFlow.unduhan());
          const mfs = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/flow\/(sesi|sesi\/(?:mulai|lanjut|jeda|lanjutkan|tutup|di-flow|pindah|unggah)|impor)$/);
          if (mfs) {
            const [, slug, aksi] = mfs;
            if (aksi === 'sesi' && req.method === 'GET') return kirimJson(res, 200, sesiFlow.keadaan(slug));
            if (req.method !== 'POST') return kirimJson(res, 405, { galat: 'Metode tidak didukung.' });
            if (aksi === 'sesi/unggah') {
              const bytes = await bacaMentah(req, 40 * 1024 * 1024);
              return kirimJson(res, 200, sesiFlow.unggah(slug, { nomor: url.searchParams.get('nomor'), nama: url.searchParams.get('nama') || 'gambar.png' }, bytes));
            }
            const isi = await bacaBody(req);
            const f = { 'sesi/mulai': sesiFlow.mulai, 'sesi/lanjut': sesiFlow.lanjut, 'sesi/jeda': sesiFlow.jeda, 'sesi/lanjutkan': sesiFlow.lanjutkan, 'sesi/tutup': sesiFlow.tutup, 'sesi/di-flow': sesiFlow.tandaiDiFlow, 'sesi/pindah': sesiFlow.pindahVariasi, impor: sesiFlow.impor }[aksi];
            return kirimJson(res, 200, f(slug, isi));
          }
          const mf = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/flow(\/pilih)?$/);
          if (mf && req.method === 'GET' && !mf[2]) return kirimJson(res, 200, flow.proyek(mf[1]));
          if (mf && req.method === 'POST' && mf[2]) return kirimJson(res, 200, flow.pilihVariasi(mf[1], await bacaBody(req)));
          const mr = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/rapikan(\/urungkan|\/abaikan)?$/);
          if (mr) {
            if (req.method === 'GET' && !mr[2]) {
              const d = data.pindaiRapikan(mr[1]);
              return d ? kirimJson(res, 200, d) : kirimJson(res, 404, { galat: 'Proyek tidak ditemukan' });
            }
            if (req.method === 'POST') {
              if (!data.rapikanProyek(mr[1])) return kirimJson(res, 404, { galat: 'Proyek tidak ditemukan' });
              try {
                const body = await bacaBody(req);
                if (mr[2] === '/urungkan') return kirimJson(res, 200, data.urungkanRapikan(mr[1]));
                if (mr[2] === '/abaikan') return kirimJson(res, 200, data.abaikanRapikan(mr[1], body.berkas));
                return kirimJson(res, 200, data.simpanRapikan(mr[1], body.keputusan));
              } catch (e) {
                return kirimJson(res, 400, { galat: e.message });
              }
            }
          }
          let m = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/(video|render|studio)$/);
          if (m && m[2] === 'video' && req.method === 'GET') {
            const r = siapkan(m[1], { basisFont: '/media/merek/font' });
            // Huruf dari merek/<kanal proyek>/font.
            r.data.basisFont = `/media/merek/${r.data.proyek.akun}/font`;
            r.data.basis = basisMedia(m[1], r.lokasi.aset);
            return kirimJson(res, 200, { data: r.data, kurang: r.kurang, peringatan: r.peringatan });
          }
          // Pratinjau sampul proyek gabungan: `bagian` = sumber gambar yang sedang dilihat (bawaan: pilihan tersimpan).
          const msg = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/sampul-gabungan$/);
          if (msg && req.method === 'GET') {
            if (!data.slugProyek().includes(msg[1])) return kirimJson(res, 404, { galat: 'Proyek tidak ditemukan' });
            const r = siapkanSampulGabungan(msg[1], { bagian: url.searchParams.get('bagian') || null });
            r.data.basisFont = `/media/merek/${r.data.proyek.akun}/font`;
            r.data.basis = basisMedia(r.asal, r.lokasi.aset);
            return kirimJson(res, 200, { data: r.data, bagian: r.asal, tersimpan: r.tersimpan, teks: r.teks, teksBawaan: r.teksBawaan, adaLatar: r.adaLatar, adegan: r.adegan, posisi: r.posisi });
          }
          if (m && m[2] === 'render' && req.method === 'POST') {
            const body = await bacaBody(req);
            // Jenis yang tidak dikenal ditolak; dulu jatuh ke render final dan langsung memulai render panjang.
            const JENIS_RENDER = ['video', 'draf', 'sampul', 'sampul-tiktok', 'sampul-youtube', 'carousel', 'carousel-draf'];
            const jenis = body.jenis ?? 'video';
            if (!JENIS_RENDER.includes(jenis)) return kirimJson(res, 400, { galat: `Jenis render tidak dikenal: ${jenis}. Pilihan: ${JENIS_RENDER.join(', ')}.` });
            return kirimJson(res, 200, mulaiRender(m[1], jenis));
          }
          if (m && m[2] === 'studio' && req.method === 'POST') {
            // Studio lama (proyek lain, terminal, atau sesi lain) menahan port 3000; tanpa dihentikan, Studio baru gagal diam-diam.
            const lama = hentikanStudio();
            studioSlug = m[1];
            // Keluaran Studio disimpan agar galatnya bisa dibaca bila Studio tidak terbuka.
            const log = path.join(data.asetDir(), '_cache', m[1], 'studio.log');
            fs.mkdirSync(path.dirname(log), { recursive: true });
            const fd = fs.openSync(log, 'w');
            const s = spawn(process.execPath, [RENDER, m[1], '--studio'], { cwd: data.AKAR, detached: true, stdio: ['ignore', fd, fd] });
            s.unref();
            fs.closeSync(fd);
            return kirimJson(res, 200, {
              ok: true,
              pesan: `Remotion Studio dibuka di jendela browser baru (port 3000)${lama ? `; ${lama} proses Studio lama dihentikan` : ''}. Log: ${path.relative(data.AKAR, log)}`,
            });
          }
          // Studio yang sedang berjalan (port 3000) dan proyek yang terakhir dibuka di sana, untuk tombol Ke Remotion Studio.
          if (p === '/api/studio' && req.method === 'GET') {
            const jalan = await fetch(STUDIO_URL, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);
            return kirimJson(res, 200, { jalan, url: STUDIO_URL, slug: jalan ? studioSlug : null });
          }
          if (p === '/api/antrean' && req.method === 'POST') {
            const body = await bacaBody(req);
            return kirimJson(res, 200, aturAntrean(body.urutan, { semua: body.semua !== false }));
          }
          m = p.match(/^\/api\/proyek\/([a-z0-9-]+)\/tahap$/);
          if (m && req.method === 'POST') {
            const body = await bacaBody(req);
            const r = pindahTahap(m[1], body);
            return kirimJson(res, r.ok ? 200 : 409, r);
          }
          m = p.match(/^\/api\/proyek\/([a-z0-9-]+)$/);
          if (m && req.method === 'GET') {
            const d = data.detailProyek(m[1]);
            return d ? kirimJson(res, 200, d) : kirimJson(res, 404, { galat: 'Proyek tidak ditemukan' });
          }
          if (m && req.method === 'PATCH') {
            const { versi, ...body } = await bacaBody(req);
            // kunci lain (termasuk akun) ditolak: akun hanya diubah langsung di proyek.yaml
            const boleh = {
              tautan: (v) => v && typeof v === 'object' && Object.values(v).every((u) => !u || /^https:\/\/\S+$/.test(u)),
              tanggal_tayang: (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
              tahap: (v) => data.TAHAP.includes(v),
              prioritas: (v) => v === null || Number.isInteger(v),
              catatan: (v) => typeof v === 'string',
              // pilihan sampul: adegan (nomor atau "khusus" untuk ilustrasi/sampul.*), judul di layar sampul, dan posisi gambar
              // per platform (tiktok/youtube: {x, y, skala} angka; dijepit saat dibaca); null = bawaan. `penanda` dan `latar`
              // = tulisan kecil di atas judul (kosong = tidak tampil). `bagian` (slug sumber gambar) hanya untuk proyek gabungan.
              sampul: (v) =>
                v === null ||
                (typeof v === 'object' &&
                  Object.keys(v).every((k) => ['bagian', 'adegan', 'penanda', 'latar', 'judul', 'tiktok', 'youtube'].includes(k)) &&
                  (v.bagian == null || (data.bacaYaml(path.join(data.AKAR, 'proyek', m[1], 'proyek.yaml')).bagian || []).includes(v.bagian)) &&
                  ['tiktok', 'youtube'].every((pl) => v[pl] == null || (typeof v[pl] === 'object' && ['x', 'y', 'skala'].every((k) => Number.isFinite(v[pl][k])))) &&
                  (v.adegan == null || v.adegan === 'khusus' || Number.isInteger(v.adegan)) &&
                  ['penanda', 'latar', 'judul'].every((k) => v[k] == null || (typeof v[k] === 'string' && v[k].length <= 160))),
            };
            const kunci = Object.keys(body);
            if (!kunci.length || kunci.some((k) => !boleh[k] || !boleh[k](body[k]))) return kirimJson(res, 400, { galat: body.tautan && typeof body.tautan === 'object' && Object.values(body.tautan).some(Boolean) && periksaTautan(body.tautan) ? periksaTautan(body.tautan) : 'Hanya tahap, prioritas, catatan, tautan, tanggal tayang, dan pilihan sampul yang boleh diubah dari katalog.' });
            data.tulisKunciBerkas(path.join(data.AKAR, 'proyek', m[1], 'proyek.yaml'), body, { versi });
            const status = kunci.some((k) => ['tahap', 'prioritas'].includes(k)) ? data.perbaruiStatus() : null;
            return kirimJson(res, 200, { ok: true, status, berkas: [`proyek/${m[1]}/proyek.yaml`] });
          }
          if (p === '/api/pustaka' && req.method === 'PATCH') {
            // Banyak kartu sekaligus: { kartu: [{jenis, id}], status }
            const body = await bacaBody(req);
            for (const k of body.kartu || []) data.ubahStatusPustaka(k.jenis, k.id, body.status);
            return kirimJson(res, 200, { ok: true, jumlah: (body.kartu || []).length, berkas: (body.kartu || []).map((k) => `pustaka/${k.jenis}/${k.id}/aset.json`) });
          }
          m = p.match(/^\/api\/pustaka\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
          if (m && req.method === 'PATCH') {
            const body = await bacaBody(req);
            data.ubahStatusPustaka(m[1], m[2], body.status);
            return kirimJson(res, 200, { ok: true, berkas: [`pustaka/${m[1]}/${m[2]}/aset.json`] });
          }
          return kirimJson(res, 404, { galat: 'Rute tidak dikenal' });
        } catch (e) {
          if (e.status) return kirimJson(res, e.status, { galat: e.message, konflik: !!e.konflik });
          console.error(e);
          return kirimJson(res, 500, { galat: e.message });
        }
      });
    },
  };
}
