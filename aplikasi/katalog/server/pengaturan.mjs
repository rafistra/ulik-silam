// Pengaturan lokal katalog (pengaturan.local.json di folder aplikasi, tidak masuk git).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BERKAS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'pengaturan.local.json');
const BAWAAN = { mode: 'gelap', kanalBawaan: null, kanalTerakhir: null, bukanSeri: [], ideModel: null, ideEffort: null };
const SAH = {
  mode: (v) => ['gelap', 'terang', 'sistem'].includes(v),
  kanalBawaan: (v) => v === null || (typeof v === 'string' && /^[a-z0-9-]+$/.test(v)),
  kanalTerakhir: (v) => v === null || v === 'semua' || (typeof v === 'string' && /^[a-z0-9-]+$/.test(v)),
  bukanSeri: (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  // Model dan effort bawaan brainstorming (server/ide.mjs); null = bawaan Claude Code.
  ideModel: (v) => v === null || ['opus', 'sonnet', 'fable', 'haiku'].includes(v),
  ideEffort: (v) => v === null || ['low', 'medium', 'high', 'xhigh', 'max'].includes(v),
};

export function bacaPengaturan(berkas = BERKAS) {
  try {
    return { ...BAWAAN, ...JSON.parse(fs.readFileSync(berkas, 'utf8')) };
  } catch {
    return { ...BAWAAN };
  }
}

/** Ubah sebagian pengaturan; kunci tidak dikenal atau nilai tidak sah = galat. */
export function ubahPengaturan(isi, berkas = BERKAS) {
  const kunci = Object.keys(isi || {});
  if (!kunci.length) throw new Error('Tidak ada pengaturan yang diubah.');
  for (const k of kunci) if (!SAH[k] || !SAH[k](isi[k])) throw new Error(`Pengaturan ${k} tidak sah.`);
  const baru = { ...bacaPengaturan(berkas), ...isi };
  const sementara = `${berkas}.${process.pid}.tmp`;
  fs.writeFileSync(sementara, JSON.stringify(baru, null, 2) + '\n');
  fs.renameSync(sementara, berkas);
  return baru;
}
