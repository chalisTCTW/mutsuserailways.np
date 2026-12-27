"""2.34.0：光瀨郡南部（汐崎市・榛川町・磯島町）的公車 20xx／21xx／22xx。榛川站沒有公路，不設站牌。
python3 add20.py in.json snapshot.json out.json，之後跑 layout.py。"""
import json, math, sys

src, snap, out = sys.argv[1], sys.argv[2], sys.argv[3]
B = json.load(open(src, encoding='utf-8'))
S = json.load(open(snap, encoding='utf-8'))['data']['stations']
ST = {s['name'].split('|')[0]: ((s['position1']['x'] + s['position2']['x']) / 2, (s['position1']['z'] + s['position2']['z']) / 2) for s in S}
P, R = B['stops'], B['routes']
SPEED = 260
EN = {'汐崎': 'Shiozaki', '上羽伊島': 'Kamiha-Ijima', '子見': 'Komi', 'ラベンダー': 'Lavender', '衣川': 'Kinugawa', '浦津': 'Uratsu', '荒木': 'Araki', '本磯島': 'Hon-Isoshima', '天鳥福山': 'Tentori-Fukuyama', '室嶺': 'Muromine', '寺岩': 'Teraiwa', '御笠市': 'Mikasa-shi', '三浦': 'Miura', '三浦海岸': 'Miura-kaigan', '花宮天照': 'Hanamiya-Tensho', '荒村': 'Aramura',
      '照宮': 'Terunomiya', '綾野': 'Ayano', '雲中瀬': 'Kumonakase', '鷹田': 'Takada', '鷹田団地前': 'Takada-Danchi', '佐日原': 'Sahihara'}

def sp(name):
    if name not in P:
        x, z = ST[name]; P[name] = {'x': round(x) + 30, 'z': round(z) + 30, 'en': EN[name], 'st': name}
    return name

def leg(a, b, names, via=None):
    pts = [a] + (via or []) + [b]
    seg = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]; L = sum(seg)
    res = []
    for k, (nm, en) in enumerate(names, 1):
        d = L * k / (len(names) + 1); acc = 0
        for i, s in enumerate(seg):
            if d <= acc + s or i == len(seg) - 1:
                t = (d - acc) / s; p, q = pts[i], pts[i + 1]
                assert nm not in P, nm
                P[nm] = {'x': round(p[0] + (q[0] - p[0]) * t), 'z': round(p[1] + (q[1] - p[1]) * t), 'en': en}
                res.append(nm); break
            acc += s
    return res

def end(nm, en, xy):
    assert nm not in P, nm
    P[nm] = {'x': round(xy[0]), 'z': round(xy[1]), 'en': en}; return nm

def route(no, hub, stops, minor=False, loop=False, name=''):
    ring = stops + ([stops[0]] if loop else [])
    t = [max(1, round(math.dist((P[a]['x'], P[a]['z']), (P[b]['x'], P[b]['z'])) / SPEED)) for a, b in zip(ring, ring[1:])]
    r = {'no': no, 'hub': hub, 'loop': loop, 'express': False, 'name': name, 'stops': stops, 't': t}
    if minor: r.update(hw=60, minor=True)
    R[:] = [x for x in R if x['no'] != no] + [r]

