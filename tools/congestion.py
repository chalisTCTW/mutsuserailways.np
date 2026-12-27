"""混雜率推估：data/snapshot.json + data/ridership.json → data/congestion.json
用法：python tools/congestion.py
"""
import json, collections, heapq, math, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
snap = json.load(open(os.path.join(ROOT, 'data/snapshot.json'), encoding='utf-8'))
rid = json.load(open(os.path.join(ROOT, 'data/ridership.json'), encoding='utf-8'))
d = snap['data']
RS = rid['stations']; VOL = rid['tierDaily']; TGT = rid['zoneInShare']; KM1, KM2 = rid['expressKm']
DAYMS = 86400000

pid = {p['id']: p for p in d['platforms']}
stl = [s for s in d['stations'] if s.get('transportMode', 'TRAIN') == 'TRAIN']
def stof(p):
    x, z = p['position1']['x'], p['position1']['z']
    for s in stl:
        x1, x2 = sorted([s['position1']['x'], s['position2']['x']]); z1, z2 = sorted([s['position1']['z'], s['position2']['z']])
        if x1 <= x <= x2 and z1 <= z <= z2: return s
pst = {i: stof(p) for i, p in pid.items()}
nameOf = lambda s: s['name'].split('|')[0]
pos = {nameOf(s): ((s['position1']['x'] + s['position2']['x']) / 2, (s['position1']['z'] + s['position2']['z']) / 2) for s in stl}
sidOf = {nameOf(s): str(s['id']) for s in stl}
rn = {r['id']: r['name'].split('|')[0].strip() for r in d['routes']}
sid = {s['id']: s for s in d['sidings']}
dep = {x['id']: x for x in d['depots']}
isE = lambda r: r.startswith('特急') or r.startswith('万瀨高速')
def capc(r):
    if r.startswith('特急'): return 60
    if '單軌' in r: return 90
    if r.startswith('万瀨高速'): return 75
    if r.startswith('神楽') or r.startswith('高之川'): return 120
    return 140

bydepot = collections.defaultdict(list)
for s in snap['schedule']['sidings']: bydepot[s['depot']].append(s)
trains = []
for did, sl in bydepot.items():
    dp = dep.get(did)
    if not dp or not dp.get('useRealTime'): continue
    for k, T0 in enumerate(sorted(dp['realTimeDepartures'])):
        s = sl[k % len(sl)]
        cars = max(1, len(sid[s['siding']]['vehicleCars'])) if s['siding'] in sid else 4
        for t in s['trips']:
            r = rn.get(t['route'], '?'); ev = []
            for idx, p, a, b in t['stops']:
                st = pst.get(p)
                if st and nameOf(st) in RS: ev.append((nameOf(st), (T0 + a) % DAYMS, (T0 + b) % DAYMS))
            if len(ev) > 1:
                trains.append(dict(key=f"{did}|{T0 // 1000}|{t['route']}", route=r, rid=str(t['route']), cap=cars * capc(r), ev=ev))

edges = {'C': collections.defaultdict(list), 'E': collections.defaultdict(list)}
for ti, tr in enumerate(trains):
    ev = tr['ev']; c = 'E' if isE(tr['route']) else 'C'
    for i in range(len(ev)):
        h = ev[i][2] // 3600000
        for j in range(i + 1, min(len(ev), i + 30)):
            if ev[j][0] == ev[i][0]: break
            m = ((ev[j][1] - ev[i][2]) % DAYMS) / 60000
            if 0 < m <= 240: edges[c][(ev[i][0], ev[j][0], h)].append((ti, i, j, m))
