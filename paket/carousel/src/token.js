// Warna dan keluarga huruf carousel diturunkan dari tokens.json merek kanal proyek (merek/<kanal>/tokens.json),
// bukan ditulis ulang di sini. Fungsi murni: siapkan.mjs memanggilnya di Node dan mengirim hasilnya lewat data.merek.

/** Variabel CSS akar slide (--c-<token>, --cs-serif, --cs-sans) dari tokens.json; `mode` = kunci nilai berganda. */
export function gayaAkar(tokens, mode = 'malam') {
  const daftar = tokens.color.tokens;
  const nilai = (nama) => {
    const t = daftar.find((x) => x.name === nama);
    if (!t) return undefined;
    const v = typeof t.value === 'object' ? t.value[mode] : t.value;
    const ref = typeof v === 'string' && v.match(/^\{(.+)\}$/);
    return ref ? nilai(ref[1]) : v;
  };
  return {
    ...Object.fromEntries(daftar.map((t) => [`--c-${t.name}`, nilai(t.name)])),
    '--cs-serif': tokens.type.families.serif,
    '--cs-sans': tokens.type.families.sans,
  };
}

export const WARNA_LAPISAN = { Sejarah: 'var(--c-lapis-sejarah)', Legenda: 'var(--c-lapis-legenda)', Mitos: 'var(--c-lapis-mitos)', Rekaan: 'var(--c-lapis-rekaan)' };
