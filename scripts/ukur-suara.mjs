// Ukur kecepatan bicara suara jjcore dari rekaman narasi yang sudah ada di satu proyek atau lebih,
// lalu catat ke data/kecepatan-suara.json (katalog juga mencatatnya otomatis setiap narasi jjcore selesai).
// Pakai: node scripts/ukur-suara.mjs <slug> [<slug> ...]
// Suara dan model diambil dari proyek.yaml (jjcore_voice_id, jjcore_model); hanya adegan dengan
// narasi/kata/adegan-NN.words.json (buatan jjcore) yang dihitung.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catat, suaraDariYaml } from '../paket/urai-konsep/kecepatan.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = fs.existsSync(path.join(AKAR, '.env')) ? fs.readFileSync(path.join(AKAR, '.env'), 'utf8') : '';
const asetDir = path.resolve(AKAR, (env.match(/^ASET_DIR=(.+)$/m)?.[1] || 'aset').trim());

const slugs = process.argv.slice(2);
if (!slugs.length) {
  console.error('Pakai: node scripts/ukur-suara.mjs <slug> [<slug> ...]');
  process.exit(1);
}
for (const slug of slugs) {
  const yaml = path.join(AKAR, 'proyek', slug, 'proyek.yaml');
  if (!fs.existsSync(yaml)) {
    console.error(`${slug}: proyek.yaml tidak ada`);
    continue;
  }
  const s = suaraDariYaml(fs.readFileSync(yaml, 'utf8'));
  if (!s.voiceId) {
    console.error(`${slug}: jjcore_voice_id belum diisi`);
    continue;
  }
  const dir = path.join(asetDir, 'proyek', slug, 'narasi', 'kata');
  const sampel = fs.existsSync(dir)
    ? fs.readdirSync(dir)
        .map((f) => f.match(/^adegan-(\d+)\.words\.json$/))
        .filter(Boolean)
        .map((m) => {
          const w = JSON.parse(fs.readFileSync(path.join(dir, m[0]), 'utf8'));
          return { adegan: +m[1], teks: w.text || '', detik: (w.duration_ms || 0) / 1000 };
        })
    : [];
  const r = catat(AKAR, { ...s, slug, sampel });
  console.log(`${slug}: ${sampel.length} adegan, ${s.voiceNama || s.voiceId} (${s.model || 'eleven_v4_turbo'})`, r ? `→ ${r.detikPerSuku} dtk/suku, ±${r.kpm} kata per menit, ${r.sampel} sampel` : '');
}
