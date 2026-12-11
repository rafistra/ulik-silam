// Kanal baru cukup folder kanal/<id>/ dan merek/<id>/ (PRD FR-KNL-005, FR-KNL-007): pengurai, video, gabungan,
// carousel, dan skrip Python mengenalinya tanpa perubahan kode. Juga uji grep: kode inti tidak menyebut id kanal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const KONSEP = path.join(REPO, 'proyek', 'narasi-perpindahan-kayan-miau-baru-part-1', 'KONSEP.md');

function akarSementara() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'kanal-baru-'));
  for (const id of fs.readdirSync(path.join(REPO, 'kanal'))) {
    if (!fs.existsSync(path.join(REPO, 'kanal', id, 'kanal.json'))) continue;
    fs.cpSync(path.join(REPO, 'kanal', id), path.join(t, 'kanal', id), { recursive: true });
    fs.mkdirSync(path.join(t, 'merek', id), { recursive: true });
    for (const f of ['tokens.json', 'VERSION']) if (fs.existsSync(path.join(REPO, 'merek', id, f))) fs.copyFileSync(path.join(REPO, 'merek', id, f), path.join(t, 'merek', id, f));
  }
  const dasar = JSON.parse(fs.readFileSync(path.join(t, 'kanal', 'ulik-silam', 'kanal.json'), 'utf8'));
  const baru = {
    ...dasar,
    id: 'zz-senja',
    nama: 'Ulik Senja',
    urutan: 9,
    bawaan: false,
    awalanSlug: 'senja-',
    komponen: { ...dasar.komponen, video: 'nyala-pucat' },
    video: { ...dasar.video, satuanGabungan: 'Babak' },
  };
  fs.mkdirSync(path.join(t, 'kanal', 'zz-senja'), { recursive: true });
  fs.writeFileSync(path.join(t, 'kanal', 'zz-senja', 'kanal.json'), JSON.stringify(baru, null, 2));
  fs.mkdirSync(path.join(t, 'merek', 'zz-senja'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'merek', 'ulik-silam', 'tokens.json'), path.join(t, 'merek', 'zz-senja', 'tokens.json'));
  return t;
}

test('kanal baru dikenali pengurai, video, gabungan, carousel, dan skrip Python tanpa perubahan kode', { skip: !fs.existsSync(KONSEP) }, () => {
  const t = akarSementara();
  try {
    const md = fs.readFileSync(KONSEP, 'utf8').replace(/^(\| Judul \|.*\|)$/m, '$1\n| Akun | Ulik Senja |');
    const fMd = path.join(t, 'KONSEP.md');
    fs.writeFileSync(fMd, md);
    const skrip = `
      const fs = await import('node:fs');
      const { uraiKonsep } = await import(${JSON.stringify(path.join(REPO, 'paket/urai-konsep/index.mjs'))});
      const { dataKonsep } = await import(${JSON.stringify(path.join(REPO, 'paket/video/siapkan.mjs'))});
      const { kanal, AKUN_SAH } = await import(${JSON.stringify(path.join(REPO, 'paket/video/merek.mjs'))});
      const { teksPenanda } = await import(${JSON.stringify(path.join(REPO, 'paket/video/gabungan.mjs'))});
      const { merekCarousel } = await import(${JSON.stringify(path.join(REPO, 'paket/carousel/siapkan.mjs'))});
      const md = fs.readFileSync(${JSON.stringify(fMd)}, 'utf8');
      const k = uraiKonsep(md);
      const d = dataKonsep(k, md);
      console.log(JSON.stringify({
        sah: AKUN_SAH, akun: k.akun, masalah: k.validasi.masalah, adaSeri: 'seri' in k,
        gaya: d.proyek.gaya, penanda: teksPenanda(kanal('zz-senja').video.satuanGabungan, 'bab', 2, 4),
        carousel: merekCarousel('zz-senja').nama,
      }));`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', skrip], { env: { ...process.env, ULIK_AKAR: t }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const h = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.ok(h.sah.includes('zz-senja'));
    assert.equal(h.akun, 'zz-senja');
    assert.ok(!h.masalah.some((m) => /Akun/.test(m)), h.masalah.join('\n'));
    assert.equal(h.adaSeri, false);
    assert.equal(h.gaya, 'nyala-pucat');
    assert.equal(h.penanda, 'Babak 2 dari 4');
    assert.equal(h.carousel, 'Ulik Senja');

    const py = spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(path.join(REPO, 'scripts'))}); import kanal; print(kanal.ID); print(kanal.akun_dari_konsep(open(${JSON.stringify(fMd)}, encoding='utf-8').read())); print(kanal.satuan_gabungan('zz-senja'))`], {
      env: { ...process.env, ULIK_AKAR: t },
      encoding: 'utf8',
    });
    if (py.error?.code !== 'ENOENT') {
      assert.equal(py.status, 0, py.stderr);
      const [id, akun, satuan] = py.stdout.trim().split('\n');
      assert.match(id, /zz-senja/);
      assert.equal(akun, 'zz-senja');
      assert.equal(satuan, 'babak');
    }
  } finally {
    fs.rmSync(t, { recursive: true, force: true });
  }
});

// Id kanal hanya boleh ada di data (kanal/, merek/, proyek/), uji, dan dokumen. Pengecualian: penanda berkas hasil
// alat dialog (format data yang sudah tertulis di aset) dan User-Agent permintaan peta ke layanan luar.
const IZIN = [/const PENANDA = 'ulik-silam:rakit-dialog'/, /const UA = 'ulik-silam-peta\/1\.0/];
const FOLDER_KODE = ['aplikasi/katalog/src', 'aplikasi/katalog/server', 'paket', 'scripts'];

test('kode inti tidak bercabang pada id kanal', () => {
  const temuan = [];
  const telusuri = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!['node_modules', 'uji', 'contoh', 'dist', 'out'].includes(e.name)) telusuri(p);
      } else if (/\.(m?js|jsx|tsx?|css|py)$/.test(e.name)) {
        fs.readFileSync(p, 'utf8')
          .split('\n')
          .forEach((b, i) => {
            if (/ulik-silam|ulik-malam|adalahMalam/.test(b) && !IZIN.some((re) => re.test(b))) temuan.push(`${path.relative(REPO, p)}:${i + 1}: ${b.trim()}`);
          });
      }
    }
  };
  for (const d of FOLDER_KODE) if (fs.existsSync(path.join(REPO, d))) telusuri(path.join(REPO, d));
  assert.deepEqual(temuan, []);
});
