#!/usr/bin/env python3
"""Buat STATUS.md dari semua proyek/<slug>/proyek.yaml.

Pemakaian:
    python3 scripts/buat-status.py

STATUS.md jangan diedit manual: ubah tahap di proyek.yaml (atau lewat katalog), lalu jalankan skrip ini.
Ringkasan tahap dan batas (2 proyek di Aset dan di Rakit & render) dihitung gabungan semua akun;
daftar proyek dikelompokkan per kanal (kolom `akun` di proyek.yaml, kosong = kanal bawaan; daftar kanal dari
kanal/*/kanal.json lewat scripts/kanal.py). Kanal tanpa proyek tidak ditampilkan.
Kanal berkontrak episode (kanal.json kontrak.varian) menampilkan seri dan episode (seri/<slug-seri>/seri.yaml, kolom
`seri` dan `episode` di proyek.yaml), termasuk seri di seri/ yang belum punya proyek episode.
"""
import datetime
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kanal  # noqa: E402

TAHAP = ["Bank ide", "Brief", "Naskah terverifikasi", "Aset", "Rakit & render", "Tayang", "Evaluasi"]
BATAS = {"Aset": 2, "Rakit & render": 2}  # dihitung gabungan untuk semua akun
AKUN = kanal.ID
NAMA_AKUN = kanal.NAMA


def akun(p):
    """Kanal proyek; tanpa kolom akun berarti kanal bawaan."""
    return p.get("akun") or kanal.BAWAAN


def episode(a):
    """Kanal berkontrak episode: tabel memakai kolom Seri dan bagian Seri."""
    return kanal.varian(a) == "episode"


def gabungan(p):
    """Proyek gabungan seri (format Gabungan): merakit video bagian yang sudah ada."""
    return p.get("format") == "Gabungan"


def label_gabungan(p):
    n = len(p.get("bagian") or [])
    return f"Gabungan · {n} " + kanal.satuan_gabungan(akun(p))


def baca(path):
    data = {}
    for baris in open(path, encoding="utf-8"):
        m = re.match(r"^([a-zA-Z_]+):\s*(.*)$", baris.rstrip("\n"))
        if not m:
            continue
        k, v = m.groups()
        if v.startswith("[") or v.startswith('"') or v.startswith("{"):
            try:
                data[k] = json.loads(v)
                continue
            except ValueError:
                pass
        data[k] = None if v == "null" else int(v) if re.fullmatch(r"-?\d+", v) else v
    return data


def baca_seri(akar):
    """Seri dari seri/<slug>/seri.yaml, berkunci slug."""
    hasil = {}
    for f in sorted(glob.glob(os.path.join(akar, "seri", "*", "seri.yaml"))):
        slug = os.path.basename(os.path.dirname(f))
        d = baca(f)
        d["slug"] = slug
        d["nama"] = d.get("nama") or slug
        hasil[slug] = d
    return hasil


def cari_seri(seri, kunci):
    """Seri dari slug atau nama (proyek lama menulis nama seri di kolom seri)."""
    if not kunci:
        return None
    k = str(kunci).strip().lower()
    for s in seri.values():
        if s["slug"] == k or str(s["nama"]).lower() == k:
            return s
    return None


def kanal_seri(s, proyek):
    """Kanal seri: kolom kanal di seri.yaml, lalu kanal bagian pertamanya, lalu kanal berkontrak episode pertama."""
    if s.get("kanal"):
        return s["kanal"]
    for p in proyek:
        if p.get("seri") == s["slug"] and not gabungan(p):
            return akun(p)
    return next((k for k in AKUN if episode(k)), kanal.BAWAAN)


def label_seri(p, seri):
    """`Nama Seri · Ep n/N` untuk tabel kanal berkontrak episode."""
    s = cari_seri(seri, p.get("seri"))
    nama = s["nama"] if s else (p.get("seri") or "")
    if not nama:
        return "-"
    ep = p.get("episode")
    jumlah = s.get("jumlah") if s else None
    return f"{nama} · Ep {ep if ep is not None else '?'}" + (f"/{jumlah}" if jumlah else "")


