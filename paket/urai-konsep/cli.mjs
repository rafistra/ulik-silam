#!/usr/bin/env node
// Pemakaian: node paket/urai-konsep/cli.mjs <KONSEP.md> [konsep.json]
//            node paket/urai-konsep/cli.mjs --semua      (semua proyek/<slug>/KONSEP.md, menulis konsep.json di sebelahnya)
//            node paket/urai-konsep/cli.mjs <KONSEP.md> --flow   (cetak prompt batch Google Flow, maks. 12 adegan per batch)
// Akun Ulik Malam dikenali dari judul "# Konsep Ulik Malam:" atau baris Akun; contoh uji: paket/urai-konsep/contoh/malam-kos-putri-2-ketukan.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uraiKonsep, ringkas } from './index.mjs';
import { promptFlow } from './flow.mjs';
import { baca, kecepatanSuara, perkiraanDurasi, ringkasPerkiraan, suaraDariYaml } from './kecepatan.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = process.argv.slice(2);

function satu(masuk, keluar, diam = false) {
  const hasil = uraiKonsep(fs.readFileSync(masuk, 'utf8'), { sumber: path.basename(masuk) });
  if (keluar) fs.writeFileSync(keluar, JSON.stringify(hasil, null, 2) + '\n');
  if (!diam) {
    if (keluar) console.log(`Ditulis: ${keluar}`);
    ringkas(hasil).forEach((b) => console.log(b));
    // Perkiraan memakai kecepatan suara proyek (data/kecepatan-suara.json); angka kpm di atas hanya patokan lama.
    const yaml = path.join(path.dirname(path.resolve(masuk)), 'proyek.yaml');
    if (fs.existsSync(yaml)) {
      const s = suaraDariYaml(fs.readFileSync(yaml, 'utf8'));
      const baris = ringkasPerkiraan(perkiraanDurasi(hasil, kecepatanSuara(baca(AKAR), s.voiceId, s.model)), hasil.durasiMaksDetik);
      if (baris) console.log(baris);
    }
  }
  return hasil;
}

if (arg.includes('--flow')) {
  const md = arg.find((a) => !a.startsWith('--')) || 'KONSEP.md';
  const { batch } = promptFlow(uraiKonsep(fs.readFileSync(md, 'utf8'), { sumber: path.basename(md) }));
  process.stdout.write(batch.map((b) => (batch.length > 1 ? `===== Batch ${b.ke} dari ${batch.length}: adegan ${b.dari}–${b.sampai} =====\n\n` : '') + b.teks).join('\n'));
} else if (arg[0] === '--semua') {
  let gagal = 0;
  for (const slug of fs.readdirSync(path.join(AKAR, 'proyek')).sort()) {
    const md = path.join(AKAR, 'proyek', slug, 'KONSEP.md');
    if (!fs.existsSync(md)) continue;
    try {
      const h = satu(md, arg.includes('--tulis') ? path.join(AKAR, 'proyek', slug, 'konsep.json') : null, true);
      const m = h.validasi.masalah.length;
      if (m) gagal++;
      console.log(`${m ? 'MASALAH' : 'ok     '} ${slug}: ${h.adegan.length} adegan, ${h.validasi.masalah.length} masalah, ${h.validasi.peringatan.length} peringatan`);
    } catch (e) {
      gagal++;
      console.log(`GALAT   ${slug}: ${e.message}`);
    }
  }
  process.exit(gagal ? 1 : 0);
} else {
  const h = satu(arg[0] || 'KONSEP.md', arg[1] || null);
  process.exit(h.validasi.masalah.length ? 1 : 0);
}
