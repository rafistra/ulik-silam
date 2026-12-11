import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { muatRegistri, cssTema, periksaKanal, kanalProyek, ringkasKanal, AKAR } from '../index.mjs';

const CONTOH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'contoh');

test('kanal contoh dimuat, kanal rusak dan tanpa merek dilaporkan', () => {
  const { kanal, galat } = muatRegistri({ akar: CONTOH });
  assert.deepEqual(kanal.map((k) => k.id), ['contoh']);
  const pesan = galat.map((g) => g.pesan).join('\n');
  assert.match(pesan, /kanal\/rusak\/kanal\.json tidak valid/);
  assert.match(pesan, /merek\/tanpa-merek\/tokens\.json tidak ditemukan/);
});

test('warna terurai per mode, termasuk rujukan {token} dan nilai literal', () => {
  const [k] = muatRegistri({ akar: CONTOH }).kanal;
  assert.equal(k.turunan.warna.gelap.primary, '#7fb8ff');
  assert.equal(k.turunan.warna.terang.primary, '#1f4f8a');
  assert.equal(k.turunan.warna.terang.danger, '#a3301f');
  assert.equal(k.turunan.warna.gelap.success, '#2f6b2a');
});

test('CSS tema memuat data-kanal, data-mode, huruf, dan token lapisan', () => {
  const css = cssTema(muatRegistri({ akar: CONTOH }).kanal);
  assert.match(css, /\[data-kanal='contoh'\]\[data-mode='gelap'\]/);
  assert.match(css, /--color-layer-satu: #7fb8ff;/);
  assert.match(css, /--font-display: "Contoh Judul", serif;/);
  assert.match(css, /font-family: 'Contoh Judul'; font-weight: 600/);
});

test('spasiKata: bawaan normal, nilai salah dilaporkan', () => {
  assert.match(cssTema(muatRegistri({ akar: CONTOH }).kanal), /--spasi-kata: normal;/);
  const m = periksaKanal({ id: 'x', tema: { mode: { gelap: 'a', terang: 'b' }, warna: {}, spasiKata: 'lebar' } }, 'x', null);
  assert.ok(m.some((x) => x.startsWith('tema.spasiKata')));
});

test('aturan kanal contoh terbaca (labelTaksonomi, aksenTunggal, logoDiSampul)', () => {
  const [k] = muatRegistri({ akar: CONTOH }).kanal;
  assert.deepEqual(k.aturan, { labelTaksonomi: 'wajib', aksenTunggal: true, logoDiSampul: false });
  assert.equal(k.sebutanBagian, 'Bab');
  assert.equal(k.taksonomi.nama, 'Golongan');
});

test('periksaKanal menyebut kunci wajib yang hilang dan id yang tidak cocok', () => {
  const m = periksaKanal({ id: 'beda', nama: 'X' }, 'asli', null);
  assert.ok(m.some((x) => x.startsWith('urutan wajib ada')));
  assert.ok(m.some((x) => x.includes('harus sama dengan nama folder')));
});

test('proyek tanpa akun = kanal bawaan; akun tak dikenal = null', () => {
  const { kanal } = muatRegistri({ akar: CONTOH });
  assert.equal(kanalProyek({}, kanal).id, 'contoh');
  assert.equal(kanalProyek({ akun: 'entah' }, kanal), null);
  assert.equal(ringkasKanal(kanal[0]).turunan, undefined);
});

test('registri repo: semua kanal valid, satu kanal bawaan, kontras teks ≥ 4,5:1', () => {
  const { kanal, galat } = muatRegistri({ akar: AKAR });
  assert.deepEqual(galat, []);
  assert.ok(kanal.length >= 2);
  assert.equal(kanal.filter((k) => k.bawaan).length, 1);
  const lum = (h) => {
    const c = h.replace('#', '').slice(0, 6).match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const kontras = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  for (const k of kanal)
    for (const mode of ['gelap', 'terang']) {
      const w = k.turunan.warna[mode];
      for (const [fg, bg] of [['text', 'bg'], ['text', 'surface'], ['text-muted', 'bg'], ['on-primary', 'primary']])
        assert.ok(kontras(w[fg], w[bg]) >= 4.5, `${k.id} ${mode}: ${fg} di atas ${bg} ${kontras(w[fg], w[bg]).toFixed(2)}`);
    }
});
