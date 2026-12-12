import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { buatIde, argumenIde, promptIde, bacaIsian, saringMeta, konfigBrowser, cariChromium, PENANDA_BROWSER } from '../ide.mjs';
import { namaLangkah } from '../agen.mjs';
import { slugBagian, isiProyekBaru } from '../seri.mjs';

const KANAL = { id: 'ulik-silam', nama: 'Ulik Silam', sebutanBagian: 'Part', awalanSlug: '', skill: { genre: ['pov-sejarah', 'narasi-sejarah'], seri: 'narasi-sejarah' }, aturan: { gaya: 'vektor' } };
const TEKS = (t) => ({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } });
const ALAT = (name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });

/** Lingkungan: repo sementara, modul seri/data tiruan, dan claude palsu yang menjalankan `naskah[putaran](cwd)`. */
function siapkan(naskah, pengaturan = () => ({}), browser = () => ({})) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ide-uji-'));
  const akar = path.join(tmp, 'repo');
  fs.mkdirSync(path.join(akar, 'proyek'), { recursive: true });
  const panggilan = [];
  const tulisYaml = (file, isi) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const lama = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    fs.writeFileSync(file, JSON.stringify({ ...lama, ...isi }));
  };
  const data = { tulisKunciBerkas: tulisYaml, perbaruiStatus: () => 'ok' };
  const seri = {
    slugBagian,
    isiProyekBaru,
    buatSeri(isi) {
      const dir = path.join(akar, 'seri', isi.slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'SERI.md'), '# templat\n');
      for (let n = 1; n <= isi.jumlah; n++) tulisYaml(path.join(akar, 'proyek', slugBagian(isi.slug, 'Part', n), 'proyek.yaml'), { tahap: 'Bank ide', seri: isi.slug, part: n });
      return { slug: isi.slug, berkas: [`seri/${isi.slug}/seri.yaml`] };
    },
  };
  const tahap = [];
  const ide = buatIde({
    akar,
    aset: () => path.join(tmp, 'aset'),
    cariKanal: (id) => (id === KANAL.id ? KANAL : null),
    seri,
    data,
    pindahTahap: (slug, { ke }) => (tahap.push([slug, ke]), ke === 'Naskah terverifikasi' ? { tolak: { pesan: 'masih ada 2 masalah kontrak' } } : { ok: true }),
    dirIde: () => path.join(tmp, 'ide'),
    pengaturan,
    browser,
    program: () => ({ prog: 'claude', shell: false }),
    jalankan: (prog, args, opsi) => {
      const anak = new EventEmitter();
      anak.stdout = new EventEmitter();
      anak.stderr = new EventEmitter();
      anak.kill = () => {};
      anak.stdin = {
        on() {},
        end(prompt) {
          panggilan.push({ args, cwd: opsi.cwd, prompt });
          const baris = naskah[panggilan.length - 1](opsi.cwd);
          setImmediate(() => {
            anak.stdout.emit('data', baris.map((b) => JSON.stringify(b)).join('\n') + '\n');
            anak.emit('close', 0);
          });
        },
      };
      return anak;
    },
  });
  const tunggu = () => new Promise((r) => setImmediate(() => setImmediate(r)));
  return { tmp, akar, ide, panggilan, tahap, tunggu };
}

const tulis = (dir, rel, isi) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), typeof isi === 'string' ? isi : JSON.stringify(isi));
};

test('argumen: tulis hanya di folder kerja, web boleh, Bash dilarang, sesi dilanjutkan', () => {
  const a = argumenIde({ akar: '/r', aset: '/data/aset', sesi: 's1' });
  const tools = a[a.indexOf('--tools') + 1];
  assert.match(tools, /WebSearch/);
  assert.match(tools, /Write/);
  const larang = a[a.indexOf('--disallowedTools') + 1];
  assert.match(larang, /^Bash,NotebookEdit,Edit\(\/\/r\/\*\*\),Write\(\/\/r\/\*\*\)/);
  assert.match(larang, /Write\(\/\/data\/aset\/\*\*\)/);
  assert.deepEqual(a.slice(-2), ['--resume', 's1']);
  assert.ok(a.includes('--add-dir'));
});

