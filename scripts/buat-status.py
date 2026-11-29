#!/usr/bin/env python3
"""Buat STATUS.md dari semua proyek/<slug>/proyek.yaml.

Pemakaian:
    python3 scripts/buat-status.py

STATUS.md jangan diedit manual: ubah tahap di proyek.yaml (atau lewat katalog), lalu jalankan skrip ini.
Ringkasan tahap dan batas (2 proyek di Aset dan di Rakit & render) dihitung gabungan semua akun;
daftar proyek dikelompokkan per akun (kolom `akun` di proyek.yaml, bawaan ulik-silam). Akun tanpa proyek tidak ditampilkan.
"""
import datetime
import glob
import json
import os
import re

TAHAP = ["Bank ide", "Brief", "Naskah terverifikasi", "Aset", "Rakit & render", "Tayang", "Evaluasi"]
BATAS = {"Aset": 2, "Rakit & render": 2}  # dihitung gabungan untuk semua akun
AKUN = ["ulik-silam", "ulik-malam"]
NAMA_AKUN = {"ulik-silam": "Ulik Silam", "ulik-malam": "Ulik Malam"}


def akun(p):
    """Akun proyek; tanpa kolom akun berarti ulik-silam."""
    return p.get("akun") or "ulik-silam"


def baca(path):
    data = {}
    for baris in open(path, encoding="utf-8"):
        m = re.match(r"^([a-z_]+):\s*(.*)$", baris.rstrip("\n"))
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


def main():
    akar = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    proyek = [baca(p) for p in sorted(glob.glob(os.path.join(akar, "proyek", "*", "proyek.yaml")))]
    out = [
        "# Papan produksi Ulik Silam",
        "",
        "Dibuat otomatis oleh `scripts/buat-status.py` dari `proyek/*/proyek.yaml`. Jangan diedit manual.",
        "",
        f"Diperbarui: {datetime.date.today().isoformat()} · {len(proyek)} proyek",
        "",
        "| Tahap | Jumlah | Batas |",
        "| --- | --- | --- |",
    ]
    for t in TAHAP:
        n = sum(1 for p in proyek if p.get("tahap") == t)
        batas = f"{n} / {BATAS[t]}" + (" (melebihi batas)" if n > BATAS[t] else "") if t in BATAS else "-"
        out.append(f"| {t} | {n} | {batas} |")
    akun_ada = AKUN + sorted({akun(p) for p in proyek} - set(AKUN))
    for a in akun_ada:
        milik = [p for p in proyek if akun(p) == a]
        if not milik:
            continue
        out += ["", f"## {NAMA_AKUN.get(a, a)}"]
        kolom = "Seri" if a == "ulik-malam" else "Lapisan"
        for t in TAHAP:
            isi = [p for p in milik if p.get("tahap") == t]
            if not isi:
                continue
            isi.sort(key=lambda p: str(p.get("tanggal_render") or ""), reverse=True)
            isi.sort(key=lambda p: p.get("prioritas") if isinstance(p.get("prioritas"), int) else 99)
            out += ["", f"### {t}", "", f"| Proyek | Judul | Format | {kolom} | Render | Views TikTok | Views Shorts |", "| --- | --- | --- | --- | --- | --- | --- |"]
            for p in isi:
                lap = p.get("seri") or "-" if a == "ulik-malam" else ", ".join(p.get("lapisan") or [])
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
