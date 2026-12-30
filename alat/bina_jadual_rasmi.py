import json, re, sys, time
import os
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
g = json.load(open(S + 'alat/guru.json'))
lama = json.loads(re.search(r'var JADUAL_RASMI = (\{.*\});', open(S + 'appsscript/JadualRasmi.gs').read(), re.S).group(1))
jg = json.loads(re.search(r'var JG_SUBJEK = (\{.*?\});', open(S + 'appsscript/JadualData.html').read(), re.S).group(1))
PENUH = dict(jg)
for gg in lama['guru']:
    for b in gg['blok']: PENUH[b[3]] = b[4]
# daripada legenda PDF 2027 (kod baharu / ejaan baharu)
peta = {}
for _ in range(6):
    for x in g:
        C = set(b['kod'] for b in x['blok']) - {'PH'} - set(peta); N = set(x['legenda']) - {'Perhimpunan'} - set(peta.values())
        if len(C) == 1 and len(N) == 1: peta[C.pop()] = N.pop()
TAMBAH = {'GKT/SK': 'Grafik Komunikasi Teknikal / Sains Komputer', 'MM-KAA': 'Matematik (1 ABRAR)', 'AK': 'Asas Kelestarian', 'SM': 'Menservis Motor'}
for k, v in peta.items(): PENUH.setdefault(k, v)
PENUH.update(TAMBAH)
REHAT = {'3': 4}                     # T3 rehat selepas waktu 4; T4/T5 (dan lain) selepas waktu 6; rehat 30 minit
def mula(p, ting):
    sel = REHAT.get(ting, 6); return 450 + (p - 1) * 30 + (30 if p > sel else 0)
def ting(kls):
    m = re.match(r'(\d)', kls or ''); return m.group(1) if m else '3'   # bukan kelas: ikut masa pada tajuk lajur (T3)
guru = []; tiada = set()
for x in g:
    bl = sorted(x['blok'], key=lambda b: (b['d'], b['p']))
    gab = []
    for b in bl:
        t = ting(b['kelas']); sel = REHAT.get(t, 6)
        if gab:
            a = gab[-1]
            if a['d'] == b['d'] and a['kod'] == b['kod'] and a['kelas'] == b['kelas'] and a['bilik'] == b['bilik'] and a['p'] + a['len'] == b['p'] and not (a['p'] + a['len'] - 1 == sel) and b['kelas'] != 'Semua kelas':
                a['len'] += b['len']; continue
        gab.append(dict(b))
    out = []
    for b in gab:
        t = ting(b['kelas']); p, n = b['p'], b['len']
        if b['kod'] not in PENUH: tiada.add(b['kod'])
        out.append([b['d'], p, n, b['kod'], PENUH.get(b['kod'], b['kod']), b['kelas'], mula(p, t), mula(p + n - 1, t) + 30, b['bilik']])
    guru.append({'nama': x['nama'], 'blok': out})
J = {'tajuk': 'JADUAL WAKTU GURU SESI PAGI 2027 (V1.2027)', 'berkuatKuasa': '2027-01-04', 'sumber': 'Jadual V1.2027 (rasmi)', 'masaTerbit': int(time.time() * 1000), 'guru': guru}
hdr = ('/**\n * EZDTHO · Jadual waktu guru rasmi (V1.2027, berkuat kuasa 4 Januari 2027) – %d guru.\n'
       ' * Masa: mula 7:30, 30 minit sewaktu; rehat 30 minit – Ting. 3 selepas waktu 4 (9:30–10:00), Ting. 4 & 5 selepas waktu 6 (10:30–11:00).\n'
       ' * Digunakan oleh Jadual Saya, RPH & Relief sehingga jadual lebih baharu diterbitkan dari modul Jadual Guru.\n */\n') % len(guru)
open(S + 'appsscript/JadualRasmi.gs', 'w').write(hdr + 'var JADUAL_RASMI = ' + json.dumps(J, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('guru', len(guru), 'blok', sum(len(x['blok']) for x in guru), 'kod tanpa nama penuh:', tiada)
for x in guru[:2]: print(x['nama'], x['blok'])
