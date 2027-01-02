import pdfplumber, json, sys, re
HARI = ['Isnin','Selasa','Rabu','Khamis','Jumaat']
def baca(fn):
    out = []
    with pdfplumber.open(fn) as pdf:
        for pi, p in enumerate(pdf.pages):
            W = p.extract_words(extra_attrs=['size'])
            nama = ' '.join(w['text'] for w in W if 35 < w['top'] < 60 and w['size'] > 15)
            # tajuk lajur
            kep = [w for w in W if 70 < w['top'] < 90 and w['size'] > 12]
            V = [l for l in p.lines if abs(l['x0'] - l['x1']) < .6]
            H = sorted(set(round(l['top'], 1) for l in p.lines if abs(l['top'] - l['bottom']) < .6))
            # baris hari
            baris = []
            for w in W:
                if w['text'] in HARI and w['x0'] < 95: baris.append((HARI.index(w['text']), w['top']))
            Ys = [y for y in H if 105 < y < 470]
            # sempadan lajur dari garisan menegak penuh tajuk (y 72-110)
            kol = sorted(set(round(l['x0'], 1) for l in V if l['top'] < 80 and l['bottom'] > 100))
            if len(kol) < 10:
                kol = sorted(set(round(l['x0'], 1) for l in V if l['top'] >= 105))
            # label setiap lajur
            lab = []
            for a, b in zip(kol, kol[1:]):
                t = [w['text'] for w in kep if a < (w['x0'] + w['x1']) / 2 < b]
                lab.append(t[0] if t else '')
            blok = []
            for d, yt in baris:
                atas = max(y for y in Ys if y <= yt + 1); bawah = min(y for y in Ys if y > yt + 1)
                xs = sorted(set(round(l['x0'], 1) for l in V if l['top'] <= atas + 1 and l['bottom'] >= bawah - 1 and l['x0'] > kol[0] + 1)) 
                xs = [kol[0]] + [x for x in xs if x > kol[0] + 1]
                for a, b in zip(xs, xs[1:]):
                    ww = [w for w in W if a < w['x0'] < b - 1 and atas < w['top'] < bawah - 2]
                    if not ww: continue
                    cols = [lab[i] for i, (c1, c2) in enumerate(zip(kol, kol[1:])) if c1 >= a - 1 and c2 <= b + 1]
                    per = [int(c) for c in cols if c.isdigit()]
                    if not per: continue
                    besar = sorted([w for w in ww if w['size'] > 10], key=lambda w: (round(w['top']), w['x0']))
                    kecil = [w for w in ww if w['size'] <= 10]
                    tok = [w['text'] for w in besar]
                    kod = tok[0] if tok else ''; rest = tok[1:]
                    ada_digit = any(re.search(r'\d', t) for t in rest)
                    # kod terbalut: 'PI/' + 'PM', atau 'GKT' + 'SK' sebelum kelas bernombor
                    while rest and ada_digit and not re.search(r'\d', rest[0]):
                        kod = kod + ('' if kod.endswith('/') else '/') + rest.pop(0)
                    if (kod.endswith('/') or kod.endswith('-')) and rest and not re.search(r'\d', rest[0]): kod += rest.pop(0)
                    kod = kod.rstrip('/')
                    kls = ' '.join(rest)
                    kls = re.sub(r'/\s+', '/', kls); kls = re.sub(r'\s+', '/', kls.strip())
                    if re.search(r'\d', kls):                         # bahagian tanpa nombor (cth PM) milik kod subjek
                        bah = kls.split('/'); tambah = [x for x in bah if x and not re.search(r'\d', x)]
                        kls = '/'.join(x for x in bah if re.search(r'\d', x))
                        for t in tambah:
                            if t not in kod.split('/'): kod += '/' + t
                    else: kls = ''                                    # blok bukan PdP (PBT, KI, IK…) – label nama guru
                    if kod == 'PH' or len(kecil) > 3: kls = 'Semua kelas'; bilik = ''
                    else: bilik = ''.join(w['text'] for w in kecil)
                    blok.append({'d': d, 'p': min(per), 'len': max(per) - min(per) + 1, 'kod': kod, 'kelas': kls, 'bilik': bilik, 'cols': cols})
            leg = {}
            for w in W:
                if 480 < w['top'] < 570 and w['x0'] < 280 and w['size'] < 10: leg.setdefault(round(w['top']), []).append(w['text'])
            out.append({'hal': pi + 1, 'nama': nama, 'blok': blok, 'legenda': sorted(set(' '.join(v) for v in leg.values()))})
    return out
if __name__ == '__main__':
    r = baca(sys.argv[1]); json.dump(r, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    print(len(r), 'halaman')
    for g in r[:3]: print(g['nama'], [(b['d'], b['p'], b['len'], b['kod'], b['kelas'], b['bilik']) for b in g['blok']])
