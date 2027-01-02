#!/usr/bin/env python3
"""alat/petang.json (daripada baca_pdf_guru_petang.py) + PDF → appsscript/JadualPetang.gs
Guna: python3 alat/bina_jadual_petang.py JADUAL_GURU_PETANG.pdf"""
import json, os, re, sys, time
import pdfplumber
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
r = json.load(open(A + 'alat/petang.json'))
PENUH = {'PH': 'Perhimpunan', 'BM': 'Bahasa Melayu', 'BI': 'Bahasa Inggeris', 'SC': 'Sains', 'MATE': 'Matematik', 'SEJ': 'Sejarah', 'GEO': 'Geografi',
         'PI': 'Pendidikan Islam', 'PI/PM': 'Pendidikan Islam / Pendidikan Moral', 'TND': 'Teknologi dan Digital', 'PK': 'Pembentukan Karakter',
         'RBT': 'Reka Bentuk dan Teknologi', 'PJ': 'Pendidikan Jasmani', 'PJPK': 'Pendidikan Jasmani dan Kesihatan', 'PSV': 'Pendidikan Seni Visual',
         'KI': 'Kaunseling Individu', 'IK': 'Intervensi Kerjaya', 'KK': 'Kaunseling Kelompok', 'PB': 'Pengurusan Bengkel', 'BA': 'Bahasa Arab', 'UQ': 'Ulumul Quran'}
# semak daripada legenda PDF (halaman dengan satu kod sahaja)
with pdfplumber.open(sys.argv[1]) as pdf:
    for g, p in zip(r['guru'], pdf.pages):
        baris = {}
        for w in p.extract_words():
            if 575 < w['top'] < 780 and w['x0'] < 320: baris.setdefault(round(w['top']), []).append(w['text'])
        nama = set(' '.join(v).title() for v in baris.values()) - {'Perhimpunan'}
        kod = set(b['kod'] for b in g['blok']) - {'PH'}
        if len(kod) == 1 and len(nama) == 1 and list(kod)[0] not in PENUH: PENUH[list(kod)[0]] = list(nama)[0]
L = {l['w']: l for l in r['lajur']}
guru, tiada = [], set()
for g in r['guru']:
    bl = []
    for b in sorted(g['blok'], key=lambda b: (b['d'], b['p'])):
        if b['kod'] not in PENUH: tiada.add(b['kod'])
        bl.append([b['d'], b['p'], b['len'], b['kod'], PENUH.get(b['kod'], b['kod']), b['kelas'], L[b['p']]['mula'], L[b['p'] + b['len'] - 1]['tamat'], b['bilik']])
    guru.append({'nama': re.sub(r'\s+', ' ', g['nama']).strip(), 'blok': bl})
J = {'tajuk': 'JADUAL WAKTU GURU SESI PETANG 2027', 'berkuatKuasa': '2027-01-04', 'sumber': 'Jadual Sesi Petang 2027 (rasmi)', 'sesi': 'petang',
     'masaTerbit': int(time.time() * 1000), 'lajur': [{'w': l['w'], 'label': l['label'], 'masa': l['masa'], 'mula': l['mula'], 'tamat': l['tamat']} for l in r['lajur']], 'guru': guru}
hdr = ('/**\n * EZDTHO · Jadual waktu guru SESI PETANG 2027 (berkuat kuasa 4 Januari 2027) – %d guru.\n'
       ' * Lajur: 1A, 2A, 3A (10:30–12:00), 1–7 (12:15–3:30), REHAT 3:30–4:00, 8–12 (4:00–6:30). Waktu dinombor berturut 1–15 (lihat lajur).\n'
       ' * Jumaat: rehat 4:45–5:15 (rehat & solat Asar); Isnin–Khamis: solat Asar 6:30–6:45.\n */\n') % len(guru)
open(A + 'appsscript/JadualPetang.gs', 'w').write(hdr + 'var JADUAL_PETANG = ' + json.dumps(J, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('petang:', len(guru), 'guru,', sum(len(g['blok']) for g in guru), 'blok; kod tanpa nama penuh:', tiada)
