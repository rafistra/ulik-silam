import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useData, kirim, toast, dengarRapikanClaude } from '../komponen.jsx';
import { Pisah } from '../ui.jsx';

// Rapikan aset: berkas liar di folder aset dipasangkan ke slot dari KONSEP.md; keputusan dikirim ke server,
// yang memindai ulang dan merencanakan sendiri (klien hanya mengirim pilihan, tidak pernah langkah).

const GAMBAR = /\.(png|jpe?g|webp)$/i;
const KLIP = /\.(mp4|webm|mov|m4v)$/i;
const kunciBerkas = (b) => `${b.folder}/${b.nama}`;
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const ekstensi = (n) => (/\.[A-Za-z0-9]+$/.exec(n) || [''])[0].toLowerCase();
const durasiMdd = (d) => (d == null ? '-' : `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`);
const BIARKAN = '__biarkan';
const ASLI = '__asli';
const SEKARANG = '__sekarang';
const LENCANA = {
  yakin: ['rp-yakin', '✓ YAKIN'],
  tebakan: ['rp-tebakan', '~ TEBAKAN'],
  cek: ['rp-cek', '? CEK'],
};

function Gambar({ src, alt, onKlik }) {
  const isi = KLIP.test(src) ? <video src={src} muted loop playsInline preload="metadata" aria-label={alt} /> : <img src={src} alt={alt} loading="lazy" />;
  return onKlik ? (
    <button type="button" className="rp-gbr" onClick={onKlik} aria-label={`Bandingkan ${alt}`} title="Klik untuk membandingkan">
      {isi}
    </button>
  ) : (
    <div className="rp-gbr">{isi}</div>
  );
}

