/* hk-congestion.js — 混雜率推計（data/congestion.json，tools/congestion.py 產生）。
 * 對班次：車庫id｜車庫發車時刻（秒）｜MTR路線id；對不上時改用同路線・同區間・同時段的平均；再對不上就不顯示。 */
(function () {
  'use strict';
  const HK = window.HK, DAY = 86400;
  let data = null, st = null;
  const ready = fetch('data/congestion.json?v=2.33.0').then(r => r.ok ? r.json() : null).then(j => {
    if (j && j.v === 1) { data = j; st = new Map(j.st.map((id, i) => [String(id), i])); }
    return data;
  }).catch(() => null);

  const LV = [['空曠', 'c0'], ['尚有座位', 'c1'], ['稍擁擠', 'c2'], ['擁擠', 'c3']];
  const lvOf = p => p <= 50 ? 0 : p <= 100 ? 1 : p <= 150 ? 2 : 3;
  const freeLv = p => p <= 60 ? 0 : p <= 100 ? 1 : p <= 140 ? 2 : 3;
  const seatTx = p => p <= 70 ? '指定席 尚有空位' : p <= 95 ? '指定席 剩餘不多' : '指定席 預估客滿';

  function sections(H, leg) {
    if (!data || !leg || !leg.sv || leg.sv.idx < 0 || !H.trips || !H.trips[leg.trip]) return null;
    const sv = leg.sv, base = H.trips[leg.trip].base, D = ((Math.round(base) % DAY) + DAY) % DAY;
    const ids = leg.stops.map(s => st.get(String(s.station)));
    if (ids.some(x => x == null)) return null;
    const run = data.runs[sv.depotId + '|' + D + '|' + sv.mid];
    const out = [];
    if (run) {
      const [S, P] = run; let k = S.indexOf(ids[0]);
      if (k < 0) return null;
      for (let i = 0; i < ids.length - 1; i++) {
        let e = S.indexOf(ids[i + 1], k + 1);
        if (e < 0) return null;
        let m = 0; for (let x = k; x < e; x++) m = Math.max(m, P[x]);
        out.push({ a: leg.stops[i].station, b: leg.stops[i + 1].station, p: m }); k = e;
      }
      return out;
    }
    for (let i = 0; i < ids.length - 1; i++) {
      const a = data.avg[sv.mid + '|' + ids[i] + '|' + ids[i + 1]];
      const hr = Math.floor((((leg.stops[i].dep % DAY) + DAY) % DAY) / 3600);
      if (!a || a[hr] == null || a[hr] < 0) return null;
      out.push({ a: leg.stops[i].station, b: leg.stops[i + 1].station, p: a[hr] });
    }
    return out;
  }

  function figs(lv) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 40 12'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'cg-fig');
    for (let i = 0; i < 4; i++) {
      const g = document.createElementNS(ns, 'g'); g.setAttribute('class', i <= lv ? 'on' : 'off');
      const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', 5 + i * 10); c.setAttribute('cy', 2.6); c.setAttribute('r', 2.2);
      const b = document.createElementNS(ns, 'path'); b.setAttribute('d', `M${1.6 + i * 10} 12v-4.2a3.4 3.4 0 0 1 6.8 0V12z`);
      g.append(c, b); svg.append(g);
    }
    return svg;
  }

  function render(H, leg, box) {
    const secs = sections(H, leg);
    if (!secs || !secs.length) { box.remove(); return; }
    const h = HK.h, sv = leg.sv;
    let top = secs[0]; secs.forEach(x => { if (x.p > top.p) top = x; });
    const ex = data.ex.includes(String(sv.mid)) || sv.isHS;
    const ri = H.reserveInfo ? H.reserveInfo(sv) : null, allRes = !!(ri && ri.mode === 'all');
    const lv = ex ? freeLv(top.p) : lvOf(top.p);
    const chip = h('button', { type: 'button', class: 'cg-chip ' + LV[lv][1], 'aria-expanded': 'false' });
    if (ex) chip.append(h('span', { class: 'cg-seat' }, seatTx(top.p)));
    if (!(ex && allRes)) chip.append(figs(lv), h('span', null, (ex ? '自由席 ' : '') + LV[lv][0]));
    chip.append(h('small', null, '推計'));
    const det = h('div', { class: 'cg-det', hidden: true },
      h('p', null, `預估混雜率 約 ${top.p}%（最擠區間：${H.stName(top.a)} → ${H.stName(top.b)}）`),
      h('ol', { class: 'cg-bars' }, secs.map(x => h('li', null, h('span', { class: 'n' }, `${H.stName(x.a)} → ${H.stName(x.b)}`),
        h('span', { class: 'bar' }, h('i', { class: (ex ? 'c' + freeLv(x.p) : 'c' + lvOf(x.p)), style: `width:${Math.min(100, x.p / 2)}%` })), h('b', null, x.p + '%')))));
    chip.addEventListener('click', () => { const o = det.hidden; det.hidden = !o; chip.setAttribute('aria-expanded', String(o)); });
    box.replaceChildren(chip, det);
  }

  /** 行程卡片用：回傳一個容器，資料載入後填入混雜度標示；沒有資料就自己移除。 */
  HK.congBadge = function (H, leg) {
    const box = HK.h('div', { class: 'cg' });
    if (data) render(H, leg, box); else ready.then(() => data ? render(H, leg, box) : box.remove());
    return box;
  };
  HK.congReady = ready;

  /* 2.35.0 列車詳細・發車案內用：整班車逐區間的推計（p[k]＝第 k 站→第 k+1 站，取不到為 null）。 */
  HK.congSegs = function (H, sv, base) {
    if (!data || !sv || sv.idx < 0) return null;
    const stops = sv.stops, D = ((Math.round(base) % DAY) + DAY) % DAY;
    const ids = stops.map(s => st.get(String(s.station)));
    const run = data.runs[sv.depotId + '|' + D + '|' + sv.mid];
    const p = [];
    let k = run && ids[0] != null ? run[0].indexOf(ids[0]) : -1;
    for (let i = 0; i < stops.length - 1; i++) {
      let v = null;
      if (run && k >= 0 && ids[i + 1] != null) {
        const e = run[0].indexOf(ids[i + 1], k + 1);
        if (e >= 0) { v = 0; for (let x = k; x < e; x++) v = Math.max(v, run[1][x]); k = e; }
      }
      if (v == null && ids[i] != null && ids[i + 1] != null) {
        const a = data.avg[sv.mid + '|' + ids[i] + '|' + ids[i + 1]], hr = Math.floor((((base + stops[i].dep) % DAY) + DAY) % DAY / 3600);
        if (a && a[hr] != null && a[hr] >= 0) v = a[hr];
      }
      p.push(v);
    }
    const ri = H.reserveInfo ? H.reserveInfo(sv) : null;
    return { p, ex: data.ex.includes(String(sv.mid)) || !!sv.isHS, allRes: !!(ri && ri.mode === 'all') };
  };
  HK.congLv = (p, ex) => ex ? freeLv(p) : lvOf(p);
  /** 從第 from 站之後最擠區間的標示（不可點的小膠囊）；資料還沒載入時先回傳空容器，載入後補上。 */
  HK.congChip = function (H, sv, base, from, big) {
    const box = HK.h('span', { class: 'cg-mini' + (big ? ' big' : '') });
    const fill = () => {
      const c = HK.congSegs(H, sv, base), ps = c ? c.p.slice(from).filter(v => v != null) : [];
      if (!ps.length) { box.remove(); return null; }
      const top = Math.max(...ps), lv = HK.congLv(top, c.ex);
      box.className = 'cg-chip cg-mini ' + LV[lv][1] + (big ? ' big' : '');
      if (c.ex && c.allRes) box.append(HK.h('span', null, seatTx(top)));
      else box.append(figs(lv), HK.h('span', null, (c.ex ? '自由席 ' : '') + LV[lv][0]));
      if (window.HK_I18N) window.HK_I18N.scan(box);
      return { top, lv, c };
    };
    if (data) fill(); else ready.then(() => data ? fill() : box.remove());
    return box;
  };
})();
