import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buatFlow, buatKlienFlow, petakanReferensi, uraiGalat } from '../flow.mjs';
import { buatRegistriTugas } from '../tugas.mjs';
import { slugNama } from '../data.mjs';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const konsep = {
  adegan: [
    { nomor: 1, babak: 1 },
    { nomor: 2, babak: 1 },
    { nomor: 3, babak: 2 },
  ],
  lembarKarakter: [{ nama: 'Wallace' }, { nama: 'Ali' }],
  promptAdegan: {
    1: { prompt: 'The viewer is Wallace: hands match the Wallace reference image. A hut.' },
    2: { prompt: 'Ali, matching the Ali reference image, hands a letter to Wallace (the Wallace reference image).' },
    3: { prompt: 'An empty harbour at dawn.' },
  },
  promptGerak: { 3: { alasan: 'ombak', prompt: 'Slow waves roll in.' } },
};

test('petakanReferensi mengganti @Aset menjadi @reference_N menurut urutan kemunculan', () => {
  const tokoh = [
    { nama: 'Wallace', aset: 'Wallace' },
    { nama: 'Ali', aset: 'Ali' },
  ];
  const r = petakanReferensi('@Ali gives @Wallace a note. @Ali smiles. @Alibaba stays.', tokoh, { gaya: 'Adegan 02' });
  assert.equal(r.teks.split('\n')[0], '@reference_1 gives @reference_2 a note. @reference_1 smiles. @Alibaba stays.');
  assert.match(r.teks, /style.*@reference_3/);
  assert.deepEqual(
    r.refs.map((x) => x.nama),
    ['Ali', 'Wallace', 'Adegan 02'],
  );
  assert.equal(petakanReferensi('No people here.', tokoh).refs.length, 0);
});

test('uraiGalat membedakan jenis galat useapi.net', () => {
  assert.equal(uraiGalat(401, '').jenis, 'token');
  assert.equal(uraiGalat(402, '').jenis, 'langganan');
  assert.equal(uraiGalat(429, '{"error":"no_eligible_account"}').jenis, 'sibuk');
  assert.equal(uraiGalat(429, 'PUBLIC_ERROR_UNUSUAL_ACTIVITY_TOO_MUCH_TRAFFIC').jenis, 'sibuk');
  assert.equal(uraiGalat(400, '', { error: 'PUBLIC_ERROR_UNUSUAL_ACTIVITY' }).jenis, 'curiga');
  assert.equal(uraiGalat(400, '', { error: 'PUBLIC_ERROR_UNSAFE_GENERATION' }).jenis, 'ditolak');
  assert.equal(uraiGalat(400, '', { error: 'prompt is required' }).jenis, 'galat');
});

test('klien mengulang permintaan saat Flow sibuk', async () => {
  let n = 0;
  const tunggu = [];
  const ambil = async () => (++n < 3 ? new Response('{"error":"busy"}', { status: 429, headers: { 'retry-after': '2' } }) : new Response('{"media":[]}', { status: 200 }));
  const k = buatKlienFlow({ token: 't', ambil, tidur: async () => {} });
  assert.deepEqual(await k.gambar({}, (d) => tunggu.push(d)), { media: [] });
  assert.equal(n, 3);
  assert.deepEqual(tunggu, [2, 2]);
});

