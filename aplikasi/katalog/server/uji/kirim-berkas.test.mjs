import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { kirimBerkas } from '../kirim-berkas.mjs';

async function denganServer(isi, jalankan) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kirim-berkas-'));
  const file = path.join(dir, 'video.mp4');
  fs.writeFileSync(file, isi);
  const server = http.createServer((req, res) => kirimBerkas(req, res, file));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    await jalankan({ file, port: server.address().port });
  } finally {
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

for (const headers of [{}, { range: 'bytes=0-' }]) {
  test(`berkas dilepas saat pemutar berhenti di tengah (${headers.range || 'tanpa Range'})`, async () => {
    await denganServer(Buffer.alloc(30e6), async ({ file, port }) => {
      const asli = fs.createReadStream;
      const aliran = [];
      fs.createReadStream = (...a) => {
        const s = asli(...a);
        aliran.push(s);
        return s;
      };
      try {
        await new Promise((ok, gagal) => {
          http.get({ host: '127.0.0.1', port, headers }, (res) => res.once('data', () => { res.destroy(); ok(); })).on('error', gagal);
        });
        for (let i = 0; i < 40 && !aliran[0]?.closed; i++) await new Promise((ok) => setTimeout(ok, 50));
        assert.equal(aliran.length, 1);
        assert.equal(aliran[0].closed, true);
        fs.writeFileSync(`${file}.baru`, 'baru');
        fs.renameSync(`${file}.baru`, file);
      } finally {
        fs.createReadStream = asli;
      }
    });
  });
}

test('Range mengirim potongan yang diminta', async () => {
  await denganServer('0123456789', async ({ port }) => {
    const r = await fetch(`http://127.0.0.1:${port}/`, { headers: { range: 'bytes=2-5' } });
    assert.equal(r.status, 206);
    assert.equal(r.headers.get('content-range'), 'bytes 2-5/10');
    assert.equal(r.headers.get('content-type'), 'video/mp4');
    assert.equal(await r.text(), '2345');
  });
});
