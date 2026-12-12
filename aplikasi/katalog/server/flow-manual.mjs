// Google Flow setengah otomatis (gratis): Rafi menekan Generate di Flow dengan akunnya sendiri, katalog mengurus sisanya.
// Katalog tidak mengendalikan Flow; ia hanya menyalin prompt, mengamati folder unduhan, dan memasukkan gambar yang
// diunduh ke ilustrasi/_variasi/adegan-NN/ adegan yang sedang dikerjakan. Satu sesi aktif sekali jalan (di semua proyek),
// karena unduhan tidak membawa nama proyek atau adegan.
import fs from 'node:fs';
import path from 'node:path';
import { cadangkan } from './flow.mjs';

const galat = (pesan, status = 400) => Object.assign(new Error(pesan), { status });
const dua = (n) => String(n).padStart(2, '0');
const RE_GAMBAR = /\.(png|jpe?g|webp)$/i;
const RE_VIDEO = /\.(mp4|webm|mov|m4v)$/i;
const EKST_VIDEO = ['mp4', 'webm', 'mov', 'm4v'];
const RE_VARIASI = /^\d{8}-\d{6}-v\d+\.(png|jpe?g|webp)$/i;
/** Berkas dianggap selesai diunduh bila tidak berubah selama ini. */
const TENANG_MS = 1200;
/** Unduhan yang selesai sedikit sebelum sesi atau adegan dimulai tetap dihitung. */
const TOLERANSI_MS = 1500;
const MAKS_UNGGAH = 40 * 1024 * 1024;

export const putaranDari = (ms) => new Date(ms).toISOString().replace(/[-:T]/g, '').slice(0, 14).replace(/^(\d{8})/, '$1-');

