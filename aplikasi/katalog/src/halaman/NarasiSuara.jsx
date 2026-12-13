// Penyunting teks narasi suara per adegan di tab Audio. Perubahan disimpan ke proyek/<slug>/narasi-suara.json
// (server/data.mjs simpanNarasiSuara); KONSEP.md tidak diubah, subtitle tetap memakai naskah.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { kirim, toastTulis, toastGalat } from '../data.jsx';
import { Salin } from '../komponen.jsx';
import { TombolJjcore } from './Jjcore.jsx';
import { Pisah } from '../ui.jsx';

// Tag audio Eleven v3 yang lazim; tag yang sudah dipakai di konsep ditampilkan lebih dulu.
const TAG_UMUM = ['whispers', 'sighs', 'exhales', 'laughs', 'sad', 'tense', 'calm', 'serious', 'curious', 'excited', 'nervous', 'short pause', 'long pause'];
const kata = (s) =>
  String(s || '')
    .replace(/\[[^\]\n]*\]/g, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const akhiriJeda = (t) => (/(\.\.\.|…)$/.test(t) ? t : t.replace(/\.$/, '') + '...');

export function tagKonsep(k) {
  const ada = new Map();
  for (const a of k.adegan || []) for (const m of String(a.narasiSuara || '').matchAll(/\[([^\]\n]{1,30})\]/g)) ada.set(m[1].trim(), (ada.get(m[1].trim()) || 0) + 1);
  const dariKonsep = [...ada.entries()].sort((x, y) => y[1] - x[1]).map(([t]) => t);
  return [...new Set([...dariKonsep, ...TAG_UMUM])];
}

/** Adegan ber-narator di satu babak (sama dengan adeganNarasi di server/jjcore.mjs). */
const adeganNarasi = (k, babak) => (k.adegan || []).filter((a) => String(a.babak) === String(babak) && !a.bunyiKunci && a.narasiSuara?.trim() && a.narasiSuara.trim() !== '-');
const teksTersimpan = (data, a) => (data.narasiSuara?.[a.nomor] || a.narasiSuara).trim();
/** Rekaman adegan dibuat dari teks lain dari teks tersimpan sekarang (hanya bisa dicek bila words.json ada). */
const usang = (data, a) => {
  const r = data.aset.adegan?.[a.nomor];
  return !!(r?.narasi && r.teksRekaman && r.teksRekaman !== teksTersimpan(data, a));
};

/** Status rekaman satu babak: rekaman per adegan (jjcore, potongan) atau satu berkas babak dari alur lama. */
export function StatusRekamanBabak({ data, babak }) {
  const adegan = adeganNarasi(data.konsep, babak);
  const ada = adegan.filter((a) => data.aset.adegan?.[a.nomor]?.narasi).length;
  const nUsang = adegan.filter((a) => usang(data, a)).length;
  const fileBabak = data.aset.babak?.[babak];
  const lengkap = adegan.length > 0 && ada === adegan.length;
  return (
    <>
      <p className="kecil">
        {adegan.length ? (
          <span className={lengkap ? 'status-ada' : 'status-kurang'}>
            Rekaman {ada}/{adegan.length} adegan
          </span>
        ) : (
          <span className="redup">Babak tanpa narasi narator</span>
        )}
        {nUsang > 0 && <span className="teks-peringatan"><Pisah />{nUsang} adegan direkam dari teks lama</span>}
        {!lengkap && fileBabak && <span className="redup"><Pisah />ada rekaman babak utuh, belum dipotong per adegan</span>}
      </p>
      {fileBabak && <audio controls preload="none" src={fileBabak} />}
    </>
  );
}

