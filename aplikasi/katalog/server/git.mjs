// Status git baca-saja (BR-005): server tidak menjalankan perintah git lain selain `git status`.
import { spawnSync } from 'node:child_process';

/** Daftar berkas berubah: { ada: false } bila git tidak ada atau folder bukan repo git. */
export function statusGit(akar, jalankan = spawnSync) {
  const r = jalankan('git', ['status', '--porcelain=v1', '-z'], { cwd: akar, encoding: 'utf8' });
  if (r.error || r.status !== 0) return { ada: false, berkas: [] };
  const bagian = (r.stdout || '').split('\0');
  const berkas = [];
  for (let i = 0; i < bagian.length; i++) {
    const b = bagian[i];
    if (!b) continue;
    const status = b.slice(0, 2).trim() || b.slice(0, 2);
    berkas.push({ status, path: b.slice(3) });
    // Rename/copy: path asal menyusul sebagai entri berikutnya.
    if (/^[RC]/.test(b)) i++;
  }
  return { ada: true, berkas };
}
