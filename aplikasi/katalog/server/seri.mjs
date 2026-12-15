// Seri untuk semua kanal (PRD §10): ringkasan, buat seri, atur bagian, kandidat, dan video gabungan.
// seri/<slug>/seri.yaml memuat nama, kanal, jumlah, gabungan, urutan (slug bagian); bagian mencatat `seri` dan `part`
// di proyek.yaml. Nilai `episode` lama dibaca sebagai part tanpa ditulis ulang (BR-008).
import fs from 'node:fs';
import path from 'node:path';
import * as data from './data.mjs';
import { cariKanal, kanalBawaan } from './kanal.mjs';
import { bacaPengaturan } from './pengaturan.mjs';

const DIR = () => path.join(data.AKAR, 'seri');
const fileSeri = (slug) => path.join(DIR(), slug, 'seri.yaml');
const fileProyek = (slug) => path.join(data.AKAR, 'proyek', slug, 'proyek.yaml');
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TAYANG = ['Tayang', 'Evaluasi'];
const galat = (pesan, status = 400) => Object.assign(new Error(pesan), { status });

/** Render final terbaru proyek (mp4 di render/ selain mentah, draf, dan uji): { nama, waktu } atau null. */
export function renderFinal(slug, meta) {
  let hasil = null;
  for (const s of data.sumberBerkas(slug, meta)) {
    const dir = path.join(s.akar, 'render');
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(mp4|mov|webm)$/i.test(f) || /mentah|-draf\.|-uji-/i.test(f)) continue;
      const w = fs.statSync(path.join(dir, f)).mtimeMs;
      if (!hasil || w > hasil.waktu) hasil = { nama: f, waktu: w };
    }
  }
  return hasil;
}

function metaSeri(slug) {
  return { ...data.bacaYaml(fileSeri(slug)), slug };
}

/** Ringkasan satu seri dari seri.yaml dan proyek yang mencatatnya. */
function ringkas(slug, proyek) {
  const m = metaSeri(slug);
  const anggota = proyek.filter((p) => p.seri === slug && p.format !== 'Gabungan');
  const urutan = Array.isArray(m.urutan) ? m.urutan : [];
  anggota.sort((a, b) => (a.part ?? 999) - (b.part ?? 999) || urutan.indexOf(a.slug) - urutan.indexOf(b.slug));
  const kanalId = m.kanal || anggota[0]?.kanal || kanalBawaan()?.id;
  const kanal = cariKanal(kanalId);
  const jumlah = Math.max(Number(m.jumlah) || 0, anggota.length);
  const bagian = anggota.map((p) => {
    const meta = data.bacaYaml(fileProyek(p.slug));
    const r = renderFinal(p.slug, meta);
    return { slug: p.slug, judul: p.judul, tahap: p.tahap, part: p.part, tanggalTayang: p.tanggalTayang, renderFinal: r ? new Date(r.waktu).toISOString() : null };
  });
  const tayang = bagian.filter((b) => TAYANG.includes(b.tahap)).length;
  const gabungan = proyek.find((p) => p.format === 'Gabungan' && (p.dariSeri === slug || p.slug === `gabungan-${slug}` || p.slug === `${slug}-gabungan`)); // pola kedua: nama dari versi lama
  let videoUtuh = null;
  if (m.gabungan || gabungan) {
    const rg = gabungan ? renderFinal(gabungan.slug, data.bacaYaml(fileProyek(gabungan.slug))) : null;
    videoUtuh = {
      rencana: !!m.gabungan,
      proyek: gabungan?.slug || null,
      siap: bagian.filter((b) => b.renderFinal).length,
      total: jumlah,
      render: rg ? new Date(rg.waktu).toISOString() : null,
      usang: rg ? bagian.filter((b) => b.renderFinal && new Date(b.renderFinal).getTime() > rg.waktu).map((b) => b.part ?? b.slug) : [],
    };
  }
  const nomor = bagian.map((b) => b.part).filter((n) => n != null);
  const ganda = nomor.filter((n, i) => nomor.indexOf(n) !== i);
  const lompat = [];
  for (let n = 1; n <= Math.max(0, ...nomor); n++) if (!nomor.includes(n)) lompat.push(n);
  return {
    slug,
    nama: m.nama || slug,
    kanal: kanalId,
    sebutanBagian: kanal?.sebutanBagian || 'Part',
    jumlah,
    gabungan: !!m.gabungan,
    status: tayang === 0 ? 'rencana' : tayang >= jumlah ? 'selesai' : 'berjalan',
    jenis: m.jenis || '',
    skill: m.skill || '',
    catatan: m.catatan || '',
    bagian,
    tayang,
    videoUtuh,
    urutanBermasalah: [...new Set([...ganda, ...lompat])].sort((a, b) => a - b),
  };
}

