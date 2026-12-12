// Google Flow lewat useapi.net (layanan pihak ketiga, bukan API resmi Google): ilustrasi adegan dengan lembar karakter
// sebagai referensi, pilihan variasi, dan klip video dari ilustrasi. Token USEAPI_TOKEN di .env, tidak pernah dikirim ke browser.
// Data pribadi (email akun, ID aset Flow) disimpan di $ASET_DIR/_flow/, bukan di repo.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { promptFlow, namaAsetFlow } from '../../../paket/urai-konsep/flow.mjs';

const URL_BAWAAN = 'https://api.useapi.net/v1/google-flow';
const galat = (pesan, status = 400, jenis = 'galat') => Object.assign(new Error(pesan), { status, jenis });
const dua = (n) => String(n).padStart(2, '0');
const EKST_GAMBAR = ['png', 'jpg', 'jpeg', 'webp'];
const EKST_VIDEO = ['mp4', 'webm', 'mov', 'm4v'];
const TIPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

export const MODEL_GAMBAR = [
  { id: 'nano-banana-3', label: 'Nano Banana 3', resolusi: ['1k', '2k'], maksRef: 14 },
  { id: 'nano-banana-2', label: 'Nano Banana 2.1', resolusi: [], maksRef: 10 },
  { id: 'nano-banana-pro', label: 'Nano Banana Pro (Google AI Ultra)', resolusi: [], maksRef: 10 },
  { id: 'nano-banana-2-lite', label: 'Nano Banana 2 Lite', resolusi: [], maksRef: 10 },
];
// Kredit Flow dari dokumentasi useapi.net (Desember 2026). Veo 3.1 Lite 4/6 detik hanya untuk Ultra, jadi yang ditawarkan 8 detik.
export const MODEL_KLIP = [
  { id: 'veo-3.1-lite', label: 'Veo 3.1 Lite', durasi: [8], kredit: () => 10, dasar: '10 kredit per klip (5 di paket Ultra)' },
  { id: 'omni-flash-1.2', label: 'Omni 1.2 Flash', durasi: [3, 4, 5, 6, 7, 8, 9, 10], kredit: (d) => 3 * d, dasar: '3 kredit per detik di 720p' },
];
const PROMPT_GERAK_BAWAAN =
  'Animate this illustration with subtle, slow motion: gentle ambient movement (light, smoke, leaves, cloth, water) and a slight slow camera push-in. Keep the exact illustration style, characters, colors and composition. No new characters, no text, no captions.';

const JEDA_ADEGAN_MS = 3000;
const JEDA_SIBUK_MS = 30000;
const MAKS_ULANG_SIBUK = 3;
const JEDA_JOB_MS = 10000;
const TUNGGU_JOB_MS = 15 * 60 * 1000;

// ---------- galat useapi.net ----------
const RE_DITOLAK = /UNSAFE|moderat|safety|policy|prohibit|blocked|filter|sensitive|celebrity|minor/i;

/** Ubah jawaban gagal useapi.net menjadi Error dengan `jenis`: token, langganan, curiga, sibuk, ditolak, galat. */
export function uraiGalat(status, teks, json = null) {
  const inti = json ? json.error || json.message || json : teks;
  const pesan = (typeof inti === 'string' ? inti : JSON.stringify(inti)).slice(0, 400);
  const semua = `${pesan} ${teks || ''}`;
  if (status === 401 || status === 403) return galat('Token useapi.net ditolak. Periksa USEAPI_TOKEN di .env.', 401, 'token');
  if (status === 402) return galat('Langganan useapi.net tidak aktif atau habis. Perpanjang di useapi.net, lalu coba lagi.', 402, 'langganan');
  if (/PUBLIC_ERROR_UNUSUAL_ACTIVITY(?!_TOO_MUCH_TRAFFIC)/.test(semua))
    return galat(`Google menandai aktivitas tidak biasa di akun ini (PUBLIC_ERROR_UNUSUAL_ACTIVITY). ${pesan}`, 409, 'curiga');
  if (status === 429 || status === 503) return galat(`Flow sedang sibuk (HTTP ${status}). ${pesan}`, 503, 'sibuk');
  if ((status === 400 || status === 500) && RE_DITOLAK.test(semua)) return galat(`Flow menolak prompt ini: ${pesan}`, 422, 'ditolak');
  return galat(`useapi.net gagal (HTTP ${status}): ${pesan}`, 502);
}

const sebab = (e) => e?.cause?.code || e?.cause?.message || e?.message || String(e);