def build(classes):
    G = {h: collections.defaultdict(list) for h in range(24)}
    for c in classes:
        for (a, x, h), L in edges[c].items():
            m = sorted(l[3] for l in L)[len(L) // 2]
            G[h][a].append((x, m + 3 + min(30, 30 / len(L)), c))
    return G
GC, GE = build('C'), build('CE')
def dij(G, o, h):
    dist = {o: 0}; prev = {}; pq = [(0, o)]
    while pq:
        c, n = heapq.heappop(pq)
        if c > dist[n]: continue
        for x, w, cl in G[h].get(n, ()):
            nc = c + w
            if nc < dist.get(x, 1e9): dist[x] = nc; prev[x] = (n, cl); heapq.heappush(pq, (nc, x))
    return dist, prev

stations = sorted(n for n in RS if n in pos)
ttC = {o: dij(GC, o, 8)[0] for o in stations}; ttE = {o: dij(GE, o, 8)[0] for o in stations}
def dec(t):
    f = math.exp(-0.05 * t)
    if t > 60: f *= math.exp(-0.1 * (t - 60))
    if t > 90: f *= 0.1
    return f
H = {s: VOL[RS[s]['tier']] / 2 * RS[s]['home'] / 10 for s in stations}
W = {s: VOL[RS[s]['tier']] / 2 * (10 - RS[s]['home']) / 10 for s in stations}
k = sum(H.values()) / sum(W.values()); W = {s: v * k for s, v in W.items()}
Z = {s: RS[s].get('zone') for s in stations}
F0 = {(i, j): dec(min(ttC[i].get(j, 1e9), ttE[i].get(j, 1e9))) for i in stations for j in stations if i != j and j in ttE[i]}
mz = {z: 1.0 for z in TGT}
for outer in range(8):
    F = {(i, j): f * (mz[Z[i]] if Z[i] in TGT and Z[j] == Z[i] else 1) for (i, j), f in F0.items()}
    a = {i: 1.0 for i in stations}; b = {j: 1.0 for j in stations}
    for it in range(25):
        for i in stations:
            sm = sum(b[j] * W[j] * F.get((i, j), 0) for j in stations); a[i] = 1 / sm if sm else 0
        for j in stations:
            sm = sum(a[i] * H[i] * F.get((i, j), 0) for i in stations); b[j] = 1 / sm if sm else 0
    TT = {(i, j): a[i] * H[i] * b[j] * W[j] * f for (i, j), f in F.items()}
    for z, tg in TGT.items():
        tot = sum(q for (i, j), q in TT.items() if Z[i] == z); inn = sum(q for (i, j), q in TT.items() if Z[i] == z and Z[j] == z)
        mz[z] *= (tg / max(inn / tot if tot else 0, 0.01)) ** 1.2

def km(x, y): return math.dist(pos[x], pos[y]) * 1.2 / 1000
def eshare(i, j):
    dd = km(i, j); tc = ttC[i].get(j); te = ttE[i].get(j)
    if tc is None: return 1.0
    if te is None or te >= tc - 0.5 or dd < KM1: return 0.0
    if dd >= KM2: return 0.85
    return min(0.5, max(0.1, (tc - te) / 20))
ES = {p: eshare(*p) for p in TT}
def norm(p): s = sum(p.values()); return {k: v / s for k, v in p.items()}
po = norm({5: 2, 6: 8, 7: 24, 8: 26, 9: 12, 10: 6, 11: 4, 12: 4, 13: 4, 14: 3, 15: 3, 16: 2, 17: 1, 18: 1})
pr = norm({11: 2, 12: 3, 13: 3, 14: 4, 15: 6, 16: 9, 17: 17, 18: 20, 19: 13, 20: 9, 21: 7, 22: 5, 23: 2})
pl = norm({9: 8, 10: 16, 11: 16, 12: 12, 13: 12, 14: 12, 15: 10, 16: 8, 17: 6})
plr = norm({12: 5, 13: 8, 14: 10, 15: 14, 16: 18, 17: 18, 18: 14, 19: 8, 20: 5})
def prof(i, j, h): return (pl.get(h, 0), plr.get(h, 0)) if RS[j].get('leisure') else (po.get(h, 0), pr.get(h, 0))

def assign(G_of):
    load = collections.defaultdict(float)
    for hh in range(5, 24):
        for mode, G in (('C', G_of['C']), ('E', G_of['E'])):
            for o in stations:
                dist, prev = dij(G, o, hh); flow = collections.defaultdict(float)
                for dst in stations:
                    if dst == o or dst not in prev: continue
                    q = TT.get((o, dst), 0) * prof(o, dst, hh)[0] + TT.get((dst, o), 0) * prof(dst, o, hh)[1]
                    e = ES.get((o, dst), ES.get((dst, o), 0))
                    q *= e if mode == 'E' else (1 - e)
                    if q <= 0: continue
                    n = dst
                    while n != o:
                        p, cl = prev[n]; flow[(p, n, cl)] += q; n = p
                for (p, n, cl), q in flow.items():
                    L = edges[cl].get((p, n, hh)) or []
                    if not L: continue
                    ctot = sum(trains[l[0]]['cap'] for l in L)
                    for ti, i, j, m in L:
                        sh = q * trains[ti]['cap'] / ctot
                        for s in range(i, j): load[(ti, s)] += sh
    return load

def crowd_graph(classes, load):
    G = {h: collections.defaultdict(list) for h in range(24)}
    for c in classes:
        for (a, x, h), L in edges[c].items():
            m = sorted(l[3] for l in L)[len(L) // 2]
            cr = sum(max(load.get((ti, s), 0) / trains[ti]['cap'] for s in range(i, j)) for ti, i, j, _ in L) / len(L)
            G[h][a].append((x, (m + 3 + min(30, 30 / len(L))) + m * CROWD * max(0.0, cr - 0.9) ** 2, c))
    return G

CROWD = 2.0
load = assign({'C': GC, 'E': GE})
for it in range(1, 6):
    nl = assign({'C': crowd_graph('C', load), 'E': crowd_graph('CE', load)})
    w = 1 / (it + 1)
    load = collections.defaultdict(float, {k: load.get(k, 0) * (1 - w) + nl.get(k, 0) * w for k in set(load) | set(nl)})

pk = sorted(q / trains[ti]['cap'] * 100 for (ti, s), q in load.items()
            if not isE(trains[ti]['route']) and 7 <= trains[ti]['ev'][s][2] // 3600000 < 9)
core = sorted(q / trains[ti]['cap'] * 100 for (ti, s), q in load.items()
              if not isE(trains[ti]['route']) and trains[ti]['ev'][s + 1][0] == rid.get('calibStation', 'みつせ') and trains[ti]['ev'][s][2] // 3600000 == 8)
scale = rid.get('calibPeak', 110) / core[len(core) // 2] if core else 1.0

stIds = sorted({sidOf[n] for n in stations}); sIdx = {x: i for i, x in enumerate(stIds)}
runs = {}; acc = collections.defaultdict(lambda: [[0.0, 0] for _ in range(24)])
for ti, tr in enumerate(trains):
    ev = tr['ev']; pcts = []
    for s in range(len(ev) - 1):
        v = min(rid.get('maxShow', 250), round(load.get((ti, s), 0) / tr['cap'] * 100 * scale)); pcts.append(v)
        a_ = acc[f"{tr['rid']}|{sIdx[sidOf[ev[s][0]]]}|{sIdx[sidOf[ev[s + 1][0]]]}"][ev[s][2] // 3600000]; a_[0] += v; a_[1] += 1
    runs[tr['key']] = [[sIdx[sidOf[e[0]]] for e in ev], pcts]
avg = {k: [round(x[0] / x[1]) if x[1] else -1 for x in v] for k, v in acc.items()}
out = {'v': 1, 'gen': datetime.datetime.now().isoformat(timespec='seconds'), 'snap': snap.get('exportedAt'), 'scale': round(scale, 3),
       'st': stIds, 'ex': sorted({tr['rid'] for tr in trains if isE(tr['route'])}), 'runs': runs, 'avg': avg}
json.dump(out, open(os.path.join(ROOT, 'data/congestion.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('runs', len(runs), 'scale', round(scale, 3))
if os.environ.get('CGDEBUG'):
    n = len(pk); print('peak raw p25 %.0f p50 %.0f p75 %.0f p90 %.0f p95 %.0f' % (pk[n // 4], pk[n // 2], pk[3 * n // 4], pk[int(n * .9)], pk[int(n * .95)]))
    by = collections.defaultdict(list)
    for (ti, s_), q in load.items():
        tr = trains[ti]; h_ = tr['ev'][s_][2] // 3600000
        if 7 <= h_ < 9: by[tr['route']].append((q / tr['cap'] * 100, tr['ev'][s_][0], tr['ev'][s_ + 1][0]))
    for r_, L in sorted(by.items(), key=lambda kv: -max(x[0] for x in kv[1])):
        L.sort(reverse=True); print('%-20s max %4.0f%% %s→%s  avg %3.0f%%' % (r_[:20], L[0][0], L[0][1], L[0][2], sum(x[0] for x in L) / len(L)))
