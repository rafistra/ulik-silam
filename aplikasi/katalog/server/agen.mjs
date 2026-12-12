// Panel Agen (PRD §9): Claude Code headless (claude -p --output-format stream-json) dengan konteks proyek atau seri.
// Baca-saja berjalan di akar repo dengan Read/Glob/Grep. Mengusulkan berjalan di salinan sementara cakupan
// (proyek/<slug>/ atau seri/<slug>/) di luar repo; perubahan ditampilkan sebagai diff dan baru ditulis setelah disetujui.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { lingkunganAnak, programClaude } from './claude.mjs';

export const PESAN_TIDAK_ADA = 'Claude Code tidak ditemukan atau belum masuk. Jalankan `claude` di terminal untuk masuk.';
export const PESAN_BERUBAH = 'Berkas berubah sejak agen mulai. Jalankan ulang tugas.';
export const PESAN_SIBUK = 'Agen sedang bekerja di proyek ini';
const BATAS_MS = 10 * 60 * 1000;
const BATAS_BERKAS = 2 * 1024 * 1024;
const BATAS_PESAN = 300;
const KUNCI_TERLINDUNG = ['tahap', 'prioritas'];

// ---------- tugas siap pakai ----------

/** Muat tugas dari tugas-agen.json ditambah tugasAgen kanal. */
export function muatTugas(fileTugas, kanal) {
  let dasar = [];
  try {
    dasar = JSON.parse(fs.readFileSync(fileTugas, 'utf8')).tugas || [];
  } catch {}
  const tambahan = Array.isArray(kanal?.tugasAgen) ? kanal.tugasAgen : [];
  const peta = new Map();
  for (const t of [...dasar, ...tambahan]) if (t?.id && t?.judul && t?.prompt) peta.set(t.id, { cakupan: 'proyek', izin: 'baca', ...t });
  return [...peta.values()];
}

const isiPola = (teks, nilai) => String(teks).replace(/\{(\w+)\}/g, (m, k) => (nilai[k] != null ? nilai[k] : m));

/** Tugas yang tampil untuk konteks ini (cakupan, tahap, syarat masalah), judul dan prompt sudah terisi. Perbaiki kontrak di urutan pertama. */
export function tugasUntuk(semua, ktx) {
  return semua
    .filter((t) => t.cakupan === ktx.jenis)
    .filter((t) => ktx.jenis !== 'proyek' || !t.tahap || t.tahap.includes(ktx.tahap))
    .filter((t) => t.syarat !== 'masalah' || ktx.masalah.length > 0)
    .map((t) => ({
      id: t.id,
      judul: isiPola(t.judul, ktx.pola),
      keterangan: isiPola(t.keterangan || '', ktx.pola),
      izin: t.syarat === 'masalah' ? 'usul' : t.izin,
      panjang: !!t.panjang,
      prompt: isiPola(t.prompt, ktx.pola),
    }))
    .sort((a, b) => (b.id === 'perbaiki-kontrak') - (a.id === 'perbaiki-kontrak'));
}

export function daftarMasalah(masalah) {
  return masalah
    .map((m, i) => `${i + 1}. [${m.kode}]${m.baris ? ` baris ${m.baris}` : ''}${m.bagian ? ` (${m.bagian})` : ''}: ${m.pesan}${m.saran ? `\n   Saran: ${m.saran}` : ''}`)
    .join('\n');
}

// ---------- prompt ----------