export function daftarSeri() {
  const proyek = data.daftarProyek();
  return data.slugSeri().map((s) => ringkas(s, proyek));
}

/** Rincian seri: ringkasan umum plus isi SERI.md dan pemeriksaan lama bila ada. */
export function detailSeri(slug) {
  if (!data.slugSeri().includes(slug)) return null;
  const r = ringkas(slug, data.daftarProyek());
  const lama = data.detailSeri(slug) || {};
  return { ...lama, ...r, episode: lama.episode || [] };
}

/** Slug proyek untuk bagian ke-n: <slug-seri>-<sebutan>-<n>. */
export const slugBagian = (slugSeri, sebutan, n) => `${slugSeri}-${String(sebutan || 'part').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${n}`;

export function isiProyekBaru({ slug, judul, kanal, seri, part }) {
  return {
    judul,
    slug,
    akun: kanal,
    format: '',
    lapisan: [],
    latar: '',
    seri,
    part,
    tahap: 'Bank ide',
    prioritas: null,
    platform: ['TikTok', 'YouTube Shorts'],
    render: '',
    tanggal_render: null,
    tanggal_tayang: null,
    tautan: { tiktok: null, shorts: null },
    asal_ide: `seri/${seri}/SERI.md`,
    catatan: '',
  };
}

/** Periksa isian buat seri; kembalikan { galat: {field: pesan} } atau rencana berkas. */
export function rencanakanSeri(isi = {}) {
  const g = {};
  const kanal = cariKanal(isi.kanal);
  if (!kanal) g.kanal = 'Pilih kanal.';
  const nama = String(isi.nama || '').trim();
  if (!nama) g.nama = 'Nama seri wajib diisi.';
  else if (nama.length > 80) g.nama = 'Nama seri paling banyak 80 karakter.';
  const slug = String(isi.slug || '').trim();
  if (!SLUG.test(slug)) g.slug = 'Slug hanya huruf kecil, angka, dan tanda hubung.';
  else if (kanal?.awalanSlug && !slug.startsWith(kanal.awalanSlug)) g.slug = `Slug diawali ${kanal.awalanSlug}`;
  else if (fs.existsSync(path.join(DIR(), slug))) g.slug = `Slug ${slug} sudah dipakai`;
  const ada = Array.isArray(isi.proyekAda) ? isi.proyekAda : null;
  const min = kanal?.seri?.minBagian ?? 2;
  const maks = kanal?.seri?.maksBagian ?? 10;
  const jumlah = ada ? ada.length : Number(isi.jumlah);
  if (!ada && (!Number.isInteger(jumlah) || jumlah < min || jumlah > maks)) g.jumlah = `Jumlah ${kanal?.sebutanBagian || 'Part'} antara ${min} dan ${maks}.`;
  const genre = kanal?.skill?.genre || [];
  const pakaiSkill = genre.length > 1;
  if (kanal && pakaiSkill && !genre.includes(isi.skill)) g.skill = 'Pilih skill.';
  if (kanal && !pakaiSkill && kanal.taksonomi && !kanal.taksonomi.nilai.some((v) => v.label === isi.jenis)) g.jenis = `Pilih ${kanal.taksonomi.nama.toLowerCase()}.`;
  const proyekSemua = new Set(data.slugProyek());
  const bagian = ada
    ? ada.map((s, i) => {
        if (!proyekSemua.has(s)) g.proyekAda = `Proyek ${s} tidak ada.`;
        return { slug: s, part: i + 1, baru: false };
      })
    : Array.from({ length: Number.isInteger(jumlah) && jumlah > 0 ? Math.min(jumlah, 50) : 0 }, (_, i) => ({ slug: slugBagian(slug, kanal?.sebutanBagian, i + 1), part: i + 1, baru: true }));
  for (const b of bagian) if (b.baru && proyekSemua.has(b.slug)) g.slug = `Slug ${b.slug} sudah dipakai`;
  return {
    galat: Object.keys(g).length ? g : null,
    kanal,
    slug,
    nama,
    bagian,
    berkas: [`seri/${slug}/seri.yaml`, ...(fs.existsSync(path.join(DIR(), slug, 'SERI.md')) ? [] : [`seri/${slug}/SERI.md`]), ...bagian.map((b) => `proyek/${b.slug}/proyek.yaml`)],
  };
}

