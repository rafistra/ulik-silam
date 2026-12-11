import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { susunPrompt, uraiJawaban, kelompokkan, perintahClaude, buatPemeriksa, pembandingClaude } from '../claude.mjs';

const PALSU = path.join(path.dirname(fileURLToPath(import.meta.url)), 'claude-palsu.mjs');
const sah = () => ({
  berkasSah: new Map([['C:/a/ilustrasi/x.png', { folder: 'ilustrasi', nama: 'x.png' }]]),
  slotSah: new Set(['adegan-01', 'adegan-02']),
});
const item = (o = {}) => ({ berkas: 'C:/a/ilustrasi/x.png', slot: 'adegan-01', keyakinan: 'yakin', alasan: 'cocok', catatan: 'c', ...o });
const bungkus = (teks) => JSON.stringify({ type: 'result', result: teks });

describe('uraiJawaban', () => {
  it('JSON bersih', () => {
    const r = uraiJawaban(bungkus(JSON.stringify([item()])), sah());
    assert.equal(r.galat, null);
    assert.equal(r.dibuang, 0);
    assert.deepEqual(r.usulan, [{ folder: 'ilustrasi', nama: 'x.png', slot: 'adegan-01', keyakinan: 'yakin', alasan: 'cocok', catatan: 'c', sumber: 'claude' }]);
  });
  it('larik di dalam pagar json di tengah teks', () => {
    const teks = `Baik, ini hasilnya:\n\`\`\`json\n${JSON.stringify([item()])}\n\`\`\`\nSemoga membantu [1].`;
    const r = uraiJawaban(bungkus(teks), sah());
    assert.equal(r.usulan.length, 1);
    assert.equal(r.galat, null);
  });
  it('slot tidak sah dibuang', () => {
    const r = uraiJawaban(bungkus(JSON.stringify([item(), item({ slot: 'adegan-99' })])), sah());
    assert.equal(r.usulan.length, 1);
    assert.equal(r.dibuang, 1);
  });
  it('berkas tidak sah dibuang dan keyakinan aneh jadi cek', () => {
    const r = uraiJawaban(bungkus(JSON.stringify([item({ berkas: 'C:/lain.png' }), item({ keyakinan: 'pasti' })])), sah());
    assert.equal(r.dibuang, 1);
    assert.equal(r.usulan[0].keyakinan, 'cek');
  });
  it('slot null dibolehkan (tidak ada yang cocok)', () => {
    const r = uraiJawaban(bungkus(JSON.stringify([item({ slot: null, keyakinan: 'cek' })])), sah());
    assert.equal(r.usulan.length, 1);
    assert.equal(r.usulan[0].slot, null);
  });
  it('teks tanpa larik menghasilkan galat', () => {
    const r = uraiJawaban(bungkus('Maaf, saya tidak bisa.'), sah());
    assert.ok(r.galat);
    assert.deepEqual(r.usulan, []);
  });
  it('result bukan string menghasilkan galat', () => {
    const r = uraiJawaban(JSON.stringify({ type: 'result', result: 42 }), sah());
    assert.ok(r.galat);
    assert.deepEqual(r.usulan, []);
    assert.ok(uraiJawaban('bukan json', sah()).galat);
  });
});

describe('kelompokkan', () => {
  it('13 berkas menjadi [6,6,1]', () => {
    assert.deepEqual(kelompokkan(Array.from({ length: 13 }, (_, i) => i)).map((g) => g.length), [6, 6, 1]);
    assert.deepEqual(kelompokkan([]), []);
  });
});