/** Prompt pembuka: konteks, aturan kanal, dan batas cakupan. Dikirim lewat stdin, tidak pernah sebagai argumen. */
export function promptKonteks(ktx, { izin, ruang = null }) {
  const lingkup = `${ktx.jenis}/${ktx.slug}/`;
  const aturan = Object.entries(ktx.kanal?.aturan || {}).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  return [
    `Kamu membantu Rafi di katalog produksi video. Repo: ${ktx.akar}`,
    `${ktx.jenis === 'seri' ? 'Seri' : 'Proyek'}: ${ktx.slug} (${ktx.judul})`,
    `Kanal: ${ktx.kanal?.nama || ktx.kanalId}${ktx.tahap ? ` · Tahap: ${ktx.tahap}` : ''}`,
    ktx.berkasUtama ? `Berkas utama: ${ktx.berkasUtama}` : null,
    ktx.jenis === 'proyek' ? `Folder aset: ${ktx.folderAset}` : null,
    `Skill kanal: ${ktx.skill || '-'} (aturan genre di ${ktx.akar}/.claude/skills/<nama-skill>/SKILL.md)`,
    `Aturan repo: ${ktx.akar}/CLAUDE.md. Abaikan langkah git, STATUS.md, dan commit di sana.`,
    aturan.length ? `Aturan kanal: ${aturan.join('; ')}` : null,
    ktx.kanal?.sebutanBagian ? `Sebutan bagian seri: ${ktx.kanal.sebutanBagian}` : null,
    '',
    izin === 'usul'
      ? `Mode: boleh mengusulkan perubahan. Salinan kerja ada di ${ruang}/${lingkup}. Ubah hanya berkas di salinan itu; Rafi meninjau diff sebelum diterapkan ke repo. Kolom tahap dan prioritas di proyek.yaml tidak boleh diubah.`
      : 'Mode: baca-saja. Jangan mengubah berkas apa pun.',
    `Hanya baca dan ubah berkas di ${lingkup}. Jangan menjalankan git.`,
    'Jawab dalam Bahasa Indonesia, ringkas.',
  ]
    .filter((x) => x != null)
    .join('\n');
}

// ---------- perintah claude ----------

const polaAbs = (p) => `/${path.resolve(p).replace(/\\/g, '/').replace(/^\/+/, '')}/**`;

export function argumenAgen({ izin, sesi = null, akar, aset }) {
  const alat = izin === 'usul' ? 'Read,Glob,Grep,Edit,Write' : 'Read,Glob,Grep';
  const larang = ['Bash', 'WebFetch', 'WebSearch', 'NotebookEdit'];
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--tools', alat, '--allowedTools', alat];
  if (izin === 'usul') {
    // Repo dan folder aset hanya boleh dibaca; aturan larangan menang atas izin Edit/Write.
    for (const d of [akar, aset]) larang.push(`Edit(/${polaAbs(d)})`, `Write(/${polaAbs(d)})`);
    args.push('--add-dir', akar);
  }
  if (aset && path.relative(akar, aset).startsWith('..')) args.push('--add-dir', aset);
  args.push('--disallowedTools', larang.join(','), '--permission-mode', 'dontAsk', '--strict-mcp-config');
  if (sesi) args.push('--resume', sesi);
  return args;
}

/** Satu baris langkah dari pemakaian alat. */
export function namaLangkah(alat, input = {}, akar = '') {
  const rel = (p) => {
    const r = path.relative(akar, String(p || ''));
    return !r || r.startsWith('..') ? path.basename(String(p || '')) : r.replace(/\\/g, '/');
  };
  switch (alat) {
    case 'Read':
      return `Membaca ${rel(input.file_path)}`;
    case 'Glob':
      return `Mencari berkas ${input.pattern || ''}${input.path ? ` di ${rel(input.path)}/` : ''}`;
    case 'Grep':
      return `Mencari "${String(input.pattern || '').slice(0, 60)}"${input.path ? ` di ${rel(input.path)}/` : ''}`;
    case 'Edit':
      return `Mengubah ${rel(input.file_path)}`;
    case 'Write':
      return `Menulis ${rel(input.file_path)}`;
    case 'WebSearch':
      return `Mencari di web: "${String(input.query || '').slice(0, 80)}"`;
    case 'WebFetch': {
      let host = String(input.url || '');
      try {
        host = new URL(host).hostname;
      } catch {}
      return `Membuka ${host}`;
    }
    default:
      if (String(alat).startsWith('mcp__browser__')) return langkahBrowser(alat.slice('mcp__browser__'.length), input);
      return `Memakai ${alat}`;
  }
}