test('prompt: skill, cara tanya tanpa AskUserQuestion, folder kerja, dan bentuk ide.json', () => {
  const p = promptIde({ jenis: 'seri', kanal: KANAL, skill: 'narasi-sejarah', ide: 'Kerajaan Kutai', akar: '/r', ruang: '/w' });
  assert.match(p, /\/r\/\.claude\/skills\/narasi-sejarah\/SKILL\.md/);
  assert.match(p, /Tidak ada AskUserQuestion/);
  assert.match(p, /bagian-<n>\/KONSEP\.md/);
  assert.match(p, /"jumlah": 3/);
  assert.match(p, /Jangan menulis proyek\.yaml/);
  assert.match(p, /Ide awal dari Rafi:\nKerajaan Kutai/);
});

test('isian: hanya kolom sah; meta tidak boleh menimpa kolom katalog', () => {
  assert.deepEqual(saringMeta({ format: 'POV', lapisan: ['Sejarah'], tahap: 'Tayang', slug: 'x', aneh: { a: 1 }, 'Bad-Key': 1 }), { format: 'POV', lapisan: ['Sejarah'] });
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ide-isian-'));
  assert.equal(bacaIsian(d, 'proyek'), null);
  tulis(d, 'ide.json', { judul: 'A', slug: 'pov-a', tahap: 'Aset', meta: { format: 'POV' } });
  assert.deepEqual(bacaIsian(d, 'proyek'), { judul: 'A', slug: 'pov-a', skill: '', tahap: 'Bank ide', catatan: '', meta: { format: 'POV' } });
});

test('proyek: percakapan bersambung, isian dari ide.json, buat menyalin dokumen dan menaikkan tahap lewat gerbang', async () => {
  const u = siapkan([
    (cwd) => {
      tulis(cwd, 'ide.json', { judul: 'POV: Kamu di Kutai', slug: 'pov-kutai', skill: 'pov-sejarah', tahap: 'Brief', meta: { format: 'POV', lapisan: ['Sejarah'], tahap: 'Tayang' } });
      return [{ type: 'system', session_id: 'sesi-1' }, ALAT('WebSearch', { query: 'Mulawarman yupa' }), TEKS('1. Sudut pandang? a) prajurit (saran) b) brahmana'), { type: 'result', is_error: false }];
    },
    (cwd) => {
      tulis(cwd, 'proyek/KONSEP.md', '# Konsep\n');
      tulis(cwd, 'proyek/proyek.yaml', 'tahap: Tayang\n');
      return [TEKS('KONSEP.md siap.'), { type: 'result', is_error: false }];
    },
  ]);
  const awal = u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: 'Kerajaan Kutai abad ke-4' });
  assert.equal(awal.status, 'berjalan');
  await u.tunggu();
  let k = u.ide.keadaan(awal.id);
  assert.deepEqual(k.pesan.map((m) => m.peran), ['pgl', 'langkah', 'agen']);
  assert.equal(k.pesan[1].teks, 'Mencari di web: "Mulawarman yupa"');
  assert.equal(k.isian.judul, 'POV: Kamu di Kutai');
  assert.deepEqual(k.isian.meta, { format: 'POV', lapisan: ['Sejarah'] });
  assert.match(u.panggilan[0].prompt, /Kerajaan Kutai abad ke-4$/);
  assert.ok(!u.panggilan[0].cwd.startsWith(u.akar), 'folder kerja di luar repo');

  u.ide.kirim(awal.id, { teks: 'a' });
  await u.tunggu();
  assert.equal(u.panggilan[1].prompt, 'a', 'putaran berikutnya hanya membawa pesan Rafi');
  assert.deepEqual(u.panggilan[1].args.slice(-2), ['--resume', 'sesi-1']);
  k = u.ide.keadaan(awal.id);
  assert.deepEqual(k.berkas.map((b) => b.path), ['proyek/KONSEP.md', 'proyek/proyek.yaml']);
  assert.equal(u.ide.berkas(awal.id, 'proyek/KONSEP.md').isi, '# Konsep\n');
  assert.throws(() => u.ide.berkas(awal.id, '../keadaan.json'), /tidak sah/);
  assert.deepEqual(u.ide.daftar('proyek').map((d) => d.judul), ['POV: Kamu di Kutai']);

  assert.throws(() => u.ide.buatProyek(awal.id, { judul: '', slug: 'Pov Kutai' }), (e) => !!(e.rincian.judul && e.rincian.slug));
  const r = u.ide.buatProyek(awal.id, { judul: 'POV: Kamu di Kutai', slug: 'pov-kutai', kanal: 'ulik-silam' });
  assert.deepEqual(r.berkas, ['proyek/pov-kutai/proyek.yaml', 'proyek/pov-kutai/KONSEP.md']);
  const yaml = JSON.parse(fs.readFileSync(path.join(u.akar, 'proyek', 'pov-kutai', 'proyek.yaml'), 'utf8'));
  assert.equal(yaml.tahap, 'Bank ide', 'tahap tidak ditulis langsung dari ide.json');
  assert.equal(yaml.format, 'POV');
  assert.equal(yaml.akun, 'ulik-silam');
  assert.deepEqual(u.tahap, [['pov-kutai', 'Brief']]);
  assert.equal(u.ide.keadaan(awal.id).selesai.href, '/proyek/pov-kutai');
  assert.deepEqual(u.ide.daftar('proyek'), [], 'draf yang sudah dibuat tidak tampil lagi');
  assert.throws(() => u.ide.kirim(awal.id, { teks: 'lagi' }), /sudah dibuat/);
});

