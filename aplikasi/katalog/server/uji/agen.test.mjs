import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffBaris, lindungiKunci, tugasUntuk, argumenAgen, uraiBaris, promptKonteks } from '../agen.mjs';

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
