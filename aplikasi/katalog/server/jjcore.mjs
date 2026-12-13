// Integrasi jjcore (server MCP HTTP, https://jjcore.id/mcp) untuk tab Audio: narasi per babak, musik per cue, SFX per baris.
// Kunci API pribadi dibaca dari JJCORE_API_KEY di .env; tidak pernah dikirim ke browser.
// Skema argumen alat dibaca dari tools/list saat berjalan; katalog hanya mengirim argumen yang ada di skema.
import fs from 'node:fs';
import path from 'node:path';
import { kebab, namaBerkasSfx, SUASANA } from '../../../paket/video/siapkan.mjs';

export const URL_BAWAAN = 'https://jjcore.id/mcp';
const VERSI_PROTOKOL = '2025-06-18';
const TUNGGU_JOB_MS = 15 * 60 * 1000;
const JEDA_JOB_MS = 4000;
const STATUS_JALAN = /^(queued|pending|running|processing|in_progress|started|waiting)$/i;
const STATUS_GAGAL = /^(failed|error|cancel(l)?ed)$/i;

export const PESAN_TANPA_KUNCI = 'Kunci jjcore belum diatur. Buat kunci di jjcore.id/mcp-server, lalu tambahkan JJCORE_API_KEY=jj_... ke .env.';

const galat = (pesan, status = 400) => Object.assign(new Error(pesan), { status });
const dua = (n) => String(n).padStart(2, '0');
// Tarif dari deskripsi alat dan list_voices jjcore (Desember 2026): v4 Turbo dan Flash v2.5 ½ kredit per karakter, model lain 1.
export const TARIF = { karakterTurbo: 0.5, karakterLain: 1, musikPerDetik: 38, sfxPerDetik: 10 };
const MODEL_MURAH = /^eleven_(v4_turbo|flash_v2_5)$/;
const DURASI_SFX = { suasana: 10, sekali: 3 };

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

/** Alat yang tidak membuat apa pun (tidak memakai kredit): boleh diulang bila koneksi gagal. */
const ALAT_AMAN = new Set(['list_voices', 'get_job']);
const sebabGalat = (e) => {
  const c = e?.cause;
  const kode = c?.code || c?.errors?.[0]?.code;
  return [e?.name === 'TimeoutError' ? 'batas waktu habis' : e?.message, kode || (c?.message && c.message !== e?.message ? c.message : null)].filter(Boolean).join(': ');
};