test('seri: SERI.md menimpa templat, KONSEP bagian disalin, judul dan meta bagian ditulis, gerbang yang menolak dicatat', async () => {
  const u = siapkan([
    (cwd) => {
      tulis(cwd, 'ide.json', { nama: 'Kutai', slug: 'kutai', skill: 'narasi-sejarah', jumlah: 2, bagian: [{ part: 1, judul: 'Yupa', tahap: 'Naskah terverifikasi', meta: { format: 'Narasi' } }] });
      tulis(cwd, 'seri/SERI.md', '# Seri Kutai\n');
      tulis(cwd, 'bagian-1/KONSEP.md', '# Part 1\n');
      return [TEKS('Rencana seri siap.'), { type: 'result', is_error: false }];
    },
  ]);
  const st = u.ide.mulai({ jenis: 'seri', kanal: 'ulik-silam', skill: 'narasi-sejarah', ide: 'Kutai' });
  await u.tunggu();
  assert.throws(() => u.ide.buatProyek(st.id, {}), /bukan proyek/);
  const r = u.ide.buatSeri(st.id, { kanal: 'ulik-silam', nama: 'Kutai', slug: 'kutai', skill: 'narasi-sejarah', jumlah: 2, gabungan: true });
  assert.equal(fs.readFileSync(path.join(u.akar, 'seri', 'kutai', 'SERI.md'), 'utf8'), '# Seri Kutai\n');
  assert.equal(fs.readFileSync(path.join(u.akar, 'proyek', 'kutai-part-1', 'KONSEP.md'), 'utf8'), '# Part 1\n');
  const y1 = JSON.parse(fs.readFileSync(path.join(u.akar, 'proyek', 'kutai-part-1', 'proyek.yaml'), 'utf8'));
  assert.equal(y1.judul, 'Yupa');
  assert.equal(y1.format, 'Narasi');
  assert.deepEqual(u.tahap, [['kutai-part-1', 'Brief'], ['kutai-part-1', 'Naskah terverifikasi']]);
  assert.match(r.catatan[0], /kutai-part-1 tetap .*masih ada 2 masalah kontrak/);
  assert.ok(r.berkas.includes('proyek/kutai-part-1/KONSEP.md'));
});

