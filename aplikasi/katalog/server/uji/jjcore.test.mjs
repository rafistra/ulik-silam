import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { kreditLokal, buatJjcore, buatKlien, uraiRespons, sesuaikanArgumen, rencana, kumpulkanBerkas, kreditDari, uraiSuara, modelDariKonsep, infoJob } from '../jjcore.mjs';

const konsep = {
  adegan: [
    { nomor: 1, babak: 1, narasiSuara: '[tense] Demam menggigilkanmu.' },
    { nomor: 2, babak: 1, narasiSuara: 'Kamu menulis surat.' },
    { nomor: 3, babak: 1, narasiSuara: '-', bunyiKunci: true },
    { nomor: 4, babak: 2, narasiSuara: 'Babak dua.' },
  ],
  suara: { model: 'Eleven v3', stability: 'Natural' },
  cueMusik: [{ nomor: 1, nama: 'Gigil di Halmahera', durasiTarget: '1:00', style: 'feverish ambient, instrumental, no vocals', exclude: 'vocals' }],
  sfx: [{ nomor: 2, bunyi: 'Ayam kampung', prompt: 'village chickens' }],
};

const SKEMA = {
  generate_speech: { type: 'object', required: ['lines', 'voice_id'], properties: { lines: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' } } } }, voice_id: {}, model: {}, language: {}, voice_settings: {}, prefix: {}, dry_run: {} } },
  generate_music: { type: 'object', properties: { prompt: {}, kind: {}, length_seconds: {} } },
  generate_sound_effect: { type: 'object', properties: { prompt: {}, count: {}, dry_run: {} } },
  list_voices: { type: 'object', properties: { search: {}, language: {} } },
  get_job: { type: 'object', properties: { job_id: {} } },
};

/** Server MCP palsu: mencatat panggilan dan menjawab sesuai alat. */
function serverPalsu({ jawab, sse = false } = {}) {
  const log = [];
  const res = (badan, headers = {}) => {
    const teks = sse ? `event: message\ndata: ${JSON.stringify(badan)}\n\n` : JSON.stringify(badan);
    return new Response(teks, { status: 200, headers: { 'content-type': sse ? 'text/event-stream' : 'application/json', ...headers } });
  };
  const ambil = async (url, opsi = {}) => {
    if (!opsi.method) {
      log.push({ unduh: url });
      if (url.endsWith('.json')) return new Response('[{"word":"Demam","start":0,"end":0.4}]');
      return new Response(Buffer.from(`AUDIO ${url}`), { headers: { 'content-type': 'audio/mpeg' } });
    }
    const b = JSON.parse(opsi.body);
    log.push({ method: b.method, params: b.params, auth: opsi.headers.Authorization, sesi: opsi.headers['Mcp-Session-Id'] });
    if (b.method === 'initialize') return res({ jsonrpc: '2.0', id: b.id, result: { protocolVersion: '2025-06-18', capabilities: {} } }, { 'mcp-session-id': 'sesi-1' });
    if (!b.id) return new Response(null, { status: 202 });
    if (b.method === 'tools/list') return res({ jsonrpc: '2.0', id: b.id, result: { tools: Object.entries(SKEMA).map(([name, inputSchema]) => ({ name, inputSchema })) } });
    const hasil = jawab(b.params.name, b.params.arguments);
    return res({ jsonrpc: '2.0', id: b.id, result: { content: [{ type: 'text', text: JSON.stringify(hasil) }] } });
  };
  return { ambil, log };
}

test('uraiRespons membaca JSON biasa dan SSE', () => {
  assert.deepEqual(uraiRespons('{"id":1,"result":{}}', 'application/json', 1), { id: 1, result: {} });
  const sse = 'event: message\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\n\nevent: message\ndata: {"jsonrpc":"2.0","id":7,"result":{"ok":true}}\n\n';
  assert.deepEqual(uraiRespons(sse, 'text/event-stream', 7).result, { ok: true });
});

test('sesuaikanArgumen membuang argumen di luar skema dan membungkus lines', () => {
  const a = sesuaikanArgumen(SKEMA.generate_speech, { lines: ['a', 'b'], voice_id: 'v', voice_name: 'x', model: undefined });
  assert.deepEqual(a, { lines: [{ text: 'a' }, { text: 'b' }], voice_id: 'v' });
  assert.throws(() => sesuaikanArgumen(SKEMA.generate_speech, { lines: ['a'] }, 'generate_speech'), /voice_id/);
  assert.deepEqual(sesuaikanArgumen({}, { x: 1 }), { x: 1 });
});

test('rencana narasi per babak melewati adegan bunyi kunci dan memakai voice proyek', () => {
  assert.throws(() => rencana(konsep, {}, 'narasi', 1), /voice/);
  const r = rencana(konsep, { jjcore_voice_id: 'v1' }, 'narasi', 1);
  assert.equal(r.alat, 'generate_speech');
  assert.deepEqual(r.args.lines, ['[tense] Demam menggigilkanmu.', 'Kamu menulis surat.']);
  assert.equal(r.args.model, 'eleven_v3');
  assert.deepEqual(r.args.voice_settings, { stability: 0.5 });
  assert.equal('language' in r.args, false, 'bahasa dibiarkan otomatis; kode bahasa mengubah warna suara');
  const t = rencana(konsep, { jjcore_voice_id: 'v1', jjcore_model: 'eleven_v4_turbo' }, 'narasi', 1);
  assert.equal(t.args.model, 'eleven_v4_turbo');
  assert.equal(t.args.voice_settings, undefined, 'stabilitas Creative/Natural/Robust hanya untuk v3');
  assert.deepEqual(r.keluaran.map((o) => o.rel), ['narasi/adegan-01', 'narasi/adegan-02']);
  const g = rencana(konsep, { jjcore_voice_id: 'v1' }, 'narasi', 1, { 2: '[sad] Kamu menulis surat itu.' });
  assert.deepEqual(g.args.lines, ['[tense] Demam menggigilkanmu.', '[sad] Kamu menulis surat itu.']);
  assert.equal(g.karakter, '[tense] Demam menggigilkanmu.'.length + '[sad] Kamu menulis surat itu.'.length);
  const s2 = rencana(konsep, { jjcore_voice_id: 'v1' }, 'narasi-adegan', 2, { 2: '[sad] Kamu menulis surat itu.' });
  assert.equal(s2.judul, 'Narasi adegan 2');
  assert.deepEqual(s2.args.lines, ['[sad] Kamu menulis surat itu.']);
  assert.deepEqual(s2.keluaran.map((o) => o.rel), ['narasi/adegan-02']);
  assert.equal(s2.args.prefix, 'adegan-02');
  assert.throws(() => rencana(konsep, { jjcore_voice_id: 'v1' }, 'narasi-adegan', 99), /tidak ada/);
  const m = rencana(konsep, {}, 'musik', 1);
  assert.equal(m.args.kind, 'backsound');
  assert.equal(m.args.length_seconds, 60);
  assert.equal(m.keluaran[0].rel, 'musik/cue-1-gigil-di-halmahera');
  assert.equal(rencana(konsep, {}, 'sfx', 2).keluaran[0].rel, 'sfx/sfx-02-ayam-kampung');
});

test('pembaca hasil: berkas, job, kredit, voice, model', () => {
  const b = kumpulkanBerkas({ clips: [{ url: 'https://x/a.mp3', captions_url: 'https://x/a.json' }, { audio_url: 'https://x/b.wav' }] });
  assert.deepEqual(b.map((x) => x.url), ['https://x/a.mp3', 'https://x/b.wav']);
  assert.equal(b[0].kata, 'https://x/a.json');
  assert.deepEqual(infoJob({ job_id: 'j1', status: 'processing' }).jalan, true);
  assert.equal(kreditDari({ estimate: { credits: 120 } }), 120);
  const s = uraiSuara({ favorites: [{ id: 'a', name: 'Budi', gender: 'male', use_case: 'narrative_story' }], my_clones: [], library: [{ id: 'b', name: 'Sari', description: ' hangat ' }], default_model: 'eleven_v4_turbo', models: [{ id: 'eleven_v3', label: 'Eleven v3', credits_per_char: 1 }] });
  assert.deepEqual(s.suara[0], { id: 'a', nama: 'Budi', grup: 'Favorit', keterangan: 'male · narrative story', deskripsi: '', contoh: null });
  assert.deepEqual([s.suara[1].grup, s.suara[1].deskripsi], ['Pustaka', 'hangat']);
  assert.deepEqual(s.model, [{ id: 'eleven_v3', label: 'Eleven v3', tarif: 1 }]);
  assert.equal(s.modelBawaan, 'eleven_v4_turbo');
  assert.equal(modelDariKonsep('Eleven Multilingual v2'), 'eleven_multilingual_v2');
  assert.equal(modelDariKonsep('-'), null);
});

test('klien MCP memakai sesi, kunci Bearer, dan jawaban SSE', async () => {
  const sv = serverPalsu({ sse: true, jawab: () => ({ ok: 1 }) });
  const k = buatKlien({ kunci: 'jj_rahasia', ambil: sv.ambil });
  assert.deepEqual(await k.panggil('list_voices', {}), { ok: 1 });
  assert.deepEqual(sv.log.map((x) => x.method), ['initialize', 'notifications/initialized', 'tools/call']);
  assert.ok(sv.log.every((x) => x.auth === 'Bearer jj_rahasia'));
  assert.equal(sv.log[2].sesi, 'sesi-1');
});

function lingkungan(env = { JJCORE_API_KEY: 'jj_uji' }) {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'jjcore-'));
  fs.mkdirSync(path.join(akar, 'proyek', 'p'), { recursive: true });
  fs.writeFileSync(path.join(akar, 'proyek', 'p', 'proyek.yaml'), 'judul: Uji\njjcore_voice_id: v1\n');
  const asetDir = path.join(akar, 'aset');
  const data = {
    AKAR: akar,
    asetDir: () => asetDir,
    konsep: () => ({ hasil: konsep }),
    bacaYaml: (f) => Object.fromEntries(fs.readFileSync(f, 'utf8').trim().split('\n').map((b) => b.split(': '))),
    tulisKunciBerkas: () => {},
    bersihkanSimpanan: () => {},
  };
  const tugas = [];
  const registri = {
    berjalan: () => null,
    daftarkan: (o) => {
      const t = { id: 't1', ...o, log: [], status: 'berjalan' };
      let selesai;
      t.beres = new Promise((r) => (selesai = r));
      tugas.push(t);
      return { t, perbarui: (x) => x.log && t.log.push(...[].concat(x.log)), akhiri: (status, pesan) => (Object.assign(t, { status, pesan }), selesai()) };
    },
  };
  return { akar, asetDir, data, registri, tugas, bacaEnv: () => env };
}

