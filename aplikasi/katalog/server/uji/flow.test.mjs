import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buatFlow, tokohDiPrompt } from '../flow.mjs';
import { slugNama } from '../data.mjs';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const konsep = {
  adegan: [
    { nomor: 1, babak: 1 },
    { nomor: 2, babak: 1 },
  ],
  lembarKarakter: [{ nama: 'Wallace' }, { nama: 'Ali' }],
  promptAdegan: {
    1: { prompt: 'Ali, matching the Ali reference image, hands a letter to Wallace (the Wallace reference image).' },
    2: { prompt: 'An empty harbour at dawn.' },
  },
};

test('tokohDiPrompt membaca @Aset menurut urutan kemunculan', () => {
  const tokoh = [
    { nama: 'Wallace', aset: 'Wallace' },
    { nama: 'Ali', aset: 'Ali' },
  ];
  assert.deepEqual(tokohDiPrompt('@Ali gives @Wallace a note. @Alibaba stays.', tokoh), ['Ali', 'Wallace']);
  assert.deepEqual(tokohDiPrompt('@Alibaba only.', tokoh), []);
});

test('proyek: lembar karakter, prompt Flow, variasi; pilih variasi mencadangkan ilustrasi lama', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-uji-'));
  const akar = path.join(tmp, 'proyek', 'uji');
  const il = path.join(akar, 'ilustrasi');
  fs.mkdirSync(path.join(il, '_variasi', 'adegan-01'), { recursive: true });
  fs.writeFileSync(path.join(il, 'lembar-wallace.png'), PNG);
  fs.writeFileSync(path.join(il, 'adegan-01.png'), 'lama');
  for (const f of ['20261211-080000-v1.png', '20261212-080000-v1.png', '20261212-080000-v2.jpg', 'catatan.txt']) fs.writeFileSync(path.join(il, '_variasi', 'adegan-01', f), PNG);
  const data = {
    AKAR: path.join(tmp, 'repo'),
    asetDir: () => tmp,
    konsep: () => ({ hasil: konsep }),
    bacaYaml: () => ({}),
    pustaka: () => [],
    slugNama,
    sumberBerkas: () => [{ akar, url: '/media/aset/proyek/uji' }],
    bersihkanSimpanan() {},
  };
  const flow = buatFlow({ data, folderAset: () => akar });
  const p = flow.proyek('uji');
  assert.deepEqual(
    p.referensi.map((r) => [r.nama, r.aset, r.ada]),
    [
      ['Wallace', 'Wallace', true],
      ['Ali', 'Ali', false],
    ],
  );
  const a1 = p.adegan.find((a) => a.nomor === 1);
  assert.deepEqual(a1.refs, ['Ali', 'Wallace']);
  assert.match(a1.teks, /@Ali/);
  assert.deepEqual(
    a1.variasi.map((v) => v.berkas),
    ['20261212-080000-v1.png', '20261212-080000-v2.jpg', '20261211-080000-v1.png'],
  );
  const r = flow.pilihVariasi('uji', { nomor: 1, berkas: '20261212-080000-v2.jpg' });
  assert.equal(r.ditulis, 'ilustrasi/adegan-01.jpg');
  assert.equal(r.dicadangkan.length, 1);
  assert.ok(!fs.existsSync(path.join(il, 'adegan-01.png')));
  assert.equal(flow.proyek('uji').adegan[0].dipilih, '20261212-080000-v2.jpg');
  assert.throws(() => flow.pilihVariasi('uji', { nomor: 1, berkas: '../rahasia.png' }), /tidak sah/);
});