// ---------- klien REST ----------
export function buatKlienFlow({ url = URL_BAWAAN, token, ambil = fetch, tidur = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  async function minta(metode, jalur, { json, bytes, tipe } = {}) {
    let r;
    try {
      r = await ambil(`${url}${jalur}`, {
        method: metode,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(json ? { 'Content-Type': 'application/json' } : {}),
          ...(bytes ? { 'Content-Type': tipe } : {}),
        },
        body: json ? JSON.stringify(json) : bytes,
      });
    } catch (e) {
      throw galat(`useapi.net tidak bisa dihubungi (${sebab(e)}). Periksa koneksi internet lalu coba lagi.`, 502);
    }
    const teks = await r.text();
    let isi = null;
    try {
      isi = teks ? JSON.parse(teks) : null;
    } catch {}
    return { status: r.status, ok: r.ok, isi, teks, tunggu: Number(r.headers?.get?.('retry-after')) || Number(isi?.retryAfter) || 0 };
  }
  const gagalBila = (r) => {
    if (!r.ok) throw uraiGalat(r.status, r.teks, r.isi);
    return r.isi;
  };
  /** Kirim ulang bila Flow sibuk (429/503); permintaan itu belum membuat apa pun. */
  async function denganUlang(fn, saatTunggu) {
    for (let ke = 0; ; ke++) {
      const r = await fn();
      if (r.ok) return r.isi;
      const e = uraiGalat(r.status, r.teks, r.isi);
      if (e.jenis !== 'sibuk' || ke >= MAKS_ULANG_SIBUK) throw e;
      const ms = r.tunggu ? Math.min(r.tunggu * 1000, 120000) : JEDA_SIBUK_MS;
      saatTunggu?.(Math.round(ms / 1000));
      await tidur(ms);
    }
  }
  return {
    /** Akun Google yang terhubung di useapi.net: [{email, health, error}] */
    async akun() {
      const isi = gagalBila(await minta('GET', '/accounts'));
      const daftar = Array.isArray(isi) ? isi : Object.entries(isi || {}).map(([email, v]) => ({ email, ...(v || {}) }));
      return daftar.filter((a) => a.email).map((a) => ({ email: a.email, health: a.health || 'OK', error: a.error || null }));
    },
    async detailAkun(email) {
      return gagalBila(await minta('GET', `/accounts/${encodeURIComponent(email)}`));
    },
    async unggah(email, bytes, tipe) {
      const isi = gagalBila(await minta('POST', `/assets/${encodeURIComponent(email)}`, { bytes, tipe }));
      const id = isi?.mediaGenerationId?.mediaGenerationId || (typeof isi?.mediaGenerationId === 'string' ? isi.mediaGenerationId : null);
      if (!id) throw galat('Unggahan ke Flow tidak mengembalikan mediaGenerationId.', 502);
      return id;
    },
    gambar: (body, saatTunggu) => denganUlang(() => minta('POST', '/images', { json: body }), saatTunggu),
    video: (body, saatTunggu) => denganUlang(() => minta('POST', '/videos', { json: { ...body, async: true } }), saatTunggu),
    async job(id) {
      return gagalBila(await minta('GET', `/jobs/${encodeURIComponent(id)}`));
    },
  };
}

// ---------- prompt dan referensi ----------
const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Ganti @NamaAset tokoh dengan @reference_N (urut kemunculan) dan tambahkan referensi gaya bila ada.
 * @param {string} teks  prompt Flow dengan @NamaAset
 * @param {{nama:string, aset:string}[]} tokoh  aset tokoh yang dikenal (aset tanpa @)
 * @returns {{ teks:string, refs:{jenis:'tokoh'|'gaya', nama:string, aset?:string}[] }}
 */
export function petakanReferensi(teks, tokoh, { gaya = null } = {}) {
  const muncul = tokoh
    .map((t) => ({ ...t, i: teks.search(new RegExp(`@${lolos(t.aset)}(?![A-Za-z0-9])`)) }))
    .filter((t) => t.i >= 0)
    .sort((a, b) => a.i - b.i);
  let hasil = teks;
  const refs = [];
  for (const t of muncul) {
    refs.push({ jenis: 'tokoh', nama: t.nama, aset: t.aset });
    hasil = hasil.replace(new RegExp(`@${lolos(t.aset)}(?![A-Za-z0-9])`, 'g'), `@reference_${refs.length}`);
  }
  if (gaya) {
    refs.push({ jenis: 'gaya', nama: gaya });
    hasil = `${hasil.trimEnd()}\nMatch the illustration style, line work and color palette of @reference_${refs.length}; do not copy its content.`;
  }
  return { teks: hasil, refs };
}

function cariBerkas(dir, dasar, ekst) {
  if (!fs.existsSync(dir)) return null;
  const re = new RegExp(`^${lolos(dasar)}\\.(${ekst.join('|')})$`, 'i');
  const f = fs.readdirSync(dir).filter((x) => re.test(x)).sort()[0];
  return f ? path.join(dir, f) : null;
}

/** Pindahkan berkas dasar.<ekst> ke _lama/ di folder yang sama; kembalikan path relatif yang dipindah. */
export function cadangkan(akar, relDasar, ekst) {
  const dir = path.join(akar, path.dirname(relDasar));
  if (!fs.existsSync(dir)) return [];
  const re = new RegExp(`^${lolos(path.basename(relDasar))}\\.(${ekst.join('|')})$`, 'i');
  const pindah = [];
  for (const f of fs.readdirSync(dir)) {
    if (!re.test(f)) continue;
    const lama = path.join(dir, '_lama');
    fs.mkdirSync(lama, { recursive: true });
    const tujuan = path.join(lama, f.replace(/(\.\w+)$/, `-${new Date().toISOString().replace(/[:.]/g, '-')}$1`));
    fs.renameSync(path.join(dir, f), tujuan);
    pindah.push(path.relative(akar, tujuan));
  }
  return pindah;
}