export function NarasiBabak({ data, babak, jj }) {
  const k = data.konsep;
  const ganti = data.narasiSuara || {};
  const adegan = useMemo(() => adeganNarasi(k, babak), [k, babak]);
  const asli = (a) => a.narasiSuara.trim();
  const tersimpan = (a) => teksTersimpan(data, a);
  const [draf, setDraf] = useState({});
  const [sibuk, setSibuk] = useState(null);
  const fokus = useRef(null); // { nomor, el }
  const kursor = useRef(null); // posisi kursor sesudah tag disisipkan, dipasang setelah render
  useLayoutEffect(() => {
    const k = kursor.current;
    if (!k) return;
    kursor.current = null;
    k.el.focus();
    k.el.setSelectionRange(k.pos, k.pos);
  }, [draf]);
  const tags = useMemo(() => tagKonsep(k), [k]);
  // Teks tersimpan berubah dari luar (simpan, berkas diubah): buang draf yang sudah sama.
  useEffect(() => {
    setDraf((d) => Object.fromEntries(Object.entries(d).filter(([n, v]) => {
      const a = adegan.find((x) => String(x.nomor) === n);
      return a && v !== tersimpan(a);
    })));
  }, [data.narasiSuara]); // eslint-disable-line react-hooks/exhaustive-deps

  const hapusDraf = (nomor) =>
    setDraf((d) => {
      const { [nomor]: _, ...sisa } = d;
      return sisa;
    });
  const nilai = (a) => draf[a.nomor] ?? tersimpan(a);
  const adaGanti = adegan.some((a) => ganti[a.nomor]);
  const teks = !adaGanti && !Object.keys(draf).length && k.narasiLengkap?.[babak] ? k.narasiLengkap[babak] : adegan.map((a) => akhiriJeda(nilai(a))).join('\n\n');

  const sisip = (tag) => {
    const f = fokus.current;
    if (!f?.el) return;
    const { el, nomor } = f;
    const t = el.value;
    const [m, s] = [el.selectionStart ?? t.length, el.selectionEnd ?? t.length];
    const kiri = t.slice(0, m);
    const sisipan = `${kiri && !/\s$/.test(kiri) ? ' ' : ''}[${tag}] `;
    const baru = kiri + sisipan + t.slice(s).replace(/^\s+/, '');
    kursor.current = { el, pos: m + sisipan.length };
    setDraf((d) => ({ ...d, [nomor]: baru }));
  };

  const simpan = async (a, teksBaru) => {
    setSibuk(a.nomor);
    try {
      const r = await kirim(`/api/proyek/${data.slug}/narasi-suara`, { nomor: a.nomor, teks: teksBaru, versi: data.versiNarasi ?? '' }, 'POST');
      toastTulis(teksBaru == null ? `Narasi adegan ${a.nomor} dikembalikan ke naskah` : `Narasi adegan ${a.nomor} disimpan`, r);
      hapusDraf(a.nomor);
    } catch (e) {
      toastGalat(e);
    } finally {
      setSibuk(null);
    }
  };

  return (
    <details open={adaGanti || adegan.some((a) => usang(data, a)) || undefined}>
      <summary>
        Teks ElevenLabs<Pisah />{teks.length.toLocaleString('id-ID')} karakter
        {adaGanti ? <><Pisah />{adegan.filter((a) => ganti[a.nomor]).length} adegan diubah</> : ''}
        {teks.length > 3000 ? <><Pisah />lebih dari 3.000, bagi dua di batas adegan (babak-{babak}-a dan -b)</> : ''}
      </summary>
      <div className="editor-narasi">
        <div className="bilah-tag" role="toolbar" aria-label="Sisipkan tag suara">
          <span className="kecil redup">Sisipkan tag di posisi kursor:</span>
          {tags.map((t) => (
            <button key={t} type="button" className="chip-tag" onMouseDown={(e) => e.preventDefault()} onClick={() => sisip(t)}>
              [{t}]
            </button>
          ))}
        </div>
        {adegan.map((a) => {
          const v = nilai(a);
          const kotor = draf[a.nomor] != null && draf[a.nomor] !== tersimpan(a);
          const diubah = !!ganti[a.nomor];
          const bedaKata = kata(v) !== kata(asli(a));
          return (
            <div key={a.nomor} className={`adegan-narasi${diubah ? ' diubah' : ''}`}>
              <label htmlFor={`narasi-${a.nomor}`} className="kecil">
                <b>Adegan {a.nomor}</b>
                <span className="redup"><Pisah />{v.length.toLocaleString('id-ID')} karakter</span>
                {diubah && <span className="pil-diubah">diubah</span>}
              </label>
              <textarea
                id={`narasi-${a.nomor}`}
                className="teks-narasi"
                rows={Math.min(8, Math.max(2, Math.ceil(v.length / 110)))}
                maxLength={5000}
                value={v}
                onFocus={(e) => (fokus.current = { nomor: a.nomor, el: e.target })}
                onChange={(e) => setDraf((d) => ({ ...d, [a.nomor]: e.target.value }))}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 's' && kotor) {
                    e.preventDefault();
                    simpan(a, v);
                  }
                }}
              />
              {data.aset.adegan?.[a.nomor]?.narasi ? (
                <audio controls preload="none" src={data.aset.adegan[a.nomor].narasi} />
              ) : data.aset.babak?.[babak] ? (
                <p className="kecil redup">Belum ada rekaman per adegan; tercakup rekaman babak utuh.</p>
              ) : (
                <p className="kecil status-kurang">Rekaman adegan belum ada</p>
              )}
              {usang(data, a) && <p className="kecil teks-peringatan">Rekaman ini dibuat dari teks lama. Buat ulang narasi adegan ini agar suaranya sesuai teks sekarang.</p>}
              {bedaKata && <p className="kecil teks-peringatan">Kata-katanya berbeda dari naskah. Subtitle tetap memakai naskah KONSEP.md, jadi suara dan subtitle bisa tidak cocok.</p>}
              <div className="baris-tombol">
                <TombolJjcore
                  data={data}
                  status={jj}
                  jenis="narasi-adegan"
                  nomor={a.nomor}
                  label={`Buat narasi adegan ${a.nomor}`}
                  perluSuara
                  nonaktif={kotor ? 'Simpan atau batalkan perubahan teks dulu' : null}
                />
                {kotor && (
                  <>
                    <button type="button" className="kecil utama" disabled={!v.trim() || sibuk === a.nomor} onClick={() => simpan(a, v)}>
                      Simpan
                    </button>
                    <button type="button" className="kecil" onClick={() => hapusDraf(a.nomor)}>
                      Batalkan
                    </button>
                  </>
                )}
                {diubah && (
                  <button type="button" className="kecil" disabled={sibuk === a.nomor} onClick={() => simpan(a, null)}>
                    Kembalikan ke naskah
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <div>
          <Salin teks={teks} label="Salin teks babak" />
        </div>
      </div>
    </details>
  );
}
