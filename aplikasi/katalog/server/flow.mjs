// Data Google Flow per proyek untuk tab Aset: lembar karakter (aset Flow), prompt Flow per adegan, variasi ilustrasi
// di ilustrasi/_variasi/adegan-NN/, dan pilihan variasi. Gambar dibuat di Flow oleh Rafi sendiri;
// sesi dan folder unduhan ada di server/flow-manual.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { promptFlow, namaAsetFlow } from '../../../paket/urai-konsep/flow.mjs';

const galat = (pesan, status = 400) => Object.assign(new Error(pesan), { status });
const dua = (n) => String(n).padStart(2, '0');
const EKST_GAMBAR = ['png', 'jpg', 'jpeg', 'webp'];
const EKST_VIDEO = ['mp4', 'webm', 'mov', 'm4v'];
const RE_VARIASI = /^\d{8}-\d{6}-v\d+\.(png|jpe?g|webp)$/i;
const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

/** Nama tokoh yang aset Flow-nya (@Aset) disebut di prompt, urut kemunculan. */
export function tokohDiPrompt(teks, tokoh) {
  return tokoh
    .map((t) => ({ nama: t.nama, i: teks.search(new RegExp(`@${lolos(t.aset)}(?![A-Za-z0-9])`)) }))
    .filter((t) => t.i >= 0)
    .sort((a, b) => a.i - b.i)
    .map((t) => t.nama);
}

export function buatFlow({ data, folderAset }) {
  function proyek(slug) {
    const k = data.konsep(slug)?.hasil;
    if (!k) throw galat('KONSEP.md proyek ini tidak terbaca.', 404);
    const meta = data.bacaYaml(path.join(data.AKAR, 'proyek', slug, 'proyek.yaml'));
    return { k, meta, akar: folderAset(slug) };
  }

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
      .filter((f) => RE_VARIASI.test(f))
      .map((f) => ({ berkas: f, putaran: f.slice(0, 15), ke: +f.match(/-v(\d+)\./)[1], url: urlDari(slug, meta, path.join(dir, f)) }))
      .sort((a, b) => b.putaran.localeCompare(a.putaran) || a.ke - b.ke);
    const dipilih = fs.existsSync(path.join(dir, 'dipilih.txt')) ? fs.readFileSync(path.join(dir, 'dipilih.txt'), 'utf8').trim() : null;
    return { daftar, dipilih };
  }

  const konteks = (slug) => {
    const { k, meta, akar } = proyek(slug);
    return { k, meta, akar, tokoh: lembar(slug, k, akar), pf: promptFlow(k) };
  };

  return {
    /** Pembantu untuk sesi manual (server/flow-manual.mjs). */
    _dalam: { konteks },

    /** Keadaan Flow satu proyek: lembar karakter, prompt per adegan, dan variasi yang menunggu dipilih. */
    proyek(slug) {
      const ctx = konteks(slug);
      const referensi = ctx.tokoh.map((t) => ({ nama: t.nama, aset: t.aset, ada: !!t.file, berkas: t.file ? path.basename(t.file) : null, url: t.file ? urlDari(slug, ctx.meta, t.file) : null }));
      const adegan = ctx.pf.adegan.map((a) => {
        const v = variasi(slug, ctx.meta, ctx.akar, a.nomor);
        const g = gambarAdegan(ctx.akar, a.nomor);
        return {
          nomor: a.nomor,
          teks: a.teks,
          refs: tokohDiPrompt(a.teks, ctx.tokoh),
          rujukanLain: a.rujukanLain,
          gambar: g ? urlDari(slug, ctx.meta, g) : null,
          klip: !!videoAdegan(ctx.akar, a.nomor),
          variasi: v.daftar,
          dipilih: v.dipilih,
        };
      });
      return { referensi, adegan };
    },

    /** Pakai satu variasi sebagai ilustrasi/adegan-NN; ilustrasi lama dipindah ke _lama/. */
    pilihVariasi(slug, { nomor, berkas }) {
      const { akar } = proyek(slug);
      if (!RE_VARIASI.test(berkas || '')) throw galat('Nama berkas variasi tidak sah.');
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
  };
}