/** Buat seri. Gagal di tengah → berkas yang sudah ditulis dihapus lagi. */
export function buatSeri(isi = {}) {
  const r = rencanakanSeri(isi);
  if (r.galat) throw Object.assign(galat('Isian seri belum valid.'), { rincian: r.galat });
  const dibuat = []; // { jenis: 'dir'|'berkas'|'kunci', path, lama }
  const dirSeri = path.join(DIR(), r.slug);
  try {
    fs.mkdirSync(dirSeri, { recursive: true });
    dibuat.push({ jenis: 'dir', path: dirSeri });
    data.tulisKunciBerkas(fileSeri(r.slug), {
      nama: r.nama,
      slug: r.slug,
      kanal: r.kanal.id,
      ...(isi.skill ? { skill: isi.skill } : {}),
      ...(isi.jenis ? { jenis: isi.jenis } : {}),
      jumlah: r.bagian.length,
      gabungan: isi.gabungan !== false,
      urutan: r.bagian.map((b) => b.slug),
      status: 'rencana',
      ...(isi.catatan ? { catatan: String(isi.catatan) } : {}),
    });
    const md = path.join(dirSeri, 'SERI.md');
    if (!fs.existsSync(md)) fs.writeFileSync(md, `# Seri ${r.nama}\n\n## Rencana seri\n\n(diisi skill ${isi.skill || r.kanal.skill?.seri || ''})\n\n## Bagian\n\n${r.bagian.map((b) => `- ${r.kanal.sebutanBagian} ${b.part}: ${b.slug}`).join('\n')}\n`);
    for (const b of r.bagian) {
      const f = fileProyek(b.slug);
      if (b.baru) {
        fs.mkdirSync(path.dirname(f), { recursive: true });
        dibuat.push({ jenis: 'dir', path: path.dirname(f) });
        data.tulisKunciBerkas(f, isiProyekBaru({ slug: b.slug, judul: `${r.nama}: ${r.kanal.sebutanBagian} ${b.part}`, kanal: r.kanal.id, seri: r.slug, part: b.part }));
      } else {
        dibuat.push({ jenis: 'kunci', path: f, lama: fs.readFileSync(f, 'utf8') });
        data.tulisKunciBerkas(f, { seri: r.slug, part: b.part });
      }
    }
  } catch (e) {
    for (const x of dibuat.reverse()) {
      try {
        if (x.jenis === 'dir') fs.rmSync(x.path, { recursive: true, force: true });
        else fs.writeFileSync(x.path, x.lama);
      } catch {}
    }
    throw e;
  }
  return { ok: true, slug: r.slug, berkas: r.berkas, status: data.perbaruiStatus() };
}