test('tanpa kunci: pesan jelas, status adaKunci false', async () => {
  const l = lingkungan({});
  const jj = buatJjcore({ bacaEnv: l.bacaEnv, data: l.data, registri: l.registri, ambil: async () => assert.fail('tidak boleh memanggil jaringan') });
  assert.equal(jj.status().adaKunci, false);
  await assert.rejects(jj.perkiraan('p', { jenis: 'sfx', nomor: 2 }), (e) => e.status === 412 && /JJCORE_API_KEY/.test(e.message));
});

test('perkiraan memakai dry_run dan menandai berkas yang akan diganti', async () => {
  const l = lingkungan();
  fs.mkdirSync(path.join(l.asetDir, 'proyek', 'p', 'sfx'), { recursive: true });
  fs.writeFileSync(path.join(l.asetDir, 'proyek', 'p', 'sfx', 'sfx-02-ayam-kampung.wav'), 'lama');
  const sv = serverPalsu({ jawab: (nama, args) => (args.dry_run ? { dry_run: true, total_credits: 40 } : assert.fail('tanpa pembuatan')) });
  const jj = buatJjcore({ bacaEnv: l.bacaEnv, data: l.data, registri: l.registri, ambil: sv.ambil });
  const p = await jj.perkiraan('p', { jenis: 'sfx', nomor: 2 });
  assert.equal(p.biaya.kredit, 40);
  assert.deepEqual(p.berkas, [{ label: 'SFX 2 · Ayam kampung', rel: 'sfx/sfx-02-ayam-kampung', ada: true }]);
  // Musik: skema tanpa dry_run → dihitung dari tarif (60 detik × 38 kredit), jjcore tidak dipanggil.
  const m = await jj.perkiraan('p', { jenis: 'musik', nomor: 1 });
  assert.equal(m.biaya.sumber, 'tarif');
  assert.equal(m.biaya.kredit, 2280);
  assert.equal(sv.log.filter((x) => x.method === 'tools/call').length, 1);
});