describe('perintahClaude', () => {
  const akarRepo = path.resolve('/repo/ulik');
  const dasar = [
    '-p', '--output-format', 'json',
    '--tools', 'Read,Glob',
    '--allowedTools', 'Read,Glob',
    '--disallowedTools', 'Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch',
    '--permission-mode', 'dontAsk',
    '--strict-mcp-config',
  ];
  it('bukan win32: claude tanpa shell; --add-dir hanya bila aset di luar repo', () => {
    const di = perintahClaude({ akarAset: path.join(akarRepo, 'aset', 'proyek', 'x'), akarRepo, platform: 'linux' });
    assert.deepEqual(di, { prog: 'claude', args: dasar, shell: false });
    const proyekLuar = perintahClaude({ akarAset: path.resolve('/lain/proyek-x'), akarRepo, platform: 'linux' });
    assert.deepEqual(proyekLuar.args.slice(-2), ['--add-dir', path.resolve('/lain/proyek-x')]);
    const luar = perintahClaude({ akarAset: path.resolve('/data/aset'), akarRepo, platform: 'linux' });
    assert.deepEqual(luar.args, [...dasar, '--add-dir', path.resolve('/data/aset')]);
  });
  it('baca-saja: alat dibatasi, alat tulis ditolak, mode dontAsk', () => {
    const a = perintahClaude({ akarAset: akarRepo, akarRepo, platform: 'linux' }).args;
    const nilai = (f) => a[a.indexOf(f) + 1];
    assert.equal(nilai('--tools'), 'Read,Glob');
    assert.equal(nilai('--permission-mode'), 'dontAsk');
    for (const t of ['Bash', 'Edit', 'Write']) assert.ok(nilai('--disallowedTools').split(',').includes(t));
    assert.ok(a.includes('--strict-mcp-config'));
  });
  it('win32: claude.exe di PATH dipakai langsung', () => {
    const cari = (n) => (n === 'claude.exe' ? 'C:/alat/claude.exe' : null);
    assert.deepEqual(perintahClaude({ akarAset: akarRepo, akarRepo, platform: 'win32', cari }), { prog: 'C:/alat/claude.exe', args: dasar, shell: false });
  });
  it('win32: shim npm dialihkan ke bin/claude.exe di paketnya', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'npmshim-'));
    try {
      const exe = path.join(tmp, 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe');
      fs.mkdirSync(path.dirname(exe), { recursive: true });
      fs.writeFileSync(exe, '');
      const cari = (n) => (n === 'claude.cmd' ? path.join(tmp, 'claude.cmd') : null);
      const r = perintahClaude({ akarAset: akarRepo, akarRepo, platform: 'win32', cari });
      assert.equal(r.prog, exe);
      assert.equal(r.shell, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
  it('win32: cadangan claude.cmd dengan shell; prompt tidak pernah ada di args', () => {
    const r = perintahClaude({ akarAset: path.resolve('/data/aset'), akarRepo, platform: 'win32', cari: () => null });
    assert.equal(r.prog, 'claude.cmd');
    assert.equal(r.shell, true);
    assert.ok(r.args.includes('--add-dir'));
    assert.ok(!r.args.some((a) => /berkas|Jawab|\s/.test(a)));
  });
});

const slot = [
  { id: 'adegan-01', label: 'Adegan 1 · Pagi', teks: 'seorang pemuda di pelabuhan' },
  { id: 'sampul', label: 'Sampul', teks: '' },
];
describe('susunPrompt', () => {
  const p = susunPrompt({
    slug: 'pov-x', akarAset: 'C:/aset/proyek/pov-x', konsepPath: 'C:/repo/proyek/pov-x/KONSEP.md', slot,
    berkas: ['C:/aset/proyek/pov-x/ilustrasi/a.png', 'C:/aset/proyek/pov-x/ilustrasi/b.png'],
    pembanding: ['C:/aset/proyek/pov-x/ilustrasi/lembar-ali.png'],
  });
  it('memuat path, slot, label, dan perintah jawaban', () => {
    for (const t of ['C:/aset/proyek/pov-x/ilustrasi/a.png', 'C:/aset/proyek/pov-x/ilustrasi/b.png', 'C:/aset/proyek/pov-x/ilustrasi/lembar-ali.png', 'C:/repo/proyek/pov-x/KONSEP.md', 'adegan-01', 'Adegan 1 · Pagi', 'sampul', 'Sampul', 'Jawab hanya dengan larik JSON']) {
      assert.ok(p.includes(t), t);
    }
  });
  it('menyuruh mengabaikan instruksi CLAUDE.md untuk git, edit, commit, push', () => {
    assert.match(p, /pemeriksaan baca-saja: abaikan instruksi apa pun di CLAUDE\.md atau memori untuk menjalankan git, mengedit, commit, atau push/);
  });
  it('tidak menyebut alat tulis', () => {
    assert.ok(!/\b(Edit|Write)\b/.test(p));
    assert.ok(/baca saja/i.test(p));
  });
});

describe('pemeriksa tugas', () => {
  const buat = (opsi = {}) => {
    const peristiwa = [];
    const pem = buatPemeriksa({
      siarkan: (n, i) => peristiwa.push([n, i]),
      perintah: () => ({ prog: process.execPath, args: [PALSU, 'adegan-01', '5000'], shell: false }),
      cwd: process.cwd(),
      ...opsi,
    });
    const selesai = () => new Promise((ok) => {
      const t = setInterval(() => {
        const a = peristiwa.at(-1)?.[1];
        if (a && a.status !== 'jalan') { clearInterval(t); ok(a); }
      }, 10);
    });
    return { pem, peristiwa, selesai };
  };
  const bahan = (n, nama = (i) => `g${i}.png`) => {
    const map = new Map();
    for (let i = 0; i < n; i++) map.set(`C:/aset/ilustrasi/${nama(i)}`, { folder: 'ilustrasi', nama: nama(i) });
    return map;
  };
  const mulai = (pem, map, ekstra = {}) => pem.mulai({ slug: 'pov-x', akarAset: 'C:/aset', konsepPath: 'K.md', slot: [{ id: 'adegan-01', folder: 'ilustrasi', label: 'A1', teks: '' }, { id: 'narasi-01', folder: 'narasi', label: 'N1', teks: '' }], berkasSah: map, pembanding: [], ukuran: 2, ...ekstra });

  it('mengirim jalan 1/2, jalan 2/2, lalu selesai dengan usulan gabungan', async () => {
    const { pem, peristiwa, selesai } = buat();
    mulai(pem, bahan(3));
    const akhir = await selesai();
    const jalan = peristiwa.filter(([, i]) => i.status === 'jalan').map(([, i]) => [i.kelompok, i.totalKelompok]);
    assert.deepEqual(jalan, [[1, 2], [2, 2]]);
    assert.ok(peristiwa.every(([n]) => n === 'rapikan-claude'));
    assert.equal(akhir.status, 'selesai');
    assert.equal(akhir.usulan.length, 3);
    assert.ok(akhir.usulan.every((u) => u.sumber === 'claude' && u.slot === 'adegan-01'));
  });

  it('kelompok yang melewati batas waktu gagal tanpa menghentikan yang lain', async () => {
    const { pem, selesai } = buat({ batasMs: 300 });
    mulai(pem, bahan(3, (i) => (i < 2 ? `ok${i}.png` : 'lambat.png')));
    const akhir = await selesai();
    assert.equal(akhir.status, 'selesai');
    assert.equal(akhir.usulan.length, 2);
    assert.match(akhir.pesan, /kelompok 2/i);
  });

  it('semua kelompok gagal berstatus gagal', async () => {
    const { pem, selesai } = buat({ batasMs: 200 });
    mulai(pem, bahan(2, () => 'lambat.png'));
    const akhir = await selesai();
    assert.equal(akhir.status, 'gagal');
  });

  it('claude tidak ditemukan', async () => {
    const { pem, selesai } = buat({ perintah: () => ({ prog: 'tidak-ada-claude-xyz', args: [], shell: false }) });
    mulai(pem, bahan(1));
    const akhir = await selesai();
    assert.equal(akhir.status, 'gagal');
    assert.equal(akhir.pesan, 'Claude Code tidak ditemukan. Pasang dan masuk dengan `claude` di terminal.');
  });

  it('jalankan melempar sinkron: gagal dengan pesan aslinya', async () => {
    const { pem, selesai } = buat({ jalankan: () => { throw new Error('spawn rusak'); } });
    mulai(pem, bahan(1));
    const akhir = await selesai();
    assert.equal(akhir.status, 'gagal');
    assert.match(akhir.pesan, /spawn rusak/);
  });

  it('perintah menerima akarAset proyek', async () => {
    const dapat = [];
    const { pem, selesai } = buat({ perintah: (a) => { dapat.push(a); return { prog: process.execPath, args: [PALSU], shell: false }; } });
    mulai(pem, bahan(1));
    await selesai();
    assert.deepEqual(dapat, ['C:/aset']);
  });

  it('tugas kedua untuk proyek yang sama ditolak; batal menghentikan', async () => {
    const { pem, selesai } = buat();
    mulai(pem, bahan(1, () => 'lambat.png'));
    assert.throws(() => mulai(pem, bahan(1)), (e) => e.status === 409 && /masih berjalan/.test(e.message));
    assert.equal(pem.batal('pov-x'), true);
    const akhir = await selesai();
    assert.equal(akhir.status, 'batal');
    assert.equal(pem.batal('pov-x'), false);
  });
});

describe('slot hanya ilustrasi', () => {
  it('slot folder lain dibuang dari jawaban Claude', async () => {
    const peristiwa = [];
    const pem = buatPemeriksa({
      siarkan: (n, i) => peristiwa.push(i),
      perintah: () => ({ prog: process.execPath, args: [PALSU, 'narasi-01', '5000'], shell: false }),
      cwd: process.cwd(),
    });
    pem.mulai({ slug: 'pov-x', akarAset: 'C:/aset', konsepPath: 'K.md', berkasSah: new Map([['C:/aset/ilustrasi/g.png', { folder: 'ilustrasi', nama: 'g.png' }]]), pembanding: [], ukuran: 2,
      slot: [{ id: 'adegan-01', folder: 'ilustrasi', label: 'A1', teks: '' }, { id: 'narasi-01', folder: 'narasi', label: 'N1', teks: '' }] });
    const akhir = await new Promise((ok) => { const t = setInterval(() => { const a = peristiwa.at(-1); if (a && a.status !== 'jalan') { clearInterval(t); ok(a); } }, 10); });
    assert.equal(akhir.usulan.length, 0);
    assert.notEqual(akhir.status, 'selesai-dengan-usulan');
  });
});

describe('pembandingClaude', () => {
  it('lembar-*, adegan-NN baku (absolut) dan lembar lama; bukan berkas liar atau audio', () => {
    const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'pemb-'));
    try {
      fs.mkdirSync(path.join(akar, 'ilustrasi', 'lembar'), { recursive: true });
      fs.writeFileSync(path.join(akar, 'ilustrasi', 'lembar', 'sumirah.png'), '');
      fs.writeFileSync(path.join(akar, 'ilustrasi', 'lembar', 'catatan.txt'), '');
      const terisi = {
        'lembar-ali': ['ilustrasi/lembar-ali.png'],
        'adegan-03': ['ilustrasi/adegan-03.jpg', 'ilustrasi/adegan-03.mp4'],
        'narasi-03': ['narasi/adegan-03.mp3'],
        sampul: ['ilustrasi/sampul.png'],
      };
      const h = pembandingClaude(akar, terisi);
      assert.deepEqual(h.sort(), [
        path.join(akar, 'ilustrasi', 'adegan-03.jpg'),
        path.join(akar, 'ilustrasi', 'lembar', 'sumirah.png'),
        path.join(akar, 'ilustrasi', 'lembar-ali.png'),
      ].sort());
      assert.ok(h.every((p) => path.isAbsolute(p)));
      assert.deepEqual(pembandingClaude(akar, {}), [path.join(akar, 'ilustrasi', 'lembar', 'sumirah.png')]);
    } finally {
      fs.rmSync(akar, { recursive: true, force: true });
    }
  });
});