export function buatSesiFlow({ data, flow, bacaEnv, sekarang = () => Date.now() }) {
  const { konteks } = flow._dalam;
  const dirPribadi = () => path.join(data.asetDir(), '_flow');
  const folder = () => {
    const e = bacaEnv?.() || {};
    return e.FLOW_UNDUHAN ? path.resolve(data.AKAR, e.FLOW_UNDUHAN) : path.join(data.asetDir(), '_unduhan');
  };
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
  const fSesi = (slug) => path.join(dirPribadi(), 'sesi', `${slug}.json`);
  const fProses = () => path.join(dirPribadi(), 'unduhan.json');
  const bacaSesi = (slug) => baca(fSesi(slug), null);
  const simpanSesi = (slug, s) => tulis(fSesi(slug), { ...s, diperbarui: new Date(sekarang()).toISOString() });
  const semuaSesi = () => {
    const d = path.join(dirPribadi(), 'sesi');
    if (!fs.existsSync(d)) return [];
    return fs
      .readdirSync(d)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ slug: f.slice(0, -5), s: baca(path.join(d, f), null) }))
      .filter((x) => x.s);
  };
  const sesiAktif = () => semuaSesi().find((x) => x.s.aktif != null) || null;

  // ----- folder unduhan -----
  const kunci = (nama, st) => `${nama}|${st.size}|${Math.round(st.mtimeMs)}`;
  /** Gambar dan video di folder unduhan yang belum dimasukkan ke proyek mana pun, urut waktu unduh. */
  function isiFolder() {
    const dir = folder();
    fs.mkdirSync(dir, { recursive: true });
    const proses = baca(fProses(), {});
    const semua = fs.readdirSync(dir);
    const ada = new Set(semua);
    return semua
      .filter((f) => (RE_GAMBAR.test(f) || RE_VIDEO.test(f)) && !ada.has(`${f}.part`) && !ada.has(`${f}.crdownload`))
      .map((nama) => {
        let st;
        try {
          st = fs.statSync(path.join(dir, nama));
        } catch {
          return null;
        }
        if (!st.isFile() || !st.size) return null;
        return { nama, ukuran: st.size, waktu: st.mtimeMs, jenis: RE_VIDEO.test(nama) ? 'video' : 'gambar', kunci: kunci(nama, st) };
      })
      .filter((x) => x && !proses[x.kunci])
      .sort((a, b) => a.waktu - b.waktu || a.nama.localeCompare(b.nama));
  }
  const urlUnduhan = (nama) => {
    const rel = path.relative(data.asetDir(), path.join(folder(), nama));
    if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
    return `/media/aset/${rel.split(path.sep).map(encodeURIComponent).join('/')}`;
  };

  function pindahkanBerkas(sumber, tujuan, pindah) {
    fs.mkdirSync(path.dirname(tujuan), { recursive: true });
    if (!pindah) return fs.copyFileSync(sumber, tujuan);
    try {
      fs.renameSync(sumber, tujuan);
    } catch (e) {
      if (e.code !== 'EXDEV') throw e;
      fs.copyFileSync(sumber, tujuan);
      fs.unlinkSync(sumber);
    }
  }

  /**
   * Tulis satu gambar ke ilustrasi/_variasi/adegan-NN/<putaran>-vK.<ext> (K berikutnya di putaran itu).
   * `sumber` berupa path berkas (dipindah atau disalin) atau Buffer.
   */
  function tulisVariasi(ctx, nomor, putaran, { sumber, ekst, asal, pindah = true }) {
    const dir = path.join(ctx.akar, 'ilustrasi', '_variasi', `adegan-${dua(nomor)}`);
    fs.mkdirSync(dir, { recursive: true });
    const ke =
      fs
        .readdirSync(dir)
        .filter((f) => f.startsWith(`${putaran}-v`) && RE_VARIASI.test(f))
        .reduce((m, f) => Math.max(m, +f.match(/-v(\d+)\./)[1]), 0) + 1;
    const ext = ekst.toLowerCase() === 'jpeg' ? 'jpg' : ekst.toLowerCase();
    const berkas = `${putaran}-v${ke}.${ext}`;
    if (Buffer.isBuffer(sumber)) fs.writeFileSync(path.join(dir, berkas), sumber);
    else pindahkanBerkas(sumber, path.join(dir, berkas), pindah);
    const fMeta = path.join(dir, `${putaran}.json`);
    const a = ctx.pf.adegan.find((x) => x.nomor === nomor);
    const meta = baca(fMeta, null) || { sumber: 'flow-manual', prompt: flow._dalam.promptTersimpan(ctx.slug)[nomor] ?? a?.teks ?? null, berkasAsli: [], dibuat: new Date(sekarang()).toISOString() };
    meta.berkasAsli = [...(meta.berkasAsli || []), { berkas, asal }];
    tulis(fMeta, meta);
    return berkas;
  }

  /** Masukkan satu berkas dari folder unduhan ke adegan: gambar jadi variasi, video jadi klip adegan-NN. */
  function masukkan(ctx, nomor, x, { putaran, pindah }) {
    const sumber = path.join(folder(), x.nama);
    let hasil;
    if (x.jenis === 'video') {
      const ext = path.extname(x.nama).slice(1).toLowerCase();
      const dicadangkan = cadangkan(ctx.akar, `ilustrasi/adegan-${dua(nomor)}`, EKST_VIDEO);
      pindahkanBerkas(sumber, path.join(ctx.akar, 'ilustrasi', `adegan-${dua(nomor)}.${ext}`), pindah);
      hasil = { jenis: 'video', berkas: `adegan-${dua(nomor)}.${ext}`, dicadangkan };
    } else hasil = { jenis: 'gambar', berkas: tulisVariasi(ctx, nomor, putaran, { sumber, ekst: path.extname(x.nama).slice(1), asal: x.nama, pindah }) };
    const proses = baca(fProses(), {});
    proses[x.kunci] = { ke: `${ctx.slug}#${dua(nomor)}`, berkas: hasil.berkas, at: new Date(sekarang()).toISOString() };
    tulis(fProses(), proses);
    return hasil;
  }

  const ctxDari = (slug) => ({ ...konteks(slug), slug });

  /** Ambil unduhan baru untuk adegan yang sedang dikerjakan. Mengembalikan jumlah berkas yang dimasukkan dan yang belum tenang. */
  function pindai() {
    const aktif = sesiAktif();
    if (!aktif) return { masuk: 0, tunggu: 0 };
    const { slug, s } = aktif;
    const kini = sekarang();
    const baru = isiFolder().filter((x) => x.waktu >= s.sejak - TOLERANSI_MS);
    const siap = baru.filter((x) => kini - x.waktu >= TENANG_MS);
    if (!siap.length) return { masuk: 0, tunggu: baru.length };
    const ctx = ctxDari(slug);
    const n = s.aktif;
    for (const x of siap) {
      try {
        const h = masukkan(ctx, n, x, { putaran: s.putaran[n], pindah: s.pindah !== false });
        (s.masuk[n] ||= []).push({ ...h, asal: x.nama });
      } catch (e) {
        console.warn(`Flow manual: ${x.nama} gagal dimasukkan: ${e.message}`);
      }
    }
    simpanSesi(slug, s);
    data.bersihkanSimpanan?.();
    return { masuk: siap.length, tunggu: baru.length - siap.length };
  }

  const nomorSah = (ctx, n) => {
    if (!ctx.pf.adegan.some((a) => a.nomor === +n)) throw galat(`Adegan ${n} tidak punya prompt di KONSEP.md.`, 404);
    return +n;
  };

  function aktifkan(slug, s, n) {
    const kini = sekarang();
    s.aktif = n;
    s.terakhir = n;
    s.sejak = kini;
    s.putaran = { ...(s.putaran || {}), [n]: putaranDari(kini) };
    s.dilewati = (s.dilewati || []).filter((x) => x !== n);
    simpanSesi(slug, s);
  }

  function wajibSesi(slug) {
    const s = bacaSesi(slug);
    if (!s?.daftar?.length) throw galat('Belum ada sesi Flow di proyek ini.', 404);
    return s;
  }

  /** Jeda sesi aktif di proyek lain; unduhan hanya boleh punya satu tujuan. */
  function jedaLainnya(slug) {
    for (const x of semuaSesi()) {
      if (x.slug !== slug && x.s.aktif != null) {
        x.s.aktif = null;
        simpanSesi(x.slug, x.s);
      }
    }
  }

  let pengamat = null;
  return {
    folder,
    pindai,

    /** Pantau folder unduhan; berkas baru masuk ke adegan aktif tanpa menunggu halaman bertanya. */
    mulaiPantau() {
      const dir = folder();
      fs.mkdirSync(dir, { recursive: true });
      let tunda = null;
      let ulang = 0;
      const jalan = () => {
        clearTimeout(tunda);
        tunda = setTimeout(() => {
          let r = { tunggu: 0 };
          try {
            r = pindai();
          } catch (e) {
            console.warn(`Flow manual: ${e.message}`);
          }
          if (r.tunggu && ulang++ < 20) jalan();
          else ulang = 0;
        }, TENANG_MS + 100);
      };
      try {
        pengamat = fs.watch(dir, jalan);
      } catch (e) {
        console.warn(`Tidak bisa memantau ${dir}: ${e.message}`);
      }
      return () => {
        clearTimeout(tunda);
        pengamat?.close();
      };
    },

    /** Keadaan sesi satu proyek; sekaligus mengambil unduhan baru. */
    keadaan(slug) {
      let r = { tunggu: 0 };
      try {
        r = pindai();
      } catch (e) {
        console.warn(`Flow manual: ${e.message}`);
      }
      const s = bacaSesi(slug);
      const lain = sesiAktif();
      return {
        folder: folder(),
        diFlow: s?.diFlow || {},
        pindah: s?.pindah !== false,
        sesi: s?.daftar?.length ? { daftar: s.daftar, aktif: s.aktif, terakhir: s.terakhir ?? null, masuk: s.masuk || {}, dilewati: s.dilewati || [], dimulai: s.dimulai } : null,
        lain: lain && lain.slug !== slug ? lain.slug : null,
        menunggu: r.tunggu,
        belumMasuk: isiFolder().length,
      };
    },

    tandaiDiFlow(slug, { nama, ada = true }) {
      if (typeof nama !== 'string' || !nama) throw galat('Nama tokoh kosong.');
      const s = bacaSesi(slug) || {};
      s.diFlow = { ...(s.diFlow || {}), [nama]: !!ada };
      if (!ada) delete s.diFlow[nama];
      simpanSesi(slug, s);
      return { ok: true };
    },

    mulai(slug, { nomor = [], pindah = true }) {
      const ctx = ctxDari(slug);
      const daftar = [...new Set([].concat(nomor).map(Number))].filter((n) => n > 0).map((n) => nomorSah(ctx, n));
      if (!daftar.length) throw galat('Pilih adegan yang dikerjakan.');
      jedaLainnya(slug);
      const lama = bacaSesi(slug) || {};
      const s = { diFlow: lama.diFlow || {}, daftar, masuk: {}, dilewati: [], pindah: !!pindah, dimulai: new Date(sekarang()).toISOString() };
      aktifkan(slug, s, daftar[0]);
      return { ok: true, aktif: daftar[0] };
    },

    /** Pindah ke adegan lain di sesi (`ke`), atau ke adegan berikutnya. `lewati` menandai adegan aktif dilewati. */
    lanjut(slug, { ke = null, lewati = false } = {}) {
      const s = wajibSesi(slug);
      const kini = s.aktif ?? s.terakhir;
      if (lewati && kini != null) s.dilewati = [...new Set([...(s.dilewati || []), kini])];
      let tujuan = ke != null ? +ke : null;
      if (tujuan == null) {
        const i = s.daftar.indexOf(kini);
        tujuan = s.daftar[i + 1] ?? null;
      }
      if (tujuan == null) {
        s.aktif = null;
        s.selesai = true;
        simpanSesi(slug, s);
        return { ok: true, aktif: null };
      }
      if (!s.daftar.includes(tujuan)) throw galat('Adegan itu tidak ada di sesi ini.');
      jedaLainnya(slug);
      aktifkan(slug, s, tujuan);
      return { ok: true, aktif: tujuan };
    },

    jeda(slug) {
      const s = wajibSesi(slug);
      s.aktif = null;
      simpanSesi(slug, s);
      return { ok: true };
    },

    /** Lanjutkan dari adegan terakhir; unduhan selama dijeda tidak ikut masuk (bisa diimpor). */
    lanjutkan(slug) {
      const s = wajibSesi(slug);
      const n = s.terakhir ?? s.daftar[0];
      jedaLainnya(slug);
      aktifkan(slug, s, n);
      return { ok: true, aktif: n };
    },

    tutup(slug) {
      const s = bacaSesi(slug);
      if (!s) return { ok: true };
      simpanSesi(slug, { diFlow: s.diFlow || {}, pindah: s.pindah });
      return { ok: true };
    },

    /** Pindahkan variasi yang salah masuk ke adegan lain. */
    pindahVariasi(slug, { dari, berkas, ke }) {
      if (!RE_VARIASI.test(berkas || '')) throw galat('Nama berkas variasi tidak sah.');
      const ctx = ctxDari(slug);
      const a = nomorSah(ctx, dari);
      const b = nomorSah(ctx, ke);
      if (a === b) return { ok: true };
      const sumber = path.join(ctx.akar, 'ilustrasi', '_variasi', `adegan-${dua(a)}`, berkas);
      if (!fs.existsSync(sumber)) throw galat('Variasi tidak ditemukan.', 404);
      const s = bacaSesi(slug);
      const putaran = s?.putaran?.[b] || putaranDari(sekarang());
      const baru = tulisVariasi(ctx, b, putaran, { sumber, ekst: path.extname(berkas).slice(1), asal: `adegan-${dua(a)}/${berkas}` });
      if (s?.masuk) {
        s.masuk[a] = (s.masuk[a] || []).filter((x) => x.berkas !== berkas);
        (s.masuk[b] ||= []).push({ jenis: 'gambar', berkas: baru, asal: berkas });
        simpanSesi(slug, s);
      }
      data.bersihkanSimpanan?.();
      return { ok: true, berkas: baru };
    },

    /** Gambar yang diseret ke halaman (bukan lewat folder unduhan). */
    unggah(slug, { nomor, nama = 'gambar.png' }, bytes) {
      if (!bytes?.length) throw galat('Berkas kosong.');
      if (bytes.length > MAKS_UNGGAH) throw galat('Berkas terlalu besar (maks. 40 MB).');
      if (!RE_GAMBAR.test(nama)) throw galat('Hanya gambar PNG, JPG, atau WEBP.');
      const ctx = ctxDari(slug);
      const n = nomorSah(ctx, nomor);
      const s = bacaSesi(slug);
      const putaran = s?.aktif === n && s.putaran?.[n] ? s.putaran[n] : putaranDari(sekarang());
      const berkas = tulisVariasi(ctx, n, putaran, { sumber: bytes, ekst: path.extname(nama).slice(1), asal: path.basename(nama) });
      if (s?.daftar?.includes(n)) {
        (s.masuk[n] ||= []).push({ jenis: 'gambar', berkas, asal: path.basename(nama) });
        simpanSesi(slug, s);
      }
      data.bersihkanSimpanan?.();
      return { ok: true, berkas };
    },

    /** Isi folder unduhan yang belum masuk ke proyek, untuk impor banyak. */
    unduhan() {
      return { folder: folder(), berkas: isiFolder().map(({ kunci, ...x }) => ({ ...x, url: urlUnduhan(x.nama) })) };
    },

    /** Masukkan berkas dari folder unduhan ke adegan pilihan: [{nama, nomor}]; nomor kosong = dilewati. */
    impor(slug, { penugasan = [], pindah = true }) {
      const ctx = ctxDari(slug);
      const ada = new Map(isiFolder().map((x) => [x.nama, x]));
      const putaran = putaranDari(sekarang());
      let jumlah = 0;
      const per = {};
      for (const p of penugasan) {
        if (p?.nomor == null || p.nomor === '') continue;
        const x = ada.get(p.nama);
        if (!x) throw galat(`${p.nama} tidak ada lagi di folder unduhan.`, 404);
        const n = nomorSah(ctx, p.nomor);
        masukkan(ctx, n, x, { putaran, pindah });
        per[n] = (per[n] || 0) + 1;
        jumlah++;
      }
      data.bersihkanSimpanan?.();
      return { ok: true, jumlah, adegan: Object.keys(per).length };
    },

  };
}
