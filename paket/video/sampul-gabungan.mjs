// Data sampul video gabungan: dipakai render (gabung.mjs --sampul) dan pratinjau katalog, jadi keduanya selalu sama.
import fs from 'node:fs';
import path from 'node:path';
import { uraiKonsep } from '../urai-konsep/index.mjs';
import { AKAR, bacaYaml, dataKonsep, jepitPosisi, siapkan } from './siapkan.mjs';
import { kanal, AKUN_BAWAAN } from './merek.mjs';
import { lapisanSampul, teksPenanda, uraiGabungan } from './gabungan.mjs';

const galat = (pesan) => Object.assign(new Error(pesan), { status: 400 });

/** Pasang pilihan gambar sampul (nomor adegan atau "khusus" = ilustrasi/sampul.*) ke data render. */
export function pasangAdeganSampul(data, adegan) {
  if (adegan === 'khusus') {
    if (!data.aset.sampul.gambar) throw galat('Bagian ini tidak punya ilustrasi/sampul.* untuk sampul khusus.');
    return;
  }
  data.setelan.SAMPUL_ADEGAN = adegan;
  data.aset.sampul = {};
}

/** Tiga tulisan sampul: nilai tersimpan mengalahkan bawaan. Penanda dan latar boleh dikosongkan (tidak tampil); judul tidak. */
export function teksSampul(simpan, bawaan) {
  const ambil = (k) => (typeof simpan?.[k] === 'string' ? simpan[k].trim() : bawaan[k]);
  return { penanda: ambil('penanda'), latar: ambil('latar'), judul: ambil('judul') || bawaan.judul };
}

/**
 * Data komposisi Sampul untuk proyek gabungan. `bagian` = slug bagian sumber gambar (bawaan: `sampul.bagian` di proyek.yaml,
 * selain itu bagian 1). Adegan dan posisi tersimpan hanya berlaku untuk bagian yang tersimpan; bagian lain memakai
 * adegan dan posisi sampulnya sendiri. Adegan belum dipasang ke `data`: pakai pasangAdeganSampul().
 */
export function siapkanSampulGabungan(slug, { bagian = null, basisFont = null } = {}) {
  const folder = path.join(AKAR, 'proyek', slug);
  const meta = bacaYaml(path.join(folder, 'proyek.yaml'));
  const daftar = Array.isArray(meta.bagian) ? meta.bagian : [];
  if (meta.format !== 'Gabungan' || !daftar.length) throw galat(`${slug} bukan proyek gabungan atau belum punya bagian.`);
  const simpan = meta.sampul || {};
  const tersimpan = simpan.bagian ?? daftar[0];
  const asal = bagian ?? tersimpan;
  if (!daftar.includes(asal)) throw galat(`Bagian sampul (${asal}) harus salah satu bagian gabungan: ${daftar.join(', ')}.`);
  const fileMd = path.join(folder, 'GABUNGAN.md');
  const urai = uraiGabungan(fs.existsSync(fileMd) ? fs.readFileSync(fileMd, 'utf8') : '');
  const kn = kanal(meta.akun || AKUN_BAWAAN);
  const { data, lokasi } = siapkan(asal, { basisFont });
  const lapisan = lapisanSampul(
    daftar.map((b) => {
      const md = fs.readFileSync(path.join(AKAR, 'proyek', b, 'KONSEP.md'), 'utf8');
      return dataKonsep(uraiKonsep(md), md).proyek.lapisan;
    }),
  );
  // Teks pilihan di katalog hanya untuk sampul; kartu judul di video tetap memakai GABUNGAN.md.
  const episode = kn.kontrak?.varian === 'episode';
  const teksBawaan = { penanda: teksPenanda(kn.video?.satuanGabungan, 'sampul', 0, daftar.length), latar: urai.latarSampul, judul: urai.judulSampul };
  const teks = teksSampul(simpan, teksBawaan);
  Object.assign(data.proyek, { judulSampul: teks.judul, latar: teks.latar, kataKunci: urai.kataKunciSampul, lapisan });
  // Varian kontrak episode menampilkan label seri dari proyek.seri; varian lain dari bagianSeri.
  if (episode) data.proyek.seri = { nama: teks.penanda, episode: null, total: daftar.length };
  else data.proyek.bagianSeri = teks.penanda;
  const milikSimpanan = asal === tersimpan;
  return {
    data,
    lokasi,
    asal,
    tersimpan,
    teks,
    teksBawaan,
    adaLatar: !episode, // sampul varian episode hanya punya label seri dan judul
    adegan: (milikSimpanan ? simpan.adegan : null) ?? data.sampul.adegan,
    posisi: milikSimpanan && simpan.tiktok ? jepitPosisi(simpan.tiktok) : data.sampul.posisi.tiktok,
  };
}
