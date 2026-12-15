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
  // Judul pilihan di katalog hanya untuk sampul; kartu judul di video tetap memakai GABUNGAN.md.
  const judul = typeof simpan.judul === 'string' && simpan.judul.trim() ? simpan.judul.trim() : urai.judulSampul;
  Object.assign(data.proyek, { judulSampul: judul, latar: urai.latarSampul, kataKunci: urai.kataKunciSampul, lapisan });
  // Varian kontrak episode menampilkan label seri dari proyek.seri; varian lain dari bagianSeri.
  const penanda = teksPenanda(kn.video?.satuanGabungan, 'sampul', 0, daftar.length);
  if (kn.kontrak?.varian === 'episode') data.proyek.seri = { nama: penanda, episode: null, total: daftar.length };
  else data.proyek.bagianSeri = penanda;
  const milikSimpanan = asal === tersimpan;
  return {
    data,
    lokasi,
    asal,
    tersimpan,
    judul,
    judulBawaan: urai.judulSampul,
    adegan: (milikSimpanan ? simpan.adegan : null) ?? data.sampul.adegan,
    posisi: milikSimpanan && simpan.tiktok ? jepitPosisi(simpan.tiktok) : data.sampul.posisi.tiktok,
  };
}
