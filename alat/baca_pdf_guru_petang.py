#!/usr/bin/env python3
"""Baca PDF jadual guru SESI PETANG (aSc Timetables, format SMK DTHO 2027) → JSON.

Lajur: 1A, 2A, 3A, 1–7, REHAT, 8–12 (masa tertera di bawah label). Waktu dinombor berturut (1A=1 … 12=15, REHAT dilangkau).
Guna: python3 alat/baca_pdf_guru_petang.py JADUAL_GURU_PETANG.pdf alat/petang.json
"""
import json, re, sys
import pdfplumber

HARI = ['ISNIN', 'SELASA', 'RABU', 'KHAMIS', 'JUMAAT']
MASA_RE = re.compile(r'^\d{1,2}[.:]\d{2}')


def jam(t, petang=True):
    """'1:30' → minit (jam 1–7 dianggap petang)"""
    h, m = map(int, re.split(r'[.:]', t)[:2])
    if petang and h < 8: h += 12
    return h * 60 + m


def baca(fn):
    out, lajur_meta = [], None
    with pdfplumber.open(fn) as pdf:
        for pi, p in enumerate(pdf.pages):
            W = p.extract_words(extra_attrs=['size'])
            nama = ' '.join(w['text'] for w in W if 65 < w['top'] < 92 and w['size'] > 12)
            V = [l for l in p.lines if abs(l['x0'] - l['x1']) < .6]
            H = sorted(set(round(l['top'], 1) for l in p.lines if abs(l['top'] - l['bottom']) < .6))
            kol = sorted(set(round(l['x0'], 1) for l in V if l['top'] < 125 and l['bottom'] > 130))
            lab = [w for w in W if 112 < w['top'] < 126]
            msa = [w for w in W if 126 < w['top'] < 134]
            cols = []
            for a, b in zip(kol, kol[1:]):
                t = [w['text'] for w in lab if a < (w['x0'] + w['x1']) / 2 < b]
                m = ' '.join(w['text'] for w in msa if a < (w['x0'] + w['x1']) / 2 < b).replace(' ', '')
                cols.append({'x0': a, 'x1': b, 'label': t[0] if t else '', 'masa': m})
            cols = [c for c in cols if c['label']]
            n = 0
            for c in cols:
                if c['label'].upper() == 'REHAT': c['w'] = None
                else: n += 1; c['w'] = n
            meta = [{'w': c['w'], 'label': c['label'], 'masa': c['masa'], 'mula': jam(c['masa'].split('-')[0]), 'tamat': jam(c['masa'].split('-')[1])} for c in cols if c['w']]
            if lajur_meta is None: lajur_meta = meta
            baris = [(HARI.index(w['text'].upper()), w['top']) for w in W if w['text'].upper() in HARI and w['x0'] < 95]
            Ys = [y for y in H if 133 < y < 400]
            blok = []
            for d, yt in baris:
                atas = max(y for y in Ys if y <= yt + 1); bawah = min(y for y in Ys if y > yt + 1)
                xs = sorted(set(round(l['x0'], 1) for l in V if l['top'] <= atas + 1 and l['bottom'] >= bawah - 1))
                xs = [x for x in xs if x >= kol[0] - 1]
                for a, b in zip(xs, xs[1:]):
                    ww = sorted([w for w in W if a < w['x0'] < b - 1 and atas < w['top'] < bawah - 2], key=lambda w: (round(w['top']), w['x0']))
                    if not ww: continue
                    dalam = [c for c in cols if c['x0'] >= a - 1 and c['x1'] <= b + 1 and c['w']]
                    if not dalam: continue
                    ww = [w for w in ww if not MASA_RE.match(w['text']) and not re.match(r'^[-–]$', w['text']) and not re.match(r'^\d{1,2}[.:]\d{2}(PM|AM)?', w['text'], re.I)]
                    if not ww: continue
                    besar = [w for w in ww if w['size'] >= 7.5]; kecil = [w for w in ww if w['size'] < 7.5]
                    # kod subjek = perkataan besar paling atas yang bukan kelas (cth SC, PI/PM, S.AKUA); bilik = teks kecil (cth M2)
                    calon = [w for w in besar if not re.match(r'^\d', w['text'])] or besar or ww
                    kodw = min(calon, key=lambda w: (round(w['top']), w['x0']))
                    kod = kodw['text']
                    rest = ' '.join(w['text'] for w in (besar or ww) if w is not kodw)
                    bilik = ''.join(w['text'] for w in kecil if w is not kodw and re.match(r'^[A-Z]{1,3}\d$', w['text']))
                    kls = re.sub(r'\s*/\s*', '/', rest); kls = re.sub(r'(\d)\s+([A-Z])', r'\1\2', kls.upper()).strip()
                    kls = '/'.join(x for x in re.split(r'[/\s]+', kls) if re.match(r'^\d[A-Z]+$', x))
                    if kod.upper() == 'PH': kls = 'Semua kelas'
                    blok.append({'d': d, 'p': dalam[0]['w'], 'len': dalam[-1]['w'] - dalam[0]['w'] + 1, 'kod': kod.upper(), 'kelas': kls, 'bilik': bilik})
            tot = [w for w in W if 555 < w['top'] < 575 and w['x0'] > 300 and re.match(r'^\d+$', w['text'])]
            out.append({'hal': pi + 1, 'nama': nama, 'blok': blok, 'jumlah': int(tot[0]['text']) if tot else None})
    return {'lajur': lajur_meta, 'guru': out}


if __name__ == '__main__':
    r = baca(sys.argv[1]); json.dump(r, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    beza = [g['nama'] for g in r['guru'] if g['jumlah'] is not None and g['jumlah'] != sum(b['len'] for b in g['blok'])]
    print(len(r['guru']), 'guru ·', len(r['lajur']), 'lajur · jumlah tak sepadan:', beza)
