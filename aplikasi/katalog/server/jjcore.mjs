// Integrasi jjcore (server MCP HTTP, https://jjcore.id/mcp) untuk tab Audio: narasi per babak, musik per cue, SFX per baris.
// Kunci API pribadi dibaca dari JJCORE_API_KEY di .env; tidak pernah dikirim ke browser.
// Skema argumen alat dibaca dari tools/list saat berjalan; katalog hanya mengirim argumen yang ada di skema.
import fs from 'node:fs';
import path from 'node:path';

export const URL_BAWAAN = 'https://jjcore.id/mcp';
const VERSI_PROTOKOL = '2025-06-18';
const TUNGGU_JOB_MS = 15 * 60 * 1000;
const JEDA_JOB_MS = 4000;
const STATUS_JALAN = /^(queued|pending|running|processing|in_progress|started|waiting)$/i;
const STATUS_GAGAL = /^(failed|error|cancel(l)?ed)$/i;

export const PESAN_TANPA_KUNCI = 'Kunci jjcore belum diatur. Buat kunci di jjcore.id/mcp-server, lalu tambahkan JJCORE_API_KEY=jj_... ke .env.';

const galat = (pesan, status = 400) => Object.assign(new Error(pesan), { status });
const dua = (n) => String(n).padStart(2, '0');
const kebab = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'tanpa-nama';

// ---------- klien MCP ----------

/** Pesan JSON-RPC dari badan respons: JSON biasa atau aliran SSE (baris "data:"). */
export function uraiRespons(teks, jenis, id) {
  if (!/text\/event-stream/i.test(jenis || '')) return JSON.parse(teks);
  let terakhir = null;
  for (const blok of teks.split(/\r?\n\r?\n/)) {
    const data = blok
      .split(/\r?\n/)
      .filter((b) => b.startsWith('data:'))
      .map((b) => b.slice(5).trimStart())
      .join('\n');
    if (!data) continue;
    try {
      const o = JSON.parse(data);
      if (o.id === id) return o;
      terakhir = o;
    } catch {
      // bukan JSON; lewati
    }
  }
  if (terakhir) return terakhir;
  throw new Error('Respons jjcore tidak berisi pesan JSON-RPC.');
}