/** Label langkah untuk alat browser terpisah (Playwright MCP) di brainstorming. */
function langkahBrowser(nama, input = {}) {
  const host = (u) => {
    try {
      return new URL(String(u)).hostname;
    } catch {
      return String(u || '').slice(0, 60);
    }
  };
  const label = {
    browser_navigate: () => `Membuka di browser: ${host(input.url)}`,
    browser_navigate_back: () => 'Kembali ke halaman sebelumnya di browser',
    browser_snapshot: () => 'Membaca halaman di browser',
    browser_take_screenshot: () => 'Memotret halaman di browser',
    browser_click: () => `Mengklik ${String(input.element || 'tautan').slice(0, 60)} di browser`,
    browser_type: () => 'Mengetik di browser',
    browser_find: () => `Mencari "${String(input.text || input.query || '').slice(0, 60)}" di halaman`,
    browser_wait_for: () => 'Menunggu halaman di browser',
    browser_tabs: () => 'Mengatur tab browser',
    browser_close: () => 'Menutup browser',
  }[nama];
  return label ? label() : `Browser: ${nama.replace(/^browser_/, '').replace(/_/g, ' ')}`;
}

/** Pesan galat API buatan Claude Code sendiri (bukan jawaban model), misalnya "API Error: The response stopped arriving". */
const pesanGalatApi = (o) => o.type === 'assistant' && !!(o.isApiErrorMessage || o.apiError || o.error || o.message?.model === '<synthetic>');

/** Urai satu baris stream-json menjadi kejadian { sesi } / { langkah } / { teks } / { galatSementara } / { hasil, galat }. */
export function uraiBaris(baris, akar) {
  let o;
  try {
    o = JSON.parse(baris);
  } catch {
    return [];
  }
  const keluar = [];
  if (o.session_id) keluar.push({ sesi: o.session_id });
  if (o.type === 'assistant' && Array.isArray(o.message?.content)) {
    for (const b of o.message.content) {
      if (b.type === 'text' && b.text?.trim()) keluar.push(pesanGalatApi(o) ? { galatSementara: b.text.trim() } : { teks: b.text });
      if (b.type === 'tool_use') keluar.push({ langkah: namaLangkah(b.name, b.input, akar) });
    }
  }
  if (o.type === 'result') keluar.push({ hasil: true, galat: o.is_error ? String(o.result || o.subtype || 'Agen gagal').slice(0, 500) : null });
  return keluar;
}

export const tampakBelumMasuk = (t) => /not logged in|please run \/login|invalid api key|authentication|unauthorized|login/i.test(t || '');

// ---------- diff ----------

/** Diff baris (LCS). Kembalikan { tambah, hapus, baris: [{t: ' '|'+'|'-'|'…', s}] } dengan konteks 3 baris. */
export function diffBaris(lama, baru, konteks = 3) {
  const a = lama === '' ? [] : lama.split('\n');
  const b = baru === '' ? [] : baru.split('\n');
  let awal = 0;
  while (awal < a.length && awal < b.length && a[awal] === b[awal]) awal++;
  let ujungA = a.length, ujungB = b.length;
  while (ujungA > awal && ujungB > awal && a[ujungA - 1] === b[ujungB - 1]) ujungA--, ujungB--;
  const ta = a.slice(awal, ujungA), tb = b.slice(awal, ujungB);
  let ops = [];
  if (ta.length * tb.length <= 4e6) {
    const n = ta.length, m = tb.length;
    const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = ta[i] === tb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (ta[i] === tb[j]) ops.push({ t: ' ', s: ta[i++] }), j++;
      else if (L[i + 1][j] >= L[i][j + 1]) ops.push({ t: '-', s: ta[i++] });
      else ops.push({ t: '+', s: tb[j++] });
    }
    while (i < n) ops.push({ t: '-', s: ta[i++] });
    while (j < m) ops.push({ t: '+', s: tb[j++] });
  } else ops = [...ta.map((s) => ({ t: '-', s })), ...tb.map((s) => ({ t: '+', s }))];
  const semua = [...a.slice(0, awal).map((s) => ({ t: ' ', s })), ...ops, ...a.slice(ujungA).map((s) => ({ t: ' ', s }))];
  const tampil = new Array(semua.length).fill(false);
  semua.forEach((x, k) => {
    if (x.t !== ' ') for (let d = Math.max(0, k - konteks); d <= Math.min(semua.length - 1, k + konteks); d++) tampil[d] = true;
  });
  const hasil = [];
  let lompat = false;
  semua.forEach((x, k) => {
    if (tampil[k]) {
      if (lompat && hasil.length) hasil.push({ t: '…', s: '' });
      hasil.push(x);
      lompat = false;
    } else lompat = true;
  });
  return { tambah: ops.filter((x) => x.t === '+').length, hapus: ops.filter((x) => x.t === '-').length, baris: hasil };
}

