// Aturan cocok untuk "Rapikan aset": slot dari konsep + pasangan berkas liar ke slot (fungsi murni).
import { slugNama } from './data.mjs';

export const JENIS_GAMBAR = /\.(png|jpe?g|webp)$/i;
export const JENIS_KLIP = /\.(mp4|webm|mov|m4v)$/i;
export const JENIS_AUDIO = /\.(mp3|wav|m4a|ogg|flac|aac)$/i;

const KPM = 132.5;
const dua = (n) => String(n).padStart(2, '0');
const bulat1 = (x) => Math.round(x * 10) / 10;
const perkiraan = (kata) => (kata > 0 ? bulat1((kata / KPM) * 60) : null);
const detik = (mdd) => {
  const m = /^(\d+):(\d{2})$/.exec(String(mdd || '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const jumlahKata = (t) => (String(t || '').match(/\S+/g) || []).length;

/** Semua slot yang bisa diisi untuk satu konsep. */
export function daftarSlot(k) {
  const adegan = k?.adegan || [];
  const slot = [];
  for (const a of adegan) {
    slot.push({
      id: `adegan-${dua(a.nomor)}`,
      folder: 'ilustrasi',
      jenis: 'adegan',
      label: `Adegan ${a.nomor} · ${a.namaBabak || k.namaBabak?.[a.babak] || `Babak ${a.babak}`}`,
      teks: a.visual || '',
      durasiPerkiraan: null,
      dasarNama: `adegan-${dua(a.nomor)}`,
    });
  }
  slot.push({ id: 'sampul', folder: 'ilustrasi', jenis: 'sampul', label: 'Sampul', teks: k?.judul || '', durasiPerkiraan: null, dasarNama: 'sampul' });
  for (const l of k?.lembarKarakter || []) {
    const s = slugNama(l.nama);
    slot.push({ id: `lembar-${s}`, folder: 'ilustrasi', jenis: 'lembar', label: `Lembar ${l.nama}`, teks: l.prompt || l.nama, durasiPerkiraan: null, dasarNama: `lembar-${s}` });
    // Foto rujukan tokoh nyata: satu slot per baris "Foto rujukan:" (rujukan-<tokoh>, rujukan-<tokoh>-2, ...).
    (l.rujukan || []).forEach((r, i) => {
      const id = `rujukan-${s}${i ? `-${i + 1}` : ''}`;
      slot.push({
        id,
        folder: 'ilustrasi',
        jenis: 'rujukan',
        label: `Foto rujukan ${l.nama}${l.rujukan.length > 1 ? ` ${i + 1}` : ''}`,
        teks: r.judul || l.nama,
        tokoh: l.nama,
        durasiPerkiraan: null,
        dasarNama: id,
      });
    });
  }
  for (const n of Object.keys(k?.namaBabak || {})) {
    const dalam = adegan.filter((a) => String(a.babak) === String(n) && a.narasi && !a.bunyiKunci);
    slot.push({
      id: `babak-${n}`,
      folder: 'narasi',
      jenis: 'babak',
      label: `Narasi babak ${n} · ${k.namaBabak[n]}`,
      teks: dalam.map((a) => a.narasi).join(' '),
      durasiPerkiraan: perkiraan(dalam.reduce((s, a) => s + (a.kata ?? jumlahKata(a.narasi)), 0)),
      dasarNama: `babak-${n}`,
      adeganBabak: adegan.filter((a) => String(a.babak) === String(n)).map((a) => a.nomor),
    });
  }
  for (const a of adegan) {
    if (a.bunyiKunci || !a.narasi) continue;
    slot.push({
      id: `narasi-${dua(a.nomor)}`,
      folder: 'narasi',
      jenis: 'narasiAdegan',
      label: `Narasi adegan ${a.nomor}`,
      teks: a.narasi,
      durasiPerkiraan: perkiraan(a.kata ?? jumlahKata(a.narasi)),
      dasarNama: `adegan-${dua(a.nomor)}`,
    });
  }
  for (const a of adegan) {
    (a.dialog || []).forEach((d, i) => {
      slot.push({
        id: `dialog-${dua(a.nomor)}-${i + 1}`,
        folder: 'narasi/dialog',
        jenis: 'dialog',
        label: `Dialog adegan ${a.nomor} · ${d.tokoh}`,
        teks: d.teks,
        durasiPerkiraan: perkiraan(jumlahKata(d.teks)),
        dasarNama: `adegan-${dua(a.nomor)}-${i + 1}`,
      });
    });
  }
  for (const c of k?.cueMusik || []) {
    slot.push({
      id: `cue-${c.nomor}`,
      folder: 'musik',
      jenis: 'cue',
      label: `Cue ${c.nomor} · ${c.nama}`,
      teks: [c.nama, c.suasana].filter(Boolean).join('. '),
      durasiPerkiraan: detik(c.durasiTarget),
      dasarNama: `cue-${c.nomor}-${slugNama(c.nama)}`,
    });
  }
  for (const x of k?.sfx || []) {
    slot.push({
      id: `sfx-${dua(x.nomor)}`,
      folder: 'sfx',
      jenis: 'sfx',
      label: `SFX ${x.nomor} · ${x.bunyi}`,
      teks: [x.bunyi, x.prompt].filter(Boolean).join('. '),
      durasiPerkiraan: null,
      dasarNama: `sfx-${dua(x.nomor)}-${slugNama(x.bunyi)}`,
    });
  }
  return slot;
}

const MEDIA = '(png|jpe?g|webp|mp4|webm|mov|m4v|mp3|wav|m4a|ogg|flac|aac)';
const POLA = {
  ilustrasi: `(adegan-\\d{2}|sampul|lembar-[a-z0-9-]+|rujukan-[a-z0-9-]+)`,
  narasi: `(babak-\\d+(-[ab])?|adegan-\\d{2})`,
  'narasi/dialog': `adegan-\\d{2}-\\d+`,
  musik: `cue-\\d+(-[a-z0-9-]+)?`,
  sfx: `sfx-\\d{2}-[a-z0-9-]+`,
};

/** Pola nama yang sudah baku di folder itu (ekstensi bebas, tidak peka huruf besar-kecil). */
export function polaBaku(folder) {
  return new RegExp(`^${POLA[folder] || '(?!)'}\\.${MEDIA}$`, 'i');
}

// ---------- normalisasi dan kemiripan ----------
const tanpaEkstensi = (nama) => nama.replace(/\.[A-Za-z0-9]{2,5}$/, '');
const token = (t) =>
  String(t || '')
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((w) => w.length >= 3);
const himpunan = (t) => new Set(token(t));
function dice(a, b) {
  if (!a.size || !b.size) return 0;
  let sama = 0;
  for (const x of a) if (b.has(x)) sama++;
  return (2 * sama) / (a.size + b.size);
}
/** Kandidat terbaik dari [{slot, skor}]: yakin bila skor >= 0,5 dan selisih >= 0,15 dari kedua. */
function terbaik(skor) {
  const u = [...skor].sort((x, y) => y.skor - x.skor);
  const [p, q] = u;
  if (!p || p.skor < 0.5) return null;
  return { slot: p.slot, skor: p.skor, jelas: p.skor - (q?.skor || 0) >= 0.15 };
}
const salinan = (nama) => tanpaEkstensi(nama).replace(/\s*\(\d+\)\s*$/, '');

// ---------- petunjuk tegas per folder ----------
function petunjukIlustrasi(b, slot) {
  const nama = salinan(b.nama).toLowerCase().replace(/[_]+/g, ' ');
  if (/\b(sampul|cover)\b/.test(nama)) return { slot: 'sampul', keyakinan: 'yakin', alasan: 'kata sampul/cover di nama' };
  const adaAdegan = (n) => slot.some((s) => s.id === `adegan-${dua(n)}`);
  const hasil = (n, dari) =>
    adaAdegan(n)
      ? { slot: `adegan-${dua(n)}`, keyakinan: 'yakin', alasan: `nomor adegan ${n} di nama (${dari})` }
      : { slot: null, keyakinan: 'cek', alasan: `nomor ${n} di nama, tetapi konsep tidak punya adegan ${n}` };
  const kw = /(?<![a-z])(?:adegan|scene|slide|frame|shot)[\s-]*0*(\d{1,2})(?!\d)/.exec(nama);
  if (kw) return hasil(Number(kw[1]), 'kata kunci');
  const tk = himpunan(nama);
  // Foto rujukan dicek sebelum lembar: nama tokoh muncul di keduanya.
  const rujukan = petunjukRujukan(nama, tk, slot);
  if (rujukan) return rujukan;
  const tokoh = slot
    .filter((s) => s.jenis === 'lembar')
    .map((s) => ({ s, t: token(s.label.replace(/^Lembar /, '')).filter((w) => !/^\d+$/.test(w)) }))
    .filter((x) => x.t.length && x.t.every((w) => tk.has(w)));
  if (tokoh.length) {
    tokoh.sort((x, y) => y.t.length - x.t.length);
    if (tokoh.length === 1 || tokoh[0].t.length > tokoh[1].t.length) return { slot: tokoh[0].s.id, keyakinan: 'yakin', alasan: `nama tokoh ${tokoh[0].t.join(' ')} di nama` };
    return { slot: tokoh[0].s.id, keyakinan: 'cek', alasan: 'lebih dari satu nama tokoh cocok' };
  }
  const polos = /^\s*0*(\d{1,2})\s*$/.exec(nama);
  if (polos) return hasil(Number(polos[1]), 'nama hanya angka');
  const angka = [...new Set([...nama.matchAll(/(?<![a-z0-9])0*(\d{1,2})(?![a-z0-9])/g)].map((m) => Number(m[1])))];
  if (angka.length > 1) return { slot: null, keyakinan: 'cek', alasan: `beberapa angka di nama (${angka.join(', ')}), mungkin tanggal atau penghitung` };
  if (angka.length === 1) {
    const n = angka[0];
    return adaAdegan(n)
      ? { slot: `adegan-${dua(n)}`, keyakinan: 'tebakan', alasan: `angka ${n} di nama (tanpa kata adegan/scene)` }
      : { slot: null, keyakinan: 'cek', alasan: `angka ${n} di nama, tetapi konsep tidak punya adegan ${n}` };
  }
  return null;
}

/**
 * Foto rujukan tokoh nyata: nama berkas cocok dengan judul sumbernya (unduhan Commons memakai judul berkas),
 * atau memuat kata rujukan/foto/photo/reference bersama nama tokoh.
 */
function petunjukRujukan(nama, tk, slot) {
  const calon = slot.filter((s) => s.jenis === 'rujukan');
  if (!calon.length) return null;
  const t = terbaik(calon.map((s) => ({ slot: s, skor: dice(tk, himpunan(s.teks)) })));
  if (t) {
    return t.jelas
      ? { slot: t.slot.id, keyakinan: 'yakin', alasan: `nama berkas cocok dengan judul foto rujukan (${Math.round(t.skor * 100)}%)` }
      : { slot: t.slot.id, keyakinan: 'cek', alasan: 'nama berkas cocok dengan lebih dari satu foto rujukan' };
  }
  if (!/\b(rujukan|referensi|reference|ref|foto|photo|potret|portrait|commons|wikimedia)\b/.test(nama)) return null;
  const tokoh = calon
    .map((s) => ({ s, t: token(s.tokoh.replace(/\(.*?\)/g, '')).filter((w) => !/^\d+$/.test(w)) }))
    .filter((x) => x.t.length && x.t.some((w) => tk.has(w)));
  if (!tokoh.length) return null;
  const nama1 = new Set(tokoh.map((x) => x.s.tokoh));
  // Tokoh dengan beberapa foto: slot pertama yang dipilih, Rafi bisa memindahkannya.
  return nama1.size === 1
    ? { slot: tokoh[0].s.id, keyakinan: tokoh.length === 1 ? 'yakin' : 'cek', alasan: `kata foto atau rujukan dan nama tokoh ${[...nama1][0]} di nama` }
    : { slot: tokoh[0].s.id, keyakinan: 'cek', alasan: 'kata foto atau rujukan dengan lebih dari satu nama tokoh' };
}

function petunjukNarasi(b, slot) {
  const nama = salinan(b.nama).toLowerCase().replace(/_/g, ' ');
  const teks = b.petunjukTeks ? { s: himpunan(b.petunjukTeks), dari: 'teks manifest' } : { s: himpunan(nama), dari: 'teks di nama' };
  if (teks.s.size >= 3) {
    const t = terbaik(slot.filter((s) => s.jenis === 'babak' || s.jenis === 'narasiAdegan').map((s) => ({ slot: s, skor: dice(teks.s, himpunan(s.teks)) })));
    if (t) {
      return t.jelas
        ? { slot: t.slot.id, keyakinan: 'yakin', alasan: `${teks.dari} cocok dengan narasi (${Math.round(t.skor * 100)}%)` }
        : { slot: t.slot.id, keyakinan: 'cek', alasan: `${teks.dari} cocok dengan lebih dari satu narasi` };
    }
  }
  const kw = /(adegan|scene|babak)[\s-]*0*(\d{1,2})(?!\d)/.exec(nama);
  if (kw) {
    const id = kw[1] === 'babak' ? `babak-${Number(kw[2])}` : `narasi-${dua(kw[2])}`;
    return slot.some((s) => s.id === id)
      ? { slot: id, keyakinan: 'yakin', alasan: `${kw[1]} ${Number(kw[2])} di nama` }
      : { slot: null, keyakinan: 'cek', alasan: `${kw[1]} ${Number(kw[2])} di nama, tetapi tidak ada slot narasinya` };
  }
  const aw = /^(?:vo|narasi|audio|klip|clip)[\s-]*0*(\d{1,2})(?!\d)/.exec(nama);
  if (aw) {
    const id = `narasi-${dua(aw[1])}`;
    return slot.some((s) => s.id === id)
      ? { slot: id, keyakinan: 'tebakan', alasan: `awalan nomor ${Number(aw[1])} di nama (belum tentu nomor adegan)` }
      : { slot: null, keyakinan: 'cek', alasan: `awalan nomor ${Number(aw[1])} di nama, tetapi tidak ada slot narasi adegan itu` };
  }
  return null;
}

function petunjukDialog(b, slot) {
  const s = himpunan(b.petunjukTeks || salinan(b.nama));
  if (s.size < 2) return null;
  const t = terbaik(slot.filter((x) => x.jenis === 'dialog').map((x) => ({ slot: x, skor: dice(s, himpunan(x.teks)) })));
  if (!t) return null;
  return t.jelas ? { slot: t.slot.id, keyakinan: 'yakin', alasan: 'teks cocok dengan kalimat dialog' } : { slot: t.slot.id, keyakinan: 'cek', alasan: 'teks cocok dengan lebih dari satu dialog' };
}

function petunjukMusik(b, slot) {
  const s = himpunan(salinan(b.nama));
  const t = terbaik(
    slot
      .filter((x) => x.jenis === 'cue')
      .map((x) => ({ slot: x, skor: dice(s, himpunan(x.dasarNama.replace(/^cue-\d+-/, '').replace(/-/g, ' '))) })),
  );
  if (!t) return null;
  return t.jelas ? { slot: t.slot.id, keyakinan: 'yakin', alasan: `judul lagu cocok dengan cue (${Math.round(t.skor * 100)}%)` } : { slot: t.slot.id, keyakinan: 'cek', alasan: 'judul lagu cocok dengan lebih dari satu cue' };
}

function petunjukSfx(b, slot) {
  const s = himpunan(b.petunjukTeks || salinan(b.nama));
  const t = terbaik(slot.filter((x) => x.jenis === 'sfx').map((x) => ({ slot: x, skor: dice(s, himpunan(x.teks)) })));
  if (!t) return null;
  return t.jelas ? { slot: t.slot.id, keyakinan: 'yakin', alasan: `teks prompt cocok (${Math.round(t.skor * 100)}%)` } : { slot: t.slot.id, keyakinan: 'cek', alasan: 'teks prompt cocok dengan lebih dari satu SFX' };
}

const PETUNJUK = { ilustrasi: petunjukIlustrasi, narasi: petunjukNarasi, 'narasi/dialog': petunjukDialog, musik: petunjukMusik, sfx: petunjukSfx };
const SLOT_URUTAN = { ilustrasi: 'adegan', narasi: 'babak', 'narasi/dialog': 'dialog' };

/** Pasangkan berkas liar ke slot. Dua usulan boleh menunjuk slot yang sama (varian). */
export function cocokkan(berkas, slot, terisi = {}) {
  const hasil = berkas.map((b) => {
    const p = (PETUNJUK[b.folder] || (() => null))(b, slot);
    return p ? { folder: b.folder, nama: b.nama, ...p, sumber: 'aturan', _petunjuk: true } : { folder: b.folder, nama: b.nama, slot: null, keyakinan: 'cek', alasan: 'tidak ada petunjuk', sumber: 'aturan' };
  });
  const diklaim = new Set(hasil.filter((h) => h.slot).map((h) => h.slot));
  const kurang = (jenis) => slot.filter((s) => s.jenis === jenis && !terisi[s.id]?.length && !diklaim.has(s.id));

  // Urutan pembuatan ke slot yang masih kurang.
  for (const folder of Object.keys(SLOT_URUTAN)) {
    const idx = berkas.map((_, i) => i).filter((i) => berkas[i].folder === folder && !hasil[i]._petunjuk);
    idx.sort((a, b) => berkas[a].mtimeMs - berkas[b].mtimeMs);
    const sisa = kurang(SLOT_URUTAN[folder]);
    idx.forEach((i, n) => {
      const s = sisa[n];
      Object.assign(hasil[i], s ? { slot: s.id, keyakinan: 'tebakan', alasan: `urutan dibuat ke ${s.label}` } : { slot: null, keyakinan: 'cek', alasan: 'tidak ada slot yang masih kurang' });
    });
  }
  // Musik: durasi terdekat dengan target cue.
  const cue = slot.filter((s) => s.jenis === 'cue' && s.durasiPerkiraan);
  berkas.forEach((b, i) => {
    if (b.folder !== 'musik' || hasil[i]._petunjuk || !cue.length || !(b.durasi > 0)) return;
    const kandidat = cue.filter((s) => !terisi[s.id]?.length);
    const dekat = [...(kandidat.length ? kandidat : cue)].sort((x, y) => Math.abs(x.durasiPerkiraan - b.durasi) - Math.abs(y.durasiPerkiraan - b.durasi))[0];
    Object.assign(hasil[i], { slot: dekat.id, keyakinan: 'tebakan', alasan: `durasi ${Math.round(b.durasi)} dtk terdekat dengan target ${dekat.durasiPerkiraan} dtk` });
  });

  const slotDari = (id) => slot.find((s) => s.id === id);
  // Bentrok urutan: gambar lebih tua dari gambar yakin ke adegan sebelumnya.
  const yakinAdegan = berkas.flatMap((b, i) => (b.folder === 'ilustrasi' && hasil[i].keyakinan === 'yakin' && slotDari(hasil[i].slot)?.jenis === 'adegan' ? [{ id: hasil[i].slot, mtimeMs: b.mtimeMs }] : []));
  berkas.forEach((b, i) => {
    const h = hasil[i];
    if (b.folder !== 'ilustrasi' || h.keyakinan !== 'tebakan' || !/^urutan dibuat/.test(h.alasan)) return;
    const bentrok = yakinAdegan.find((y) => y.id < h.slot && y.mtimeMs > b.mtimeMs);
    if (bentrok) Object.assign(h, { keyakinan: 'cek', alasan: `urutan dibuat bertentangan: lebih tua dari gambar ${bentrok.id} yang sudah yakin` });
  });
  // Durasi narasi menyimpang lebih dari 40%.
  berkas.forEach((b, i) => {
    const h = hasil[i];
    const s = h.slot && slotDari(h.slot);
    if (b.folder !== 'narasi' || h.keyakinan !== 'tebakan' || !s?.durasiPerkiraan || !(b.durasi > 0)) return;
    const r = b.durasi / s.durasiPerkiraan;
    if (r < 0.6 || r > 1.4) Object.assign(h, { keyakinan: 'cek', alasan: `durasi menyimpang: ${Math.round(b.durasi)} dtk, perkiraan ${s.durasiPerkiraan} dtk (${h.alasan})` });
  });
  // Slot sudah terisi berkas baku.
  hasil.forEach((h) => {
    if (h.slot && terisi[h.slot]?.length && h.keyakinan !== 'cek') Object.assign(h, { keyakinan: 'cek', alasan: `slot sudah terisi (${terisi[h.slot].join(', ')}); penggantian harus disetujui` });
  });
  // Beberapa berkas baru menuju slot kosong yang sama: tidak ada yang otomatis menang; pilihan ada di tangan Rafi.
  const perSlot = new Map();
  hasil.forEach((h) => { if (h.slot) perSlot.set(h.slot, (perSlot.get(h.slot) || 0) + 1); });
  hasil.forEach((h) => {
    if (h.slot && perSlot.get(h.slot) > 1 && !terisi[h.slot]?.length && h.keyakinan !== 'cek') Object.assign(h, { keyakinan: 'cek', alasan: 'beberapa berkas cocok; pilih satu' });
  });
  return hasil.map(({ _petunjuk, ...u }) => u);
}