test('mulai menolak isian yang tidak sah; buang menghapus draf', async () => {
  const u = siapkan([() => [TEKS('ok'), { type: 'result', is_error: false }]]);
  assert.throws(() => u.ide.mulai({ jenis: 'proyek', kanal: 'x', skill: 'pov-sejarah', ide: 'a' }), /Pilih kanal/);
  assert.throws(() => u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'carousel', ide: 'a' }), /Pilih skill/);
  assert.throws(() => u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: '  ' }), /ide awal/);
  const st = u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: 'a' });
  assert.throws(() => u.ide.buang(st.id), /Hentikan agen dulu/);
  await u.tunggu();
  u.ide.buang(st.id);
  assert.throws(() => u.ide.keadaan(st.id), /tidak ditemukan/);
  assert.throws(() => u.ide.keadaan('../x'), /tidak dikenal/);
});

test('argumen: model dan effort hanya dikirim bila dipilih', () => {
  assert.ok(!argumenIde({ akar: '/r' }).includes('--model'));
  const a = argumenIde({ akar: '/r', model: 'sonnet', effort: 'high', sesi: 's' });
  assert.deepEqual(a.slice(-6), ['--model', 'sonnet', '--effort', 'high', '--resume', 's']);
});

test('model dan effort: pilihan draf, lalu bawaan Pengaturan; bisa diganti di tengah percakapan', async () => {
  const bawaan = { ideModel: 'opus', ideEffort: 'high' };
  const u = siapkan([() => [{ type: 'system', session_id: 's1' }, TEKS('ok'), { type: 'result' }], () => [TEKS('ok'), { type: 'result' }]], () => bawaan);
  assert.throws(() => u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: 'a', model: 'gpt' }), /Model tidak dikenal/);
  const st = u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: 'a', effort: 'max' });
  assert.deepEqual(st.dipakai, { model: 'opus', effort: 'max' });
  await u.tunggu();
  const a0 = u.panggilan[0].args;
  assert.equal(a0[a0.indexOf('--model') + 1], 'opus');
  assert.equal(a0[a0.indexOf('--effort') + 1], 'max');
  const k = u.ide.atur(st.id, { model: 'sonnet', effort: '' });
  assert.deepEqual(k.dipakai, { model: 'sonnet', effort: 'high' });
  assert.equal(k.pesan.at(-1).teks, 'Putaran berikutnya memakai Sonnet · effort high');
  u.ide.kirim(st.id, { teks: 'lanjut' });
  await u.tunggu();
  assert.deepEqual(u.panggilan[1].args.slice(-6), ['--model', 'sonnet', '--effort', 'high', '--resume', 's1']);
  assert.throws(() => u.ide.atur(st.id, { effort: 'ultra' }), /Effort tidak dikenal/);
  assert.equal(u.ide.daftar('proyek')[0].dipakai.model, 'sonnet');
});