function ekstensiGambar(tipe, bytes) {
  if (/png/i.test(tipe || '') || (bytes && bytes[0] === 0x89 && bytes[1] === 0x50)) return 'png';
  if (/webp/i.test(tipe || '') || (bytes && bytes.slice(8, 12).toString() === 'WEBP')) return 'webp';
  return 'jpg';
}

const hashCache = new Map();
function hashBerkas(file) {
  const st = fs.statSync(file);
  const k = `${file}|${st.mtimeMs}|${st.size}`;
  if (!hashCache.has(k)) hashCache.set(k, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  return hashCache.get(k);
}

// ---------- modul ----------
export function buatFlow({ bacaEnv, data, registri, folderAset, ambil = fetch, tidur = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const dirPribadi = () => path.join(data.asetDir(), '_flow');
  const fSetelan = () => path.join(dirPribadi(), 'setelan.json');
  const fAset = () => path.join(dirPribadi(), 'aset.json');
  const baca = (f, bawaan) => {
    try {
      return JSON.parse(fs.readFileSync(f, 'utf8'));
    } catch {
      return bawaan;
    }
  };
  const tulis = (f, isi) => {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(isi, null, 2));
  };
  const setelan = () => ({ urutan: [], mode: 'berurutan', dijeda: {}, akunTerakhir: [], ...baca(fSetelan(), {}) });
  const ubahSetelan = (fn) => {
    const s = setelan();
    fn(s);
    tulis(fSetelan(), s);
    return s;
  };
  const asetFlow = () => baca(fAset(), {});

  let klien = null;
  let kunciKlien = null;
  const konfigurasi = () => {
    const e = bacaEnv();
    return { token: e.USEAPI_TOKEN || '', url: e.USEAPI_URL || URL_BAWAAN };
  };
  const ambilKlien = () => {
    const { token, url } = konfigurasi();
    if (!token) throw galat('USEAPI_TOKEN belum ada di .env.', 412);
    if (!klien || kunciKlien !== `${url}|${token}`) {
      klien = buatKlienFlow({ url, token, ambil, tidur });
      kunciKlien = `${url}|${token}`;
    }
    return klien;
  };

  async function daftarAkun() {
    const a = await ambilKlien().akun();
    ubahSetelan((s) => (s.akunTerakhir = a.map((x) => x.email)));
    return a;
  }
  const urutkan = (akun, s) => {
    const posisi = (e) => (s.urutan.includes(e) ? s.urutan.indexOf(e) : 1000 + akun.findIndex((a) => a.email === e));
    return [...akun].sort((a, b) => posisi(a.email) - posisi(b.email));
  };
  const kreditDari = (d) => {
    const c = d?.credits;
    const n = typeof c === 'number' ? c : c?.credits;
    return typeof n === 'number' ? n : null;
  };

  /** Akun untuk satu pekerjaan. Akun yang dijeda tidak pernah dipilih otomatis. */
  async function pilihAkun(diminta, { butuhKredit = 0 } = {}) {
    const s = setelan();
    const akun = urutkan(await daftarAkun(), s);
    const bisa = (a) => a.health === 'OK' && !s.dijeda[a.email];
    if (diminta) {
      const a = akun.find((x) => x.email === diminta);
      if (!a) throw galat('Akun itu tidak terhubung di useapi.net.', 404);
      if (s.dijeda[a.email]) throw galat('Akun itu sedang dijeda. Aktifkan lagi di panel Google Flow bila sudah aman.', 409);
      if (a.health !== 'OK') throw galat(`Akun itu tidak sehat di useapi.net (${a.health}).`, 409);
      return a.email;
    }
    if (s.mode === 'pilih') throw galat('Pilih akun yang dipakai.', 400);
    const calon = akun.filter(bisa);
    if (!calon.length) throw galat(akun.length ? 'Tidak ada akun Google yang siap: semuanya dijeda atau tidak sehat.' : 'Belum ada akun Google yang terhubung di useapi.net.', 409);
    if (butuhKredit > 0) {
      for (const a of calon) {
        let k = null;
        try {
          k = kreditDari(await ambilKlien().detailAkun(a.email));
        } catch {}
        if (k == null || k >= butuhKredit) return a.email;
      }
      throw galat(`Kredit Flow semua akun yang siap kurang dari ${butuhKredit}.`, 409);
    }
    return calon[0].email;
  }

  function jeda(email, alasan) {
    ubahSetelan((s) => (s.dijeda[email] = { sejak: new Date().toISOString(), alasan: alasan.slice(0, 300) }));
  }

  // ----- proyek -----
  function proyek(slug) {
    const k = data.konsep(slug)?.hasil;
    if (!k) throw galat('KONSEP.md proyek ini tidak terbaca.', 404);
    const meta = data.bacaYaml(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml'));
    const akar = folderAset(slug);
    return { k, meta, akar };
  }
  const fPrompt = (slug) => path.join(data.AKAR, 'proyek', slug, 'prompt-flow.json');
  const promptTersimpan = (slug) => baca(fPrompt(slug), {});

  /** Lembar karakter: nama, aset Flow, dan berkas gambarnya (folder aset proyek, lalu kartu pustaka). */
  function lembar(slug, k, akar) {
    const dirs = [path.join(akar, 'ilustrasi'), path.join(data.asetDir(), 'proyek', slug, 'ilustrasi')];
    const kartu = data.pustaka().filter((p) => p.jenis === 'tokoh' && (p.dipakai_di || []).includes(slug));
    return (k.lembarKarakter || []).map((l) => {
      const n = data.slugNama(l.nama);
      let file = null;
      for (const d of dirs) file ||= cariBerkas(d, `lembar-${n}`, EKST_GAMBAR) || cariBerkas(d, `lembar-karakter-${n}`, EKST_GAMBAR);
      if (!file) {
        const kt = kartu.find((p) => p.judul === l.nama);
        const b = kt?.berkas.find((x) => x.ada && /\.(png|jpe?g|webp)$/i.test(x.nama));
        if (b) file = path.join(data.asetDir(), 'pustaka', 'tokoh', kt.id, b.nama);
      }
      return { nama: l.nama, aset: namaAsetFlow(l.nama), file };
    });
  }

  const gambarAdegan = (akar, nomor) => cariBerkas(path.join(akar, 'ilustrasi'), `adegan-${dua(nomor)}`, EKST_GAMBAR);
  const videoAdegan = (akar, nomor) => cariBerkas(path.join(akar, 'ilustrasi'), `adegan-${dua(nomor)}`, EKST_VIDEO);

  function urlDari(slug, meta, file) {
    for (const s of data.sumberBerkas(slug, meta)) {
      const rel = path.relative(s.akar, file);
      if (!rel.startsWith('..') && !path.isAbsolute(rel)) return `${s.url}/${rel.split(path.sep).map(encodeURIComponent).join('/')}?v=${Math.round(fs.statSync(file).mtimeMs)}`;
    }
    const rel = path.relative(data.asetDir(), file);
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) return `/media/aset/${rel.split(path.sep).map(encodeURIComponent).join('/')}?v=${Math.round(fs.statSync(file).mtimeMs)}`;
    return null;
  }

  function variasi(slug, meta, akar, nomor) {
    const dir = path.join(akar, 'ilustrasi', '_variasi', `adegan-${dua(nomor)}`);
    if (!fs.existsSync(dir)) return { daftar: [], dipilih: null };
    const daftar = fs
      .readdirSync(dir)
      .filter((f) => /^\d{8}-\d{6}-v\d+\.(png|jpe?g|webp)$/i.test(f))
      .map((f) => ({ berkas: f, putaran: f.slice(0, 15), ke: +f.match(/-v(\d+)\./)[1], url: urlDari(slug, meta, path.join(dir, f)) }))
      .sort((a, b) => b.putaran.localeCompare(a.putaran) || a.ke - b.ke);
    const dipilih = fs.existsSync(path.join(dir, 'dipilih.txt')) ? fs.readFileSync(path.join(dir, 'dipilih.txt'), 'utf8').trim() : null;
    return { daftar, dipilih };
  }

  /** Rencana satu ilustrasi: prompt asli, prompt yang dipakai, referensi, dan masalah yang menghalangi. */
  function rencanaGambar(slug, ctx, nomor, { teks = null, gaya = null } = {}) {
    const { k, akar, pf, tokoh } = ctx;
    const a = pf.adegan.find((x) => x.nomor === nomor);
    if (!a) throw galat(`Adegan ${nomor} tidak punya prompt Gemini di KONSEP.md.`, 404);
    const simpanan = promptTersimpan(slug)[nomor];
    const pakai = teks ?? simpanan ?? a.teks;
    const fileGaya = gaya ? gambarAdegan(akar, gaya) : null;
    if (gaya && !fileGaya) throw galat(`Adegan ${gaya} belum punya ilustrasi gambar untuk referensi gaya.`);
    const p = petakanReferensi(pakai, tokoh, { gaya: fileGaya ? `Adegan ${dua(gaya)}` : null });
    const refs = p.refs.map((r) => (r.jenis === 'gaya' ? { ...r, file: fileGaya } : { ...r, file: tokoh.find((t) => t.aset === r.aset)?.file || null }));
    const kurang = refs.filter((r) => !r.file).map((r) => `Lembar karakter ${r.nama} belum ada gambarnya.`);
    return { nomor, asli: a.teks, teks: pakai, diubah: pakai !== a.teks, teksKirim: p.teks, refs, kurang, rujukanLain: /reference (?:image|sheet)/i.test(pakai), adaKonsep: !!k };
  }
  const konteks = (slug) => {
    const { k, meta, akar } = proyek(slug);
    const tokoh = lembar(slug, k, akar);
    return { k, meta, akar, tokoh, pf: promptFlow(k) };
  };

  /** ID aset Flow untuk satu berkas di satu akun; diunggah bila belum ada atau isinya berubah. */
  async function idAset(email, file, label, h) {
    const hash = hashBerkas(file);
    const ada = asetFlow()[email]?.[hash];
    if (ada) return ada.id;
    h?.perbarui({ pesan: `Mengunggah ${label}`, log: `unggah ${path.basename(file)} → akun ${email}` });
    const ext = path.extname(file).slice(1).toLowerCase();
    const id = await ambilKlien().unggah(email, fs.readFileSync(file), TIPE[ext] || 'image/png');
    const semua = asetFlow();
    (semua[email] ||= {})[hash] = { id, berkas: path.basename(file), at: new Date().toISOString() };
    tulis(fAset(), semua);
    return id;
  }
  function lupakanAset(email, files) {
    const semua = asetFlow();
    for (const f of files) delete semua[email]?.[hashBerkas(f)];
    tulis(fAset(), semua);
  }

  // ----- antrean: satu permintaan Flow sekali jalan -----
  let antrean = Promise.resolve();
  function jadwalkan({ nama, slug, kunci, tautan }, kerja) {
    if (registri.berjalan(kunci)) throw galat(`${nama} masih berjalan.`, 409);
    let batal = false;
    const h = registri.daftarkan({ jenis: 'flow', nama, slug, kunci, tautan, menunggu: true, batal: () => (batal = true) });
    antrean = antrean.then(async () => {
      if (batal) return h.akhiri('dibatalkan', 'Dibatalkan sebelum mulai');
      h.mulaikan();
      try {
        await kerja(h, () => batal);
      } catch (e) {
        h.perbarui({ log: e.message });
        h.akhiri('gagal', e.message);
      }
    });
    return h.t.id;
  }

  /** Buat ilustrasi untuk satu adegan di akun tertentu; tulis variasinya ke ilustrasi/_variasi/adegan-NN/. */
  async function satuIlustrasi(slug, ctx, r, { email, model, jumlah, resolusi }, h) {
    const ids = [];
    for (const ref of r.refs) ids.push(await idAset(email, ref.file, ref.jenis === 'gaya' ? `referensi gaya ${ref.nama}` : `lembar ${ref.nama}`, h));
    const body = { model, email, prompt: r.teksKirim, aspectRatio: '9:16', count: jumlah };
    if (resolusi && MODEL_GAMBAR.find((m) => m.id === model)?.resolusi.includes(resolusi)) body.resolution = resolusi;
    ids.forEach((id, i) => (body[`reference_${i + 1}`] = id));
    h.perbarui({ pesan: `Membuat ${jumlah} variasi adegan ${dua(r.nomor)}`, log: `images ${model} adegan ${dua(r.nomor)} · ${ids.length} referensi` });
    const tunggu = (d) => h.perbarui({ pesan: `Flow sibuk; mencoba lagi dalam ${d} detik` });
    let isi;
    try {
      isi = await ambilKlien().gambar(body, tunggu);
    } catch (e) {
      // ID aset yang sudah tidak dikenal Flow (misalnya dihapus manual): unggah ulang sekali.
      if (ids.length && e.jenis === 'galat' && /reference|asset|media/i.test(e.message) && /not found|invalid|expired|does not exist/i.test(e.message)) {
        h.perbarui({ log: 'Referensi tidak dikenal Flow; diunggah ulang' });
        lupakanAset(email, r.refs.map((x) => x.file));
        for (const [i, ref] of r.refs.entries()) body[`reference_${i + 1}`] = await idAset(email, ref.file, `lembar ${ref.nama}`, h);
        isi = await ambilKlien().gambar(body, tunggu);
      } else throw e;
    }
    const media = (isi?.media || []).map((m) => m?.image?.generatedImage).filter(Boolean);
    if (!media.length) throw galat('Flow tidak mengembalikan gambar.', 502);
    const putaran = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14).replace(/^(\d{8})/, '$1-');
    const unduhan = [];
    for (const g of media) {
      let bytes;
      let tipe = '';
      if (g.fifeUrl) {
        const a = await ambil(g.fifeUrl);
        if (!a.ok) throw galat(`Unduhan gambar gagal (HTTP ${a.status}).`, 502);
        bytes = Buffer.from(await a.arrayBuffer());
        tipe = a.headers.get('content-type') || '';
      } else if (g.encodedImage) bytes = Buffer.from(g.encodedImage, 'base64');
      else continue;
      unduhan.push({ bytes, ext: ekstensiGambar(tipe, bytes), seed: g.seed ?? null });
    }
    if (!unduhan.length) throw galat('Gambar dari Flow tidak bisa diunduh.', 502);
    const dir = path.join(ctx.akar, 'ilustrasi', '_variasi', `adegan-${dua(r.nomor)}`);
    fs.mkdirSync(dir, { recursive: true });
    const ditulis = unduhan.map((u, i) => {
      const f = `${putaran}-v${i + 1}.${u.ext}`;
      fs.writeFileSync(path.join(dir, f), u.bytes);
      return f;
    });
    tulis(path.join(dir, `${putaran}.json`), { model, resolusi: body.resolution || null, prompt: r.teksKirim, referensi: r.refs.map((x) => ({ jenis: x.jenis, nama: x.nama, berkas: path.basename(x.file) })), seed: unduhan.map((u) => u.seed), dibuat: new Date().toISOString() });
    return ditulis;
  }

  return {
    /** Pembantu untuk sesi manual (server/flow-manual.mjs). */
    _dalam: { konteks, variasi, urlDari, gambarAdegan, promptTersimpan },

    status: async ({ detail = false } = {}) => {
      const { token } = konfigurasi();
      const s = setelan();
      const dasar = { adaToken: !!token, mode: s.mode, modelGambar: MODEL_GAMBAR, modelKlip: MODEL_KLIP.map(({ kredit, ...m }) => m) };
      if (!token) return { ...dasar, akun: [] };
      try {
        const akun = urutkan(await daftarAkun(), setelan());
        const isi = await Promise.all(
          akun.map(async (a, i) => {
            let rinci = {};
            if (detail && a.health === 'OK') {
              try {
                const d = await ambilKlien().detailAkun(a.email);
                const c = d?.credits || {};
                rinci = { kredit: kreditDari(d), paket: c.userPaygateTier || c.sku || null };
              } catch (e) {
                rinci = { galatDetail: e.message };
              }
            }
            return { ...a, ...rinci, peran: i === 0 ? 'Utama' : `Cadangan ${i}`, dijeda: s.dijeda[a.email] || null };
          }),
        );
        return { ...dasar, akun: isi };
      } catch (e) {
        return { ...dasar, akun: [], galat: e.message };
      }
    },

    simpanSetelan({ urutan, mode } = {}) {
      if (mode && !['berurutan', 'pilih'].includes(mode)) throw galat('Mode tidak dikenal.');
      ubahSetelan((s) => {
        if (Array.isArray(urutan)) s.urutan = urutan.filter((x) => typeof x === 'string');
        if (mode) s.mode = mode;
      });
      return { ok: true };
    },

    aktifkan(email) {
      ubahSetelan((s) => delete s.dijeda[email]);
      return { ok: true };
    },

    /** Keadaan Flow satu proyek: referensi per akun, prompt per adegan, dan variasi yang menunggu dipilih. */
    proyek(slug) {
      const ctx = konteks(slug);
      const s = setelan();
      const cache = asetFlow();
      const referensi = ctx.tokoh.map((t) => ({
        nama: t.nama,
        aset: t.aset,
        ada: !!t.file,
        berkas: t.file ? path.basename(t.file) : null,
        url: t.file ? urlDari(slug, ctx.meta, t.file) : null,
        diAkun: t.file ? Object.fromEntries(s.akunTerakhir.map((e) => [e, !!cache[e]?.[hashBerkas(t.file)]])) : {},
      }));
      const simpanan = promptTersimpan(slug);
      const adegan = ctx.pf.adegan.map((a) => {
        const v = variasi(slug, ctx.meta, ctx.akar, a.nomor);
        const g = gambarAdegan(ctx.akar, a.nomor);
        const p = petakanReferensi(simpanan[a.nomor] ?? a.teks, ctx.tokoh);
        return {
          nomor: a.nomor,
          asli: a.teks,
          teks: simpanan[a.nomor] ?? a.teks,
          diubah: simpanan[a.nomor] != null && simpanan[a.nomor] !== a.teks,
          refs: p.refs.map((r) => r.nama),
          rujukanLain: a.rujukanLain,
          gambar: g ? urlDari(slug, ctx.meta, g) : null,
          klip: !!videoAdegan(ctx.akar, a.nomor),
          gerak: ctx.k.promptGerak?.[a.nomor]?.prompt || null,
          variasi: v.daftar,
          dipilih: v.dipilih,
        };
      });
      return { referensi, adegan, akunDikenal: s.akunTerakhir };
    },

    /** Pratinjau sebelum membuat: prompt yang dikirim dan referensinya. Tidak memanggil Flow. */
    pratinjau(slug, { nomor, teks = null, gaya = null }) {
      const ctx = konteks(slug);
      const r = rencanaGambar(slug, ctx, +nomor, { teks, gaya: gaya ? +gaya : null });
      return { ...r, refs: r.refs.map((x, i) => ({ jenis: x.jenis, nama: x.nama, aset: x.aset || null, ref: `@reference_${i + 1}`, berkas: x.file ? path.basename(x.file) : null, ada: !!x.file })) };
    },

    simpanPrompt(slug, { nomor, teks }) {
      const ctx = konteks(slug);
      const a = ctx.pf.adegan.find((x) => x.nomor === +nomor);
      if (!a) throw galat('Adegan tidak ditemukan.', 404);
      if (typeof teks === 'string' && teks.length > 8000) throw galat('Prompt terlalu panjang (maks. 8000 karakter).');
      const semua = promptTersimpan(slug);
      if (!teks || !teks.trim() || teks === a.teks) delete semua[+nomor];
      else semua[+nomor] = teks;
      const f = fPrompt(slug);
      if (Object.keys(semua).length) fs.writeFileSync(f, JSON.stringify(semua, null, 2) + '\n');
      else if (fs.existsSync(f)) fs.unlinkSync(f);
      return { ok: true, berkas: [`proyek/${slug}/prompt-flow.json`] };
    },

    /** Buat ilustrasi untuk satu atau beberapa adegan (antrean, satu adegan sekali jalan). */
    buatIlustrasi(slug, { nomor = [], akun = null, model = 'nano-banana-3', jumlah = 4, resolusi = '2k', gaya = null, teks = null }) {
      const daftar = [...new Set([].concat(nomor).map(Number))].filter((n) => n > 0);
      if (!daftar.length) throw galat('Pilih adegan yang dibuat.');
      if (!MODEL_GAMBAR.some((m) => m.id === model)) throw galat('Model gambar tidak dikenal.');
      jumlah = Math.min(4, Math.max(1, Math.round(+jumlah || 4)));
      const ctx = konteks(slug);
      ambilKlien();
      const rencana = daftar.map((n) => {
        try {
          return rencanaGambar(slug, ctx, n, { teks: daftar.length === 1 ? teks : null, gaya: gaya ? +gaya : null });
        } catch (e) {
          return { nomor: n, kurang: [e.message], refs: [] };
        }
      });
      if (daftar.length === 1 && rencana[0].kurang.length) throw galat(rencana[0].kurang.join(' '));
      const maksRef = MODEL_GAMBAR.find((m) => m.id === model).maksRef;
      const nama = daftar.length === 1 ? `Flow: ilustrasi adegan ${dua(daftar[0])}` : `Flow: ilustrasi ${daftar.length} adegan`;
      const id = jadwalkan({ nama, slug, kunci: `flow:${slug}:ilustrasi`, tautan: `/proyek/${slug}/aset` }, async (h, dibatalkan) => {
        const rincian = rencana.map((r) => ({ nomor: r.nomor, status: 'antre', pesan: '' }));
        const set = (i, status, pesan = '') => {
          rincian[i] = { ...rincian[i], status, pesan };
          h.perbarui({ rincian: [...rincian] });
        };
        h.perbarui({ total: rencana.length, selesai: 0, rincian });
        const email = await pilihAkun(akun);
        h.perbarui({ akun: email, log: `akun ${email}` });
        let berhenti = null;
        for (const [i, r] of rencana.entries()) {
          if (dibatalkan()) {
            berhenti = 'dibatalkan';
            break;
          }
          if (r.kurang.length) {
            set(i, 'dilewati', r.kurang.join(' '));
            continue;
          }
          if (r.refs.length > maksRef) {
            set(i, 'dilewati', `Butuh ${r.refs.length} referensi; model ini paling banyak ${maksRef}.`);
            continue;
          }
          set(i, 'berjalan');
          try {
            const f = await satuIlustrasi(slug, ctx, r, { email, model, jumlah, resolusi }, h);
            set(i, 'selesai', `${f.length} variasi menunggu dipilih`);
            h.perbarui({ log: f.map((x) => `ditulis ilustrasi/_variasi/adegan-${dua(r.nomor)}/${x}`) });
          } catch (e) {
            set(i, e.jenis === 'ditolak' ? 'ditolak' : 'gagal', e.message);
            h.perbarui({ log: `adegan ${dua(r.nomor)}: ${e.message}` });
            if (e.jenis === 'curiga') {
              jeda(email, e.message);
              berhenti = 'curiga';
              break;
            }
            if (e.jenis === 'token' || e.jenis === 'langganan') {
              berhenti = e.message;
              break;
            }
          }
          h.perbarui({ selesai: i + 1 });
          if (i < rencana.length - 1) await tidur(JEDA_ADEGAN_MS);
        }
        const n = (st) => rincian.filter((x) => x.status === st).length;
        const sisa = rincian.filter((x) => ['antre'].includes(x.status)).length;
        const ringkas = [`${n('selesai')} selesai`, n('ditolak') && `${n('ditolak')} ditolak filter`, n('gagal') && `${n('gagal')} gagal`, n('dilewati') && `${n('dilewati')} dilewati`, sisa && `${sisa} belum dikirim`].filter(Boolean).join(', ');
        data.bersihkanSimpanan?.();
        if (berhenti === 'dibatalkan') return h.akhiri('dibatalkan', ringkas);
        if (berhenti === 'curiga') return h.akhiri('gagal', `Akun ${email} ditandai Google dan dijeda. ${ringkas}.`);
        if (berhenti) return h.akhiri('gagal', `${berhenti} ${ringkas}.`);
        h.akhiri(n('selesai') ? 'selesai' : 'gagal', ringkas);
      });
      return { tugas: id, jumlah: daftar.length };
    },

    /** Pakai satu variasi sebagai ilustrasi/adegan-NN; ilustrasi lama dipindah ke _lama/. */
    pilihVariasi(slug, { nomor, berkas }) {
      const { akar } = proyek(slug);
      if (!/^\d{8}-\d{6}-v\d+\.(png|jpe?g|webp)$/i.test(berkas || '')) throw galat('Nama berkas variasi tidak sah.');
      const dir = path.join(akar, 'ilustrasi', '_variasi', `adegan-${dua(nomor)}`);
      const sumber = path.join(dir, berkas);
      if (!fs.existsSync(sumber)) throw galat('Variasi tidak ditemukan.', 404);
      const dicadangkan = cadangkan(akar, `ilustrasi/adegan-${dua(nomor)}`, EKST_GAMBAR);
      const tujuan = `ilustrasi/adegan-${dua(nomor)}.${path.extname(berkas).slice(1).toLowerCase()}`;
      fs.copyFileSync(sumber, path.join(akar, tujuan));
      fs.writeFileSync(path.join(dir, 'dipilih.txt'), berkas + '\n');
      data.bersihkanSimpanan?.();
      return { ok: true, ditulis: tujuan, dicadangkan, adaKlip: !!videoAdegan(akar, nomor) };
    },

    /** Unggah lembar karakter proyek ke satu akun atau semua akun yang siap. */
    unggahReferensi(slug, { akun = null } = {}) {
      const ctx = konteks(slug);
      const ada = ctx.tokoh.filter((t) => t.file);
      if (!ada.length) throw galat('Belum ada gambar lembar karakter di proyek ini.');
      ambilKlien();
      const id = jadwalkan({ nama: 'Flow: unggah lembar karakter', slug, kunci: `flow:${slug}:unggah`, tautan: `/proyek/${slug}/aset` }, async (h) => {
        const s = setelan();
        const semua = await daftarAkun();
        const tujuan = akun ? [akun] : semua.filter((a) => a.health === 'OK' && !s.dijeda[a.email]).map((a) => a.email);
        if (!tujuan.length) throw galat('Tidak ada akun yang siap.');
        for (const e of tujuan) for (const t of ada) await idAset(e, t.file, `lembar ${t.nama} ke ${e}`, h);
        h.akhiri('selesai', `${ada.length} lembar siap di ${tujuan.length} akun`);
      });
      return { tugas: id };
    },

    perkiraanKlip(slug, { nomor, model = 'veo-3.1-lite', durasi = 8 }) {
      const { akar, k } = proyek(slug);
      const m = MODEL_KLIP.find((x) => x.id === model);
      if (!m) throw galat('Model klip tidak dikenal.');
      const d = m.durasi.includes(+durasi) ? +durasi : m.durasi[m.durasi.length - 1];
      const g = gambarAdegan(akar, nomor);
      return { kredit: m.kredit(d), dasar: m.dasar, durasi: d, adaGambar: !!g, gambar: g ? path.basename(g) : null, adaKlip: !!videoAdegan(akar, nomor), gerak: k.promptGerak?.[nomor]?.prompt || PROMPT_GERAK_BAWAAN };
    },

    /** Klip video dari ilustrasi adegan sebagai bingkai awal; hasil ditulis ke ilustrasi/adegan-NN.mp4. */
    buatKlip(slug, { nomor, model = 'veo-3.1-lite', durasi = 8, teks = null, akun = null }) {
      const { akar, k } = proyek(slug);
      const m = MODEL_KLIP.find((x) => x.id === model);
      if (!m) throw galat('Model klip tidak dikenal.');
      const d = m.durasi.includes(+durasi) ? +durasi : m.durasi[m.durasi.length - 1];
      const g = gambarAdegan(akar, nomor);
      if (!g) throw galat(`Adegan ${nomor} belum punya ilustrasi gambar untuk bingkai awal.`);
      const prompt = (teks || k.promptGerak?.[nomor]?.prompt || PROMPT_GERAK_BAWAAN).slice(0, 4000);
      ambilKlien();
      const id = jadwalkan({ nama: `Flow: klip adegan ${dua(nomor)}`, slug, kunci: `flow:${slug}:klip:${nomor}`, tautan: `/proyek/${slug}/aset` }, async (h, dibatalkan) => {
        const email = await pilihAkun(akun, { butuhKredit: m.kredit(d) });
        h.perbarui({ akun: email, log: `akun ${email}` });
        try {
          const awal = await idAset(email, g, `bingkai awal adegan ${dua(nomor)}`, h);
          h.perbarui({ pesan: 'Mengirim ke Flow', log: `videos ${model} ${d} detik` });
          const kirimJob = await ambilKlien().video({ model, email, prompt, aspectRatio: 'portrait', duration: d, count: 1, startImage: awal, resolution: '720p' }, (s) => h.perbarui({ pesan: `Flow sibuk; mencoba lagi dalam ${s} detik` }));
          const jobId = kirimJob?.jobid || kirimJob?.jobId;
          if (!jobId) throw galat('Flow tidak mengembalikan jobid.', 502);
          const mulai = Date.now();
          let url = null;
          while (!url) {
            if (dibatalkan()) return h.akhiri('dibatalkan', 'Berhenti menunggu; klip mungkin tetap dibuat di Flow.');
            if (Date.now() - mulai > TUNGGU_JOB_MS) throw galat('Klip belum selesai setelah 15 menit.', 504);
            await tidur(JEDA_JOB_MS);
            const j = await ambilKlien().job(jobId);
            if (j?.status === 'failed') {
              const alasan = [].concat(j.response?.failureReasons || [], j.error || []).map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(', ');
              throw uraiGalat(/UNSAFE|AUDIO_FILTERED/.test(alasan) ? 400 : 500, alasan || 'job gagal');
            }
            h.perbarui({ pesan: `Flow: ${j?.status || 'menunggu'}` });
            if (j?.status === 'completed') url = (j.response?.media || []).map((x) => x?.videoUrl).find(Boolean) || null;
          }
          const a = await ambil(url);
          if (!a.ok) throw galat(`Unduhan klip gagal (HTTP ${a.status}).`, 502);
          const bytes = Buffer.from(await a.arrayBuffer());
          const dicadangkan = cadangkan(akar, `ilustrasi/adegan-${dua(nomor)}`, EKST_VIDEO);
          fs.writeFileSync(path.join(akar, 'ilustrasi', `adegan-${dua(nomor)}.mp4`), bytes);
          data.bersihkanSimpanan?.();
          h.perbarui({ log: [`ditulis ilustrasi/adegan-${dua(nomor)}.mp4`, ...dicadangkan.map((x) => `cadangan ${x}`)] });
          h.akhiri('selesai', `Klip ${d} detik ditulis${dicadangkan.length ? '; klip lama di _lama/' : ''}`);
        } catch (e) {
          if (e.jenis === 'curiga') jeda(email, e.message);
          throw e;
        }
      });
      return { tugas: id, kredit: m.kredit(d) };
    },
  };
}