/** Kembalikan baris kunci terlindung (tahap, prioritas) di proyek.yaml usulan ke nilai aslinya. */
export function lindungiKunci(asli, usulan) {
  let ubah = false;
  let hasil = usulan;
  for (const k of KUNCI_TERLINDUNG) {
    const re = new RegExp(`^${k}:.*$`, 'm');
    const a = asli.match(re)?.[0] ?? null;
    const u = hasil.match(re)?.[0] ?? null;
    if (a === u) continue;
    ubah = true;
    if (a && u) hasil = hasil.replace(re, () => a);
    else if (a) hasil = hasil.replace(/\n?$/, `\n${a}\n`);
    else hasil = hasil.replace(re, '').replace(/\n\n+$/, '\n');
  }
  return { isi: hasil, ubah };
}

// ---------- berkas ----------

function daftarBerkas(dir, dasar = dir) {
  const hasil = [];
  let isi = [];
  try {
    isi = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return hasil;
  }
  for (const e of isi) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) hasil.push(...daftarBerkas(p, dasar));
    else if (e.isFile()) hasil.push(path.relative(dasar, p).replace(/\\/g, '/'));
  }
  return hasil;
}

function bacaTeks(f) {
  try {
    const st = fs.statSync(f);
    if (st.size > BATAS_BERKAS) return null;
    const buf = fs.readFileSync(f);
    if (buf.includes(0)) return null;
    return buf.toString('utf8');
  } catch {
    return null;
  }
}

function tulisAtomik(file, isi) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sementara = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(sementara, isi);
  fs.renameSync(sementara, file);
}

export function matikan(anak) {
  try {
    if (process.platform === 'win32' && anak.pid) spawnSync('taskkill', ['/pid', String(anak.pid), '/T', '/F']);
    else anak.kill('SIGKILL');
  } catch {}
}

// ---------- pengelola ----------

/**
 * konteks(jenis, slug) -> { jenis, slug, judul, kanal, kanalId, tahap, masalah, skill, berkasUtama, folderAset, akar, pola } | null
 * registri: registri tugas header. siarkan(peristiwa, isi).
 */
