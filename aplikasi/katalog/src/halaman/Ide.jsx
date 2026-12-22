// Brainstorming seri atau proyek baru dengan agen (server/ide.mjs): mulai dari ide awal, obrolan bersambung,
// dokumen dari agen, dan form yang terisi dari ide.json. Dipakai /seri/baru dan /proyek/baru.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Marked } from 'marked';
import { useData, kirim, dengar, toastTulis, toastGalat } from '../data.jsx';
import { useKanal } from '../kanal.jsx';
import { Tautan, pergi, useLokasi } from '../rute.jsx';
import { DialogKonfirmasi, KotakGalat, Pisah } from '../ui.jsx';
import { Pesan } from './Agen.jsx';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = new Marked({ renderer: { html: ({ text }) => esc(text) } });
const keSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const waktu = (ms) =>
  new Date(ms).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const MODEL = [
  ['opus', 'Opus'],
  ['sonnet', 'Sonnet'],
  ['fable', 'Fable'],
  ['haiku', 'Haiku'],
];
export const EFFORT = ['low', 'medium', 'high', 'xhigh', 'max'];
const namaModel = (m) => MODEL.find(([id]) => id === m)?.[1] || m;

/**
 * Dua select model dan effort. Nilai '' = ikut `bawaan` ({model, effort} dari Pengaturan, null = bawaan Claude Code).
 * `labelBawaan` mengganti teks opsi kosong (dipakai halaman Pengaturan).
 */