export default function RapikanAset({ slug, muatUlang, data }) {
  const { data: r, galat, muatUlang: muatR } = useData(`/api/proyek/${slug}/rapikan`);
  const [ubah, setUbah] = useState({}); // pilihan pengguna di atas bawaan: { [kunci]: { nilai, centang, aksiLain } }
  const [pilih, setPilih] = useState({}); // radio per slot: kunci berkas atau SEKARANG
  const [centangGrup, setCentangGrup] = useState({});
  const [claudeUsulan, setClaudeUsulan] = useState({}); // kunci -> usulan Claude (menggantikan usulan aturan)
  const [claude, setClaude] = useState(null); // {status,kelompok,totalKelompok,pesan}
  const [sibuk, setSibuk] = useState(false);
  const [turunan, setTurunan] = useState(null);
  const [alatJalan, setAlatJalan] = useState(null);
  const [memutar, setMemutar] = useState(null);
  const [banding, setBanding] = useState(null);
  const audioRef = useRef(null);
  const claudeRef = useRef({});
  claudeRef.current = claudeUsulan;

  // Slug berganti: buang semua pilihan.
  useEffect(() => {
    setUbah({});
    setPilih({});
    setCentangGrup({});
    setClaudeUsulan({});
    setClaude(null);
    setTurunan(null);
    setMemutar(null);
  }, [slug]);

  useEffect(
    () =>
      dengarRapikanClaude((d) => {
        if (d.slug !== slug) return;
        setClaude({ status: d.status, kelompok: d.kelompok, totalKelompok: d.totalKelompok, pesan: d.pesan });
        const baru = {};
        for (const u of d.usulan || []) baru[kunciBerkas(u)] = u;
        const lama = claudeRef.current;
        const segar = Object.keys(baru).filter((k) => JSON.stringify(lama[k]) !== JSON.stringify(baru[k]));
        if (segar.length) {
          // Usulan Claude yang baru menggantikan pilihan lama untuk berkas itu.
          setUbah((u) => Object.fromEntries(Object.entries(u).filter(([k]) => !segar.includes(k))));
          setClaudeUsulan((c) => ({ ...c, ...baru }));
        }
        if (d.status !== 'jalan') muatR();
      }),
    [slug, muatR],
  );

  const slotPeta = useMemo(() => new Map((r?.slot || []).map((s) => [s.id, s])), [r]);
  const dasarUrl = useMemo(() => {
    const b = r?.berkas?.[0];
    return b ? b.url.slice(0, b.url.length - enc(kunciBerkas(b)).length) : null;
  }, [r]);

  // Usulan efektif per berkas (Claude di atas aturan) dan nilai/centang bawaannya.
  const rinci = useMemo(() => {
    if (!r) return [];
    const aturan = new Map(r.usulan.map((u) => [kunciBerkas(u), u]));
    return r.berkas.map((b) => {
      const k = kunciBerkas(b);
      const u = claudeUsulan[k] || aturan.get(k) || { slot: null, keyakinan: 'cek', alasan: '', sumber: 'aturan' };
      const ubahan = ubah[k] || {};
      const slotAda = u.slot && slotPeta.has(u.slot) ? u.slot : null;
      const nilai = ubahan.nilai ?? slotAda ?? BIARKAN;
      const centang = ubahan.centang ?? (!!slotAda && u.keyakinan !== 'cek');
      return { b, k, u, nilai, centang, aksiLain: ubahan.aksiLain };
    });
  }, [r, ubah, claudeUsulan, slotPeta]);

  // Kelompok per slot: berkas baru yang menuju slot yang sama, atau slot yang sudah punya berkas baku (varian).
  const grup = useMemo(() => {
    const g = new Map();
    for (const x of rinci) if (slotPeta.has(x.nilai)) (g.get(x.nilai) || g.set(x.nilai, []).get(x.nilai)).push(x);
    const hasil = new Map();
    for (const [s, anggota] of g) {
      const sekarang = (r.terisi[s] || []).filter((rel) => slotPeta.get(s).folder !== 'ilustrasi' || GAMBAR.test(rel) === GAMBAR.test(anggota[0].b.nama));
      if (anggota.length + (sekarang.length ? 1 : 0) < 2) continue;
      // Dua berkas baru atau lebih tanpa berkas "sekarang": tidak ada yang menang sendiri sampai Rafi memilih satu.
      const bawaPilih = sekarang.length ? SEKARANG : null;
      const dipilih = pilih[s] && (pilih[s] === SEKARANG ? sekarang.length > 0 : anggota.some((a) => a.k === pilih[s])) ? pilih[s] : bawaPilih;
      hasil.set(s, { slot: slotPeta.get(s), anggota, sekarang, pilih: dipilih, centang: dipilih ? centangGrup[s] ?? anggota.some((a) => a.u.keyakinan !== 'cek') : false });
    }
    return hasil;
  }, [rinci, r, slotPeta, pilih, centangGrup]);
  const grupDariBerkas = (k) => [...grup.values()].find((g) => g.anggota.some((a) => a.k === k));

  // Keputusan yang akan dikirim.
  const rencana = useMemo(() => {
    const keputusan = [];
    const abaikan = [];
    for (const x of rinci) {
      const g = grupDariBerkas(x.k);
      if (g) {
        if (!g.centang || !g.pilih) continue;
        if (g.pilih === x.k) keputusan.push({ folder: x.b.folder, nama: x.b.nama, slot: g.slot.id, tindakan: 'pakai' });
        else if ((x.aksiLain ?? (g.pilih === SEKARANG ? 'biarkan' : 'asli')) === 'asli') keputusan.push({ folder: x.b.folder, nama: x.b.nama, slot: null, tindakan: 'asli' });
        continue;
      }
      if (!x.centang) continue;
      if (x.nilai === BIARKAN) abaikan.push(x.k);
      else if (x.nilai === ASLI) keputusan.push({ folder: x.b.folder, nama: x.b.nama, slot: null, tindakan: 'asli' });
      else keputusan.push({ folder: x.b.folder, nama: x.b.nama, slot: x.nilai, tindakan: 'pakai' });
    }
    return { keputusan, abaikan };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rinci, grup]);
  const jumlahAksi = rencana.keputusan.length + rencana.abaikan.length;

  if (!r) return galat ? <p className="kosong status-kurang">Rapikan aset: {galat}</p> : null;
  if (!r.didukung) return null;
  if (!r.berkas.length && !r.bisaUrungkan) return null;

  const bisaTulis = r.tulis && r.konsepTerbaca;
  const alasanNonaktif = !r.tulis ? 'Folder arsip lama hanya dibaca' : !r.konsepTerbaca ? 'Konsep proyek belum terbaca' : null;
  // Memilih satu varian sekaligus mencentang kelompoknya.
  const pilihVarian = (slotId, nilai) => {
    setPilih((p) => ({ ...p, [slotId]: nilai }));
    setCentangGrup((c) => ({ ...c, [slotId]: true }));
  };
  const ubahBerkas = (k, p) => setUbah((u) => ({ ...u, [k]: { ...u[k], ...p } }));

  const pindai = () => {
    setUbah({});
    setPilih({});
    setCentangGrup({});
    setClaudeUsulan({});
    setClaude((c) => (c?.status === 'jalan' ? c : null));
    muatR();
  };

  const simpan = async () => {
    setSibuk(true);
    try {
      let jumlah = 0;
      let tur = null;
      if (rencana.keputusan.length) {
        const h = await kirim(`/api/proyek/${slug}/rapikan`, { keputusan: rencana.keputusan }, 'POST');
        jumlah += h.jumlah;
        tur = h.turunan;
        setTurunan(tur && (tur.narasi || tur.dialog) ? tur : null);
      }
      if (rencana.abaikan.length) {
        await kirim(`/api/proyek/${slug}/rapikan/abaikan`, { berkas: rencana.abaikan }, 'POST');
        jumlah += rencana.abaikan.length;
      }
      toast(`Rapikan disimpan: ${jumlah} perubahan.`);
    } catch (e) {
      toast(e.message);
    } finally {
      // Sebagian langkah bisa sudah tertulis walau ada yang gagal: selalu muat ulang dan buang pilihan lama.
      setUbah({});
      setPilih({});
      setCentangGrup({});
      setClaudeUsulan({});
      try {
        await muatR();
        muatUlang?.();
      } finally {
        setSibuk(false);
      }
    }
  };

  const urungkan = async () => {
    setSibuk(true);
    try {
      const h = await kirim(`/api/proyek/${slug}/rapikan/urungkan`, {}, 'POST');
      toast(`Rapikan terakhir diurungkan: ${h.jumlah} berkas dikembalikan.`);
      setUbah({});
      setPilih({});
      setCentangGrup({});
      setTurunan(null);
      await muatR();
      muatUlang?.();
    } catch (e) {
      toast(e.message);
    }
    setSibuk(false);
  };

  const jalankanAlat = async (id) => {
    setAlatJalan(id);
    try {
      await kirim(`/api/alat/${id}`, { slug, tulis: true }, 'POST');
      toast(`${id === 'potong' ? 'Potong narasi' : 'Rakit dialog'} berjalan; keluarannya ada di halaman Alat.`);
    } catch (e) {
      toast(e.message);
    }
    setAlatJalan(null);
  };

  // Claude memeriksa gambar ilustrasi saja: bawaan yang bertanda cek dan belum dari Claude; atau semua gambar ilustrasi.
  const gambarIlustrasi = rinci.filter((x) => x.b.folder === 'ilustrasi' && GAMBAR.test(x.b.nama));
  const kandidatClaude = gambarIlustrasi.filter((x) => x.u.keyakinan === 'cek' && x.u.sumber !== 'claude').map((x) => x.k);
  const semuaClaude = gambarIlustrasi.map((x) => x.k);
  const claudeJalan = claude?.status === 'jalan';
  const mintaClaude = async (daftar) => {
    try {
      await kirim(`/api/proyek/${slug}/rapikan/claude`, { berkas: daftar }, 'POST');
      setClaude({ status: 'jalan', kelompok: 0, totalKelompok: 0, pesan: 'Memulai pemeriksaan…' });
    } catch (e) {
      toast(e.message);
    }
  };
  const batalClaude = () => kirim(`/api/proyek/${slug}/rapikan/claude/batal`, {}, 'POST').catch((e) => toast(e.message));

  const putar = (url, k) => {
    const a = audioRef.current;
    if (!a) return;
    if (memutar === k) {
      a.pause();
      setMemutar(null);
      return;
    }
    a.src = url;
    a.play().catch(() => {});
    setMemutar(k);
  };

  const opsiSlot = (folder) => r.slot.filter((s) => s.folder === folder);
  const selectSlot = (x) => (
    <select
      aria-label={`Pasangan ${x.b.nama}`}
      value={x.nilai}
      disabled={!bisaTulis}
      onChange={(e) => ubahBerkas(x.k, { nilai: e.target.value, centang: true })}
    >
      {opsiSlot(x.b.folder).map((s) => (
        <option key={s.id} value={s.id}>
          {s.label}
          {(r.terisi[s.id] || []).length ? ', sudah terisi' : ''}
        </option>
      ))}
      <option value={BIARKAN} disabled={claudeJalan}>Biarkan (jangan tampilkan lagi)</option>
      <option value={ASLI}>Pindahkan ke asli/</option>
    </select>
  );
  const lencana = (x) => {
    const [kelas, teks] = LENCANA[x.u.keyakinan] || LENCANA.cek;
    return (
      <p className={`rp-lencana ${kelas}`}>
        {teks}
        {x.u.sumber === 'claude' && <span className="pil pelita">Claude</span>}
      </p>
    );
  };
  const tujuan = (x) => {
    const s = slotPeta.get(x.nilai);
    if (s) return <p className="kecil redup">→ {s.folder}/{s.dasarNama}{ekstensi(x.b.nama)}</p>;
    return <p className="kecil redup">{x.nilai === ASLI ? `→ ${x.b.folder}/asli/` : 'Dibiarkan di tempatnya'}</p>;
  };
  const alasan = (x) => (
    <>
      {x.u.alasan && <p className="kecil redup">{x.u.alasan}</p>}
      {x.u.catatan && <p className="kecil rp-catatan">Catatan Claude: {x.u.catatan}</p>}
    </>
  );
  const urlBaku = (rel) => `${dasarUrl}${enc(rel)}`;
  const gambarSekarang = (g) => g.sekarang.find((rel) => GAMBAR.test(rel)) || g.sekarang[0];

  const ilustrasi = rinci.filter((x) => x.b.folder === 'ilustrasi');
  const audio = rinci.filter((x) => x.b.folder !== 'ilustrasi');
  const ilustrasiTunggal = ilustrasi.filter((x) => !grupDariBerkas(x.k));
  const grupIlustrasi = [...grup.values()].filter((g) => g.slot.folder === 'ilustrasi');
  const grupAudio = [...grup.values()].filter((g) => g.slot.folder !== 'ilustrasi');

  const kartuGrup = (g) => {
    const aksiOpsi = (a) => a.aksiLain ?? (g.pilih === SEKARANG ? 'biarkan' : 'asli');
    return (
      <article key={g.slot.id} className="rp-kartu rp-grup" style={{ gridColumn: `span ${Math.min(g.anggota.length + (g.sekarang.length ? 1 : 0), 3)}` }}>
        <div className="rp-grup-kepala">
          <p className="rp-lencana rp-tebakan">{g.anggota.length + (g.sekarang.length ? 1 : 0)} VARIAN<Pisah />pilih satu</p>
          <b className="kecil">{g.slot.label}</b>
          {!g.pilih && <span className="kecil status-kurang">Pilih satu varian</span>}
          <label className="rp-centang kecil">
            <input type="checkbox" checked={g.centang} disabled={!bisaTulis || !g.pilih} onChange={(e) => setCentangGrup((c) => ({ ...c, [g.slot.id]: e.target.checked }))} />
            Terapkan
          </label>
        </div>
        <div className="rp-varian">
          {g.sekarang.length > 0 && (
            <div className="rp-pilihan">
              <Gambar src={urlBaku(gambarSekarang(g))} alt={`Berkas sekarang ${g.slot.dasarNama}`} />
              <p className="kecil redup rp-nama">{gambarSekarang(g).split('/').pop()}</p>
              <span className="pil">sekarang</span>
              <label className="rp-centang kecil">
                <input type="radio" name={`varian-${g.slot.id}`} checked={g.pilih === SEKARANG} disabled={!bisaTulis} onChange={() => pilihVarian(g.slot.id, SEKARANG)} />
                Pakai yang ini
              </label>
            </div>
          )}
          {g.anggota.map((a) => (
            <div key={a.k} className="rp-pilihan">
              <Gambar src={a.b.url} alt={a.b.nama} onKlik={() => setBanding(a)} />
              <p className="kecil redup rp-nama">{a.b.nama}</p>
              {selectSlot(a)}
              {lencana(a)}
              <label className="rp-centang kecil">
                <input type="radio" name={`varian-${g.slot.id}`} checked={g.pilih === a.k} disabled={!bisaTulis} onChange={() => pilihVarian(g.slot.id, a.k)} />
                Pakai yang ini
              </label>
              {g.pilih !== a.k && (
                <select aria-label={`Nasib ${a.b.nama}`} value={aksiOpsi(a)} disabled={!bisaTulis} onChange={(e) => ubahBerkas(a.k, { aksiLain: e.target.value })}>
                  <option value="asli">Tidak dipilih: pindah ke asli/</option>
                  <option value="biarkan">Tidak dipilih: biarkan</option>
                </select>
              )}
              {alasan(a)}
            </div>
          ))}
        </div>
      </article>
    );
  };

  const baris = (x) => {
    const g = grupDariBerkas(x.k);
    return (
      <tr key={x.k} className={g ? 'rp-baris-grup' : undefined}>
        <td>
          {x.b.durasi != null || /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(x.b.nama) ? (
            <button type="button" className="rp-putar" aria-label={memutar === x.k ? `Jeda ${x.b.nama}` : `Putar ${x.b.nama}`} onClick={() => putar(x.b.url, x.k)}>
              {memutar === x.k ? '❚❚' : '▶'}
            </button>
          ) : null}
        </td>
        <td className="rp-nama">{x.b.nama}</td>
        <td style={{ textAlign: 'right' }} className="redup">{durasiMdd(x.b.durasi)}</td>
        <td>
          <div className="rp-sel">
            {g ? (
              <input type="radio" aria-label={`Pakai ${x.b.nama}`} name={`varian-${g.slot.id}`} checked={g.pilih === x.k} disabled={!bisaTulis} onChange={() => pilihVarian(g.slot.id, x.k)} />
            ) : (
              <input type="checkbox" aria-label={`Terapkan ${x.b.nama}`} checked={x.centang} disabled={!bisaTulis} onChange={(e) => ubahBerkas(x.k, { centang: e.target.checked })} />
            )}
            {selectSlot(x)}
          </div>
          {g && g.pilih !== x.k && (
            <select aria-label={`Nasib ${x.b.nama}`} value={x.aksiLain ?? (g.pilih === SEKARANG ? 'biarkan' : 'asli')} disabled={!bisaTulis} onChange={(e) => ubahBerkas(x.k, { aksiLain: e.target.value })}>
              <option value="asli">Tidak dipilih: pindah ke asli/</option>
              <option value="biarkan">Tidak dipilih: biarkan</option>
            </select>
          )}
        </td>
        <td>
          {lencana(x)}
          {alasan(x)}
          {tujuan(x)}
        </td>
      </tr>
    );
  };

  return (
    <section className="blok rp" aria-label="Rapikan folder aset">
      <audio ref={audioRef} onEnded={() => setMemutar(null)} />
      <div className="rp-kepala">
        <div style={{ flex: '1 1 480px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="label">Rapikan folder aset</span>
          <h2 className="rp-judul">
            {r.berkas.length ? `${r.berkas.length} berkas belum bernama baku` : 'Semua berkas sudah bernama baku'}
          </h2>
          <p className="kecil redup">
            Folder menentukan jenisnya. Studio menebak pasangannya dari urutan dibuat, durasi, judul lagu, dan teks prompt di nama berkas. Tidak ada berkas yang dihapus; varian yang tidak dipilih dipindah ke asli/.
          </p>
          {alasanNonaktif && <p className="kecil status-kurang">{alasanNonaktif}{!r.tulis ? '.' : '; Simpan dinonaktifkan. Perbaiki KONSEP.md lebih dulu.'}</p>}
        </div>
        <div className="rp-aksi">
          <button type="button" className="utama" disabled={!bisaTulis || sibuk || claudeJalan || !jumlahAksi} onClick={simpan} title={alasanNonaktif || (claudeJalan ? 'Tunggu pemeriksaan Claude selesai' : undefined)}>
            Simpan {jumlahAksi ? `${jumlahAksi} ` : ''}yang tercentang
          </button>
          <button type="button" onClick={pindai} disabled={sibuk || claudeJalan}>
            Pindai ulang
          </button>
          <button
            type="button"
            onClick={() => mintaClaude(kandidatClaude)}
            disabled={!bisaTulis || claudeJalan || !kandidatClaude.length}
            title={!kandidatClaude.length ? 'Tidak ada gambar ilustrasi bertanda cek' : `${kandidatClaude.length} gambar bertanda cek akan diperiksa`}
          >
            Minta Claude memeriksa{kandidatClaude.length ? ` ${kandidatClaude.length} gambar` : ''}
          </button>
          <button type="button" onClick={() => mintaClaude(semuaClaude)} disabled={!bisaTulis || claudeJalan || !semuaClaude.length} title="Kirim semua gambar ilustrasi di daftar">
            Periksa semua ilustrasi
          </button>
          <button type="button" onClick={urungkan} disabled={!r.bisaUrungkan || sibuk || claudeJalan} title={!r.bisaUrungkan ? 'Belum ada rapikan yang bisa diurungkan' : undefined}>
            Urungkan rapikan terakhir
          </button>
        </div>
      </div>
      {!kandidatClaude.length && r.berkas.length > 0 && <p className="kecil redup">Tidak ada gambar ilustrasi bertanda cek. Claude saat ini hanya memeriksa gambar di folder ilustrasi.</p>}
      {claudeJalan && <p className="kecil redup">Simpan, Urungkan, dan Biarkan dinonaktifkan selama Claude memeriksa.</p>}
      {claude && (
        <p className={`kecil ${claude.status === 'gagal' ? 'status-kurang' : 'redup'}`} role="status">
          {claudeJalan ? (
            <>
              Claude memeriksa<Pisah />Kelompok {claude.kelompok || 0}/{claude.totalKelompok || '?'}{' '}
              <button type="button" onClick={batalClaude}>
                Batal
              </button>
            </>
          ) : (
            claude.pesan
          )}
        </p>
      )}
      {turunan && (
        <div className="rp-turunan">
          <p className="kecil">Narasi atau dialog yang diganti membuat hasil turunannya usang. Jalankan alatnya agar potongan diperbarui.</p>
          <div className="baris-chip">
            {turunan.narasi && (
              <button type="button" disabled={alatJalan === 'potong'} onClick={() => jalankanAlat('potong')}>
                Jalankan Potong narasi
              </button>
            )}
            {turunan.dialog && (
              <button type="button" disabled={alatJalan === 'dialog'} onClick={() => jalankanAlat('dialog')}>
                Jalankan Rakit dialog
              </button>
            )}
          </div>
        </div>
      )}

      {ilustrasi.length > 0 && (
        <div className="rp-bagian">
          <h3 className="serif">
            ilustrasi/ <span className="kecil redup">{ilustrasi.length} berkas</span>
          </h3>
          <div className="rp-kisi">
            {ilustrasiTunggal.map((x) => (
              <article key={x.k} className={`rp-kartu${x.u.keyakinan === 'cek' && x.nilai === BIARKAN ? ' rp-kartu-cek' : ''}`}>
                <Gambar src={x.b.url} alt={x.b.nama} onKlik={() => setBanding(x)} />
                <p className="kecil redup rp-nama">{x.b.nama}</p>
                {selectSlot(x)}
                {lencana(x)}
                {alasan(x)}
                {tujuan(x)}
                <label className="rp-centang kecil">
                  <input type="checkbox" checked={x.centang} disabled={!bisaTulis} onChange={(e) => ubahBerkas(x.k, { centang: e.target.checked })} />
                  Terapkan
                </label>
              </article>
            ))}
            {grupIlustrasi.map(kartuGrup)}
          </div>
          <p className="kecil redup">Klik gambar untuk membandingkannya berdampingan dengan lembar karakter dan adegan sebelum dan sesudahnya.</p>
        </div>
      )}

      {audio.length > 0 && (
        <div className="rp-bagian">
          <h3 className="serif">
            narasi/, musik/, sfx/ <span className="kecil redup">{audio.length} berkas</span>
          </h3>
          <div className="rp-tabel">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Dengar</th>
                  <th>Berkas asli</th>
                  <th style={{ textAlign: 'right' }}>Durasi</th>
                  <th>Pasangan</th>
                  <th>Alasan</th>
                </tr>
              </thead>
              <tbody>
                {audio.map(baris)}
                {grupAudio.flatMap((g) =>
                  g.sekarang.map((rel) => (
                    <tr key={`sekarang-${rel}`} className="rp-baris-grup">
                      <td>
                        <button type="button" className="rp-putar" aria-label={`Putar ${rel}`} onClick={() => putar(urlBaku(rel), `sekarang-${rel}`)}>
                          {memutar === `sekarang-${rel}` ? '❚❚' : '▶'}
                        </button>
                      </td>
                      <td className="rp-nama">{rel.split('/').pop()}</td>
                      <td />
                      <td>
                        <div className="rp-sel">
                          <input type="radio" aria-label={`Pakai ${rel}`} name={`varian-${g.slot.id}`} checked={g.pilih === SEKARANG} disabled={!bisaTulis} onChange={() => pilihVarian(g.slot.id, SEKARANG)} />
                          <span className="kecil">{g.slot.label}</span>
                        </div>
                      </td>
                      <td>
                        <span className="pil">sekarang</span>
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {banding && <Pembanding x={banding} data={data} lembarLama={r.lembarLama || []} slotPeta={slotPeta} onTutup={() => setBanding(null)} />}
    </section>
  );
}

/** Gambar berdampingan dengan lembar karakter tokoh di adegan itu serta adegan sebelum dan sesudahnya. */
function Pembanding({ x, data, lembarLama = [], slotPeta, onTutup }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onTutup();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onTutup]);
  const s = slotPeta.get(x.nilai);
  const nomor = s?.jenis === 'adegan' ? Number(s.id.replace('adegan-', '')) : null;
  const adegan = nomor != null ? data?.konsep?.adegan?.find((a) => Number(a.nomor) === nomor) : null;
  const teks = `${adegan?.visual || ''} ${adegan?.narasi || ''}`.toLowerCase();
  const semuaLembar = (data?.lembar || []).filter((l) => l.gambar || l.kartu?.gambar);
  const cocok = nomor != null ? semuaLembar.filter((l) => teks.includes(String(l.nama).split(/\s+/)[0].toLowerCase())) : [];
  const lembar = nomor != null ? (cocok.length ? cocok : semuaLembar) : [];
  // Lembar lama di ilustrasi/lembar/: cocok bila kata pertama namanya muncul di teks adegan.
  const lamaCocok = nomor != null ? lembarLama.filter((l) => teks.includes(String(l.nama).split(/\s+/)[0].toLowerCase())) : [];
  const ilustrasiAdegan = (n) => data?.aset?.adegan?.[n]?.ilustrasi || null;
  const sebelum = nomor != null ? ilustrasiAdegan(nomor - 1) : null;
  const sesudah = nomor != null ? ilustrasiAdegan(nomor + 1) : null;
  const sel = (judul, src, kunci) => (
    <figure key={kunci} className={`rp-banding-sel${kunci === 'ini' ? ' rp-ini' : ''}`}>
      {src ? KLIP.test(src) ? <video src={src} muted loop playsInline autoPlay /> : <img src={src} alt={judul} /> : <div className="rp-kosong">Belum ada</div>}
      <figcaption className="kecil">{judul}</figcaption>
    </figure>
  );
  return (
    <div className="rp-latar" role="dialog" aria-modal="true" aria-label={`Pembanding ${x.b.nama}`} onClick={onTutup}>
      <div className="rp-banding" onClick={(e) => e.stopPropagation()}>
        <div className="rp-banding-kepala">
          <b>{x.b.nama}</b>
          <span className="kecil redup">{s ? s.label : 'Belum dipasangkan ke slot'}</span>
          <button type="button" onClick={onTutup} autoFocus>
            Tutup
          </button>
        </div>
        <div className="rp-banding-isi">
          {nomor != null && sel(`Adegan ${nomor - 1} (sebelum)`, sebelum, 'sebelum')}
          {sel('Berkas ini', x.b.url, 'ini')}
          {nomor != null && sel(`Adegan ${nomor + 1} (sesudah)`, sesudah, 'sesudah')}
          {lembar.map((l) => sel(`Lembar ${l.nama}`, l.gambar || l.kartu.gambar, `lembar-${l.nama}`))}
          {lamaCocok.map((l) => sel(`Lembar lama ${l.nama}`, l.url, `lama-${l.nama}`))}
        </div>
        {nomor == null && <p className="kecil redup">Pilih slot adegan untuk melihat lembar karakter serta adegan sebelum dan sesudahnya.</p>}
        {nomor != null && !semuaLembar.length && !lembarLama.length && <p className="kecil redup">Proyek ini belum punya gambar lembar karakter.</p>}
      </div>
    </div>
  );
}
