"""Registri kanal untuk skrip Python: kanal/<id>/kanal.json (sama dengan paket/kanal, tanpa validasi token).

Kanal sah = folder kanal/<id>/ yang punya kanal.json dan merek/<id>/tokens.json, diurutkan menurut `urutan` lalu nama.
"""
import glob
import json
import os
import re

# ULIK_AKAR menimpa akar repo (sama dengan paket/kanal; dipakai uji kanal baru).
AKAR = os.path.abspath(os.environ.get("ULIK_AKAR") or os.path.join(os.path.dirname(__file__), ".."))


def muat(akar=AKAR):
    hasil = []
    for f in sorted(glob.glob(os.path.join(akar, "kanal", "*", "kanal.json"))):
        kid = os.path.basename(os.path.dirname(f))
        if not os.path.exists(os.path.join(akar, "merek", kid, "tokens.json")):
            continue
        try:
            k = json.load(open(f, encoding="utf-8"))
        except ValueError:
            continue
        k["id"] = kid
        hasil.append(k)
    hasil.sort(key=lambda k: (k.get("urutan", 99), k.get("nama", "")))
    return hasil


KANAL = muat()
ID = [k["id"] for k in KANAL]
BAWAAN = next((k["id"] for k in KANAL if k.get("bawaan")), ID[0] if ID else None)
NAMA = {k["id"]: k.get("nama", k["id"]) for k in KANAL}


def cari(kid):
    return next((k for k in KANAL if k["id"] == kid), None)


def varian(kid):
    """Varian kontrak KONSEP.md kanal: "pov" (bawaan) atau "episode"."""
    return ((cari(kid) or {}).get("kontrak") or {}).get("varian", "pov")


def satuan_gabungan(kid):
    """Sebutan bagian di video gabungan (kanal.json video.satuanGabungan), huruf kecil."""
    return (((cari(kid) or {}).get("video") or {}).get("satuanGabungan") or "Bagian").lower()


def akun_dari_konsep(md):
    """Kanal dari baris Akun di Ringkasan KONSEP.md (nama kanal), cadangannya awalan judul dokumen kanal
    berkontrak episode (kontrak.judulKonsep). None bila keduanya tidak ada (proyek.yaml tanpa akun = kanal bawaan).
    Nama di baris Akun yang tidak cocok dengan kanal mana pun dikembalikan sebagai slug (bukan id sah)."""
    m = re.search(r"^\|\s*Akun\s*\|\s*([^|]+?)\s*\|", md, re.M)
    if m:
        rapat = lambda s: re.sub(r"[\s-]+", "", s.lower())
        for k in KANAL:
            if rapat(k.get("nama", "")) == rapat(m.group(1)):
                return k["id"]
        return re.sub(r"\s+", "-", m.group(1).strip().lower())
    for k in KANAL:
        kontrak = k.get("kontrak") or {}
        if kontrak.get("varian") == "episode" and re.search("^" + re.escape(kontrak.get("judulKonsep", "\0")), md, re.M):
            return k["id"]
    return None


def judul_konsep():
    """Awalan judul dokumen KONSEP.md semua kanal (tanpa "# ")."""
    return [(k.get("kontrak") or {}).get("judulKonsep", "")[2:].strip() for k in KANAL if (k.get("kontrak") or {}).get("judulKonsep")]