export function buatKlien({ url = URL_BAWAAN, kunci, ambil = fetch, batasMs = 180000, tidur = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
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
      // Gangguan koneksi sesaat: panggilan yang tidak membuat apa pun dicoba lagi (2 kali). Pembuatan tidak diulang
      // otomatis karena permintaan bisa saja sudah sampai dan ditagih.
      const aman = method !== 'tools/call' || ALAT_AMAN.has(params?.name);
      for (let coba = 0; ; coba++) {
        try {
          r = await ambil(url, { method: 'POST', headers, body: JSON.stringify(badan), signal: AbortSignal.timeout(batasMs) });
          break;
        } catch (e) {
          if (!aman || coba >= 2 || e?.name === 'TimeoutError') throw e;
          await tidur(800 * (coba + 1));
        }
      }
    } catch (e) {
      throw galat(`jjcore tidak bisa dihubungi (${sebabGalat(e)}). Periksa koneksi internet lalu coba lagi.`, 502);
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
/** Teks rekaman satu adegan: teks yang diubah di tab Audio (narasi-suara.json) atau narasiSuara KONSEP.md. */
const teksSuara = (a, ganti = {}) => (ganti[a.nomor] || a.narasiSuara).trim();

/**
 * Rencana satu pembuatan: alat, argumen (sebelum disesuaikan skema), dan berkas keluaran relatif ke folder aset proyek.
 * jenis: narasi (nomor = babak), narasi-adegan (nomor = adegan), musik (nomor = cue), sfx (nomor = baris SFX).
 */
export function rencana(k, meta, jenis, nomor, ganti = {}) {
  if (!k?.adegan) throw galat('KONSEP.md belum ada atau tidak terbaca.');
  if (jenis === 'narasi' || jenis === 'narasi-adegan') {
    let adegan;
    if (jenis === 'narasi') {
      adegan = adeganNarasi(k, nomor);
      if (!adegan.length) throw galat(`Babak ${nomor} tidak punya narasi narator.`);
    } else {
      const a = k.adegan.find((x) => String(x.nomor) === String(nomor));
      if (!a) throw galat(`Adegan ${nomor} tidak ada di KONSEP.md.`);
      adegan = adeganNarasi(k, a.babak).filter((x) => x.nomor === a.nomor);
      if (!adegan.length) throw galat(`Adegan ${nomor} tidak punya narasi narator.`);
    }
    const voice = meta.jjcore_voice_id;
    if (!voice) throw galat('Pilih voice jjcore dulu.');
    const model = meta.jjcore_model || modelDariKonsep(k.suara?.model) || undefined;
    // Creative/Natural/Robust adalah mode stabilitas Eleven v3; model lain memakai pengaturan bawaan voice.
    const stab = model === 'eleven_v3' ? STABILITAS[String(k.suara?.stability || '').trim().toLowerCase()] : undefined;
    return {
      alat: 'generate_speech',
      judul: jenis === 'narasi' ? `Narasi babak ${nomor}` : `Narasi adegan ${nomor}`,
      args: {
        lines: adegan.map((a) => teksSuara(a, ganti)),
        voice_id: voice,
        voice_name: meta.jjcore_voice || undefined,
        model,
        // Tanpa language: kode bahasa yang dipaksa mengubah warna suara voice pustaka (uji Citra, Desember 2026);
        // bahasa otomatis dari naskah, sama dengan pilihan bawaan di situs jjcore.
        voice_settings: stab != null ? { stability: stab } : undefined,
        prefix: jenis === 'narasi' ? `babak-${nomor}` : `adegan-${dua(nomor)}`,
      },
      keluaran: adegan.map((a) => ({ rel: `narasi/adegan-${dua(a.nomor)}`, kata: `narasi/kata/adegan-${dua(a.nomor)}.words.json`, label: `Adegan ${a.nomor}`, nomor: a.nomor, teks: teksSuara(a, ganti) })),
      karakter: adegan.reduce((n, a) => n + teksSuara(a, ganti).length, 0),
    };
  }
  if (jenis === 'musik') {
    const c = (k.cueMusik || []).find((x) => String(x.nomor) === String(nomor));
    if (!c) throw galat(`Cue ${nomor} tidak ada di KONSEP.md.`);
    const instrumental = /instrumental|no vocals/i.test(c.style || '');
    const kind = instrumental ? 'backsound' : 'music';
    const lama = Math.min(300, Math.max(10, detik(c.durasiTarget) || (kind === 'backsound' ? 60 : 30)));
    return {
      alat: 'generate_music',
      judul: `Musik cue ${c.nomor}`,
      args: {
        prompt: [c.style, c.exclude && c.exclude !== '-' ? `Avoid: ${c.exclude}` : null].filter(Boolean).join('. ').slice(0, 1000),
        kind,
        length_seconds: lama,
        count: 1,
        prefix: `cue-${c.nomor}`,
      },
      keluaran: [{ rel: `musik/cue-${c.nomor}-${kebab(c.nama)}`, label: `Cue ${c.nomor}: ${c.nama}` }],
      detik: lama,
    };
  }
  if (jenis === 'sfx') {
    const x = (k.sfx || []).find((s) => String(s.nomor) === String(nomor));
    if (!x) throw galat(`SFX ${nomor} tidak ada di KONSEP.md.`);
    if (!x.prompt?.trim()) throw galat(`SFX ${nomor} belum punya prompt.`);
    // Suasana diputar berulang di video (paket/video/siapkan.mjs): dibuat sebagai loop yang lebih panjang.
    const suasana = SUASANA.test(`${x.bunyi} ${x.kataKunci || ''}`);
    const lama = suasana ? DURASI_SFX.suasana : DURASI_SFX.sekali;
    const pertama = (k.sfx || []).find((s) => s.bunyi === x.bunyi) || x;
    return {
      alat: 'generate_sound_effect',
      judul: `SFX ${x.nomor}`,
      args: { prompt: x.prompt.trim().slice(0, 1000), duration_seconds: lama, loop: suasana, count: 1, prefix: `sfx-${dua(x.nomor)}` },
      keluaran: [{ rel: `sfx/${namaBerkasSfx(pertama)}`, label: `SFX ${x.nomor}: ${x.bunyi}` }],
      detik: lama,
      loop: suasana,
    };
  }
  throw galat(`Jenis ${jenis} tidak dikenal.`);
}

/** Perkiraan kredit dari tarif jjcore, untuk alat tanpa dry_run. */
export function kreditLokal(alat, args, karakter = 0) {
  if (alat === 'generate_speech') {
    const model = args.model || 'eleven_v4_turbo';
    const tarif = MODEL_MURAH.test(model) ? TARIF.karakterTurbo : TARIF.karakterLain;
    return { kredit: Math.ceil(karakter * tarif), dasar: `${karakter.toLocaleString('id-ID')} karakter × ${String(tarif).replace('.', ',')} kredit (${model})` };
  }
  if (alat === 'generate_music') {
    const d = args.length_seconds || (args.kind === 'backsound' ? 60 : 30);
    return { kredit: Math.ceil(d * TARIF.musikPerDetik * (args.count || 1)), dasar: `${d} detik × ${TARIF.musikPerDetik} kredit` };
  }
  if (alat === 'generate_sound_effect') {
    const d = args.duration_seconds || 3;
    return { kredit: Math.ceil(d * TARIF.sfxPerDetik * (args.count || 1)), dasar: `${d} detik${args.loop ? ' (loop)' : ''} × ${TARIF.sfxPerDetik} kredit` };
  }
  return { kredit: null, dasar: null };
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

/** Daftar voice (favorit, klon, pustaka) dan model beserta tarifnya dari hasil list_voices. */
export function uraiSuara(o) {
  const GRUP = { favorites: 'Favorit', my_clones: 'Klon', library: 'Pustaka', voices: null };
  const suara = [];
  const satu = (x, grup) => {
    const id = x?.voice_id || x?.id;
    if (typeof id !== 'string') return;
    suara.push({
      id,
      nama: x.name || x.voice_name || id,
      grup,
      keterangan: [x.gender, x.age, x.accent, x.use_case?.replace(/_/g, ' ')].filter((v) => typeof v === 'string' && v).join(', '),
      deskripsi: typeof x.description === 'string' ? x.description.trim().slice(0, 240) : '',
      contoh: x.preview_url || null,
    });
  };
  for (const [k, grup] of Object.entries(GRUP)) if (Array.isArray(o?.[k])) o[k].forEach((x) => satu(x, grup));
  const model = (o?.models || [])
    .map((m) => (typeof m === 'string' ? { id: m, label: m, tarif: null } : { id: m.id || m.model_id, label: m.label || m.name || m.id, tarif: typeof m.credits_per_char === 'number' ? m.credits_per_char : null }))
    .filter((m) => typeof m.id === 'string');
  const unik = new Map();
  for (const x of suara) if (!unik.has(x.id)) unik.set(x.id, x);
  return { suara: [...unik.values()], model, modelBawaan: o?.default_model || null };
}

// ---------- layanan ----------

const ekstensi = (url, jenis) => {
  const m = new URL(url).pathname.match(/\.(mp3|wav|m4a|ogg|flac|opus)$/i);
  if (m) return m[1].toLowerCase();
  if (/wav/i.test(jenis || '')) return 'wav';
  return 'mp3';
};

/** Berkas lama dengan nama dasar sama (ekstensi audio apa pun) dipindah ke <folder>/_lama/ sebelum ditimpa. */
export function cadangkan(akar, relDasar) {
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
    return { meta, k, ganti: data.narasiSuara?.(slug) || {}, akar: folderAset ? folderAset(slug) : path.join(data.asetDir(), 'proyek', slug) };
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
      const { meta, k, akar, ganti } = proyek(slug);
      const r = rencana(k, meta, jenis, nomor, ganti);
      const c = ambilKlien();
      const sk = await c.skema(r.alat);
      const args = sesuaikanArgumen(sk, r.args, r.alat);
      const ada = (rel) => fs.existsSync(path.join(akar, path.dirname(rel))) && fs.readdirSync(path.join(akar, path.dirname(rel))).some((f) => f.startsWith(path.basename(rel) + '.') && !f.endsWith('.json'));
      const berkas = r.keluaran.map((o) => ({ label: o.label, rel: o.rel, ada: ada(o.rel) }));
      let biaya;
      if (sk.properties?.dry_run) {
        const d = await c.panggil(r.alat, { ...args, dry_run: true });
        biaya = { tersedia: true, sumber: 'jjcore', kredit: kreditDari(d), rincian: typeof d?.teks === 'string' ? d.teks.slice(0, 600) : JSON.stringify(d).slice(0, 600) };
      } else biaya = { tersedia: true, sumber: 'tarif', ...kreditLokal(r.alat, args, r.karakter || 0) };
      // Narasi: perkiraan durasi seluruh video dengan kecepatan suara ini, agar kelebihan durasi terlihat sebelum kredit terpakai.
      let durasi = null;
      if (r.alat === 'generate_speech') {
        const p = data.perkiraanSuaraProyek?.(slug, meta, k);
        if (p) durasi = { detik: p.detik, maks: p.maks, terukur: p.kecepatan.terukur, sampel: p.kecepatan.sampel, kpm: p.kecepatan.kpm, suara: p.kecepatan.nama };
      }
      return { judul: r.judul, alat: r.alat, berkas, karakter: r.karakter || null, detik: r.detik || null, loop: !!r.loop, model: args.model || (r.alat === 'generate_speech' ? 'eleven_v4_turbo' : null), biaya, durasi };
    },

    /** Jalankan pembuatan sebagai tugas latar; berkas diunduh ke folder aset proyek. */
    buat(slug, { jenis, nomor }) {
      const { meta, k, akar, ganti } = proyek(slug);
      const r = rencana(k, meta, jenis, nomor, ganti);
      const kunci = `jjcore:${slug}:${jenis}:${nomor}`;
      if (registri.berjalan(kunci)) throw galat(`${r.judul} masih dibuat.`, 409);
      // Narasi babak dan narasi adegan di babak yang sama menulis berkas yang sama: jangan berjalan bersamaan.
      if (jenis === 'narasi' || jenis === 'narasi-adegan') {
        const babak = jenis === 'narasi' ? nomor : k.adegan.find((a) => String(a.nomor) === String(nomor))?.babak;
        const lain = [`jjcore:${slug}:narasi:${babak}`, ...adeganNarasi(k, babak).map((a) => `jjcore:${slug}:narasi-adegan:${a.nomor}`)].filter((x) => x !== kunci);
        if (lain.some((x) => registri.berjalan(x))) throw galat(`Narasi babak ${babak} sedang dibuat; tunggu selesai dulu.`, 409);
      }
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
          // Kecepatan suara: setiap rekaman narasi baru menjadi sampel untuk perkiraan durasi proyek berikutnya.
          if (r.alat === 'generate_speech' && data.catatKecepatanSuara) {
            try {
              const sampel = unduhan
                .filter((u) => u.kata && u.o.nomor != null)
                .map((u) => {
                  const w = JSON.parse(u.kata);
                  return { adegan: u.o.nomor, teks: w.text || u.o.teks, detik: (w.duration_ms || 0) / 1000 };
                });
              const kec = data.catatKecepatanSuara({ voiceId: meta.jjcore_voice_id, voiceNama: meta.jjcore_voice, model: args.model, slug, sampel });
              if (kec) h.perbarui({ log: `kecepatan suara: ±${kec.kpm} kata per menit dari ${kec.sampel} adegan` });
            } catch (e) {
              h.perbarui({ log: `kecepatan suara tidak dicatat: ${e.message}` });
            }
          }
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