/** Ubah urutan bagian. Bagian Tayang tidak boleh berpindah nomor. */
export function aturUrutan(slugSeri, urutan) {
  const d = detailSeri(slugSeri);
  if (!d) throw galat('Seri tidak ditemukan', 404);
  const lama = d.bagian.map((b) => b.slug);
  if (!Array.isArray(urutan) || urutan.length !== lama.length || urutan.some((s) => !lama.includes(s))) throw galat('Urutan bagian tidak sah.');
  const berkas = [];
  urutan.forEach((s, i) => {
    const b = d.bagian.find((x) => x.slug === s);
    if (b.part === i + 1) return;
    if (TAYANG.includes(b.tahap)) throw galat(`${d.sebutanBagian} ${b.part} sudah tayang dan tidak bisa dipindah.`, 409);
  });
  urutan.forEach((s, i) => {
    const b = d.bagian.find((x) => x.slug === s);
    if (b.part === i + 1) return;
    // Judul bawaan "<nama>: <sebutan> <n>" (atau format lama dengan titik tengah) ikut nomor baru; judul yang sudah diganti tidak disentuh.
    const otomatis = [`${d.nama}: ${d.sebutanBagian} ${b.part}`, `${d.nama} \u00B7 ${d.sebutanBagian} ${b.part}`].includes(b.judul);
    data.tulisKunciBerkas(fileProyek(s), { part: i + 1, ...(otomatis ? { judul: `${d.nama}: ${d.sebutanBagian} ${i + 1}` } : {}) });
    berkas.push(`proyek/${s}/proyek.yaml`);
  });
  data.tulisKunciBerkas(fileSeri(slugSeri), { urutan });
  berkas.push(`seri/${slugSeri}/seri.yaml`);
  return { ok: true, berkas };
}

/** Tambah bagian: proyek baru (Bank ide) atau proyek kanal yang sama yang belum dalam seri. */
export function tambahBagian(slugSeri, { slug = null } = {}) {
  const d = detailSeri(slugSeri);
  if (!d) throw galat('Seri tidak ditemukan', 404);
  const n = Math.max(0, ...d.bagian.map((b) => b.part || 0)) + 1;
  let s = slug;
  if (s) {
    const p = data.daftarProyek().find((x) => x.slug === s);
    if (!p) throw galat(`Proyek ${s} tidak ada.`);
    if (p.seri) throw galat(`Proyek ${s} sudah dalam seri ${p.seri}.`);
    if (p.kanal !== d.kanal) throw galat('Proyek harus dari kanal yang sama.');
    data.tulisKunciBerkas(fileProyek(s), { seri: slugSeri, part: n });
  } else {
    let k = n;
    while (fs.existsSync(path.dirname(fileProyek(slugBagian(slugSeri, d.sebutanBagian, k))))) k++;
    s = slugBagian(slugSeri, d.sebutanBagian, k);
    fs.mkdirSync(path.dirname(fileProyek(s)), { recursive: true });
    data.tulisKunciBerkas(fileProyek(s), isiProyekBaru({ slug: s, judul: `${d.nama}: ${d.sebutanBagian} ${n}`, kanal: d.kanal, seri: slugSeri, part: n }));
  }
  const urutan = [...d.bagian.map((b) => b.slug), s];
  data.tulisKunciBerkas(fileSeri(slugSeri), { urutan, jumlah: Math.max(d.jumlah, urutan.length) });
  return { ok: true, slug: s, berkas: [`proyek/${s}/proyek.yaml`, `seri/${slugSeri}/seri.yaml`], status: data.perbaruiStatus() };
}

/** Lepas bagian dari seri: seri dan part dikosongkan, proyek tidak dihapus. */
export function lepasBagian(slugSeri, slug) {
  const d = detailSeri(slugSeri);
  if (!d) throw galat('Seri tidak ditemukan', 404);
  if (!d.bagian.some((b) => b.slug === slug)) throw galat(`${slug} bukan bagian seri ini.`);
  data.tulisKunciBerkas(fileProyek(slug), { seri: '', part: null });
  const sisa = d.bagian.map((b) => b.slug).filter((s) => s !== slug);
  data.tulisKunciBerkas(fileSeri(slugSeri), { urutan: sisa, jumlah: sisa.length });
  return { ok: true, berkas: [`proyek/${slug}/proyek.yaml`, `seri/${slugSeri}/seri.yaml`] };
}

export function rencanakanGabungan(slugSeri) {
  if (!data.slugSeri().includes(slugSeri)) throw galat('Seri tidak ditemukan', 404);
  data.tulisKunciBerkas(fileSeri(slugSeri), { gabungan: true });
  return { ok: true, berkas: [`seri/${slugSeri}/seri.yaml`] };
}