def main():
    akar = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    proyek = [baca(p) for p in sorted(glob.glob(os.path.join(akar, "proyek", "*", "proyek.yaml")))]
    seri = baca_seri(akar)
    out = [
        "# Papan produksi " + NAMA_AKUN.get(kanal.BAWAAN, ""),
        "",
        "Dibuat otomatis oleh `scripts/buat-status.py` dari `proyek/*/proyek.yaml`. Jangan diedit manual.",
        "",
        f"Diperbarui: {datetime.date.today().isoformat()} · {len(proyek)} proyek",
        "",
        "| Tahap | Jumlah | Batas |",
        "| --- | --- | --- |",
    ]
    for t in TAHAP:
        jumlah = sum(1 for p in proyek if p.get("tahap") == t)
        # Proyek gabungan hanya merakit video yang sudah ada: tidak dihitung ke batas kerja.
        n = sum(1 for p in proyek if p.get("tahap") == t and not gabungan(p))
        batas = f"{n} / {BATAS[t]}" + (" (melebihi batas)" if n > BATAS[t] else "") if t in BATAS else "-"
        out.append(f"| {t} | {jumlah} | {batas} |")
    akun_ada = AKUN + sorted({akun(p) for p in proyek} - set(AKUN))
    for a in akun_ada:
        milik = [p for p in proyek if akun(p) == a]
        seri_kanal = {k: s for k, s in seri.items() if kanal_seri(s, proyek) == a}
        if not milik and not (episode(a) and seri_kanal):
            continue
        out += ["", f"## {NAMA_AKUN.get(a, a)}"]
        if episode(a) and seri_kanal:
            out += ["", "### Seri", "", "| Seri | Jenis | Template | Episode berproyek | Status |", "| --- | --- | --- | --- | --- |"]
            for s in seri_kanal.values():
                ep = sorted(p.get("episode") for p in milik if cari_seri(seri, p.get("seri")) is s and isinstance(p.get("episode"), int))
                ada = ", ".join(str(n) for n in ep) if ep else "belum ada"
                out.append(f"| {s['nama']} (`seri/{s['slug']}`) | {s.get('jenis') or '-'} | {s.get('template') or '-'} | {ada} dari {s.get('jumlah') or '?'} | {s.get('status') or '-'} |")
        kolom = "Seri" if episode(a) else "Lapisan"
        for t in TAHAP:
            isi = [p for p in milik if p.get("tahap") == t]
            if not isi:
                continue
            isi.sort(key=lambda p: str(p.get("tanggal_render") or ""), reverse=True)
            isi.sort(key=lambda p: p.get("prioritas") if isinstance(p.get("prioritas"), int) else 99)
            if episode(a):
                # per seri, lalu nomor episode
                isi.sort(key=lambda p: (label_seri(p, seri).split(" · ")[0], p.get("episode") if isinstance(p.get("episode"), int) else 99))
            out += ["", f"### {t}", "", f"| Proyek | Judul | Format | {kolom} | Render | Views TikTok | Views Shorts |", "| --- | --- | --- | --- | --- | --- | --- |"]
            for p in isi:
                lap = label_gabungan(p) if gabungan(p) else label_seri(p, seri) if episode(a) else ", ".join(p.get("lapisan") or [])
                vt = (p.get("metrik_tiktok") or {}).get("views") if isinstance(p.get("metrik_tiktok"), dict) else None
                vs = (p.get("metrik_shorts") or {}).get("views") if isinstance(p.get("metrik_shorts"), dict) else None
                f = lambda v: f"{v:,}".replace(",", ".") if isinstance(v, int) else "-"
                pr = p.get("prioritas")
                judul = f"{p.get('judul')} (prioritas {pr})" if isinstance(pr, int) else p.get("judul")
                out.append(f"| {p.get('slug')} | {judul} | {p.get('format')} | {lap} | {p.get('tanggal_render') or '-'} | {f(vt)} | {f(vs)} |")
    open(os.path.join(akar, "STATUS.md"), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
    print(f"STATUS.md: {len(proyek)} proyek")


if __name__ == "__main__":
    main()