export function PilihModel({ model, effort, onUbah, bawaan = {}, disabled = false, labelBawaan = null, ringkas = false }) {
  const kosong = (v, nama) => labelBawaan || (ringkas ? (v ? `Bawaan (${nama(v)})` : 'Bawaan') : `Bawaan katalog (${v ? nama(v) : 'bawaan Claude Code'})`);
  return (
    <div className={ringkas ? 'pilih-model ringkas' : 'pilih-model'}>
      <label>
        <span>Model</span>
        <select value={model || ''} disabled={disabled} onChange={(e) => onUbah({ model: e.target.value || null })}>
          <option value="">{kosong(bawaan.model, namaModel)}</option>
          {MODEL.map(([id, nama]) => (
            <option key={id} value={id}>
              {nama}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Effort</span>
        <select value={effort || ''} disabled={disabled} onChange={(e) => onUbah({ effort: e.target.value || null })}>
          <option value="">{kosong(bawaan.effort, (x) => x)}</option>
          {EFFORT.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

/** Model dan effort bawaan brainstorming dari Pengaturan. */
function useBawaanIde() {
  const { pengaturan } = useKanal();
  return { model: pengaturan?.ideModel || null, effort: pengaturan?.ideEffort || null };
}

/** Skill yang boleh dipakai untuk draf: genre kanal, ditambah skill seri untuk seri. */
export function skillUntuk(kanal, jenis) {
  return [...new Set([...(jenis === 'seri' && kanal?.skill?.seri ? [kanal.skill.seri] : []), ...(kanal?.skill?.genre || [])])];
}

// ---------- mulai ----------
export function MulaiIde({ jenis, onManual = null }) {
  const { daftar, aktif } = useKanal();
  const [kanal, setKanal] = useState(aktif !== 'semua' ? aktif : daftar[0]?.id);
  const k = daftar.find((x) => x.id === kanal);
  const pilihanSkill = skillUntuk(k, jenis);
  const [skill, setSkill] = useState('');
  const [ide, setIde] = useState('');
  const [mesin, setMesin] = useState({ model: null, effort: null });
  const bawaanIde = useBawaanIde();
  const [sibuk, setSibuk] = useState(false);
  const [buang, setBuang] = useState(null);
  const { data: draf, muatUlang } = useData(`/api/ide?jenis=${jenis}`, {
    jenis: ['semua'],
  });
  useEffect(() => dengar('ide', () => muatUlang()), [muatUlang]);
  useEffect(() => setSkill(pilihanSkill.length === 1 ? pilihanSkill[0] : jenis === 'seri' && k?.skill?.seri ? k.skill.seri : ''), [kanal]); // eslint-disable-line react-hooks/exhaustive-deps
  const mulai = async (e) => {
    e.preventDefault();
    setSibuk(true);
    try {
      const r = await kirim('/api/ide', { jenis, kanal, skill, ide, ...mesin }, 'POST');
      pergi(`/${jenis}/baru?ide=${r.id}`);
    } catch (er) {
      toastGalat(er);
      setSibuk(false);
    }
  };
  const hapus = async () => {
    try {
      await kirim(`/api/ide/${buang.id}/buang`, {}, 'POST');
      setBuang(null);
      muatUlang();
    } catch (er) {
      toastGalat(er);
    }
  };
  return (
    <div className="ringkasan-proyek">
      <form className="blok form-tegak" onSubmit={mulai}>
        <h2 className="label">Brainstorming dengan agen</h2>
        <p className="kecil redup">
          Agen mengikuti skill yang dipilih dari ide sampai KONSEP.md: bertanya, meriset, lalu menulis dokumen di folder kerja terpisah. Form {jenis === 'seri' ? 'seri' : 'proyek'} terisi dari
          hasilnya, dan repo baru berubah saat kamu menekan Buat.
        </p>
        <label>
          <span>Kanal</span>
          <select value={kanal || ''} onChange={(e) => setKanal(e.target.value)} required>
            {daftar.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nama}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Skill</span>
          <select value={skill} onChange={(e) => setSkill(e.target.value)} required>
            {pilihanSkill.length > 1 && <option value="">Pilih skill</option>}
            {pilihanSkill.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Ide awal</span>
          <textarea
            rows={5}
            maxLength={4000}
            value={ide}
            onChange={(e) => setIde(e.target.value)}
            placeholder={jenis === 'seri' ? 'Misalnya: seri 3 part tentang runtuhnya Kerajaan Kutai Martadipura' : 'Misalnya: POV prajurit di Perang Banjar 1859'}
            required
          />
        </label>
        <PilihModel {...mesin} bawaan={bawaanIde} onUbah={(x) => setMesin((m) => ({ ...m, ...x }))} />
        <p className="kecil redup">Fable dan effort xhigh atau max menghabiskan kuota lebih cepat dan membuat tiap putaran lebih lama. Bisa diganti nanti di tengah percakapan.</p>
        <div className="aksi-dialog" style={{ justifyContent: 'flex-start' }}>
          <button type="submit" className="utama" disabled={sibuk || !skill || !ide.trim()}>
            {sibuk ? 'Memulai…' : 'Mulai brainstorming'}
          </button>
          {onManual && (
            <button type="button" onClick={onManual}>
              Isi form manual tanpa agen
            </button>
          )}
        </div>
        <p className="kecil redup">Claude Code dengan akun yang sudah masuk di komputer ini<Pisah />boleh mencari di web dan memakai browser terpisah tanpa login<Pisah />tanpa git</p>
      </form>
      <aside className="blok">
        <h2 className="label">Draf yang belum selesai</h2>
        {!draf?.length ? (
          <p className="kecil redup">Belum ada draf. Draf tersimpan otomatis dan bisa dilanjutkan kapan saja.</p>
        ) : (
          <ul className="daftar-draf">
            {draf.map((d) => (
              <li key={d.id}>
                <span>
                  <Tautan href={`/${jenis}/baru?ide=${d.id}`}>{d.judul}</Tautan>
                  <br />
                  <span className="kecil redup">
                    {d.skill}<Pisah />{d.dipakai?.model ? namaModel(d.dipakai.model) : 'model bawaan'}<Pisah />{d.putaran} pesan<Pisah />{waktu(d.diperbarui)}
                    {d.status === 'berjalan' ? <><Pisah />agen bekerja</> : ''}
                  </span>
                </span>
                <button type="button" className="kecil" onClick={() => setBuang(d)}>
                  Buang
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <DialogKonfirmasi
        buka={!!buang}
        judul="Buang draf?"
        isi={<p>Percakapan dan dokumen di folder kerja draf “{buang?.judul}” dihapus. Repo tidak berubah.</p>}
        aksi="Buang draf"
        bahaya
        onTutup={() => setBuang(null)}
        onAksi={hapus}
      />
    </div>
  );
}

// ---------- obrolan ----------
/** Keadaan draf: GET awal lalu peristiwa SSE "ide". */
export function useIde(id) {
  const { data, galat, muatUlang } = useData(id ? `/api/ide/${id}` : null);
  const [st, setSt] = useState(null);
  useEffect(() => setSt(data), [data]);
  useEffect(() => dengar('ide', (d) => d.id === id && setSt(d)), [id]);
  return { st, galat, muatUlang };
}

export function ObrolanIde({ st }) {
  const [teks, setTeks] = useState('');
  const isiRef = useRef(null);
  const panelRef = useRef(null);
  const berjalan = st.status === 'berjalan';
  const bawaanIde = useBawaanIde();
  const atur = (x) => kirim(`/api/ide/${st.id}/atur`, x, 'POST').catch(toastGalat);
  useEffect(() => {
    const el = isiRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [st.pesan.length]);
  // Saat draf dibuka, gulir halaman sampai panel obrolan mengisi layar (judul halaman tergulir ke atas).
  useEffect(() => {
    const el = panelRef.current;
    if (!el || window.innerWidth < 1024) return;
    const atas = el.getBoundingClientRect().top + window.scrollY - 16;
    if (window.scrollY < atas) window.scrollTo({ top: atas });
  }, [st.id]);
  const kirimPesan = async () => {
    const t = teks.trim();
    if (!t || berjalan) return;
    try {
      await kirim(`/api/ide/${st.id}/kirim`, { teks: t }, 'POST');
      setTeks('');
    } catch (e) {
      toastGalat(e);
    }
  };
  return (
    <section className="blok obrolan-ide" aria-label="Brainstorming dengan agen" ref={panelRef}>
      <header className="kepala-obrolan">
        <div className="judul-obrolan">
          <h2 className="label">Brainstorming: {st.skill}</h2>
          <p className="kecil redup">
            Draf dimulai {waktu(st.dibuat)}<Pisah />tersimpan otomatis{st.browser === true ? <><Pisah />browser terpisah aktif</> : st.browser === false ? <><Pisah />browser tidak tersedia</> : ''}
          </p>
        </div>
        {!st.selesai && <PilihModel ringkas model={st.model} effort={st.effort} bawaan={bawaanIde} disabled={berjalan} onUbah={atur} />}
        <TombolDokumen st={st} />
        <Tautan href={`/${st.jenis}/baru`} className="tombol kecil">
          Semua draf
        </Tautan>
      </header>
      <div className="isi-agen" ref={isiRef} aria-live="polite">
        {st.pesan.map((m) => (
          <Pesan key={m.id} m={m} putus />
        ))}
        {berjalan && (
          <p className="langkah-agen berjalan" role="status">
            Agen bekerja…
          </p>
        )}
      </div>
      {st.selesai ? (
        <p className="kecil kaki-agen">
          Sudah dibuat: <Tautan href={st.selesai.href}>{st.selesai.slug}</Tautan>. Lanjutkan di panel Agen {st.jenis === 'seri' ? 'seri' : 'proyek'} itu.
        </p>
      ) : (
        <div className="kaki-agen kaki-obrolan">
          <label className="sr-only" htmlFor="pesan-ide">
            Jawaban untuk agen
          </label>
          <textarea
            id="pesan-ide"
            rows={2}
            value={teks}
            placeholder={berjalan ? 'Agen sedang bekerja; jawabanmu bisa dikirim setelah selesai.' : 'Jawab pertanyaan agen atau tulis arahan… (Ctrl+Enter untuk kirim)'}
            onChange={(e) => setTeks(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                kirimPesan();
              }
            }}
          />
          {berjalan ? (
            <button type="button" className="bahaya" onClick={() => kirim(`/api/ide/${st.id}/hentikan`, {}, 'POST').catch(toastGalat)}>
              Hentikan
            </button>
          ) : (
            <button type="button" className="utama" disabled={!teks.trim()} onClick={kirimPesan}>
              Kirim
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Urutan baca: rencana seri dulu, lalu KONSEP.md per bagian, lalu berkas lain. */
const urutDokumen = (a, b) => {
  const r = (p) => (/SERI\.md$/.test(p) ? 0 : /KONSEP\.md$/.test(p) ? 1 : /\.md$/i.test(p) ? 2 : 3);
  return r(a.path) - r(b.path) || a.path.localeCompare(b.path, 'id', { numeric: true });
};

/**
 * Pembaca dokumen di folder kerja draf: daftar berkas di atas, isi di bawah.
 * Isi dimuat ulang tiap agen selesai satu putaran, jadi perubahan langsung terlihat.
 */
function PembacaDokumen({ st, path, onPilih, onTutup }) {
  const [isi, setIsi] = useState(null);
  const daftar = useMemo(() => [...(st.berkas || [])].sort(urutDokumen), [st.berkas]);
  useEffect(() => {
    if (!path) return;
    let batal = false;
    fetch(`/api/ide/${st.id}/berkas?path=${encodeURIComponent(path)}`)
      .then((x) => x.json())
      .then((r) => {
        if (r.galat) throw new Error(r.galat);
        if (!batal) setIsi(r);
      })
      .catch((e) => !batal && (setIsi(null), toastGalat(e)));
    return () => {
      batal = true;
    };
  }, [st.id, path, st.diperbarui]);
  const tampil = isi?.path === path ? isi : null;
  return (
    <DialogKonfirmasi
      buka={!!path}
      lebar
      tanpaAksi
      judul="Dokumen draf"
      onTutup={onTutup}
      isi={
        <div className="pembaca-dokumen">
          <nav className="pilih-dokumen" aria-label="Pilih dokumen">
            {daftar.map((b) => (
              <button key={b.path} type="button" className="kecil" aria-pressed={b.path === path} onClick={() => onPilih(b.path)}>
                {b.path}
              </button>
            ))}
          </nav>
          {!tampil ? (
            <p className="redup">Memuat…</p>
          ) : /\.md$/i.test(tampil.path) ? (
            <div className="md pratinjau-dokumen" dangerouslySetInnerHTML={{ __html: md.parse(tampil.isi) }} />
          ) : (
            <pre className="prompt pratinjau-dokumen">{tampil.isi}</pre>
          )}
        </div>
      }
    />
  );
}

/** Tombol "Dokumen" di kepala obrolan: buka SERI.md/KONSEP.md kapan saja tanpa menggulir. */
function TombolDokumen({ st }) {
  const [path, setPath] = useState(null);
  const daftar = useMemo(() => [...(st.berkas || [])].sort(urutDokumen), [st.berkas]);
  if (!daftar.length) return null;
  return (
    <>
      <button type="button" className="kecil" onClick={() => setPath(daftar[0].path)}>
        Dokumen ({daftar.length})
      </button>
      <PembacaDokumen st={st} path={path} onPilih={setPath} onTutup={() => setPath(null)} />
    </>
  );
}

/** Dokumen yang ditulis agen di folder kerja draf, dengan pratinjau. Ditaruh di kolom form. */
export function DokumenIde({ st }) {
  const [path, setPath] = useState(null);
  const daftar = useMemo(() => [...(st?.berkas || [])].sort(urutDokumen), [st?.berkas]);
  if (!daftar.length) return null;
  return (
    <section className="blok berkas-ide" aria-label="Dokumen dari agen">
      <h2 className="label">Dokumen dari agen</h2>
      <p className="kecil redup">Disalin ke repo saat kamu menekan Buat.</p>
      <ul className="daftar-berkas-ide kecil">
        {daftar.map((b) => (
          <li key={b.path}>
            <code>{b.path}</code>
            <button type="button" className="kecil" onClick={() => setPath(b.path)}>
              Lihat
            </button>
          </li>
        ))}
      </ul>
      <PembacaDokumen st={st} path={path} onPilih={setPath} onTutup={() => setPath(null)} />
    </section>
  );
}

/**
 * Isian form yang mengikuti ide.json selama kolomnya belum diubah tangan.
 * `peta`: fungsi isian → nilai form. Kembalikan [isi, setIsi, ubahTangan].
 */
export function useIsianAgen(awal, isian, peta) {
  const [isi, setIsi] = useState(awal);
  const disentuh = useRef(new Set());
  const kunci = JSON.stringify(isian || null);
  useEffect(() => {
    if (!isian) return;
    const baru = peta(isian);
    setIsi((x) => {
      const y = { ...x };
      for (const [k, v] of Object.entries(baru)) if (!disentuh.current.has(k) && v !== '' && v != null) y[k] = v;
      return y;
    });
  }, [kunci]); // eslint-disable-line react-hooks/exhaustive-deps
  const ubahTangan = (k, v) => {
    disentuh.current.add(k);
    setIsi((x) => ({ ...x, [k]: v }));
  };
  return [isi, setIsi, ubahTangan];
}

// ---------- halaman proyek baru ----------
export default function BuatProyek() {
  const { kueri } = useLokasi();
  const id = kueri.get('ide');
  return (
    <>
      <header className="kepala-proyek">
        <nav aria-label="Remah" className="remah kecil">
          <Tautan href="/proyek">Proyek</Tautan> <span aria-hidden="true">›</span> <span>Ide baru</span>
        </nav>
        <h1>Ide baru</h1>
      </header>
      {id ? <DrafProyek key={id} id={id} /> : <MulaiIde jenis="proyek" />}
    </>
  );
}

function DrafProyek({ id }) {
  const { st, galat, muatUlang } = useIde(id);
  const { cari } = useKanal();
  const k = cari(st?.kanal);
  const [isi, , ubah] = useIsianAgen({ judul: '', slug: '', catatan: '' }, st?.isian, (x) => ({ judul: x.judul, slug: x.slug, catatan: x.catatan }));
  const [sibuk, setSibuk] = useState(false);
  const [rincian, setRincian] = useState({});
  const aw = k?.awalanSlug || '';
  const dasar = keSlug(isi.judul);
  const slug = isi.slug || (dasar ? (dasar.startsWith(aw) ? dasar : aw + dasar) : '');
  const target = useMemo(() => st?.berkas.filter((b) => b.path.startsWith('proyek/') && !/proyek\.yaml$/.test(b.path)).map((b) => `proyek/${slug || '<slug>'}/${b.path.slice(7)}`) || [], [st, slug]);
  if (!st) return galat ? <KotakGalat pesan={`Draf tidak bisa dimuat: ${galat}`} onCoba={muatUlang} /> : <p className="redup">Memuat…</p>;
  const buat = async (e) => {
    e.preventDefault();
    setSibuk(true);
    try {
      const r = await kirim(`/api/ide/${id}/buat`, { kanal: st.kanal, judul: isi.judul, slug, catatan: isi.catatan }, 'POST');
      toastTulis(`Proyek ${r.slug} dibuat`, r);
      r.catatan?.forEach((c) => toastGalat(new Error(c)));
      pergi(`/proyek/${r.slug}`);
    } catch (er) {
      setRincian(er.data?.rincian || {});
      toastGalat(er);
      setSibuk(false);
    }
  };
  return (
    <div className="kisi-ide">
      <ObrolanIde st={st} />
      {!st.selesai && (
        <div className="kolom-ide">
          <DokumenIde st={st} />
          <form className="blok form-tegak" onSubmit={buat} noValidate>
            <h2 className="label">Proyek</h2>
            <p className="kecil redup">Terisi dari hasil agen; kolom yang kamu ubah sendiri tidak ditimpa lagi.</p>
            <label>
              <span>Kanal</span>
              <select value={st.kanal} disabled>
                <option value={st.kanal}>{k?.nama || st.kanal}</option>
              </select>
            </label>
            <label>
              <span>Judul</span>
              <input type="text" maxLength={120} value={isi.judul} onChange={(e) => ubah('judul', e.target.value)} required />
              {rincian.judul && <span className="kecil teks-bahaya">{rincian.judul}</span>}
            </label>
            <label>
              <span>Slug</span>
              <input type="text" value={slug} pattern="^[a-z0-9-]+$" onChange={(e) => ubah('slug', e.target.value)} required />
              {rincian.slug && <span className="kecil teks-bahaya">{rincian.slug}</span>}
            </label>
            <label>
              <span>Catatan (opsional)</span>
              <textarea rows={3} value={isi.catatan} onChange={(e) => ubah('catatan', e.target.value)} />
            </label>
            <dl className="ringkas-ide kecil">
              <dt>Skill</dt>
              <dd>{st.skill}</dd>
              <dt>Tahap</dt>
              <dd>{st.isian?.tahap || 'Bank ide'}</dd>
              {Object.entries(st.isian?.meta || {}).map(([a, b]) => (
                <React.Fragment key={a}>
                  <dt>{a}</dt>
                  <dd>{Array.isArray(b) ? b.join(', ') : String(b)}</dd>
                </React.Fragment>
              ))}
            </dl>
            <p className="kecil redup">Berkas ditulis:</p>
            <ul className="daftar-ringkas kecil">
              <li>
                <code>proyek/{slug || '<slug>'}/proyek.yaml</code>
              </li>
              {target.map((t) => (
                <li key={t}>
                  <code>{t}</code>
                </li>
              ))}
            </ul>
            <button type="submit" className="utama" disabled={sibuk || st.status === 'berjalan' || !isi.judul.trim() || !slug}>
              {st.status === 'berjalan' ? 'Tunggu agen selesai' : 'Buat proyek'}
            </button>
            <p className="kecil redup">Tahap di atas Bank ide dinaikkan lewat gerbang tahap; bila KONSEP.md belum lolos kontrak, proyek tetap di tahap sebelumnya.</p>
          </form>
        </div>
      )}
    </div>
  );
}