test('buat narasi: menunggu job, mengunduh semua klip dan words.json, mencadangkan berkas lama', async () => {
  const l = lingkungan();
  const dirNarasi = path.join(l.asetDir, 'proyek', 'p', 'narasi');
  fs.mkdirSync(dirNarasi, { recursive: true });
  fs.writeFileSync(path.join(dirNarasi, 'adegan-01.mp3'), 'lama');
  let cek = 0;
  const sv = serverPalsu({
    jawab: (nama, args) => {
      if (nama === 'generate_speech') {
        assert.deepEqual(args.lines, [{ text: '[tense] Demam menggigilkanmu.' }, { text: 'Kamu menulis surat.' }]);
        return { job_id: 'j1', status: 'queued' };
      }
      if (nama === 'get_job') return ++cek < 2 ? { job_id: 'j1', status: 'processing' } : { status: 'done', files: [{ url: 'https://cdn/s01.mp3', captions_url: 'https://cdn/s01.json' }, { url: 'https://cdn/s02.mp3', captions_url: 'https://cdn/s02.json' }] };
      assert.fail(nama);
    },
  });
  const jj = buatJjcore({ bacaEnv: l.bacaEnv, data: l.data, registri: l.registri, ambil: sv.ambil, tidur: async () => {} });
  const r = jj.buat('p', { jenis: 'narasi', nomor: 1 });
  assert.equal(r.judul, 'Narasi babak 1');
  await l.tugas[0].beres;
  assert.equal(l.tugas[0].status, 'selesai', l.tugas[0].pesan);
  assert.equal(fs.readFileSync(path.join(dirNarasi, 'adegan-01.mp3'), 'utf8'), 'AUDIO https://cdn/s01.mp3');
  assert.equal(fs.readFileSync(path.join(dirNarasi, 'adegan-02.mp3'), 'utf8'), 'AUDIO https://cdn/s02.mp3');
  assert.ok(fs.existsSync(path.join(dirNarasi, 'kata', 'adegan-01.words.json')));
  assert.equal(fs.readdirSync(path.join(dirNarasi, '_lama')).length, 1);
});