if not any(r['no'] == '2001' for r in R):
    SZ, II, KO, LV, KG = ST['汐崎'], ST['上羽伊島'], ST['子見'], ST['ラベンダー'], ST['衣川']
    UR, AK, HI, FK, MR, TI = ST['浦津'], ST['荒木'], ST['本磯島'], ST['天鳥福山'], ST['室嶺'], ST['寺岩']
    sz = sp('汐崎')
    route('2001', '汐崎', [sz] + leg(SZ, (-11700, 19900), [('汐崎本町', 'Shiozaki-honmachi'), ('汐崎市役所前', 'Shiozaki City Hall'), ('港町', 'Minatomachi'), ('汐崎漁協前', 'Shiozaki Fishery Co-op'), ('汐崎漁市場前', 'Shiozaki Fish Market')], [(-11650, 19200)])
          + [end('汐崎港', 'Shiozaki Port', (-11700, 19900))], name='汐崎港線')
    route('2002', '汐崎', [sz] + leg(SZ, TI, [('汐崎北口', 'Shiozaki-kitaguchi'), ('汐崎高校前', 'Shiozaki High School'), ('寺岩口', 'Teraiwa-guchi')], [(-11300, 18100)])
          + [sp('寺岩')] + leg(TI, MR, [('寺岩小學校前', 'Teraiwa Elementary School'), ('木戸', 'Kido'), ('室嶺南', 'Muromine-minami')], [(-10500, 17200)]) + [sp('室嶺')])
    route('2004', '汐崎', [sz] + leg(SZ, II, [('汐崎西', 'Shiozaki-nishi'), ('浜町', 'Hamamachi'), ('湖畔公園前', 'Kohan Park'), ('伊島東', 'Ijima-higashi')], [(-12600, 19000)])
          + [sp('上羽伊島')] + leg(II, (-14000, 20300), [('伊島小學校前', 'Ijima Elementary School')]) + [end('伊島漁港', 'Ijima Fishing Port', (-14000, 20300))], name='湖岸線')

    kg = sp('衣川')
    route('2101', '衣川', [kg] + leg(KG, LV, [('衣川東', 'Kinugawa-higashi'), ('湖畔ホテル前', 'Kohan Hotel')], [(-19400, 21300)])
          + [sp('ラベンダー')] + leg(LV, KO, [('ラベンダー東', 'Lavender-higashi'), ('榛川町役場前', 'Harukawa Town Office'), ('榛川温泉', 'Harukawa Onsen'), ('上榛川', 'Kami-Harukawa'), ('子見西', 'Komi-nishi')], [(-17500, 19400), (-16300, 19300), (-15600, 19400)])
          + [sp('子見')], name='衣川－子見')
    route('2102', '衣川', [kg] + ['衣川東', '湖畔ホテル前'] + [sp('ラベンダー')] + leg(LV, (-18200, 19500), [('ラベンダー花田入口', 'Lavender Fields Entrance')]) + [end('ラベンダー花田', 'Lavender Fields', (-18200, 19500))], minor=True, name='ラベンダー花田線')
    route('2103', '衣川', [kg] + leg(KG, (-21900, 21800), [('衣川上町', 'Kinugawa-kamimachi'), ('衣川小學校前', 'Kinugawa Elementary School'), ('奥衣川', 'Oku-Kinugawa')])
          + [end('衣川峠', 'Kinugawa Pass', (-21900, 21800))], minor=True)

    hi = sp('本磯島')
    route('2201', '本磯島', [hi] + leg(HI, UR, [('本磯島東口', 'Hon-Isoshima-higashiguchi')]) + [sp('浦津')]
          + ['湯ノ沢四丁目'] + [sp('荒木')]
          + leg(AK, (-6300, 11300), [('荒木団地中央', 'Araki Danchi')]) + [end('荒木団地', 'Araki Danchi North', (-6300, 11300))])
    route('2202', '本磯島', [hi] + leg(HI, FK, [('磯島中學校前', 'Isoshima Junior High School'), ('福山北', 'Fukuyama-kita')], [(-8700, 14100)])
          + [sp('天鳥福山')] + leg(FK, MR, [('福山南', 'Fukuyama-minami'), ('室嶺東', 'Muromine-higashi')], [(-9100, 15600)]) + [sp('室嶺')]
          + ['室嶺南', '木戸', '寺岩小學校前'] + [sp('寺岩')])
    route('2203', '本磯島', [hi] + leg(HI, (-7600, 13900), [('磯島町役場前', 'Isoshima Town Office'), ('磯島本町', 'Isoshima-honmachi'), ('磯島神社前', 'Isoshima Shrine')], [(-8100, 13600)])
          + [end('磯島港', 'Isoshima Port', (-7600, 13900))], name='磯島港線')
    route('2204', '本磯島', [hi] + leg(HI, (-9800, 12600), [('磯島小學校前', 'Isoshima Elementary School'), ('松林', 'Matsubayashi')], [(-9200, 12900)])
          + [end('磯島海岸', 'Isoshima Beach', (-9800, 12600))], minor=True)

_k = lambda c: '一' <= c <= '鿿'
bad = []
for nm, v in P.items():
    if v.get('st'): continue
    for z in ST:
        for part in z.split('/'):
            for stem in [part] + ([part[:2]] if len(part) >= 3 and all(_k(c) for c in part[:2]) else []):
                if len(stem) >= 2 and stem not in ('中央', '病院', '病院前', '大學', '公園', '高校', '團地') and stem in nm:
                    near = min(math.dist((v['x'], v['z']), qq) for zz, qq in ST.items() if stem in zz)
                    if near > 2000: bad.append((nm, stem, round(near)))
print('stem violations:', sorted(set(bad)))
B['anchors'] = sorted(set(B.get('anchors', [])) | {'寺岩', '室嶺', '上羽伊島', 'ラベンダー', '子見', '浦津', '荒木', '天鳥福山'})
B['v'] = '2.34.0'
json.dump(B, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print([(r['no'], len(r['stops']), sum(r['t'])) for r in R if r['no'][:2] in ('20', '21', '22')])
