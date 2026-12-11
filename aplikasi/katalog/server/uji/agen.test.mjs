import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { diffBaris, lindungiKunci, tugasUntuk, argumenAgen, uraiBaris, promptKonteks, buatAgen } from '../agen.mjs';

test('diff baris menghitung tambah dan hapus dengan konteks', () => {
  const lama = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].join('\n');
  const baru = ['a', 'b', 'c', 'd', 'E', 'f', 'g', 'h', 'i', 'j', 'k'].join('\n');
  const d = diffBaris(lama, baru, 1);
  assert.equal(d.tambah, 2);
  assert.equal(d.hapus, 1);
  assert.deepEqual(d.baris.map((x) => x.t).join(''), ' -+ … +');
  assert.equal(diffBaris('', 'x\ny').tambah, 2);
});

test('kolom tahap dan prioritas usulan dikembalikan ke nilai asli', () => {
  const asli = 'judul: A\ntahap: Brief\nprioritas: 2\n';
  const r = lindungiKunci(asli, 'judul: B\ntahap: Aset\nprioritas: 1\n');
  assert.equal(r.ubah, true);
  assert.equal(r.isi, 'judul: B\ntahap: Brief\nprioritas: 2\n');
  assert.equal(lindungiKunci(asli, 'judul: B\ntahap: Brief\nprioritas: 2\n').ubah, false);
});

test('tugas mengikuti tahap; perbaiki kontrak hanya bila ada masalah dan selalu pertama', () => {
  const semua = [
    { id: 'a', judul: 'A {skill}', prompt: 'p', cakupan: 'proyek', tahap: ['Brief'], izin: 'baca' },
    { id: 'perbaiki-kontrak', judul: 'K', prompt: '{masalah}', cakupan: 'proyek', tahap: ['Brief'], syarat: 'masalah', izin: 'baca' },
    { id: 's', judul: 'S', prompt: 'p', cakupan: 'seri' },
  ];
  const ktx = (masalah) => ({ jenis: 'proyek', tahap: 'Brief', masalah, pola: { skill: 'pov-x', masalah: '1. salah' } });
  assert.deepEqual(tugasUntuk(semua, ktx([])).map((t) => t.id), ['a']);
  const t = tugasUntuk(semua, ktx([{}]));
  assert.deepEqual(t.map((x) => x.id), ['perbaiki-kontrak', 'a']);
  assert.equal(t[0].izin, 'usul');
  assert.equal(t[0].prompt, '1. salah');
  assert.equal(t[1].judul, 'A pov-x');
});

test('argumen agen: baca-saja tanpa Edit, usul melarang tulis ke repo; prompt tidak di argumen', () => {
  const baca = argumenAgen({ izin: 'baca', akar: '/r', aset: '/r/aset' });
  assert.equal(baca[baca.indexOf('--allowedTools') + 1], 'Read,Glob,Grep');
  assert.match(baca[baca.indexOf('--disallowedTools') + 1], /Bash,WebFetch,WebSearch,NotebookEdit/);
  const usul = argumenAgen({ izin: 'usul', akar: '/r', aset: '/data/aset', sesi: 'abc' });
  assert.equal(usul[usul.indexOf('--allowedTools') + 1], 'Read,Glob,Grep,Edit,Write');
  assert.match(usul[usul.indexOf('--disallowedTools') + 1], /Edit\(\/\/r\/\*\*\),Write\(\/\/r\/\*\*\),Edit\(\/\/data\/aset\/\*\*\)/);
  assert.deepEqual(usul.slice(-2), ['--resume', 'abc']);
  assert.ok(!usul.some((a) => /Tugas/.test(a)));
});

test('urai stream-json: sesi, langkah, teks, hasil', () => {
  const k = uraiBaris(JSON.stringify({ type: 'assistant', session_id: 's1', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: '/r/proyek/x/KONSEP.md' } }, { type: 'text', text: 'Oke' }] } }), '/r');
  assert.deepEqual(k, [{ sesi: 's1' }, { langkah: 'Membaca proyek/x/KONSEP.md' }, { teks: 'Oke' }]);
  assert.deepEqual(uraiBaris('{"type":"result","is_error":true,"result":"Not logged in"}', '/r'), [{ hasil: true, galat: 'Not logged in' }]);
  assert.deepEqual(uraiBaris('bukan json', '/r'), []);
});

test('prompt konteks memuat batas cakupan', () => {
  const p = promptKonteks({ jenis: 'proyek', slug: 'x', judul: 'X', akar: '/r', kanal: { nama: 'K', aturan: { a: 1 } }, tahap: 'Brief', skill: 's', berkasUtama: '/r/proyek/x/KONSEP.md', folderAset: '/a/proyek/x' }, { izin: 'baca' });
  assert.match(p, /Hanya baca dan ubah berkas di proyek\/x\/\. Jangan menjalankan git\./);
  assert.match(p, /Aturan kanal: a: 1/);
});

const GALAT_API = { type: 'assistant', isApiErrorMessage: true, apiError: 'stream_idle_timeout', message: { model: '<synthetic>', content: [{ type: 'text', text: 'API Error: The response stopped arriving.' }] } };
const TEKS = (t) => ({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } });

test('urai stream-json: pesan galat API buatan Claude Code ditandai sementara, bukan teks agen', () => {
  assert.deepEqual(uraiBaris(JSON.stringify(GALAT_API), '/r'), [{ galatSementara: 'API Error: The response stopped arriving.' }]);
});

/** Agen dengan proses claude palsu yang mengeluarkan baris stream-json lalu selesai dengan kode 0. */
function jalankanPalsu(baris) {
  const agen = buatAgen({
    akar: '/r',
    aset: '/r/aset',
    konteks: (jenis, slug) => ({ jenis, slug, judul: 'X', kanal: null, kanalId: 'k', tahap: 'Brief', masalah: [], skill: null, akar: '/r', pola: {} }),
    fileTugas: '/tidak-ada.json',
    siarkan: () => {},
    program: () => ({ prog: 'claude', shell: false }),
    jalankan: () => {
      const anak = new EventEmitter();
      anak.stdout = new EventEmitter();
      anak.stderr = new EventEmitter();
      anak.stdin = {
        on() {},
        end() {
          setImmediate(() => {
            anak.stdout.emit('data', baris.map((b) => JSON.stringify(b)).join('\n') + '\n');
            anak.emit('close', 0);
          });
        },
      };
      anak.kill = () => {};
      return anak;
    },
  });
  agen.kirim('proyek', 'x', { perintah: 'cek' });
  return new Promise((selesai) => setImmediate(() => setImmediate(() => selesai(agen.keadaan('proyek', 'x')))));
}

test('galat API yang pulih disembunyikan; yang tidak pulih tetap tampil', async () => {
  const pulih = await jalankanPalsu([GALAT_API, TEKS('Laporan lengkap'), { type: 'result', is_error: false, result: 'ok' }]);
  assert.deepEqual(pulih.pesan.map((m) => m.peran), ['pgl', 'agen']);
  const putus = await jalankanPalsu([TEKS('Laporan sebagian'), GALAT_API, { type: 'result', is_error: false, result: 'ok' }]);
  assert.deepEqual(putus.pesan.map((m) => [m.peran, m.teks]).slice(1), [['agen', 'Laporan sebagian'], ['galat', 'API Error: The response stopped arriving.']]);
});
