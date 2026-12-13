// Rincian masalah kontrak KONSEP.md (FR-DTL-011): setiap pesan validasi dipetakan ke
// { kode, pesan, baris, bagian, saran } supaya katalog bisa menunjuk lokasi dan cara memperbaikinya.
// Pesan asli dari index.mjs tidak diubah; berkas ini hanya menafsirkannya.

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Aturan: pola pesan → kode, saran tetap, dan cara mencari baris di KONSEP.md. */
const ATURAN = [
  { kode: 'judul-dokumen', pola: /^Judul (dokumen|")/, saran: 'Baris pertama dokumen harus judul tingkat satu sesuai skill kanal, misalnya "# Konsep Video POV: <topik>".', cari: () => 0 },
  { kode: 'akun-tidak-sah', pola: /^Akun "|baris Akun/, saran: 'Isi baris Akun di Ringkasan konsep dengan nama kanal yang terdaftar.', cari: (b) => cariBaris(b, /^\|\s*Akun\s*\|/) },
  { kode: 'bagian-wajib', pola: /^Bagian wajib "## (.+)" tidak ada/, saran: (m) => `Tambahkan bagian "## ${m[1]}" dengan isi sesuai templat skill, di urutan yang benar.`, bagian: (m) => m[1] },
  { kode: 'urutan-bagian', pola: /^Urutan bagian salah: "(.+)" sebelum/, saran: 'Pindahkan bagian ke urutan templat skill: Ringkasan konsep, Gaya visual, Struktur alur, Naskah adegan, Prompt ilustrasi, Panduan narasi dan audio, kartu penutup, Judul dan caption.', cari: (b, m) => cariBaris(b, new RegExp(`^## ${esc(m[1])}`)) },
  { kode: 'ringkasan-tabel', pola: /^Tabel \| Keputusan \| Isi \| tidak ada/, saran: 'Ringkasan konsep harus berupa tabel dengan kepala kolom persis: | Keputusan | Isi |.', cari: (b) => cariBaris(b, /^## Ringkasan konsep/) },
  { kode: 'ringkasan-baris', pola: /^Baris ringkasan "(.+)" kosong atau tidak ada/, saran: (m) => `Isi baris "| ${m[1]} | … |" di tabel Ringkasan konsep.`, cari: (b, m) => cariBaris(b, new RegExp(`^\\|\\s*${esc(m[1])}\\s*\\|`)) ?? cariBaris(b, /^## Ringkasan konsep/) },
  { kode: 'slug', pola: /^Slug "/, saran: 'Slug hanya huruf kecil, angka, dan tanda hubung, misalnya pov-satu-malam.', cari: (b) => cariBaris(b, /^\|\s*Slug\s*\|/) },
  { kode: 'lapisan', pola: /^Lapisan /, saran: 'Isi baris Lapisan dengan satu atau dua nilai sah kanal (lapisan utama di depan), tanpa duplikat.', cari: (b) => cariBaris(b, /^\|\s*Lapisan\s*\|/) },
  { kode: 'jenis-cerita', pola: /^Jenis cerita "/, saran: 'Isi baris Jenis cerita dengan salah satu nilai taksonomi kanal.', cari: (b) => cariBaris(b, /^\|\s*Jenis cerita\s*\|/) },
  { kode: 'episode', pola: /^Episode |menyebut Episode/, saran: 'Baris Episode berformat "<n> dari <N>" dan nomornya sama dengan judul dokumen.', cari: (b) => cariBaris(b, /^\|\s*Episode\s*\|/) },
  { kode: 'kata-kunci', pola: /^Kata kunci "/, saran: 'Kata kunci harus tertulis persis di baris Judul.', cari: (b) => cariBaris(b, /^\|\s*Kata kunci\s*\|/) },
  { kode: 'durasi', pola: /^Durasi maksimum/, saran: 'Tulis baris Durasi dengan format "m:ss maksimum", misalnya "2:50 maksimum".', cari: (b) => cariBaris(b, /^\|\s*Durasi\s*\|/) },
  { kode: 'palet', pola: /^Tabel \| Babak \| Suasana \| Palet \| Cahaya/, saran: 'Gaya visual harus memuat tabel dengan kepala kolom persis: | Babak | Suasana | Palet | Cahaya |.', cari: (b) => cariBaris(b, /^## Gaya visual/) },
  { kode: 'penutup-prompt', pola: /^Baris \*\*Penutup prompt:\*\*/, saran: 'Tambahkan baris **Penutup prompt:** diikuti satu blok kode di bagian Gaya visual.', cari: (b) => cariBaris(b, /^## Gaya visual/) },
  { kode: 'kolom-naskah', pola: /^Babak (\d+): kolom naskah tidak persis/, saran: 'Judul kolom tabel babak harus persis: Adegan, Waktu, Visual, Narasi, Teks layar, Suara.', cari: (b, m) => cariBaris(b, new RegExp(`^### Babak ${m[1]}\\b`)) },
  { kode: 'adegan-tag', pola: /^Adegan (\d+): tag/, saran: 'Tag suara hanya di kolom Narasi dengan huruf kecil dalam kurung siku, misalnya [whispers]; tidak di Teks layar.', cari: barisAdegan },
  { kode: 'adegan-dialog', pola: /^Adegan (\d+): dialog/, saran: 'Dialog tokoh ditulis di awal atau akhir kolom Narasi sebagai Nama: "kalimat", tidak di tengah kalimat narator.', cari: barisAdegan },
  { kode: 'adegan-visual', pola: /^Adegan (\d+): kolom visual tidak diawali/, saran: 'Kolom Visual diawali "A." (orang pertama) atau "B." (sorotan).', cari: barisAdegan },
  { kode: 'adegan-waktu', pola: /^Adegan (\d+): format Waktu/, saran: 'Kolom Waktu berformat m:ss–m:ss, misalnya 0:09–0:21.', cari: barisAdegan },
  { kode: 'adegan-penanda', pola: /^Adegan (\d+): (penanda|adegan \*\*Bunyi kunci|Narasi "-")/, saran: 'Penanda adegan mengikuti skill kanal: **Penampakan** dengan tingkat tanda, sekilas, atau jelas; adegan **Bunyi kunci** ber-Narasi "-" dan punya Teks layar.', cari: barisAdegan },
  { kode: 'nomor-adegan', pola: /^Nomor adegan tidak berurutan/, saran: 'Nomor adegan di tabel naskah berurutan 1, 2, 3, … tanpa loncatan.', cari: (b) => cariBaris(b, /^## Naskah adegan/) },
  { kode: 'lembar-karakter', pola: /^(Lembar karakter (.+) tanpa blok kode|Nama tokoh di lembar karakter)/, saran: 'Setiap lembar karakter punya nama tokoh unik dan tepat satu blok kode prompt.', cari: (b, m) => (m[2] ? cariBaris(b, new RegExp(esc(m[2]))) : cariBaris(b, /^### Lembar karakter/)) },
  { kode: 'prompt-sampul', pola: /^Prompt sampul/, saran: 'Tambahkan baris **Sampul adegan dasar:** diikuti satu blok kode prompt sampul.', cari: (b) => cariBaris(b, /^\*\*Sampul\s*(?:\u00B7\s*)?adegan dasar:\*\*/i) ?? cariBaris(b, /^## Prompt ilustrasi/) },
  { kode: 'prompt-adegan', pola: /^(Prompt adegan|Gerak klip adegan) (\d+)/, saran: 'Setiap adegan punya tepat satu baris **Narasi adegan N (…):** diikuti satu blok kode prompt; gerak klip hanya untuk adegan yang punya prompt.', cari: (b, m) => cariBaris(b, new RegExp(`^\\*\\*(?:Narasi adegan ${m[2]} \\(|Adegan ${m[2]} \u00B7)`)) },
  { kode: 'jumlah-adegan', pola: /^Jumlah baris naskah/, saran: 'Jumlah baris tabel naskah, jumlah prompt adegan, dan nomor adegan terbesar harus sama.', cari: (b) => cariBaris(b, /^## Prompt ilustrasi/) },
  { kode: 'penutup-prompt-akhir', pola: /^Prompt (.+) tidak diakhiri baris penutup/, saran: 'Akhiri setiap blok prompt dengan baris penutup dari **Penutup prompt:** di Gaya visual.' },
  { kode: 'peta', pola: /^(## )?Peta (adegan|animasi)/, saran: 'Blok peta mengikuti kontrak Peta animasi skill: Bingkai, Batas, tabel titik (minimal dua titik di dalam bingkai), pemicu yang tertulis di narasi, dan ikon yang ada di pustaka.', cari: (b) => cariBaris(b, /^## Peta animasi/) },
  { kode: 'suara-narator', pola: /^### Suara narator/, saran: 'Tambahkan ### Suara narator di Panduan narasi dan audio berisi model, voice, dan stability.', cari: (b) => cariBaris(b, /^## Panduan narasi/) },
  { kode: 'dialog-tokoh', pola: /^(### Dialog tokoh|Dialog tokoh:|Naskah memuat dialog|Adegan \d+: dialog .+ tidak cocok)/, saran: 'Setiap dialog di naskah punya baris di tabel ### Dialog tokoh (| Adegan | Tokoh | Kalimat | Arahan suara |) dan baris **Voice <tokoh>:**.', cari: (b) => cariBaris(b, /^### Dialog tokoh/) ?? cariBaris(b, /^## Panduan narasi/) },
  { kode: 'musik', pola: /^(Tabel \| Cue|Baris cue|Cue \d+ tanpa|### Musik)/, saran: 'Musik (Suno) memuat tabel | Cue | Babak | Durasi target | Suasana | dan satu blok Style of Music per cue.', cari: (b) => cariBaris(b, /^### Musik/) ?? cariBaris(b, /^## Panduan narasi/) },
  { kode: 'sfx', pola: /^(Tabel efek suara|SFX \d+|### Efek suara)/, saran: 'Efek suara memakai tabel dengan kolom persis sesuai skill; kolom Adegan berisi satu nomor.', cari: (b) => cariBaris(b, /^### Efek suara/) ?? cariBaris(b, /^## Panduan narasi/) },
  { kode: 'adegan-hening', pola: /^Baris \*\*Adegan hening:\*\*/, saran: 'Tambahkan baris **Adegan hening:** berisi nomor adegan tanpa musik, atau "-".', cari: (b) => cariBaris(b, /^### Efek suara/) },
  { kode: 'kartu-penutup', pola: /^(Kartu penutup|Teks kartu penutup|Tag suara di kartu penutup|Ulik Malam memakai ## Kartu penutup)/, saran: 'Kartu penutup berisi **Jenis:** (sesuai urutan bagian seri), **Teks:** paling banyak ±15 kata tanpa tag suara, dan **Sumber:** untuk kartu yang memuat fakta.', cari: (b) => cariBaris(b, /^## Kartu penutup/) },
  { kode: 'kartu-ulikan', pola: /^(Kartu Ulikan|Teks kartu Ulikan|Tag suara di kartu Ulikan)/, saran: 'Kartu Ulikan berisi baris Teks (paling banyak ±15 kata, tanpa tag suara) dan Sumber bila memuat fakta.', cari: (b) => cariBaris(b, /^## Kartu Ulikan/) },
  { kode: 'caption', pola: /^Platform (.+?): /, saran: 'Setiap platform di Judul, caption, dan hashtag punya tepat satu blok kode caption, tanpa tag suara.', cari: (b, m) => cariBaris(b, new RegExp(`^### ${esc(m[1])}`)) ?? cariBaris(b, /^## Judul, caption/) },
];

function cariBaris(baris, re) {
  const i = baris.findIndex((b) => re.test(b));
  return i >= 0 ? i : null;
}

function barisAdegan(baris, m) {
  const mulai = cariBaris(baris, /^## Naskah adegan/) ?? 0;
  for (let i = mulai; i < baris.length; i++) {
    if (i > mulai && /^## /.test(baris[i])) break;
    if (new RegExp(`^\\|\\s*${m[1]}\\s*\\|`).test(baris[i])) return i;
  }
  return null;
}

/** Judul bagian ## terdekat di atas baris (indeks 0). */
function bagianDari(baris, i) {
  for (let j = i; j >= 0; j--) {
    const m = /^## (.+)$/.exec(baris[j]);
    if (m) return m[1].trim();
  }
  return null;
}

/** Rinci satu pesan masalah atau peringatan. `teks` = isi KONSEP.md. */
export function rinciPesan(pesan, teks = '') {
  const baris = teks.split(/\r?\n/);
  for (const a of ATURAN) {
    const m = a.pola.exec(pesan);
    if (!m) continue;
    const i = a.cari ? a.cari(baris, m) : null;
    return {
      kode: a.kode,
      pesan,
      baris: i == null ? null : i + 1,
      bagian: (a.bagian && a.bagian(m)) || (i == null ? null : bagianDari(baris, i)),
      saran: typeof a.saran === 'function' ? a.saran(m) : a.saran,
    };
  }
  return { kode: 'lain', pesan, baris: null, bagian: null, saran: 'Bandingkan bagian ini dengan templat KONSEP.md di skill kanal, lalu urai ulang.' };
}

/** Rinci semua masalah dan peringatan hasil uraiKonsep. */
export function rinciValidasi(validasi, teks) {
  return {
    masalah: (validasi?.masalah || []).map((p) => rinciPesan(p, teks)),
    peringatan: (validasi?.peringatan || []).map((p) => rinciPesan(p, teks)),
  };
}