export function buatAgen({ akar, aset, konteks, fileTugas, siarkan, registri, jalankan = spawn, program = programClaude, dirSementara = path.join(os.tmpdir(), 'katalog-agen'), batasMs = BATAS_MS }) {
  const sesiPanel = new Map(); // kunci -> state

  const kunciDari = (jenis, slug) => `${jenis}:${slug}`;
  const ruangUntuk = (st) => path.join(dirSementara, `${st.jenis}-${st.slug}`);
  const lingkup = (st) => `${st.jenis}/${st.slug}`;

  function ambil(jenis, slug) {
    const k = kunciDari(jenis, slug);
    if (!sesiPanel.has(k)) sesiPanel.set(k, { kunci: k, jenis, slug, status: 'diam', izin: 'baca', sesi: { baca: null, usul: null }, pesan: [], usulan: [], diabaikan: [], dasar: new Map(), urung: new Map(), anak: null, tugasId: null, no: 0, ruangAda: false });
    return sesiPanel.get(k);
  }

  const publik = (st) => ({
    kunci: st.kunci,
    jenis: st.jenis,
    slug: st.slug,
    status: st.status,
    izin: st.izin,
    sesi: st.sesi[st.izin] || null,
    pesan: st.pesan,
    usulan: st.usulan.map(({ isi, ...u }) => ({ ...u, bisaUrung: st.urung.has(u.path) })),
    diabaikan: st.diabaikan,
  });
  const kabar = (st) => siarkan('agen', publik(st));
  const catat = (st, peran, teks) => {
    st.pesan.push({ id: ++st.no, peran, teks, waktu: Date.now() });
    if (st.pesan.length > BATAS_PESAN) st.pesan.splice(0, st.pesan.length - BATAS_PESAN);
  };

  /** Siapkan salinan kerja bila belum ada; catat isi asli sebagai dasar pembanding. */
  function siapkanRuang(st) {
    const ruang = ruangUntuk(st);
    if (st.ruangAda && fs.existsSync(path.join(ruang, lingkup(st)))) return ruang;
    fs.rmSync(ruang, { recursive: true, force: true });
    const asal = path.join(akar, lingkup(st));
    const tujuan = path.join(ruang, lingkup(st));
    fs.mkdirSync(tujuan, { recursive: true });
    st.dasar = new Map();
    for (const rel of daftarBerkas(asal)) {
      const isi = bacaTeks(path.join(asal, rel));
      if (isi == null) continue; // berkas biner atau besar tidak disalin
      tulisAtomik(path.join(tujuan, rel), isi);
      st.dasar.set(`${lingkup(st)}/${rel}`, isi);
    }
    st.ruangAda = true;
    return ruang;
  }

  function buangRuang(st) {
    fs.rmSync(ruangUntuk(st), { recursive: true, force: true });
    st.ruangAda = false;
    st.dasar = new Map();
    st.usulan = [];
    st.diabaikan = [];
  }

  /** Bandingkan salinan kerja dengan repo; hasilkan usulan per berkas. */
  function hitungUsulan(st) {
    const ruang = ruangUntuk(st);
    const diabaikan = [];
    const usulan = [];
    for (const rel of daftarBerkas(ruang)) {
      if (!rel.startsWith(`${lingkup(st)}/`)) {
        diabaikan.push(`Diabaikan: ${rel} di luar ${st.jenis}`);
        continue;
      }
      let baru = bacaTeks(path.join(ruang, rel));
      if (baru == null) continue;
      const asli = st.dasar.has(rel) ? st.dasar.get(rel) : bacaTeks(path.join(akar, rel));
      if (rel.endsWith('/proyek.yaml') && asli != null) {
        const l = lindungiKunci(asli, baru);
        if (l.ubah) {
          baru = l.isi;
          tulisAtomik(path.join(ruang, rel), baru);
          diabaikan.push('Perubahan tahap atau prioritas diabaikan');
        }
      }
      if (asli === baru) continue;
      const d = diffBaris(asli ?? '', baru);
      usulan.push({ path: rel, baru: asli == null, tambah: d.tambah, hapus: d.hapus, diff: d.baris, isi: baru });
    }
    st.usulan = usulan;
    st.diabaikan = [...new Set(diabaikan)];
  }

  function jalankanAgen(st, { perintah, izin, judul }) {
    const ktx = konteks(st.jenis, st.slug);
    if (!ktx) throw Object.assign(new Error(`${st.jenis === 'seri' ? 'Seri' : 'Proyek'} tidak ditemukan`), { status: 404 });
    if (st.status === 'berjalan') throw Object.assign(new Error(PESAN_SIBUK), { status: 409 });
    st.izin = izin;
    const ruang = izin === 'usul' ? siapkanRuang(st) : null;
    const sesi = st.sesi[izin];
    // Mode usul: path cakupan di repo diarahkan ke salinan kerja agar agen tidak mencoba menulis ke repo.
    const keSalinan = (t) => (ruang ? t.split(path.join(akar, lingkup(st))).join(path.join(ruang, lingkup(st))) : t);
    const prompt = keSalinan(sesi ? perintah : `${promptKonteks(ktx, { izin, ruang })}\n\nTugas:\n${perintah}`);
    const p = program();
    const args = argumenAgen({ izin, sesi, akar, aset });
    catat(st, 'pgl', perintah);
    st.status = 'berjalan';
    let anak;
    try {
      anak = jalankan(p.prog, args, { cwd: ruang || akar, env: lingkunganAnak(), shell: !!p.shell, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      st.status = 'diam';
      catat(st, 'galat', e.code === 'ENOENT' ? PESAN_TIDAK_ADA : e.message);
      kabar(st);
      return publik(st);
    }
    st.anak = anak;
    st.dihentikan = false;
    const h = registri?.daftarkan({ jenis: 'agen', nama: `Agen: ${judul || 'perintah'}`, slug: st.slug, kunci: `agen:${st.kunci}`, tautan: st.jenis === 'seri' ? `/seri/${st.slug}/agen` : `/proyek/${st.slug}/agen`, batal: () => hentikan(st.jenis, st.slug) });
    let sisa = '';
    let err = '';
    let galatHasil = null;
    let waktuHabis = false;
    const timer = setTimeout(() => {
      waktuHabis = true;
      matikan(anak);
    }, batasMs);
    // Galat API sementara ditahan: dibuang bila agen lanjut bekerja sesudahnya, ditampilkan bila tidak pulih.
    let tertunda = [];
    const olah = (k) => {
      let ada = false;
      if (k.sesi) st.sesi[izin] = k.sesi;
      if (k.galatSementara) tertunda.push(k.galatSementara);
      if ((k.langkah || k.teks) && tertunda.length) tertunda = [];
      if (k.langkah) catat(st, 'langkah', k.langkah), (ada = true), h?.perbarui({ pesan: k.langkah });
      if (k.teks) catat(st, 'agen', k.teks), (ada = true);
      if (k.hasil && k.galat) galatHasil = k.galat;
      return ada;
    };
    anak.stdout?.on('data', (d) => {
      sisa += d;
      const baris = sisa.split('\n');
      sisa = baris.pop();
      let ada = false;
      for (const b of baris) for (const k of uraiBaris(b, ruang || akar)) ada = olah(k) || ada;
      if (ada) kabar(st);
    });
    anak.stderr?.on('data', (d) => {
      err += d;
    });
    anak.stdin?.on('error', () => {});
    let sudah = false;
    const akhir = (status, pesan) => {
      if (sudah) return;
      sudah = true;
      clearTimeout(timer);
      st.anak = null;
      st.status = 'diam';
      if (pesan) catat(st, status === 'selesai' ? 'sistem' : 'galat', pesan);
      if (izin === 'usul' && st.ruangAda) hitungUsulan(st);
      if (izin === 'usul' && !st.usulan.length && status !== 'gagal') buangRuang(st);
      h?.akhiri(status === 'selesai' ? 'selesai' : status === 'batal' ? 'batal' : 'gagal', pesan || (st.usulan.length ? `${st.usulan.length} usulan menunggu` : 'Selesai'));
      kabar(st);
    };
    anak.on('error', (e) => akhir('gagal', e.code === 'ENOENT' ? PESAN_TIDAK_ADA : e.message));
    anak.on('close', (kode) => {
      if (sisa.trim()) for (const k of uraiBaris(sisa, ruang || akar)) olah(k);
      if (tertunda.length && !galatHasil && !st.dihentikan) catat(st, 'galat', tertunda.join('\n'));
      if (st.dihentikan) return akhir('batal', 'Dihentikan');
      if (waktuHabis) return akhir('gagal', 'Tugas dihentikan setelah 10 menit');
      if (galatHasil) return akhir('gagal', tampakBelumMasuk(galatHasil) ? PESAN_TIDAK_ADA : galatHasil);
      if (kode !== 0) {
        const tidakAda = /not recognized|tidak dikenali|not found|ENOENT/i.test(err) || tampakBelumMasuk(err);
        return akhir('gagal', tidakAda ? PESAN_TIDAK_ADA : err.trim().slice(0, 300) || `Claude Code berhenti dengan kode ${kode}.`);
      }
      akhir('selesai', null);
    });
    anak.stdin?.end(prompt);
    kabar(st);
    return publik(st);
  }

  function hentikan(jenis, slug) {
    const st = sesiPanel.get(kunciDari(jenis, slug));
    if (!st?.anak) return false;
    st.dihentikan = true;
    matikan(st.anak);
    return true;
  }

  function cariUsulan(st, rel) {
    const u = st.usulan.find((x) => x.path === rel);
    if (!u) throw Object.assign(new Error('Usulan tidak ditemukan.'), { status: 404 });
    return u;
  }

  function selesaikanBila(st) {
    if (!st.usulan.length && st.status !== 'berjalan') buangRuang(st);
  }

  return {
    keadaan(jenis, slug) {
      const st = ambil(jenis, slug);
      const ktx = konteks(jenis, slug);
      if (!ktx) return null;
      return {
        ...publik(st),
        konteks: { slug, judul: ktx.judul, kanal: ktx.kanal?.nama || ktx.kanalId, kanalId: ktx.kanalId, tahap: ktx.tahap, skill: ktx.skill, lingkup: `${lingkup(st)}/` },
        tugas: tugasUntuk(muatTugas(fileTugas, ktx.kanal), ktx),
      };
    },
    kirim(jenis, slug, { perintah, izin = 'baca', tugas = null }) {
      const st = ambil(jenis, slug);
      const ktx = konteks(jenis, slug);
      if (!ktx) throw Object.assign(new Error('Tidak ditemukan'), { status: 404 });
      let teks = String(perintah || '').trim();
      let judul = teks.slice(0, 40);
      if (tugas) {
        const t = tugasUntuk(muatTugas(fileTugas, ktx.kanal), ktx).find((x) => x.id === tugas);
        if (!t) throw Object.assign(new Error('Tugas tidak tersedia untuk tahap ini.'), { status: 400 });
        teks = t.prompt;
        judul = t.judul;
        izin = t.izin;
      }
      if (!teks) throw Object.assign(new Error('Perintah kosong.'), { status: 400 });
      if (!['baca', 'usul'].includes(izin)) throw Object.assign(new Error('Izin tidak dikenal.'), { status: 400 });
      return jalankanAgen(st, { perintah: teks, izin, judul });
    },
    hentikan,
    terapkan(jenis, slug, rel) {
      const st = ambil(jenis, slug);
      const u = cariUsulan(st, rel);
      const file = path.join(akar, rel);
      const sekarang = bacaTeks(file);
      const dasar = st.dasar.has(rel) ? st.dasar.get(rel) : null;
      if ((sekarang ?? null) !== dasar) throw Object.assign(new Error(PESAN_BERUBAH), { status: 409 });
      st.urung.set(rel, { lama: sekarang, baru: u.isi });
      tulisAtomik(file, u.isi);
      st.dasar.set(rel, u.isi);
      st.usulan = st.usulan.filter((x) => x.path !== rel);
      catat(st, 'sistem', `Diterapkan: ${rel}`);
      selesaikanBila(st);
      kabar(st);
      return { ok: true, berkas: [rel] };
    },
    tolak(jenis, slug, rel) {
      const st = ambil(jenis, slug);
      cariUsulan(st, rel);
      const asli = st.dasar.get(rel);
      const salinan = path.join(ruangUntuk(st), rel);
      if (asli == null) fs.rmSync(salinan, { force: true });
      else tulisAtomik(salinan, asli);
      st.usulan = st.usulan.filter((x) => x.path !== rel);
      catat(st, 'sistem', `Ditolak: ${rel}`);
      selesaikanBila(st);
      kabar(st);
      return { ok: true };
    },
    urungkan(jenis, slug, rel) {
      const st = ambil(jenis, slug);
      const u = st.urung.get(rel);
      if (!u) throw Object.assign(new Error('Tidak ada yang bisa diurungkan.'), { status: 404 });
      const file = path.join(akar, rel);
      if (bacaTeks(file) !== u.baru) throw Object.assign(new Error('Berkas sudah berubah lagi sejak diterapkan.'), { status: 409 });
      if (u.lama == null) fs.rmSync(file, { force: true });
      else tulisAtomik(file, u.lama);
      st.urung.delete(rel);
      catat(st, 'sistem', `Diurungkan: ${rel}`);
      kabar(st);
      return { ok: true, berkas: [rel] };
    },
    /** Panel ditutup: usulan dibuang dan urungkan tidak tersedia lagi; percakapan dan tugas berjalan tetap ada. */
    tutup(jenis, slug) {
      const st = ambil(jenis, slug);
      st.urung = new Map();
      if (st.status !== 'berjalan') buangRuang(st);
      kabar(st);
      return { ok: true };
    },
    /** Perintah terminal: cd ke repo lalu claude dengan konteks yang sama, atau --resume sesi baca-saja. */
    perintahTerminal(jenis, slug, { tugas = null } = {}) {
      const st = ambil(jenis, slug);
      const ktx = konteks(jenis, slug);
      if (!ktx) throw Object.assign(new Error('Tidak ditemukan'), { status: 404 });
      const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
      const t = tugas ? tugasUntuk(muatTugas(fileTugas, ktx.kanal), ktx).find((x) => x.id === tugas) : null;
      if (!t && st.sesi.baca) return `cd ${q(akar)} && claude --resume ${st.sesi.baca}`;
      const ktxTerminal = promptKonteks(ktx, { izin: 'baca' }).replace('Mode: baca-saja. Jangan mengubah berkas apa pun.', 'Mode: terminal; perubahan berkas mengikuti izin yang Rafi berikan.');
      return `cd ${q(akar)} && claude ${q(`${ktxTerminal}${t ? `\n\nTugas:\n${t.prompt}` : ''}`)}`;
    },
    sesiPanel,
  };
}