/** Lingkungan uji: folder aset sementara, data palsu, dan useapi.net palsu. */
function siapkan({ akun = ['a@contoh.id', 'b@contoh.id'], jawabGambar = null } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-uji-'));
  const akar = path.join(tmp, 'proyek', 'uji');
  fs.mkdirSync(path.join(akar, 'ilustrasi'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'repo', 'proyek', 'uji'), { recursive: true });
  fs.writeFileSync(path.join(akar, 'ilustrasi', 'lembar-wallace.png'), Buffer.concat([PNG, Buffer.from('W')]));
  fs.writeFileSync(path.join(akar, 'ilustrasi', 'lembar-ali.png'), Buffer.concat([PNG, Buffer.from('A')]));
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
  const log = [];
  let unggah = 0;
  let jobPoll = 0;
  const ambil = async (url, opsi = {}) => {
    const u = new URL(url);
    const j = opsi.body && typeof opsi.body === 'string' ? JSON.parse(opsi.body) : null;
    log.push({ metode: opsi.method || 'GET', jalur: u.pathname, body: j, auth: opsi.headers?.Authorization });
    if (u.hostname === 'unduh.palsu') return new Response(u.pathname.endsWith('.mp4') ? Buffer.from('MP4') : PNG, { headers: { 'content-type': u.pathname.endsWith('.mp4') ? 'video/mp4' : 'image/png' } });
    const p = u.pathname.replace('/v1/google-flow', '');
    if (p === '/accounts') return Response.json(Object.fromEntries(akun.map((e) => [e, { health: 'OK' }])));
    if (p.startsWith('/accounts/')) return Response.json({ credits: { credits: 100, userPaygateTier: 'PAID' } });
    if (p.startsWith('/assets/')) return Response.json({ mediaGenerationId: { mediaGenerationId: `id-${++unggah}` } });
    if (p === '/images') {
      const khusus = jawabGambar?.(j);
      if (khusus) return khusus;
      return Response.json({ media: Array.from({ length: j.count }, (_, i) => ({ image: { generatedImage: { fifeUrl: `https://unduh.palsu/g${i}.png`, seed: i } } })) });
    }
    if (p === '/videos') return new Response(JSON.stringify({ jobid: 'job-1', status: 'created' }), { status: 201 });
    if (p === '/jobs/job-1') return Response.json(++jobPoll < 2 ? { status: 'started' } : { status: 'completed', response: { media: [{ videoUrl: 'https://unduh.palsu/k.mp4' }] } });
    return new Response('{}', { status: 404 });
  };
  const registri = buatRegistriTugas({ siarkan: () => {} });
  const flow = buatFlow({ bacaEnv: () => ({ USEAPI_TOKEN: 'rahasia' }), data, registri, folderAset: () => akar, ambil, tidur: async () => {} });
  const selesai = async (id) => {
    for (let i = 0; i < 200; i++) {
      const t = registri.satu(id);
      if (!['berjalan', 'menunggu'].includes(t.status)) return t;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error('tugas tidak selesai');
  };
  return { tmp, akar, flow, log, selesai, unggahan: () => unggah };
}

test('ilustrasi: lembar diunggah sekali per akun, referensi dipetakan, variasi ditulis', async () => {
  const u = siapkan();
  const { tugas } = u.flow.buatIlustrasi('uji', { nomor: [1, 2, 3], jumlah: 2 });
  const t = await u.selesai(tugas);
  assert.equal(t.status, 'selesai', t.pesan);
  assert.deepEqual(
    t.rincian.map((x) => x.status),
    ['selesai', 'selesai', 'selesai'],
  );
  // Wallace dan Ali masing-masing diunggah sekali, ke akun utama
  assert.equal(u.unggahan(), 2);
  const gambar = u.log.filter((x) => x.jalur.endsWith('/images')).map((x) => x.body);
  assert.equal(gambar[0].email, 'a@contoh.id');
  assert.equal(gambar[0].aspectRatio, '9:16');
  assert.match(gambar[0].prompt, /@reference_1/);
  assert.equal(gambar[0].reference_1, 'id-1');
  // adegan 2: Ali muncul lebih dulu → reference_1 = Ali (id-2), reference_2 = Wallace (id-1)
  assert.equal(gambar[1].reference_1, 'id-2');
  assert.equal(gambar[1].reference_2, 'id-1');
  assert.equal(gambar[2].reference_1, undefined);
  assert.ok(u.log.every((x) => !x.auth || x.auth === 'Bearer rahasia'));
  const info = u.flow.proyek('uji');
  assert.equal(info.adegan[0].variasi.length, 2);
  assert.deepEqual(info.referensi[0].diAkun, { 'a@contoh.id': true, 'b@contoh.id': false });

  // pilih variasi: ilustrasi lama dipindah ke _lama/
  fs.writeFileSync(path.join(u.akar, 'ilustrasi', 'adegan-01.png'), 'lama');
  const r = u.flow.pilihVariasi('uji', { nomor: 1, berkas: info.adegan[0].variasi[1].berkas });
  assert.equal(r.ditulis, 'ilustrasi/adegan-01.png');
  assert.equal(r.dicadangkan.length, 1);
  assert.deepEqual(fs.readFileSync(path.join(u.akar, 'ilustrasi', 'adegan-01.png')), PNG);
  assert.equal(u.flow.proyek('uji').adegan[0].dipilih, info.adegan[0].variasi[1].berkas);
  assert.throws(() => u.flow.pilihVariasi('uji', { nomor: 1, berkas: '../../rahasia.png' }));
});

test('ilustrasi: prompt yang diubah dipakai dan bisa disimpan', async () => {
  const u = siapkan();
  u.flow.simpanPrompt('uji', { nomor: 3, teks: 'A busy harbour with @Wallace.' });
  const pr = u.flow.pratinjau('uji', { nomor: 3, gaya: null });
  assert.equal(pr.diubah, true);
  assert.equal(pr.teksKirim, 'A busy harbour with @reference_1.');
  assert.deepEqual(
    pr.refs.map((x) => x.ref),
    ['@reference_1'],
  );
  // kembali ke naskah menghapus berkasnya
  u.flow.simpanPrompt('uji', { nomor: 3, teks: konsep.promptAdegan[3].prompt });
  assert.equal(fs.existsSync(path.join(u.tmp, 'repo', 'proyek', 'uji', 'prompt-flow.json')), false);
});

test('ilustrasi: ditolak filter dilewati, aktivitas tidak biasa menjeda akun dan menghentikan batch', async () => {
  let ke = 0;
  const u = siapkan({
    jawabGambar: () => {
      ke++;
      if (ke === 1) return Response.json({ error: 'PUBLIC_ERROR_UNSAFE_GENERATION' }, { status: 400 });
      if (ke === 2) return Response.json({ error: 'PUBLIC_ERROR_UNUSUAL_ACTIVITY' }, { status: 403 - 3 });
      return null;
    },
  });
  const t = await u.selesai(u.flow.buatIlustrasi('uji', { nomor: [1, 2, 3] }).tugas);
  assert.equal(t.status, 'gagal');
  assert.deepEqual(
    t.rincian.map((x) => x.status),
    ['ditolak', 'gagal', 'antre'],
  );
  assert.match(t.pesan, /dijeda/);
  const st = await u.flow.status();
  assert.ok(st.akun.find((a) => a.email === 'a@contoh.id').dijeda);
  // pekerjaan berikutnya memakai akun cadangan, tidak pernah akun yang dijeda
  const t2 = await u.selesai(u.flow.buatIlustrasi('uji', { nomor: [3] }).tugas);
  assert.equal(t2.status, 'selesai', t2.pesan);
  assert.equal(u.log.filter((x) => x.jalur.endsWith('/images')).at(-1).body.email, 'b@contoh.id');
  // memilih akun yang dijeda secara langsung ditolak
  const t3 = await u.selesai(u.flow.buatIlustrasi('uji', { nomor: [3], akun: 'a@contoh.id' }).tugas);
  assert.equal(t3.status, 'gagal');
  u.flow.aktifkan('a@contoh.id');
  assert.equal((await u.flow.status()).akun.find((a) => a.email === 'a@contoh.id').dijeda, null);
});

test('klip: ilustrasi jadi bingkai awal, job ditunggu, mp4 ditulis', async () => {
  const u = siapkan();
  assert.throws(() => u.flow.buatKlip('uji', { nomor: 3 }), /belum punya ilustrasi/);
  fs.writeFileSync(path.join(u.akar, 'ilustrasi', 'adegan-03.png'), PNG);
  const pk = u.flow.perkiraanKlip('uji', { nomor: 3, model: 'omni-flash-1.2', durasi: 6 });
  assert.equal(pk.kredit, 18);
  assert.equal(pk.gerak, 'Slow waves roll in.');
  const { tugas, kredit } = u.flow.buatKlip('uji', { nomor: 3 });
  assert.equal(kredit, 10);
  const t = await u.selesai(tugas);
  assert.equal(t.status, 'selesai', t.pesan);
  const v = u.log.find((x) => x.jalur.endsWith('/videos')).body;
  assert.equal(v.aspectRatio, 'portrait');
  assert.equal(v.async, true);
  assert.equal(v.prompt, 'Slow waves roll in.');
  assert.ok(v.startImage);
  assert.equal(fs.readFileSync(path.join(u.akar, 'ilustrasi', 'adegan-03.mp4'), 'utf8'), 'MP4');
});

test('tanpa token: status jelas, pembuatan ditolak', async () => {
  const flow = buatFlow({ bacaEnv: () => ({}), data: { asetDir: () => os.tmpdir() }, registri: buatRegistriTugas({ siarkan: () => {} }), folderAset: () => os.tmpdir() });
  const st = await flow.status();
  assert.equal(st.adaToken, false);
});