test('browser: konfigurasi MCP terpisah, tanpa alamat lokal, alat berbahaya dilarang', () => {
  const cfg = konfigBrowser({ cli: '/m/cli.js', chromium: '/c/chrome', keluaran: '/d/browser', node: '/bin/node' });
  const a = JSON.parse(cfg).mcpServers.browser;
  assert.equal(a.command, '/bin/node');
  for (const f of ['--headless', '--isolated', '/c/chrome', '/d/browser']) assert.ok(a.args.includes(f), f);
  assert.match(a.args[a.args.indexOf('--blocked-origins') + 1], /http:\/\/127\.0\.0\.1:\*/);
  assert.match(a.args[a.args.indexOf('--user-agent') + 1], new RegExp(PENANDA_BROWSER));
  const args = argumenIde({ akar: '/r', browser: cfg });
  assert.match(args[args.indexOf('--allowedTools') + 1], /,mcp__browser$/);
  assert.doesNotMatch(args[args.indexOf('--tools') + 1], /mcp__browser/);
  assert.match(args[args.indexOf('--disallowedTools') + 1], /mcp__browser__browser_file_upload,mcp__browser__browser_run_code_unsafe/);
  assert.equal(args[args.indexOf('--mcp-config') + 1], cfg);
  assert.ok(!argumenIde({ akar: '/r' }).includes('--mcp-config'));
});

test('browser: Chromium dari env, lalu versi tertinggi di cache Playwright', () => {
  const ada = (p) => ['/x/chrome', '/h/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', '/h/.cache/ms-playwright/chromium-1300/chrome-linux/chrome'].includes(p);
  const isiDir = () => ['chromium-1255', 'chromium_headless_shell-1255', 'chromium-1300', 'ffmpeg-1'];
  assert.equal(cariChromium({ env: { BROWSER_AGEN: '/x/chrome' }, ada, isiDir }), '/x/chrome');
  assert.equal(cariChromium({ env: {}, rumah: '/h', platform: 'linux', ada, isiDir }), '/h/.cache/ms-playwright/chromium-1300/chrome-linux/chrome');
  assert.equal(cariChromium({ env: {}, rumah: '/h', platform: 'linux', ada, isiDir: () => { throw new Error('tidak ada'); } }), null);
});

test('browser: prompt pembuka memuat catatan sebelum ide; draf lama diberi tahu sekali', async () => {
  const u = siapkan([() => [{ type: 'system', session_id: 's1' }, TEKS('ok'), { type: 'result' }], () => [TEKS('ok'), { type: 'result' }], () => [TEKS('ok'), { type: 'result' }]], () => ({}), () => ({ cli: '/m/cli.js', chromium: '/c/chrome' }));
  const st = u.ide.mulai({ jenis: 'proyek', kanal: 'ulik-silam', skill: 'pov-sejarah', ide: 'Perang Banjar' });
  await u.tunggu();
  assert.match(u.panggilan[0].prompt, /browser terpisah[\s\S]*Ide awal dari Rafi:\nPerang Banjar$/);
  assert.ok(u.panggilan[0].args.includes('--mcp-config'));
  assert.equal(u.ide.keadaan(st.id).browser, true);
  // simulasikan draf lama yang belum pernah diberi tahu
  const f = path.join(u.tmp, 'ide', st.id, 'keadaan.json');
  const k = JSON.parse(fs.readFileSync(f, 'utf8'));
  delete k.browserDiberitahu;
  fs.writeFileSync(f, JSON.stringify(k));
  u.ide.kirim(st.id, { teks: 'lanjut' });
  await u.tunggu();
  assert.match(u.panggilan[1].prompt, /^\[Catatan dari katalog, bukan dari Rafi\][\s\S]*\[Pesan Rafi\]\nlanjut$/);
  assert.equal(u.ide.keadaan(st.id).pesan.filter((m) => m.peran === 'pgl').at(-1).teks, 'lanjut', 'catatan tidak tampil sebagai pesan Rafi');
  u.ide.kirim(st.id, { teks: 'a' });
  await u.tunggu();
  assert.equal(u.panggilan[2].prompt, 'a');
});

test('browser: label langkah', () => {
  assert.equal(namaLangkah('mcp__browser__browser_navigate', { url: 'https://books.google.com/books?id=1' }), 'Membuka di browser: books.google.com');
  assert.equal(namaLangkah('mcp__browser__browser_snapshot', {}), 'Membaca halaman di browser');
  assert.equal(namaLangkah('mcp__browser__browser_press_key', {}), 'Browser: press key');
});