export function buatKlien({ url = URL_BAWAAN, kunci, ambil = fetch, batasMs = 180000 }) {
  let sesi = null;
  let siap = null;
  let nomor = 0;
  let alat = null;

  async function rpc(method, params, { notif = false, ulang = true } = {}) {
    const badan = notif ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: ++nomor, method, params };
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${kunci}`,
      'MCP-Protocol-Version': VERSI_PROTOKOL,
    };
    if (sesi) headers['Mcp-Session-Id'] = sesi;
    let r;
    try {
      r = await ambil(url, { method: 'POST', headers, body: JSON.stringify(badan), signal: AbortSignal.timeout(batasMs) });
    } catch (e) {
      throw galat(`jjcore tidak bisa dihubungi: ${e.message}`, 502);
    }
    const sid = r.headers.get('mcp-session-id');
    if (sid) sesi = sid;
    if (r.status === 401 || r.status === 403) throw galat('Kunci jjcore ditolak. Periksa JJCORE_API_KEY di .env.', 401);
    // Sesi kedaluwarsa: mulai ulang sekali.
    if (r.status === 404 && sesi && ulang && method !== 'initialize') {
      sesi = null;
      siap = null;
      await mulai();
      return rpc(method, params, { notif, ulang: false });
    }
    if (notif) return null;
    const teks = await r.text();
    if (!r.ok && !teks.trim()) throw galat(`jjcore menjawab HTTP ${r.status}.`, 502);
    let pesan;
    try {
      pesan = uraiRespons(teks, r.headers.get('content-type'), badan.id);
    } catch {
      throw galat(`Jawaban jjcore tidak terbaca (HTTP ${r.status}).`, 502);
    }
    if (pesan.error) throw galat(`jjcore: ${pesan.error.message || 'galat tanpa pesan'}`, 502);
    return pesan.result;
  }

  function mulai() {
    if (!siap)
      siap = (async () => {
        await rpc('initialize', { protocolVersion: VERSI_PROTOKOL, capabilities: {}, clientInfo: { name: 'katalog-ulik', version: '1' } });
        await rpc('notifications/initialized', {}, { notif: true });
      })().catch((e) => {
        siap = null;
        throw e;
      });
    return siap;
  }

  async function daftarAlat() {
    await mulai();
    if (!alat) {
      const r = await rpc('tools/list', {});
      alat = new Map((r?.tools || []).map((t) => [t.name, t]));
    }
    return alat;
  }

  async function skema(nama) {
    const t = (await daftarAlat()).get(nama);
    if (!t) throw galat(`Alat ${nama} tidak ada di server jjcore.`, 502);
    return t.inputSchema || {};
  }

  async function panggil(nama, args) {
    await mulai();
    const r = await rpc('tools/call', { name: nama, arguments: args });
    const isi = isiHasil(r);
    if (r?.isError) throw galat(`jjcore ${nama}: ${typeof isi === 'string' ? isi : isi?.teks || JSON.stringify(isi).slice(0, 300)}`, 502);
    return isi;
  }

  return { daftarAlat, skema, panggil };
}

/** Isi hasil tools/call: structuredContent, atau teks yang berupa JSON, atau { teks }. */
export function isiHasil(r) {
  if (r?.structuredContent) return r.structuredContent;
  const teks = (r?.content || [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('\n')
    .trim();
  try {
    return JSON.parse(teks);
  } catch {
    const m = teks.match(/\{[\s\S]*\}/);
    if (m)
      try {
        return JSON.parse(m[0]);
      } catch {
        // bukan JSON
      }
    return { teks };
  }
}

// ---------- penyesuaian argumen ----------

/**
 * Buang argumen yang tidak ada di skema alat, ubah lines berupa teks menjadi objek bila skemanya meminta objek,
 * dan laporkan argumen wajib yang tidak bisa diisi katalog.
 */
export function sesuaikanArgumen(skema, args, nama = 'alat') {
  const prop = skema?.properties;
  if (!prop) return args;
  const hasil = {};
  for (const [k, v] of Object.entries(args)) {
    if (!(k in prop) || v == null) continue;
    if (k === 'lines' && Array.isArray(v) && prop.lines?.items?.type === 'object') {
      const p = prop.lines.items.properties || {};
      const kunci = ['text', 'teks', 'content', 'line'].find((x) => x in p) || 'text';
      hasil[k] = v.map((x) => (typeof x === 'string' ? { [kunci]: x } : x));
    } else hasil[k] = v;
  }
  const kurang = (skema.required || []).filter((k) => !(k in hasil));
  if (kurang.length) throw galat(`Alat ${nama} di jjcore membutuhkan ${kurang.join(', ')}, yang belum didukung katalog.`, 502);
  return hasil;
}

// ---------- rencana per jenis ----------

const STABILITAS = { creative: 0, kreatif: 0, natural: 0.5, alami: 0.5, robust: 1, stabil: 1 };
/** "Eleven v3" → eleven_v3, "Eleven Multilingual v2" → eleven_multilingual_v2. */
export const modelDariKonsep = (s) => {
  const t = String(s || '').trim().toLowerCase();
  if (!t || t === '-') return null;
  return t.startsWith('eleven') ? t.replace(/[^a-z0-9]+/g, '_') : null;
};
const detik = (s) => {
  const m = String(s || '').match(/(\d+):(\d{1,2})/);
  if (m) return +m[1] * 60 + +m[2];
  const d = String(s || '').match(/(\d+)\s*(dtk|detik|s)\b/i);
  return d ? +d[1] : null;
};

/** Adegan ber-narator di satu babak (adegan bunyi kunci dan Narasi "-" dilewati). */
export const adeganNarasi = (k, babak) => (k.adegan || []).filter((a) => String(a.babak) === String(babak) && !a.bunyiKunci && a.narasiSuara?.trim() && a.narasiSuara.trim() !== '-');

/**
 * Rencana satu pembuatan: alat, argumen (sebelum disesuaikan skema), dan berkas keluaran relatif ke folder aset proyek.
 * jenis: narasi (nomor = babak), musik (nomor = cue), sfx (nomor = baris SFX).
 */
export function rencana(k, meta, jenis, nomor) {
  if (!k?.adegan) throw galat('KONSEP.md belum ada atau tidak terbaca.');
  if (jenis === 'narasi') {
    const adegan = adeganNarasi(k, nomor);
    if (!adegan.length) throw galat(`Babak ${nomor} tidak punya narasi narator.`);
    const voice = meta.jjcore_voice_id;
    if (!voice) throw galat('Pilih voice jjcore dulu.');
    const stab = STABILITAS[String(k.suara?.stability || '').trim().toLowerCase()];
    return {
      alat: 'generate_speech',
      judul: `Narasi babak ${nomor}`,
      args: {
        lines: adegan.map((a) => a.narasiSuara.trim()),
        voice_id: voice,
        voice_name: meta.jjcore_voice || undefined,
        model: meta.jjcore_model || modelDariKonsep(k.suara?.model) || undefined,
        language: 'id',
        voice_settings: stab != null ? { stability: stab } : undefined,
        prefix: `babak-${nomor}`,
      },
      keluaran: adegan.map((a) => ({ rel: `narasi/adegan-${dua(a.nomor)}`, kata: `narasi/kata/adegan-${dua(a.nomor)}.words.json`, label: `Adegan ${a.nomor}` })),
      karakter: adegan.reduce((n, a) => n + a.narasiSuara.trim().length, 0),
    };
  }
  if (jenis === 'musik') {
    const c = (k.cueMusik || []).find((x) => String(x.nomor) === String(nomor));
    if (!c) throw galat(`Cue ${nomor} tidak ada di KONSEP.md.`);
    const instrumental = /instrumental|no vocals/i.test(c.style || '');
    return {
      alat: 'generate_music',
      judul: `Musik cue ${c.nomor}`,
      args: {
        prompt: [c.style, c.exclude && c.exclude !== '-' ? `Avoid: ${c.exclude}` : null].filter(Boolean).join('. '),
        kind: instrumental ? 'backsound' : 'music',
        length_seconds: detik(c.durasiTarget) || undefined,
      },
      keluaran: [{ rel: `musik/cue-${c.nomor}-${kebab(c.nama)}`, label: `Cue ${c.nomor} · ${c.nama}` }],
      detik: detik(c.durasiTarget),
    };
  }
  if (jenis === 'sfx') {
    const x = (k.sfx || []).find((s) => String(s.nomor) === String(nomor));
    if (!x) throw galat(`SFX ${nomor} tidak ada di KONSEP.md.`);
    if (!x.prompt?.trim()) throw galat(`SFX ${nomor} belum punya prompt.`);
    return {
      alat: 'generate_sound_effect',
      judul: `SFX ${x.nomor}`,
      args: { prompt: x.prompt.trim(), count: 1 },
      keluaran: [{ rel: `sfx/sfx-${dua(x.nomor)}-${kebab(x.bunyi)}`, label: `SFX ${x.nomor} · ${x.bunyi}` }],
    };
  }
  throw galat(`Jenis ${jenis} tidak dikenal.`);
}

// ---------- membaca hasil ----------

/** Semua berkas di hasil jjcore (objek ber-url http), berurutan seperti di jawaban. */
export function kumpulkanBerkas(o, hasil = []) {
  if (Array.isArray(o)) o.forEach((x) => kumpulkanBerkas(x, hasil));
  else if (o && typeof o === 'object') {
    const url = o.url || o.audio_url || o.file_url || o.download_url;
    if (typeof url === 'string' && /^https?:\/\//.test(url) && !/\.(json|txt|srt|vtt)(\?|$)/i.test(url)) hasil.push({ url, kata: o.captions_url || o.words_url || null, nama: o.name || o.filename || o.file_name || null });
    else for (const v of Object.values(o)) if (v && typeof v === 'object') kumpulkanBerkas(v, hasil);
  }
  return hasil;
}

/** { id, status } job bila hasil masih berupa job. */
export function infoJob(o) {
  const cari = (x) => (x && typeof x === 'object' ? x : null);
  const j = cari(o?.job) || o;
  const id = j?.job_id || o?.job_id || (j !== o ? j?.id : null);
  const status = String(j?.status || o?.status || '');
  return { id: id || null, status, jalan: STATUS_JALAN.test(status), gagal: STATUS_GAGAL.test(status), pesan: j?.error || o?.error || null };
}

/** Kredit dari hasil dry_run: angka pertama berkunci credit/kredit/cost (rekursif). */
export function kreditDari(o) {
  if (!o || typeof o !== 'object') return null;
  for (const [k, v] of Object.entries(o)) if (/credit|kredit|cost|biaya/i.test(k) && typeof v === 'number') return v;
  for (const v of Object.values(o)) {
    const n = typeof v === 'object' ? kreditDari(v) : null;
    if (n != null) return n;
  }
  return null;
}

/** Daftar voice dan model dari hasil list_voices. */
export function uraiSuara(o) {
  const suara = [];
  const model = new Set();
  const jalan = (x, kunciInduk = '') => {
    if (Array.isArray(x)) return x.forEach((y) => jalan(y, kunciInduk));
    if (!x || typeof x !== 'object') {
      if (typeof x === 'string' && /model/i.test(kunciInduk) && /^eleven_/.test(x)) model.add(x);
      return;
    }
    if (typeof x.voice_id === 'string') {
      suara.push({
        id: x.voice_id,
        nama: x.name || x.voice_name || x.voice_id,
        keterangan: [x.category, x.gender, x.age, x.accent, x.language, x.description].filter((v) => typeof v === 'string' && v).join(' · ').slice(0, 200),
        contoh: x.preview_url || null,
      });
      return;
    }
    if (/model/i.test(kunciInduk) && typeof (x.model_id || x.id) === 'string' && /^eleven_/.test(x.model_id || x.id)) model.add(x.model_id || x.id);
    for (const [k, v] of Object.entries(x)) jalan(v, k);
  };
  jalan(o);
  const unik = [...new Map(suara.map((s) => [s.id, s])).values()];
  return { suara: unik, model: [...model] };
}

// ---------- layanan ----------

const ekstensi = (url, jenis) => {
  const m = new URL(url).pathname.match(/\.(mp3|wav|m4a|ogg|flac|opus)$/i);
  if (m) return m[1].toLowerCase();
  if (/wav/i.test(jenis || '')) return 'wav';
  return 'mp3';
};

/** Berkas lama dengan nama dasar sama (ekstensi audio apa pun) dipindah ke <folder>/_lama/ sebelum ditimpa. */
function cadangkan(akar, relDasar) {
  const dir = path.join(akar, path.dirname(relDasar));
  const dasar = path.basename(relDasar);
  if (!fs.existsSync(dir)) return [];
  const pindah = [];
  for (const f of fs.readdirSync(dir)) {
    if (!new RegExp(`^${dasar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.(mp3|wav|m4a|ogg|flac|opus|aac)$`, 'i').test(f)) continue;
    const lama = path.join(dir, '_lama');
    fs.mkdirSync(lama, { recursive: true });
    const tujuan = path.join(lama, f.replace(/(\.\w+)$/, `-${new Date().toISOString().replace(/[:.]/g, '-')}$1`));
    fs.renameSync(path.join(dir, f), tujuan);
    pindah.push(path.relative(akar, tujuan));
  }
  return pindah;
}

export function buatJjcore({ bacaEnv, data, registri, folderAset = null, ambil = fetch, tidur = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let klien = null;
  let kunciKlien = null;
  const konfigurasi = () => {
    const e = bacaEnv();
    return { kunci: e.JJCORE_API_KEY || '', url: e.JJCORE_URL || URL_BAWAAN };
  };
  const ambilKlien = () => {
    const { kunci, url } = konfigurasi();
    if (!kunci) throw galat(PESAN_TANPA_KUNCI, 412);
    if (!klien || kunciKlien !== `${url}|${kunci}`) {
      klien = buatKlien({ url, kunci, ambil });
      kunciKlien = `${url}|${kunci}`;
    }
    return klien;
  };

  function proyek(slug) {
    const meta = data.bacaYaml(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml'));
    const k = data.konsep(slug)?.hasil;
    return { meta, k, akar: folderAset ? folderAset(slug) : path.join(data.asetDir(), 'proyek', slug) };
  }

  async function argumen(r) {
    const c = ambilKlien();
    return sesuaikanArgumen(await c.skema(r.alat), r.args, r.alat);
  }

  return {
    status() {
      const { kunci, url } = konfigurasi();
      return { adaKunci: !!kunci, url };
    },

    async suara({ cari = '' } = {}) {
      const c = ambilKlien();
      const sk = await c.skema('list_voices');
      const args = sesuaikanArgumen(sk, { search: cari || undefined, language: 'id' }, 'list_voices');
      return uraiSuara(await c.panggil('list_voices', args));
    },

    simpanSuara(slug, { id, nama, model }) {
      if (!id) throw galat('Voice belum dipilih.');
      const file = path.join(data.AKAR, 'proyek', slug, 'proyek.yaml');
      if (!fs.existsSync(file)) throw galat('Proyek tidak ditemukan.', 404);
      data.tulisKunciBerkas(file, { jjcore_voice_id: id, jjcore_voice: nama || id, ...(model ? { jjcore_model: model } : {}) });
      return { ok: true, berkas: [`proyek/${slug}/proyek.yaml`] };
    },

    /** Perkiraan sebelum membuat: berkas yang ditulis (dan yang akan ditimpa) serta kredit dari dry_run bila alatnya mendukung. */
    async perkiraan(slug, { jenis, nomor }) {
      const { meta, k, akar } = proyek(slug);
      const r = rencana(k, meta, jenis, nomor);
      const c = ambilKlien();
      const sk = await c.skema(r.alat);
      const args = sesuaikanArgumen(sk, r.args, r.alat);
      const ada = (rel) => fs.existsSync(path.join(akar, path.dirname(rel))) && fs.readdirSync(path.join(akar, path.dirname(rel))).some((f) => f.startsWith(path.basename(rel) + '.') && !f.endsWith('.json'));
      const berkas = r.keluaran.map((o) => ({ label: o.label, rel: o.rel, ada: ada(o.rel) }));
      let biaya = { tersedia: false, kredit: null };
      if (sk.properties?.dry_run) {
        const d = await c.panggil(r.alat, { ...args, dry_run: true });
        biaya = { tersedia: true, kredit: kreditDari(d), rincian: typeof d?.teks === 'string' ? d.teks.slice(0, 600) : JSON.stringify(d).slice(0, 600) };
      }
      return { judul: r.judul, alat: r.alat, berkas, karakter: r.karakter || null, detik: r.detik || null, model: args.model || null, biaya };
    },

    /** Jalankan pembuatan sebagai tugas latar; berkas diunduh ke folder aset proyek. */
    buat(slug, { jenis, nomor }) {
      const { meta, k, akar } = proyek(slug);
      const r = rencana(k, meta, jenis, nomor);
      const kunci = `jjcore:${slug}:${jenis}:${nomor}`;
      if (registri.berjalan(kunci)) throw galat(`${r.judul} masih dibuat.`, 409);
      const h = registri.daftarkan({ jenis: 'jjcore', nama: `jjcore: ${r.judul}`, slug, kunci, tautan: `/proyek/${slug}/audio` });
      (async () => {
        try {
          const c = ambilKlien();
          const args = await argumen(r);
          h.perbarui({ pesan: 'Mengirim ke jjcore', log: `${r.alat} ${JSON.stringify({ ...args, lines: args.lines ? `${args.lines.length} klip` : undefined })}` });
          let hasil = await c.panggil(r.alat, args);
          let berkas = kumpulkanBerkas(hasil);
          const mulai = Date.now();
          for (let j = infoJob(hasil); !berkas.length; j = infoJob(hasil)) {
            if (j.gagal) throw new Error(`Job jjcore gagal${j.pesan ? `: ${typeof j.pesan === 'string' ? j.pesan : JSON.stringify(j.pesan)}` : ''}.`);
            if (!j.id) throw new Error('Jawaban jjcore tidak berisi berkas maupun job_id.');
            if (Date.now() - mulai > TUNGGU_JOB_MS) throw new Error(`Job ${j.id} belum selesai setelah 15 menit. Cek lagi di jjcore.id.`);
            h.perbarui({ pesan: `Menunggu job ${j.status || ''}`.trim() });
            await tidur(JEDA_JOB_MS);
            hasil = await c.panggil('get_job', { job_id: j.id });
            berkas = kumpulkanBerkas(hasil);
          }
          if (berkas.length < r.keluaran.length) throw new Error(`jjcore mengembalikan ${berkas.length} berkas, padahal dibutuhkan ${r.keluaran.length}. Tidak ada berkas yang ditulis.`);
          // Unduh semua dulu; berkas di folder aset baru ditulis setelah semuanya berhasil.
          const unduhan = [];
          for (const [i, o] of r.keluaran.entries()) {
            const b = berkas[i];
            h.perbarui({ pesan: `Mengunduh ${o.label}`, selesai: i, total: r.keluaran.length });
            const a = await ambil(b.url);
            if (!a.ok) throw new Error(`Unduhan ${o.label} gagal (HTTP ${a.status}).`);
            const isi = Buffer.from(await a.arrayBuffer());
            let kata = null;
            if (o.kata && b.kata) {
              const w = await ambil(b.kata);
              if (w.ok) kata = await w.text();
            }
            unduhan.push({ o, isi, ext: ekstensi(b.url, a.headers.get('content-type')), kata });
          }
          const ditulis = [];
          const dicadangkan = [];
          for (const { o, isi, ext, kata } of unduhan) {
            dicadangkan.push(...cadangkan(akar, o.rel));
            const f = path.join(akar, `${o.rel}.${ext}`);
            fs.mkdirSync(path.dirname(f), { recursive: true });
            fs.writeFileSync(f, isi);
            ditulis.push(`${o.rel}.${ext}`);
            if (kata) {
              fs.mkdirSync(path.dirname(path.join(akar, o.kata)), { recursive: true });
              fs.writeFileSync(path.join(akar, o.kata), kata);
              ditulis.push(o.kata);
            }
          }
          data.bersihkanSimpanan();
          h.perbarui({ log: [...ditulis.map((x) => `ditulis ${x}`), ...dicadangkan.map((x) => `cadangan ${x}`)] });
          h.akhiri('selesai', `${ditulis.filter((x) => !x.endsWith('.json')).length} berkas ditulis${dicadangkan.length ? `, ${dicadangkan.length} berkas lama di _lama/` : ''}`);
        } catch (e) {
          h.perbarui({ log: e.message });
          h.akhiri('gagal', e.message);
        }
      })();
      return { tugas: h.t.id, judul: r.judul };
    },
  };
}