/** Buat proyek Gabungan dari semua bagian yang sudah render final. */
export function buatGabungan(slugSeri) {
  const d = detailSeri(slugSeri);
  if (!d) throw galat('Seri tidak ditemukan', 404);
  if (d.videoUtuh?.proyek) throw galat('Video gabungan sudah ada.', 409);
  const belum = d.bagian.filter((b) => !b.renderFinal).length + Math.max(0, d.jumlah - d.bagian.length);
  if (belum) throw galat(`${belum} ${d.sebutanBagian} belum render final`, 409);
  const slug = `gabungan-${slugSeri}`;
  if (fs.existsSync(path.dirname(fileProyek(slug)))) throw galat(`Slug ${slug} sudah dipakai`, 409);
  fs.mkdirSync(path.dirname(fileProyek(slug)), { recursive: true });
  data.tulisKunciBerkas(fileProyek(slug), {
    judul: `${d.nama} (seri lengkap)`,
    slug,
    akun: d.kanal,
    format: 'Gabungan',
    seri: slugSeri,
    dari_seri: slugSeri,
    bagian: d.bagian.map((b) => b.slug),
    tahap: 'Rakit & render',
    prioritas: null,
    platform: ['TikTok'],
    render: '',
    tanggal_render: null,
    tanggal_tayang: null,
    tautan: { tiktok: null },
    catatan: '',
  });
  if (!d.gabungan) data.tulisKunciBerkas(fileSeri(slugSeri), { gabungan: true });
  return { ok: true, slug, berkas: [`proyek/${slug}/proyek.yaml`], status: data.perbaruiStatus() };
}

/** Kelompok proyek lama yang tampak bersambung tetapi belum tercatat sebagai seri (FR-SRI-005). */
export function kandidatSeri(berkasPengaturan) {
  const proyek = data.daftarProyek();
  const ada = new Set(data.slugSeri());
  const disembunyikan = new Set(bacaPengaturan(berkasPengaturan).bukanSeri || []);
  const grup = new Map();
  const tambah = (kunci, nama, p, nomor, alasan) => {
    if (!grup.has(kunci)) grup.set(kunci, { kunci, nama, alasan, kanal: p.kanal, proyek: [] });
    const g = grup.get(kunci);
    const tebak = nomor ?? (+(/\b(?:part|episode|bagian)\s+(\d+)/i.exec(p.judul)?.[1] || /-(\d+)(?:-|$)/.exec(p.slug.replace(/-(19|20)\d\d\b/g, ''))?.[1]) || null);
    if (!g.proyek.some((x) => x.slug === p.slug)) g.proyek.push({ slug: p.slug, judul: p.judul, tahap: p.tahap, nomor: tebak });
  };
  for (const p of proyek) {
    if (p.format === 'Gabungan') continue;
    if (p.seri && !ada.has(p.seri)) tambah(`seri:${p.seri}`, p.seri, p, p.part, `Nilai seri "${p.seri}" tanpa seri.yaml`);
    else if (!p.seri) {
      const m = /^(.*?)[\s(:\u00B7,-]*\b(?:Part|Episode|Bagian)\s+(\d+)\)?\s*:?(.*)$/i.exec(p.judul);
      if (m && m[1].trim()) tambah(`judul:${data.slugNama(m[1])}`, m[1].trim().replace(/[\s(:\u00B7,-]+$/, ''), p, +m[2], 'Judul memuat Part atau Episode');
    }
  }
  for (const g of proyek.filter((p) => p.format === 'Gabungan' && Array.isArray(p.bagian) && !(p.dariSeri && ada.has(p.dariSeri)) && !(p.seri && ada.has(p.seri)))) {
    g.bagian.forEach((s, i) => {
      const p = proyek.find((x) => x.slug === s);
      if (p && !(p.seri && ada.has(p.seri))) tambah(`gabungan:${g.slug}`, g.judul.replace(/\s*\(seri lengkap\)\s*$/i, ''), p, i + 1, `Bagian proyek Gabungan ${g.slug}`);
    });
  }
  return [...grup.values()]
    .filter((g) => g.proyek.length >= (g.kunci.startsWith('seri:') ? 1 : 2) && !disembunyikan.has(g.kunci))
    .map((g) => ({ ...g, proyek: g.proyek.sort((a, b) => (a.nomor ?? 99) - (b.nomor ?? 99)) }));
}