test('buat gagal bila jumlah berkas kurang; tidak ada berkas yang ditulis', async () => {
  const l = lingkungan();
  const sv = serverPalsu({ jawab: () => ({ files: [{ url: 'https://cdn/s01.mp3' }] }) });
  const jj = buatJjcore({ bacaEnv: l.bacaEnv, data: l.data, registri: l.registri, ambil: sv.ambil });
  jj.buat('p', { jenis: 'narasi', nomor: 1 });
  await l.tugas[0].beres;
  assert.equal(l.tugas[0].status, 'gagal');
  assert.match(l.tugas[0].pesan, /1 berkas.*2/);
  assert.equal(fs.existsSync(path.join(l.asetDir, 'proyek', 'p', 'narasi')), false);
});

test('kreditLokal memakai tarif jjcore', () => {
  assert.equal(kreditLokal('generate_speech', { model: 'eleven_v4_turbo' }, 1001).kredit, 501);
  assert.equal(kreditLokal('generate_speech', { model: 'eleven_v3' }, 1000).kredit, 1000);
  assert.equal(kreditLokal('generate_sound_effect', { duration_seconds: 10, loop: true, count: 1 }).kredit, 100);
  assert.equal(kreditLokal('generate_music', { kind: 'backsound' }).kredit, 2280);
});

test('rencana SFX: suasana jadi loop 10 detik, nama berkas sama dengan pipeline video', () => {
  const k = { adegan: [], sfx: [{ nomor: 1, bunyi: 'Serangga siang (opsional)', kataKunci: 'insects', prompt: 'insects' }, { nomor: 3, bunyi: 'Pintu dibanting', prompt: 'door slam' }, { nomor: 4, bunyi: 'Serangga siang (opsional)', prompt: 'insects' }] };
  const a = rencana(k, {}, 'sfx', 1);
  assert.deepEqual([a.args.loop, a.args.duration_seconds, a.keluaran[0].rel], [true, 10, 'sfx/sfx-01-serangga-siang']);
  const b = rencana(k, {}, 'sfx', 3);
  assert.deepEqual([b.args.loop, b.args.duration_seconds], [false, 3]);
  assert.equal(rencana(k, {}, 'sfx', 4).keluaran[0].rel, 'sfx/sfx-01-serangga-siang');
});

test('koneksi gagal sesaat: panggilan aman diulang, pembuatan tidak', async () => {
  const sv = serverPalsu({ jawab: () => ({ ok: 1 }) });
  let gagal = 0;
  const putus = () => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
  const ambil = async (url, o) => {
    if (gagal-- > 0) throw putus();
    return sv.ambil(url, o);
  };
  const k = buatKlien({ kunci: 'jj', ambil, tidur: async () => {} });
  gagal = 2;
  assert.deepEqual(await k.panggil('list_voices', {}), { ok: 1 });
  gagal = 1;
  await assert.rejects(k.panggil('generate_sound_effect', { prompt: 'x' }), (e) => e.status === 502 && /fetch failed: ECONNRESET/.test(e.message));
  assert.equal(sv.log.filter((x) => x.params?.name === 'generate_sound_effect').length, 0);
});
