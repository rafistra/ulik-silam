// Pengganti `claude -p` untuk uji: baca prompt dari stdin, cetak satu objek JSON seperti --output-format json.
// Pemakaian: node claude-palsu.mjs [slot] [tidurMs]. Berkas bernama "lambat" membuat skrip tidur sebelum menjawab.
import fs from 'node:fs';

const slot = process.argv[2] || 'adegan-01';
const tidur = Number(process.argv[3] || 5000);
const prompt = fs.readFileSync(0, 'utf8');
const berkas = [...prompt.matchAll(/^- (.+)$/gm)].map((m) => m[1].trim()).filter((p) => /\.(png|jpe?g|webp)$/i.test(p));
const selesai = () => {
  const larik = berkas.map((b) => ({ berkas: b, slot, keyakinan: 'yakin', alasan: 'cocok (palsu)', catatan: 'catatan palsu' }));
  process.stdout.write(JSON.stringify({ type: 'result', result: `Ini hasilnya:\n\`\`\`json\n${JSON.stringify(larik)}\n\`\`\`` }));
};
if (berkas.some((b) => /lambat/i.test(b))) setTimeout(selesai, tidur);
else selesai();
