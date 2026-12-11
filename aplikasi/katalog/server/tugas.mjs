// Registri tugas panjang (render, alat, Claude) yang bisa dipantau dari header di halaman mana pun.
// Disimpan di memori sejak server berjalan; tidak ditulis ke berkas.
const BATAS_LOG = 400;

export function buatRegistriTugas({ siarkan, batas = 100 }) {
  const daftar = new Map(); // id -> { t, batal }
  let no = 0;
  const kirim = (t) => siarkan('tugas', ringkas(t));
  const ringkas = ({ log, ...t }) => ({ ...t, logAkhir: log.slice(-3) });

  /** Daftarkan tugas baru; kembalikan pengendali untuk memperbarui dan mengakhirinya. */
  function daftarkan({ jenis, nama, slug = null, kunci = null, tautan = null, batal = null }) {
    const t = { id: `t${++no}`, jenis, nama, slug, kunci, tautan, status: 'berjalan', pesan: '', selesai: 0, total: 0, mulai: Date.now(), akhir: null, log: [] };
    daftar.set(t.id, { t, batal });
    // Buang tugas lama yang sudah berakhir bila daftar terlalu panjang.
    if (daftar.size > batas) for (const [id, x] of daftar) if (x.t.status !== 'berjalan') { daftar.delete(id); if (daftar.size <= batas) break; }
    kirim(t);
    return {
      t,
      perbarui(isi = {}) {
        if (t.status !== 'berjalan') return;
        const { log, ...sisa } = isi;
        Object.assign(t, sisa);
        if (log) t.log.push(...[].concat(log).map((l) => String(l).slice(0, 1000)));
        if (t.log.length > BATAS_LOG) t.log.splice(0, t.log.length - BATAS_LOG);
        kirim(t);
      },
      akhiri(status, pesan) {
        if (t.status !== 'berjalan') return;
        t.status = status;
        if (pesan != null) t.pesan = pesan;
        t.akhir = Date.now();
        kirim(t);
      },
    };
  }

  return {
    daftarkan,
    semua: () => [...daftar.values()].map((x) => ringkas(x.t)).reverse(),
    satu: (id) => daftar.get(id)?.t || null,
    /** Cari tugas berjalan dengan kunci yang sama (misalnya render:<slug>). */
    berjalan: (kunci) => [...daftar.values()].map((x) => x.t).find((t) => t.kunci === kunci && t.status === 'berjalan') || null,
    batalkan(id) {
      const x = daftar.get(id);
      if (!x || x.t.status !== 'berjalan') return false;
      if (!x.batal) throw new Error('Tugas ini tidak bisa dibatalkan.');
      x.batal();
      return true;
    },
  };
}
