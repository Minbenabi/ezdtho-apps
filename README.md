# EZDTHO

Aplikasi web Google Apps Script untuk guru SMK Desa Tun Hussein Onn, Kuala Lumpur:
Jadual Saya, Relief, Jadual Guru (penjana + Grid Induk gaya aSc), RPH & RPT (AI), Sijil Berhenti Sekolah & Testimonial,
Surat Rasmi, Dokumen Lawatan, Minit, e-Minit Curai, Post-Mortem, Ulasan Murid, Pakej Program, Tempahan Bilik, Cadangan Guru dan Admin.

Dibangunkan oleh SistemGuru.My.

## Struktur

| Folder | Isi |
|---|---|
| `appsscript/` | Semua fail projek Apps Script (`Code.gs`, `*.gs`, `*.html`, `appsscript.json`) – salin ke editor Apps Script |
| `alat/` | Skrip Python untuk membina data jadual rasmi daripada PDF aSc Timetables |

## Tetapan (Script Properties – tidak disimpan dalam repo)

- `ANTHROPIC_API_KEY` – kunci AI (boleh ditetapkan melalui halaman Admin → 🔑 Kunci AI)
- `ADMIN_PIN` – PIN halaman Admin

`appsscript/HariJadiLalai.gs` (senarai hari jadi guru) tidak dimuat naik kerana mengandungi data peribadi.
Untuk menjalankan projek daripada repo ini, cipta fail itu dengan `var HARI_JADI_LALAI = [];`, atau isi hari jadi melalui halaman Admin.

## Kemas kini jadual rasmi daripada PDF aSc

```bash
python3 alat/baca_pdf_guru_asc.py JADUAL_GURU.pdf alat/guru.json
python3 alat/bina_jadual_rasmi.py
```

`bina_jadual_rasmi.py` menulis semula `appsscript/JadualRasmi.gs` (tajuk, tarikh berkuat kuasa dan peraturan rehat ditetapkan dalam skrip).

## Versi semasa

v3.31 – Jadual V1.2027 (berkuat kuasa 4 Januari 2027), notis jadual baharu dalam Relief, padanan nama guru, Grid Induk gaya aSc.
