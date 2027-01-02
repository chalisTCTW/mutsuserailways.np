/* pages2.js — 路線資訊、發車顯示、沿線景點（v6 新增）。
 * 資料全部來自 data/snapshot.json（與時刻表同一份，已套用調度方案）與 data/sights.json（景點文字與照片）。 */
(function () {
  'use strict';
  const HK = window.HK, { h, typeTag, typeMark } = HK;
  const DAY = 86400;
  /* 1.8.0：景點分類徽章顏色＋徽章字（取分類第一個字），依景點 id 對應，純顯示用，不影響景點資料本身 */
  const SIGHT_BADGE = {
    castle: ['城', '#7a5a2e'], port: ['港', '#1f6f8b'], shrine: ['社', '#9c4a2f'],
    museum: ['博', '#4a5fa0'], kuribashi: ['購', '#c77d2e'], tomise: ['河', '#2f7d6b'],
    heikura: ['紀', '#6b5a8c'], 'tomiya-arena': ['競', '#2f6d3a'], 'kaiei-museum': ['美', '#8c3a6b'],
    'ryusei-tree': ['觀', '#3a7a8c'], 'old-godo-hall': ['建', '#8c6b3a'],
    customs: ['稅', '#5a6b3a'], farm: ['農', '#7a8c3a'], church: ['堂', '#3a4a6b'], library: ['書', '#2f6d8c'],
    'seion-taisha': ['社', '#9c4a2f'], 'fukiage-keibajo': ['馬', '#a8482f']
  };
  const q = new URLSearchParams(location.search);
  const pad = n => String(n).padStart(2, '0');
  const hm = t => HK.hm(t);
  const normZh = z => String(z || '').replace(/戶/g, '戸').replace(/澤/g, '沢').replace(/\s+/g, '');
  /** 餐廳資料的語言別顯示：英文版用羅馬字店名、英譯菜名與英文地址，價格・營業時間改成英文格式。 */
  const L = () => (window.HK_I18N && window.HK_I18N.lang) || 'ja';
  const dn = {
    name: r => (L() === 'en' && r.nameEn) || r.name,
    sub: r => (L() === 'en' && r.nameEn) ? r.name : r.kana,
    dish: r => (L() === 'en' && r.dishEn) || r.dish,
    addr: r => (L() === 'en' && r.addressEn) || r.address,
    price: r => L() === 'en' ? r.price.replace(/(\d[\d,]*)〜(\d[\d,]*)円/, '¥$1–$2') : r.price,
    hours: r => L() === 'en' ? r.hours.replace(/〜/g, '–').replace(/／/g, ' / ').replace(/（要予約）/, ' (reservation required)').replace(/（L\.O\.\s*(\d+:\d+)）/, ' (last order $1)') : r.hours
  };
  const stByName = (H, name) => H.stations.find(s => normZh(s.zh) === normZh(name)) || H.stations.find(s => normZh(s.zh).startsWith(normZh(name)));
  /* ───────── 車站介紹資料（data/stations.json） ───────── */
  let _sdP = null;
  function stationData() { if (!_sdP) _sdP = HK.getJSON('data/stations.json', true).then(d => { HK._sd = d || { stations: [] }; return HK._sd; }).catch(() => { HK._sd = { stations: [] }; return HK._sd; }); return _sdP; }
  const sdEntry = name => { const sd = HK._sd; if (!sd || !sd.stations || !name) return null; const n = normZh(name); return sd.stations.find(e => normZh(e.name) === n) || sd.stations.find(e => normZh(e.name).startsWith(n) || n.startsWith(normZh(e.name))) || null; };
  const stationHref = (H, name) => { const st = stByName(H, name); return 'station.html?' + (st ? 's=' + encodeURIComponent(st.id) : 'n=' + encodeURIComponent(name)); };
  stationData();
  /* ───────── 2.2.0：地方・行政區（data/areas.json；車站→行政區→地方） ───────── */
  let _arP = null;
  function areaData() { if (!_arP) _arP = HK.getJSON('data/areas.json', true).then(d => { HK._ar = d || null; return HK._ar; }).catch(() => { HK._ar = null; return null; }); return _arP; }
  areaData();
  const aL = o => (o && (o[L()] || o.zh)) || '';
  /** 車站（中文名）→ 行政區物件；找不到回傳 null。 */
  function distOf(name) {
    const A = HK._ar; if (!A || !name) return null;
    if (!A._idx) { A._idx = new Map(Object.keys(A.stations).map(k => [normZh(k), A.stations[k]])); A._dz = new Map(A.districts.map(d => [d.id, d])); A._rz = new Map(A.regions.map(r => [r.id, r])); }
    const n = normZh(name); let id = A._idx.get(n);
    if (!id) for (const [k, v] of A._idx) { if (k.startsWith(n) || n.startsWith(k)) { id = v; break; } }
    return id ? A._dz.get(id) || null : null;
  }
  const regOf = d => (d && HK._ar && HK._ar._rz.get(d.region)) || null;
  /** 「尾羽川地方・光瀨郡名島市」這種標示 */
  const areaText = d => d ? `${aL(regOf(d))}・${aL(d.full)}` : '';
  const areaTag = d => d ? h('span', { class: 'atag' }, h('b', null, aL(regOf(d))), aL(d.full)) : null;
  /** 共用的篩選狀態（地方、行政區）：景點／餐廳／車站介紹三個分頁共用，網址 ?area=…&district=… */
  const AREA = { region: 'all', district: 'all', subs: [] };
  function areaInit() {
    const A = HK._ar; if (!A) return;
    const qs = new URLSearchParams(location.search), r = qs.get('area'), d = qs.get('district');
    if (r && A.regions.some(x => x.id === r)) AREA.region = r;
    if (d && A.districts.some(x => x.id === d)) { AREA.district = d; AREA.region = A.districts.find(x => x.id === d).region; }
  }
  function areaSet(region, district) {
    AREA.region = region; AREA.district = district;
    try { const qs = new URLSearchParams(location.search); region === 'all' ? qs.delete('area') : qs.set('area', region); district === 'all' ? qs.delete('district') : qs.set('district', district); const s = qs.toString(); history.replaceState(null, '', (s ? '?' + s : location.pathname) + (location.hash || '')); } catch (e) { /* 忽略 */ }
    AREA.subs.forEach(f => f());
  }
  HK.area = { load: areaData, distOf, regOf, text: areaText };
  const inArea = d => !!d && (AREA.region === 'all' || d.region === AREA.region) && (AREA.district === 'all' || d.id === AREA.district);
  /** 兩層篩選列。dists＝這個分頁裡每一筆資料的行政區（可含 null），只列出有資料的地方與行政區。 */
  function areaBar(dists) {
    const A = HK._ar; if (!A) return h('div', { class: 'afilter afail' }, h('p', { class: 'note', style: 'margin:0' }, '地方篩選的資料（data/areas.json）沒有讀取到，請確認這個檔案已經上傳到網站的 data 資料夾。'));
    const box = h('div', { class: 'afilter' });
    function render() {
      const cR = new Map(), cD = new Map(); dists.forEach(d => { if (!d) return; cR.set(d.region, (cR.get(d.region) || 0) + 1); cD.set(d.id, (cD.get(d.id) || 0) + 1); });
      const chip = (label, on, fn, n) => h('button', { type: 'button', class: 'lchipbtn', 'aria-pressed': String(on), onclick: fn }, label, n != null ? h('em', { class: 'cn' }, String(n)) : null);
      const total = dists.filter(Boolean).length;
      const rowR = h('div', { class: 'arow' }, h('span', { class: 'alab' }, '地方'),
        chip('全部地方', AREA.region === 'all', () => areaSet('all', 'all'), total),
        ...A.regions.filter(r => cR.get(r.id)).map(r => chip(aL(r), AREA.region === r.id, () => areaSet(r.id, 'all'), cR.get(r.id))));
      const ds = A.districts.filter(d => cD.get(d.id) && (AREA.region === 'all' || d.region === AREA.region));
      const rowD = h('div', { class: 'arow' }, h('span', { class: 'alab' }, '行政區'),
        chip('全部行政區', AREA.district === 'all', () => areaSet(AREA.region, 'all'), AREA.region === 'all' ? total : cR.get(AREA.region) || 0),
        ...ds.map(d => chip(aL(d), AREA.district === d.id, () => areaSet(d.region, d.id), cD.get(d.id))));
      box.replaceChildren(rowR, rowD);
    }
    render(); AREA.subs.push(render); return box;
  }
  const TORDER = { loc: 0, exp: 1, ltd: 2, hs: 3 };
  const dispNote = H => ({ midday: '目前採用日中時段班次（部分列車停駛）。', offpeak: '目前採用離峰時段班次（部分列車停駛）。', night: '目前採用深夜時段班次（班次減少）。', recall: '目前為收車時段，不再發出新的班次。' }[H.dispatchNow] || '');
  const safeGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式等，忽略 */ } };
  const field = (label, el) => h('label', { class: 'f' }, h('span', null, label), el);

  /** 起點之後第 i 站相對於起點發車的秒數。 */
  const relT = (sv, i) => sv.stops[i].arr - sv.stops[0].dep;

  /** 這個服務一天（0:00–24:00）內從起點發車的時刻（已套用調度）。 */
  function depTimes(H, sv) {
    const t0 = sv.stops[0].dep, out = [];
    for (const tr of H.trips) { if (tr.sv !== sv) continue; const t = tr.base + t0; if (t >= 0 && t < DAY) out.push(t); }
    return out.sort((a, b) => a - b);
  }
  /** 2.11.0：同一個種別、只是停站或終點不同而在遊戲裡拆成兩條路線的，合併成一組一起看（設定在 site-config.js 的 mergeGroups）。 */
  const MERGE = () => ((window.HK_CONFIG && window.HK_CONFIG.mergeGroups) || [{ name: '特急こばな', re: 'こばな' }, { name: '花川本線特別快速', re: '^花川本線特別快速' }, { name: '特急あおさぎ', re: 'あおさぎ' }, { name: '特急しらたか', re: 'しらたか' }]).map(m => ({ name: m.name, re: new RegExp(m.re) }));
  function groupsOf(H) {
    const m = new Map(), MG = MERGE();
    H.svcs.forEach(sv => {
      const mg = MG.find(x => x.re.test(sv.routeName)), key = mg ? mg.name : sv.routeName;
      let g = m.get(key);
      if (!g) m.set(key, g = { name: key, line: sv.line, type: sv.type, tcls: sv.tcls, color: sv.color, ink: sv.ink, svs: [], sv, routes: new Set() });
      g.svs.push(sv); g.routes.add(sv.routeName);
    });
    return [...m.values()].sort((a, b) => a.line.localeCompare(b.line, 'ja') || TORDER[a.tcls] - TORDER[b.tcls] || a.name.localeCompare(b.name, 'ja'));
  }

  /* ───────── 2.11.0：停車／通過 ─────────
   * 遊戲裡快速・特急的路線只登錄停靠的站，跳過的站根本不在 sv.stops 裡，所以以前只列出停靠站，看不出「通過」。
   * 這裡沿著實體路網（H.edges 已經拿掉跳站連線）補回兩個停靠站之間經過的車站，標成通過。 */
  function expandSv(H, sv) {
    if (sv._ex) return sv._ex;
    const st = sv.stops, out = [], own = new Set(st.map(x => x.station));
    st.forEach((s, i) => {
      if (i > 0 && !sv.isHS) {
        const a = st[i - 1].station, b = s.station;
        const p = a !== b && H.shortestPath ? H.shortestPath(a, b) : null;
        if (p && p.length > 2 && p.length <= 16) for (let k = 1; k < p.length - 1; k++) if (!own.has(p[k]) && H.stById[p[k]]) out.push({ station: p[k], pax: false, i: -1 });
      }
      if (H.stById[s.station] || s.pax !== false) out.push({ station: s.station, pax: s.pax !== false, i });
    });
    return (sv._ex = out);
  }
  const tripsOf = (H, sv) => (sv._nt != null ? sv._nt : (sv._nt = depTimes(H, sv).length));
  /** 合併幾個班型的車站序列（插在這個班型的下一個已有的站前面；沒有就接在上一站後面）。 */
  function mergeSeq(seqs) {
    const order = seqs[0].slice();
    seqs.slice(1).forEach(seq => seq.forEach((id, k) => {
      if (order.includes(id)) return;
      const nx = seq.slice(k + 1).find(x => order.includes(x));
      const pv = seq.slice(0, k).reverse().find(x => order.includes(x));
      if (pv != null) order.splice(order.indexOf(pv) + 1, 0, id);
      else if (nx != null) order.splice(order.indexOf(nx), 0, id);
      else order.push(id);
    }));
    return order;
  }
  const sameDir = (a, b) => {
    const com = b.filter(x => a.includes(x)); if (com.length < 2) return false;
    let last = -1; for (const x of com) { const i = a.indexOf(x); if (i < last) return false; last = i; }
    return true;
  };
  /** 一組路線的「方向」：同方向（共同車站的順序一致）的班型放在一起；環狀線每個班型各自一個方向。 */
  function dirsOf(H, g) {
    if (g._dirs) return g._dirs;
    const cl = [];
    g.svs.forEach(sv => {
      const ex = expandSv(H, sv), seq = ex.map(x => x.station), loop = sv.stops[0].station === sv.stops[sv.stops.length - 1].station;
      const c = loop ? null : cl.find(c => !c.loop && sameDir(c.seqs[0], seq));
      if (c) { c.svs.push(sv); c.seqs.push(seq); } else cl.push({ loop, svs: [sv], seqs: [seq] });
    });
    g._dirs = cl.map(c => {
      const order = c.svs.map((sv, k) => k).sort((x, y) => tripsOf(H, c.svs[y]) - tripsOf(H, c.svs[x]) || c.seqs[y].length - c.seqs[x].length);
      const svs = order.map(k => c.svs[k]), seqs = order.map(k => c.seqs[k]);
      const prim = svs[0];
      const rows = (c.loop ? seqs[0] : mergeSeq(seqs)).map(id => {
        const per = svs.map(sv => { const e = expandSv(H, sv).find(x => x.station === id); return e ? { sv, e } : null; }).filter(Boolean);
        let run = 0, stop = 0; per.forEach(p => { const n = Math.max(1, tripsOf(H, p.sv)); run += n; if (p.e.pax) stop += n; });
        const mark = !per.length ? '' : stop === run ? '●' : stop === 0 ? 'レ' : '◐';
        return { station: id, per, mark, run, stop };
      });
      const ends = [...new Set(svs.map(sv => sv.stops[sv.stops.length - 1].station))];
      const starts = [...new Set(svs.map(sv => sv.stops[0].station))];
      const label = svs.length === 1 || c.loop ? dirLabel(H, prim) : `${starts.map(x => H.stName(x)).join('・')} → ${ends.map(x => H.stName(x)).join('・')}`;
      return { svs, prim, rows, label, loop: c.loop };
    });
    return g._dirs;
  }
  /** 合併組裡用來區分班型的短名（例：スーパー、松歲線直通）；沒有差別時是空字串。 */
  function variantOf(g, sv) {
    const names = [...g.routes]; if (names.length < 2) return '';
    let pre = 0, suf = 0; const n0 = names[0];
    while (names.every(n => n[pre] === n0[pre]) && pre < n0.length) pre++;
    while (names.every(n => n[n.length - 1 - suf] === n0[n0.length - 1 - suf]) && suf < n0.length - pre) suf++;
    return sv.routeName.slice(pre, sv.routeName.length - suf);
  }
  /** 這一列在這個班型裡相對於班型起點的秒數（停車的站才有）。 */
  const relOf = (sv, e) => (e.i === sv.stops.length - 1 ? sv.stops[e.i].arr : sv.stops[e.i].dep) - sv.stops[0].dep;
  function dirLabel(H, sv) {
    const first = sv.stops[0].station, last = sv.stops[sv.stops.length - 1].station;
    if (first === last) return sv.member.dir || '環狀';
    return `${H.stName(first)} → ${H.stName(last)}`;
  }
  const stLink = (H, id, cls) => { const st = H.stById[id]; return st ? h('a', { href: 'timetable.html?s=' + encodeURIComponent(id), class: cls || null }, H.codeBadges(id), st.zh) : h('span', null, H.stName(id)); };
  const chipLines = (H, id, except) => {
    const seen = new Map();
    H.svcs.forEach(sv => { if (sv.routeName === except) return; if (sv.stops.some(s => s.station === id && s.pax !== false)) { if (!seen.has(sv.line)) seen.set(sv.line, sv.color); } });
    return [...seen.entries()].map(([line, col]) => h('span', { class: 'lchip', title: line }, h('i', { style: `background:${col}` }), line));
  };

  /* ───────── 路線資訊 ───────── */
  /** 1.9.4：拆成 Top（車種資訊卡＋方向切換＋停靠站所要時間模板）／Bottom（班距長條圖＋停車一覽），
   *  讓「設施介紹」「高速鉄道」頁可以在 Top 跟 Bottom 中間插入全日逐班時刻表（含班次號），
   *  而「路線資訊」頁（viewLines／routes.html）繼續用 lineBlock 原本 Top+Bottom 直接接在一起的順序，不受影響。 */
  function lineBlockTop(H, groups, g, di, out, setDi) {
      out.replaceChildren();
      const dirs = dirsOf(H, g), d = dirs[Math.min(di, dirs.length - 1)], sv = d.prim, st = sv.stops;
      const allT = []; d.svs.forEach(v => depTimes(H, v).forEach(t => allT.push(t))); allT.sort((a, b) => a - b);
      const nStop = d.rows.filter(r => r.mark === '●' || r.mark === '◐').length;
      const totals = [...new Set(d.svs.map(v => Math.round((v.stops[v.stops.length - 1].arr - v.stops[0].dep) / 60)))].sort((a, b) => a - b);
      const ri = H.reserveLabel(sv), cars = H.carsOf(sv);
      out.append(h('div', { class: 'lhead', style: `border-left-color:${g.color}` },
        h('div', { class: 'lh-t' }, typeTag(sv), h('h2', null, g.name)),
        h('dl', { class: 'lh-s' },
          h('div', null, h('dt', null, '運行區間'), h('dd', null, d.label)),
          h('div', null, h('dt', null, '停靠站'), h('dd', null, `${nStop} 站`)),
          h('div', null, h('dt', null, '全程所要時間'), h('dd', null, totals.length > 1 ? `約 ${totals[0]}～${totals[totals.length - 1]} 分` : `約 ${totals[0]} 分`)),
          h('div', null, h('dt', null, '首班／末班'), h('dd', null, allT.length ? (fl => `${hm(fl[0])}／${hm(fl[1])}（${H.stName(st[0].station)} 發車）`)(H.firstLast(allT)) : '本日無班次')),
          h('div', null, h('dt', null, '本日班次'), h('dd', null, `${allT.length} 班`)),
          h('div', null, h('dt', null, '編組'), h('dd', null, `${H.carsLabel(sv)}${ri ? '・' + ri : ''}`)))));
      if (dirs.length > 1) out.append(h('div', { class: 'dirs', role: 'group', 'aria-label': '方向' }, dirs.map((v, k) => h('button', { type: 'button', 'aria-pressed': String(k === di), onclick: () => setDi(k) }, v.label))));
      if (g.routes.size > 1) out.append(h('p', { class: 'note' }, `合併顯示：${[...g.routes].join('、')}。`));

      // 停靠站（2.11.0：路徑上的每一站都列出來，通過的站標「レ」）
      const rows = d.rows.map((r, idx) => {
        const isStop = r.mark === '●' || r.mark === '◐';
        const stopP = r.per.filter(p => p.e.pax), base = stopP.find(p => p.sv === sv) || stopP[0];
        const mins = base ? Math.round(relOf(base.sv, base.e) / 60) : null;
        let first = null; stopP.forEach(p => { const tt = depTimes(H, p.sv); if (tt.length) { const v = tt[0] + relOf(p.sv, p.e); if (first == null || v < first) first = v; } });
        // 只有部分班型停／只有部分班型經過時的說明
        const runNames = [...new Set(r.per.map(p => p.sv.routeName))], stopNames = [...new Set(stopP.map(p => p.sv.routeName))];
        let note = null;
        if (r.mark === '◐') note = stopNames.length < runNames.length ? stopNames.map(n => variantOf(g, d.svs.find(v => v.routeName === n)) || n).join('・') + ' 停車' : '部分班次停車';
        else if (r.per.length < d.svs.length && runNames.length < g.routes.size) note = '只有 ' + runNames.map(n => variantOf(g, d.svs.find(v => v.routeName === n)) || n).join('・') + ' 行駛';
        return h('tr', { class: isStop ? (r.mark === '◐' ? 'part' : null) : 'pass' },
          h('td', { class: 'dot' }, h('i', { style: `background:${r.mark === '●' ? g.color : r.mark === '◐' ? `linear-gradient(90deg,${g.color} 50%,#fff 50%)` : '#fff'};border-color:${isStop ? g.color : '#b9c4bf'}` })),
          h('td', { class: 'nm' }, stLink(H, r.station), isStop ? null : h('small', null, ' 通過'), note ? h('small', { class: 'pnote' }, ' ' + note) : null),
          h('td', { class: 'cn' }, isStop ? chipLines(H, r.station, g.name) : null),
          h('td', { class: 'tm smk' }, r.mark),
          h('td', { class: 'tm' }, isStop && mins != null ? (idx === 0 && mins === 0 ? '起點' : `${mins} 分`) : ''),
          h('td', { class: 'tm' }, isStop && first != null ? hm(first) : ''));
      });
      out.append(h('h3', { class: 'h3' }, '停靠站與所要時間'), h('div', { class: 'tscroll' }, h('table', { class: 'stoptbl' },
        h('thead', null, h('tr', null, h('th'), h('th', null, '車站'), h('th', null, '可轉乘'), h('th', null, '停車'), h('th', null, '所要時間'), h('th', null, `首班列車的時刻`))), h('tbody', null, rows))),
        h('p', { class: 'note' }, '●＝停車，◐＝部分班次停車，レ＝通過。通過的站是依路網上兩個停靠站之間經過的車站推算。'));
    }

  /** 一組路線在某站的停車情況（兩個方向合計，依班次數加權）：●／◐／｜（通過）／空白（不經過）。 */
  function coverOf(H, g) {
    if (g._cov) return g._cov;
    const m = new Map();
    g.svs.forEach(sv => { const n = Math.max(1, tripsOf(H, sv)); expandSv(H, sv).forEach(e => { const c = m.get(e.station) || m.set(e.station, { run: 0, stop: 0 }).get(e.station); c.run += n; if (e.pax) c.stop += n; }); });
    const out = new Map(); m.forEach((c, k) => out.set(k, c.stop === c.run ? '●' : c.stop === 0 ? '｜' : '◐'));
    return (g._cov = out);
  }

  /** Bottom 一半（班距長條圖＋停車駅一覽）。 */
  function lineBlockBottom(H, groups, g, di, out) {
      const dirs = dirsOf(H, g), d = dirs[Math.min(di, dirs.length - 1)];
      const tt = []; d.svs.forEach(v => depTimes(H, v).forEach(t => tt.push(t))); tt.sort((a, b) => a - b);
      // 班距
      const bands = [['早晨', 5, 9], ['日間', 9, 16], ['傍晚', 16, 20], ['夜間', 20, 24], ['深夜', 0, 5]];
      const brow = bands.map(([nm, a, b]) => { const n = tt.filter(t => t >= a * 3600 && t < b * 3600).length; return h('tr', null, h('th', { scope: 'row' }, `${nm}　${a}–${b} 時`), h('td', null, `${n} 班`), h('td', null, n ? `約 ${Math.round((b - a) * 60 / n * 10) / 10} 分一班` : '—')); });
      const per = Array.from({ length: 24 }, (_, hh) => tt.filter(t => Math.floor(t / 3600) === hh).length), mx = Math.max(1, ...per);
      const bars = h('div', { class: 'hbars', role: 'img', 'aria-label': '每小時班次數' }, per.map((n, hh) => h('div', { class: 'hb', title: `${hh} 時：${n} 班` }, h('b', { style: `height:${Math.round(n / mx * 100)}%;background:${g.color}` }), h('span', null, hh % 3 === 0 ? String(hh) : ''))));
      out.append(h('h3', { class: 'h3' }, '班距'), h('div', { class: 'cols2' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, '時段'), h('th', null, '班次'), h('th', null, '平均班距'))), h('tbody', null, brow)), h('div', null, h('p', { class: 'note', style: 'margin:0 0 6px' }, '每小時的班次數（本日，從起點發車）'), bars)));

      // 停車駅一覽（2.11.0：列＝這個方向路徑上的每一站，含通過站；欄＝行經同一段的各種別）
      const rowSt = d.rows.filter(r => H.stById[r.station]);
      const cols = groups.map(o => { const cov = coverOf(H, o); return { o, cov, n: rowSt.filter(r => cov.has(r.station)).length }; })
        .filter(c => c.o === g || c.n >= Math.min(3, rowSt.length));
      cols.sort((a, b) => (b.o.tcls === 'hs') - (a.o.tcls === 'hs') || TORDER[b.o.tcls] - TORDER[a.o.tcls] || b.n - a.n);
      if (cols.length > 1) {
        const hd = h('tr', null, h('th'), ...cols.map(c => h('th', { class: c.o === g ? 'cur' : null }, h('a', { href: 'routes.html?r=' + encodeURIComponent(c.o.name) }, c.o.type ? typeMark(c.o.sv) + ' ' : '', c.o.name))));
        const body = rowSt.map(r => h('tr', null, h('th', { scope: 'row' }, H.codeBadges(r.station), H.stName(r.station)), ...cols.map(c => { const v = c.cov.get(r.station) || ''; return h('td', { class: (c.o === g ? 'cur ' : '') + (v === '｜' ? 'ps' : v === '◐' ? 'pt' : '') }, v); })));
        out.append(h('h3', { class: 'h3' }, '停車駅一覽（各種別比較）'), h('div', { class: 'tscroll' }, h('table', { class: 'matrix' }, h('thead', null, hd), h('tbody', null, body))), h('p', { class: 'note' }, '●＝停車，◐＝部分班次停車，｜＝通過，空白＝不經過。兩個方向合計。欄名可以點選，到路線資訊看那個種別。'));
      }
    }

  /** 一個路線群組的詳細（停靠站・班距・停車一覽）。路線資訊頁（viewLines）用這個，Top／Bottom 直接接在一起。 */
  function lineBlock(H, groups, g, di, out, setDi) {
      lineBlockTop(H, groups, g, di, out, setDi);
      lineBlockBottom(H, groups, g, di, out);
    }

  function viewLines(H, root) {
    const groups = groupsOf(H);
    let cur = groups.find(g => g.name === q.get('r')) || groups[0];
    let di = 0;
    const chips = h('div', { class: 'lchips', role: 'group', 'aria-label': '路線' });
    const out = h('div', { class: 'lineinfo' });
    root.append(h('p', { class: 'lead' }, '選擇路線，查看停靠站、各站所要時間、班距與首末班。時間依目前的時刻表（含調度方案）計算。'), chips, out);
    if (dispNote(H)) root.append(h('p', { class: 'note' }, dispNote(H)));

    function drawChips() {
      chips.replaceChildren(...groups.map(g => h('button', { type: 'button', class: 'lchipbtn', 'aria-pressed': String(g === cur), onclick: () => { cur = g; di = 0; draw(); drawChips(); try { history.replaceState(null, '', '?r=' + encodeURIComponent(g.name)); } catch (e) { } } },
        h('i', { style: `background:${g.color}` }), g.name)));
    }
    function draw() { lineBlock(H, groups, cur, di, out, k => { di = k; draw(); }); }
    drawChips(); draw();
  }

  /* ───────── 車站發車看板（點選路線圖上的車站時顯示的小視窗；0.7 起不再有獨立的「發車顯示」頁） ───────── */
  function dirKeyOf(H, sid, e) {
    const sv = e.sv, first = sv.stops[0].station, last = sv.stops[sv.stops.length - 1].station;
    if (first === last) return { key: 'loop|' + sv.line + '|' + (sv.member.dir || ''), label: `${sv.line}　${sv.member.dir || '環狀'}` };
    let nextSt = last; for (let k = (e.i || 0) + 1; k < sv.stops.length; k++) if (sv.stops[k].pax !== false) { nextSt = sv.stops[k].station; break; }
    const p = H.shortestPath(sid, nextSt), nb = p && p.length > 1 ? p[1] : nextSt;
    return { key: 'nb|' + nb, label: null, nb };
  }
  /** 2.35.0：方向名稱重複時（例：兩組都叫「東平倉　方面」）在後面補上第一個經過的車站。 */
  HK.dirDedupe = function (H, list) {
    const n = new Map(); list.forEach(g => n.set(g.label, (n.get(g.label) || 0) + 1));
    list.forEach(g => { if (n.get(g.label) > 1 && g.nb) g.label = `${g.label}（${H.stName(g.nb)}經由）`; });
  };
  /** 回傳 { el, stop }：el 是看板（每秒更新倒數），不用時呼叫 stop() 停止計時。 */
  function pidsBoard(H, sid, max) {
    max = max || 6;
    let dir = 'all', lastMin = -1, timer = null;
    const dirs = h('div', { class: 'dpb-dirs', role: 'group', 'aria-label': '方向' });
    const list = h('div', { class: 'dpb-list', 'aria-live': 'off' });
    const clock = h('div', { class: 'dpb-clock', 'aria-hidden': 'true' });
    const title = h('div', { class: 'dpb-st' }, h('span', { class: 'dpb-lab' }, '発車案内'));
    const el = h('div', { class: 'dpb' }, h('div', { class: 'dpb-head' }, title, clock), dirs, list);
    function tick(force) {
      const nowS = H.nowSec();
      clock.textContent = `${pad(Math.floor(nowS / 3600))}:${pad(Math.floor(nowS % 3600 / 60))} 現在`;
      const mn = Math.floor(nowS / 60); if (!force && mn === lastMin) return; lastMin = mn;
      const evs = (H.events.get(sid) || []).filter(e => e.t >= nowS).slice(0, 80);
      const groups = new Map();
      evs.forEach(e => { const k = dirKeyOf(H, sid, e); const gg = groups.get(k.key) || groups.set(k.key, { key: k.key, label: k.label, nb: k.nb, n: 0, dests: new Map() }).get(k.key); gg.n++; const dn = H.destOf(e.sv, e.i); gg.dests.set(dn, (gg.dests.get(dn) || 0) + 1); e._k = k.key; });
      const gl = [...groups.values()];
      gl.forEach(gg => { if (!gg.label) { let best = null; gg.dests.forEach((n, dn) => { if (!best || n > best[1]) best = [dn, n]; }); gg.label = `${best ? best[0] : H.stName(gg.nb)}　方面`; } });
      HK.dirDedupe(H, gl);
      gl.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'ja'));
      if (dir !== 'all' && !groups.has(dir)) dir = 'all';
      dirs.replaceChildren(...[['all', '全部方向'], ...gl.map(g => [g.key, g.label])].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(dir === k), onclick: () => { dir = k; lastMin = -1; tick(true); } }, l)));
      const shown = evs.filter(e => dir === 'all' || e._k === dir).slice(0, max);
      if (!shown.length) { list.replaceChildren(h('div', { class: 'dpb-empty' }, '這個車站沒有接下來的發車（可能是各路線的終點站，或已收車）。')); return; }
      list.replaceChildren(...shown.map(e => {
        const sv = e.sv, wait = Math.floor(e.t - nowS), m = Math.floor(wait / 60);
        const stop = sv.stops[e.i], gou = H.gouOf(sv, e.base);
        const nx = wait < 120 ? 'まもなく' : m >= 60 ? `${Math.floor(m / 60)} 時間 ${m % 60} 分後` : `${m} 分後`;
        return h('button', { type: 'button', class: 'dpr' + (wait < 120 ? ' soon' : ''), onclick: () => HK.trainSheet && HK.trainSheet(H, e) },
          h('span', { class: 'dpr-t' }, h('b', null, hm(e.t)), h('small', null, nx)),
          h('span', { class: 'dpr-m' },
            h('span', { class: 'dpr-1' }, typeTag(sv), e.extra ? h('span', { class: 'ttag t-xtra' }, '臨時') : null, h('b', null, H.destOf(sv, e.i)), h('small', null, ' 行')),
            h('span', { class: 'dpr-2' }, h('i', { style: `background:${sv.color || '#5d7d70'}` }), h('span', null, gou || sv.routeName)),
            HK.congChip ? h('span', { class: 'dpr-3' }, HK.congChip(H, sv, e.base, e.i)) : null),
          h('span', { class: 'dpr-p' }, stop && stop.platformName ? `${stop.platformName}番線` : null),
          h('span', { class: 'dpr-c', 'aria-hidden': 'true' }, '›'));
      }));
    }
    tick(true); timer = setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } tick(false); }, 1000);
    return { el, stop: () => clearInterval(timer) };
  }
  /** 點選路線圖車站後顯示的小視窗：停靠路線、接下來的發車、時刻表與乘車連結。 */
  let _pop = null;
  function stationPop(H, st, box) {
    if (_pop) { _pop.stop(); _pop = null; }
    const board = pidsBoard(H, st.id, 5); _pop = board;
    const lines = chipLines(H, st.id, null);
    box.hidden = false;
    box.replaceChildren(...[
      h('div', { class: 'pop-head' }, h('strong', null, H.codeBadges(st.id), st.zh), st.en ? h('span', { class: 'pop-en' }, st.en) : null, h('button', { type: 'button', class: 'pop-x', 'aria-label': '關閉', onclick: () => { board.stop(); box.hidden = true; } }, '×')),
      lines.length ? h('div', { class: 'pop-lines' }, h('span', null, '停靠路線'), ...lines) : null,
      board.el,
      h('div', { class: 'pop-btns' },
        sdEntry(st.zh) ? h('a', { class: 'btn sm', href: stationHref(H, st.zh) }, '車站介紹') : null,
        h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=station&s=' + encodeURIComponent(st.id) }, '這個車站的全日時刻表'),
        h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=route&from=' + encodeURIComponent(st.id) }, '從這裡出發'),
        h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=route&to=' + encodeURIComponent(st.id) }, '前往這裡')),
      dispNote(H) ? h('p', { class: 'note', style: 'margin:6px 0 0;padding:0 14px' }, dispNote(H)) : null].filter(Boolean));
  }

  /** 2.30.0：景點頁第一層，用代表景點照片的卡片選地方（data/areas.json regions[].cover＝景點 id）。 */
  function regionLanding(data, pick) {
    const A = HK._ar; if (!A || !A.regions) return null;
    const cnt = new Map(); data.forEach(d => { const di = distOf((d.stations && d.stations.length ? d.stations : [d.station])[0]); if (di) cnt.set(di.region, (cnt.get(di.region) || 0) + 1); });
    const byId = new Map(data.map(d => [d.id, d]));
    const card = (rid, title, sub, n, ph) => h('button', { type: 'button', class: 'arcard' + (ph ? '' : ' all'), onclick: () => pick(rid, true) },
      ph ? h('img', { src: ph.src, alt: '', loading: 'lazy' }) : null,
      h('span', { class: 'artx' }, h('strong', null, title), sub ? h('small', null, sub) : null, h('em', null, h('span', null, '景點'), ' ' + n)));
    const regs = A.regions.filter(r => cnt.get(r.id));
    return h('div', { class: 'arland' },
      h('p', { class: 'lead' }, '搭電車就能到的光瀨都市圈景點。先選擇想去的地方，再查看景點、餐廳與車站介紹。'),
      h('div', { class: 'argrid' },
        ...regs.map(r => { const c = byId.get(r.cover) || data.find(d => { const di = distOf((d.stations && d.stations.length ? d.stations : [d.station])[0]); return di && di.region === r.id; }); return card(r.id, aL(r), L() === 'en' ? r.ja : r.en, cnt.get(r.id), c && c.photos && c.photos[0]); }),
        card('all', '全部地方', L() === 'en' ? '' : 'All regions', data.length, null)));
  }

  /* ───────── 沿線景點（景點＋餐廳兩個分頁） ───────── */
  async function viewSights(H, root) {
    let data = [], dining = null;
    const sd = await stationData(); await areaData(); areaInit();
    try { data = await HK.getJSON('data/sights.json'); } catch (e) { /* 下面顯示說明 */ }
    try { dining = await HK.getJSON('data/dining.json'); } catch (e) { dining = null; }
    if (!data || !data.length) { root.append(h('div', { class: 'soonbox' }, h('h2', null, '景點資料暫時無法顯示'), h('p', null, '請稍後再試。'))); return; }
    const hasDining = !!(dining && dining.items && dining.items.length);
    const hasSt = !!(sd && sd.stations && sd.stations.length);
    const sightsBox = h('div', { id: 'tab-sights' }), diningBox = h('div', { id: 'tab-dining', hidden: true }), stBox = h('div', { id: 'tab-stations', hidden: true });
    const tabBtns = {};
    const mkTab = (key, label) => (tabBtns[key] = h('button', { type: 'button', role: 'tab', class: 'stab', 'aria-selected': 'false', onclick: () => show(key, true) }, label));
    function show(key, push) {
      if (key === 'dining' && !hasDining) key = 'sights'; if (key === 'stations' && !hasSt) key = 'sights';
      sightsBox.hidden = key !== 'sights'; diningBox.hidden = key !== 'dining'; stBox.hidden = key !== 'stations';
      Object.keys(tabBtns).forEach(k => tabBtns[k].setAttribute('aria-selected', String(k === key)));
      if (push) { try { history.replaceState(null, '', key === 'sights' ? location.pathname + location.search : '#' + key); } catch (e) { /* 忽略 */ } }
    }
    const body = h('div', { class: 'arbody' });
    if (hasDining || hasSt) body.append(h('div', { class: 'stabs', role: 'tablist', 'aria-label': '分類' }, mkTab('sights', '景點'), hasDining ? mkTab('dining', '餐廳') : null, hasSt ? mkTab('stations', '車站介紹') : null));
    body.append(sightsBox, diningBox, stBox);
    const land = regionLanding(data, (rid, push) => {
      if (push) { try { history.pushState(null, '', rid === 'all' ? location.pathname : '?area=' + rid); } catch (e) { /* 忽略 */ } }
      areaSet(rid, 'all'); show('sights', false); land.hidden = true; body.hidden = false;
      const y = root.getBoundingClientRect().top + scrollY - 80; if (scrollY > y) scrollTo(0, Math.max(0, y));
    });
    if (land) {
      body.prepend(h('button', { type: 'button', class: 'arback', onclick: () => {
        areaSet('all', 'all'); show('sights', false);
        try { history.pushState(null, '', location.pathname); } catch (e) { /* 忽略 */ }
        body.hidden = true; land.hidden = false; scrollTo(0, Math.max(0, root.getBoundingClientRect().top + scrollY - 80));
      } }, '← 選擇地方'));
      const atLand = () => { const qs = new URLSearchParams(location.search); return !location.hash && !qs.has('area') && !qs.has('district'); };
      land.hidden = !atLand(); body.hidden = !land.hidden;
      addEventListener('popstate', () => {
        const qs = new URLSearchParams(location.search), r = qs.get('area'), d = qs.get('district'), A = HK._ar;
        const dd = d && A.districts.find(x => x.id === d);
        areaSet(dd ? dd.region : (r && A.regions.some(x => x.id === r) ? r : 'all'), dd ? d : 'all');
        land.hidden = !atLand(); body.hidden = !land.hidden;
      });
      root.append(land);
    }
    root.append(body);
    if (hasSt) stationsTab(H, stBox, data, dining);

    /* ── 景點 ── */
    const sDist = data.map(d => distOf((d.stations && d.stations.length ? d.stations : [d.station])[0]));
    const sArts = [], sChips = [], sNone = h('p', { class: 'note', hidden: true }, '沒有符合條件的景點。');
    sightsBox.append(h('p', { class: 'lead' }, '搭電車就能到的光瀨都市圈景點。每個景點都標示最近的車站，可以直接查時刻表或規劃乘車。'), areaBar(sDist),
      h('nav', { class: 'lchips sjump', 'aria-label': '景點' }, data.map((d, k) => { const a = h('a', { class: 'lchipbtn', href: '#' + d.id, onclick: () => show('sights', false) }, d.name); sChips.push(a); return a; })), sNone);
    data.forEach((d, di) => {
      const main = h('img', { src: d.photos[0].src, alt: d.photos[0].alt, loading: 'lazy' }), cap = h('figcaption', null, d.photos[0].cap || '');
      const thumbs = d.photos.length > 1 ? h('div', { class: 'sthumbs' }, d.photos.map((p, k) => h('button', { type: 'button', 'aria-label': p.alt, 'aria-pressed': String(k === 0), onclick: ev => { main.src = p.src; main.alt = p.alt; cap.textContent = p.cap || ''; ev.currentTarget.parentNode.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); } }, h('img', { src: p.src, alt: '', loading: 'lazy' })))) : null;
      // 最近車站可以有一個以上（例：平倉市革命紀念公園＝平倉公園西、東平倉）
      const names = d.stations && d.stations.length ? d.stations : [d.station];
      const nears = names.map(nm => {
        const st = stByName(H, nm), id = st && st.id, lines = id ? chipLines(H, id, null) : [];
        return h('div', { class: 'snear' }, h('strong', null, '最近車站'), h('span', { class: 'sn' }, id ? H.codeBadges(id) : null, nm), lines.length ? h('span', { class: 'sl' }, lines) : null,
          id || sdEntry(nm) ? h('div', { class: 'sbtns' },
            sdEntry(nm) ? h('a', { class: 'btn sm', href: stationHref(H, nm) }, '車站介紹') : null,
            id ? h('a', { class: 'btn sm ghost', href: 'timetable.html?s=' + encodeURIComponent(id) }, '車站時刻表') : null,
            id ? h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=map&s=' + encodeURIComponent(id) }, '路線圖與接下來的發車') : null,
            id ? h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=route&to=' + encodeURIComponent(id) }, '前往這裡') : null) : h('p', { class: 'note', style: 'margin:6px 0 0' }, '這個車站尚未收錄在目前的時刻表資料中。'));
      });
      const art = h('article', { class: 'sight', id: d.id },
        h('figure', { class: 'sfig' }, main, cap, thumbs),
        h('div', { class: 'sbody' },
          h('div', { class: 'stag', style: SIGHT_BADGE[d.id] ? `--bc:${SIGHT_BADGE[d.id][1]}` : null },
          SIGHT_BADGE[d.id] ? h('span', { class: 'bic' }, SIGHT_BADGE[d.id][0]) : null, d.tag),
          h('h2', null, d.name, h('small', null, `${d.kana}　${d.en}`)),
          sDist[di] ? h('p', { class: 'sarea' }, areaTag(sDist[di])) : null,
          h('p', { class: 'slead' }, d.lead),
          ...d.body.map(p => h('p', null, p)),
          h('ul', { class: 'spoints' }, d.points.map(p => h('li', null, p))),
          d.address ? h('p', { class: 'saddr' }, h('strong', null, '住址'), L() === 'en' && d.addressEn ? d.addressEn : d.address) : null,
          ...nears));
      sArts.push(art); sightsBox.append(art);
    });
    function drawS() { let n = 0; sArts.forEach((a, k) => { const ok = inArea(sDist[k]) || (AREA.region === 'all' && AREA.district === 'all'); a.hidden = !ok; sChips[k].hidden = !ok; if (ok) n++; }); sNone.hidden = n > 0; }
    AREA.subs.push(drawS); drawS();

    /* ── 餐廳 ── */
    if (hasDining) {
      const lang = (window.HK_I18N && window.HK_I18N.lang) || 'ja';
      const T = dining.tiers, qs = new URLSearchParams(location.search);
      let tier = qs.get('tier') || 'all', sta = qs.get('station') || 'all';
      if (!T[tier]) tier = 'all'; if (sta !== 'all' && !dining.stations.includes(sta)) sta = 'all';
      const list = h('div', { class: 'dgrid' }), count = h('p', { class: 'dcount', 'aria-live': 'polite' });
      const tierBtns = {}, sel = h('select', { id: 'dstation', onchange: ev => { sta = ev.target.value; draw(); } });
      const dDistOf = n => distOf(n);
      function fillSel() {
        const ok = dining.stations.filter(n => (AREA.region === 'all' && AREA.district === 'all') || inArea(dDistOf(n)));
        if (sta !== 'all' && !ok.includes(sta)) sta = 'all';
        sel.replaceChildren(h('option', { value: 'all' }, '全部車站'), ...ok.map(n => h('option', { value: n }, n)));
        sel.value = sta;
      }
      const tierRow = h('div', { class: 'lchips dtier', role: 'group', 'aria-label': '價位' },
        ...['all', '1', '2', '3'].map(k => (tierBtns[k] = h('button', { type: 'button', class: 'lchipbtn', 'aria-pressed': String(k === tier), onclick: () => { tier = k; draw(); } }, k === 'all' ? '全部價位' : `${T[k].label}　${T[k].price}`))));
      const catalog = dining.items;
      function card(r) {
        const st = stByName(H, r.station), id = st && st.id;
        const blurb = lang === 'zh' ? r.zh : lang === 'en' && r.en ? r.en : r.ja, genre = lang === 'en' && r.genreEn ? r.genreEn : r.genre;
        return h('article', { class: 'dcard t' + r.tier },
          h('div', { class: 'dhead' }, h('span', { class: 'dtag t' + r.tier }, T[r.tier].label), h('span', { class: 'dgenre' }, genre)),
          h('h3', null, dn.name(r), h('small', null, dn.sub(r))),
          h('p', { class: 'sarea' }, areaTag(distOf(r.station))),
          h('p', { class: 'ddish' }, h('strong', null, '推薦'), dn.dish(r)),
          h('p', { class: 'dblurb' }, blurb),
          h('dl', { class: 'dinfo' },
            h('dt', null, '價位'), h('dd', null, dn.price(r)),
            h('dt', null, '最近車站'), h('dd', null, id ? H.codeBadges(id) : null, r.station, L() === 'en' ? ' (' : '（', r.walk, L() === 'en' ? ')' : '）'),
            h('dt', null, '住址'), h('dd', null, dn.addr(r)),
            h('dt', null, '營業時間'), h('dd', null, dn.hours(r)),
            h('dt', null, '公休'), h('dd', null, r.closed)),
          id ? h('div', { class: 'sbtns' }, h('a', { class: 'btn sm', href: 'timetable.html?s=' + encodeURIComponent(id) }, '車站時刻表'), h('a', { class: 'btn sm ghost', href: 'timetable.html?tab=route&to=' + encodeURIComponent(id) }, '前往這裡')) : null);
      }
      function draw() {
        Object.keys(tierBtns).forEach(k => tierBtns[k].setAttribute('aria-pressed', String(k === tier)));
        fillSel();
        const rows = catalog.filter(r => (tier === 'all' || String(r.tier) === tier) && (sta === 'all' || r.station === sta) && ((AREA.region === 'all' && AREA.district === 'all') || inArea(distOf(r.station))));
        list.replaceChildren(...(rows.length ? rows.map(card) : [h('p', { class: 'note' }, '沒有符合條件的餐廳。')]));
        count.textContent = `${rows.length} 間`;
        try { const q = new URLSearchParams(location.search); tier === 'all' ? q.delete('tier') : q.set('tier', tier); sta === 'all' ? q.delete('station') : q.set('station', sta); const s2 = q.toString(); history.replaceState(null, '', (s2 ? '?' + s2 : location.pathname) + (location.hash || '')); } catch (e) { /* 忽略 */ }
      }
      diningBox.append(h('p', { class: 'lead' }, '沿線各站附近的推薦餐廳，分成三個價位，可以依地方、行政區、價位與車站篩選。'), areaBar(catalog.map(r => distOf(r.station))),
        h('div', { class: 'dfilter' }, tierRow, h('label', { class: 'f dsel' }, h('span', null, '車站'), sel), count),
        list, h('p', { class: 'note' }, '※ 店名、住址、價格與營業時間皆為虛構，價位為每人預算的概估。'));
      AREA.subs.push(draw); draw();
    }
    const hh = location.hash.slice(1), tb = (new URLSearchParams(location.search)).get('tab');
    show(hh === 'dining' || tb === 'dining' ? 'dining' : hh === 'stations' || tb === 'stations' ? 'stations' : 'sights', false);
    if (location.hash && !['#dining', '#stations'].includes(location.hash)) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView(), 50); }
  }


  /* ───────── 車站介紹：一覽（沿線景點頁的第三個分頁） ───────── */
  function sightsOfStation(data, name) { const n = normZh(name); return (data || []).filter(d => (d.stations && d.stations.length ? d.stations : [d.station]).some(x => normZh(x) === n || normZh(x).startsWith(n) || n.startsWith(normZh(x)))); }
  function photosOfStation(e, data) {
    if (e && e.photos && e.photos.length) return e.photos;
    const out = []; sightsOfStation(data, e.name).forEach(d => (d.photos || []).forEach(p => out.push({ src: p.src, alt: p.alt, cap: `${d.name}${p.cap ? '：' + p.cap : ''}` })));
    return out;
  }
  function stationsTab(H, box, data) {
    const sd = HK._sd, list = sd.stations.map(e => ({ e, st: stByName(H, e.name), ph: photosOfStation(e, data) }));
    list.sort((a, b) => (a.st ? 0 : 1) - (b.st ? 0 : 1) || a.e.name.localeCompare(b.e.name, 'ja'));
    const lineSet = new Map(); list.forEach(x => { if (x.st) H.svcs.forEach(sv => { if (sv.stops.some(t => t.station === x.st.id && t.pax !== false) && !lineSet.has(sv.line)) lineSet.set(sv.line, sv.color); }); });
    const stDist = list.map(x => distOf(x.e.name) || distOf(x.st && x.st.zh));
    let line = 'all'; const grid = h('div', { class: 'dgrid stgrid' }), chips = h('div', { class: 'lchips', role: 'group', 'aria-label': '路線' });
    const servesLine = (st, ln) => st && H.svcs.some(sv => sv.line === ln && sv.stops.some(t => t.station === st.id && t.pax !== false));
    function draw() {
      chips.replaceChildren(h('button', { type: 'button', class: 'lchipbtn', 'aria-pressed': String(line === 'all'), onclick: () => { line = 'all'; draw(); } }, '全部路線'),
        ...[...lineSet.entries()].map(([ln, col]) => h('button', { type: 'button', class: 'lchipbtn', 'aria-pressed': String(line === ln), onclick: () => { line = ln; draw(); } }, h('i', { style: `background:${col}` }), ln)));
      const rows = list.filter((x, k) => (line === 'all' || servesLine(x.st, line)) && ((AREA.region === 'all' && AREA.district === 'all') || inArea(stDist[k])));
      grid.replaceChildren(...(rows.length ? rows.map(x => {
        const e = x.e, st = x.st, xd = stDist[list.indexOf(x)], lines = st ? chipLines(H, st.id, null) : [], sg = sightsOfStation(data, e.name);
        let primary = null;
        if (st) for (const sv of H.svcs) { if (sv.stops.some(t => t.station === st.id && t.pax !== false)) { primary = sv; break; } }
        return h('a', { class: 'dcard stcard', href: stationHref(H, e.name), style: primary ? `--bc:${primary.color}` : null },
          primary ? h('span', { class: 'lbadge', title: primary.line }, primary.line.slice(0, 1)) : null,
          x.ph.length ? h('img', { src: x.ph[0].src, alt: x.ph[0].alt || '', loading: 'lazy' }) : null,
          h('h3', null, st ? H.codeBadges(st.id) : null, st ? st.zh : e.name, st && st.en ? h('small', null, st.en) : null),
          xd ? h('p', { class: 'sarea' }, areaTag(xd)) : null,
          lines.length ? h('div', { class: 'sl' }, lines) : null,
          e.intro && e.intro[0] ? h('p', { class: 'dblurb' }, e.intro[0]) : null,
          sg.length ? h('p', { class: 'note', style: 'margin:0' }, '附近景點：' + sg.map(d => d.name).join('、')) : null);
      }) : [h('p', { class: 'note' }, '沒有符合條件的車站。')]));
    }
    box.append(h('p', { class: 'lead' }, '各站的專屬介面：時刻表、停靠種別、月台、轉乘、附近的景點與餐廳。'), areaBar(stDist), chips, grid); AREA.subs.push(draw); draw();
  }

  /* ───────── 車站專屬頁面（station.html?s=車站ID 或 ?n=車站名稱） ───────── */
  async function viewStationPage(H, root) {
    const sd = await stationData(); let data = []; try { data = await HK.getJSON('data/sights.json'); } catch (e) { /* 沒有景點資料也能顯示 */ }
    let dining = null; try { dining = await HK.getJSON('data/dining.json'); } catch (e) { dining = null; }
    const q = new URLSearchParams(location.search); let st = q.get('s') && H.stById[q.get('s')] || (q.get('n') ? stByName(H, q.get('n')) : null);
    const name = st ? st.zh : (q.get('n') || '');
    const e = sdEntry(name) || { name, intro: [] };
    if (!st && !name) { root.append(h('div', { class: 'soonbox' }, h('h2', null, '找不到這個車站'), h('p', null, h('a', { href: 'sights.html#stations' }, '回到車站介紹')))); return; }
    const ttl = (st ? st.zh : name) + '｜光瀨都市鉄道'; document.title = ttl;
    const sid = st && st.id, sg = sightsOfStation(data, name), photos = photosOfStation(e, data);
    const tr = (st && H.events.get(sid)) || [];
    const day = tr.filter(x => x.t >= 0 && x.t < H.DAY), fl0 = day.length ? H.firstLast(day.map(x => x.t)) : null, first = fl0 ? fl0[0] : null, last = fl0 ? fl0[1] : null;
    const lines = sid ? chipLines(H, sid, null) : [];

    /* 標題與照片 */
    let hero = null;
    if (photos.length) {
      const main = h('img', { src: photos[0].src, alt: photos[0].alt || '', loading: 'lazy' }), cap = h('figcaption', null, photos[0].cap || '');
      const thumbs = photos.length > 1 ? h('div', { class: 'sthumbs' }, photos.map((p, k) => h('button', { type: 'button', 'aria-label': p.alt || '', 'aria-pressed': String(k === 0), onclick: ev => { main.src = p.src; main.alt = p.alt || ''; cap.textContent = p.cap || ''; ev.currentTarget.parentNode.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); } }, h('img', { src: p.src, alt: '', loading: 'lazy' })))) : null;
      hero = h('figure', { class: 'sfig', style: 'margin:0' }, main, cap, thumbs);
    }
    const facts = h('dl', { class: 'sp-facts' });
    const fact = (k, v) => { if (v == null || v === '') return; facts.append(h('dt', null, k), h('dd', null, v)); };
    await areaData(); const myDist = distOf(name);
    if (myDist) fact('所在地', areaText(myDist));
    if (e.operator) fact('經營', e.operator);
    if (st) {
      fact('停靠路線', lines.length ? h('span', { class: 'sl' }, lines) : null);
      if (H.zonesConfigured) fact('票價分區', st.zones && st.zones.length ? `第 ${st.zones.join('・')} 區` : null);
      fact('首班／末班', first != null ? `${H.hm(first)}／${H.hm(last)}` : null);
      const wl = H.walkLinks.filter(w => w.a === sid || w.b === sid);
      fact('步行轉乘', wl.length ? [...new Set(wl.map(w => `${H.stName(w.a === sid ? w.b : w.a)}（約 ${Math.round(w.sec / 60)} 分）`))].join('、') : null);
    }
    const btns = h('p', { class: 'sp-btns' }, sid ? [
      h('a', { class: 'btn', href: 'timetable.html?s=' + encodeURIComponent(sid) }, '全日時刻表'),
      h('a', { class: 'btn ghost', href: 'timetable.html?tab=route&from=' + encodeURIComponent(sid) }, '從這裡出發'),
      h('a', { class: 'btn ghost', href: 'timetable.html?tab=route&to=' + encodeURIComponent(sid) }, '前往這裡'),
      h('a', { class: 'btn ghost', href: 'timetable.html?tab=map&s=' + encodeURIComponent(sid) }, '路線圖')] : null, e.link ? h('a', { class: 'btn ghost', href: e.link.href }, e.link.label) : null);
    root.append(h('div', { class: 'crumb' }, h('a', { href: 'index.html' }, '首頁'), ' ＞ ', h('a', { href: 'sights.html#stations' }, '沿線景點與車站介紹'), ' ＞ ', st ? st.zh : name));
    root.append(h('section', { class: 'sp-hero' + (hero ? '' : ' nophoto') },
      h('div', null,
        h('div', { class: 'sp-name' }, h('h1', null, st ? st.zh : name), sid ? H.codeBadges(sid) : null, ...(e.tags || []).map(t => h('span', { class: 'sp-tag ' + (t.k || '') }, t.t))),
        st && st.en ? h('p', { class: 'sp-sub' }, st.en) : null,
        ...(e.intro || []).map(t => h('p', { class: 'sp-intro' }, t)), facts.children.length ? facts : null, btns),
      hero));
    if (!st) root.append(h('p', { class: 'note' }, '這個車站尚未收錄在目前的時刻表資料中，所以還沒有時刻表與路線資料；新的路網快照上傳後會自動出現。'));

    const sec = (title, ...kids) => { const el = h('section', { class: 'sp-sec' }, h('h2', null, title), ...kids); root.append(el); return el; };
    /* 1.5.0：時刻表・停靠的列車・月台 預設收起（details），標題旁的小字是摘要；網址帶 #tt／#trains／#pf 時自動展開 */
    const secC = (id, title, sum, ...kids) => { const el = h('details', { class: 'sp-sec sp-fold', id }, h('summary', null, h('h2', null, title), sum ? h('span', { class: 'sum' }, sum) : null), h('div', { class: 'sp-foldbody' }, ...kids)); if (location.hash === '#' + id) el.open = true; root.append(el); return el; };

    if (st) {
      /* 時刻表 */
      secC('tt', '時刻表', first != null ? `首班 ${H.hm(first)}／末班 ${H.hm(last)}` : '', HK.ttPanel(H, sid));

      /* 各種別的停靠狀況 */
      const byRoute = new Map();
      tr.forEach(x => { if (x.t < 0 || x.t >= H.DAY) return; let g = byRoute.get(x.sv.routeName); if (!g) byRoute.set(x.sv.routeName, g = { sv: x.sv, n: 0, day: 0, dests: new Map(), ts: [] }); g.n++; if (x.t >= 36000 && x.t < 57600) g.day++; g.ts.push(x.t); const dn = H.destOf(x.sv, x.i); g.dests.set(dn, (g.dests.get(dn) || 0) + 1); });
      if (byRoute.size) {
        const rows = [...byRoute.values()].sort((a, b) => b.n - a.n); rows.forEach(g => { const f = H.firstLast(g.ts.slice().sort((a, b) => a - b)); g.first = f[0]; g.last = f[1]; });
        secC('trains', '停靠的列車', `${rows.length} 種`, h('div', { class: 'tblwrap' }, h('table', { class: 'sp-tbl' },
          h('thead', null, h('tr', null, h('th', null, '路線・種別'), h('th', null, '行先'), h('th', null, '日間每小時'), h('th', null, '一天的班數'), h('th', null, '首班／末班'))),
          h('tbody', null, rows.map(g => h('tr', null,
            h('td', null, h('i', { class: 'dot', style: `background:${g.sv.color}` }), g.sv.routeName),
            h('td', null, [...g.dests.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(d => d[0]).join('、')),
            h('td', null, `${(g.day / 6).toFixed(g.day % 6 ? 1 : 0)} 班`), h('td', null, `${g.n} 班`), h('td', null, `${H.hm(g.first)}／${H.hm(g.last)}`)))))),
          h('p', { class: 'note', style: 'margin:6px 0 0' }, '依目前的時刻表（含調度方案）計算；日間為 10:00–16:00。')); }

      /* 月台與停車時間 */
      const byPf = new Map();
      H.svcs.forEach(sv => sv.stops.forEach((t, i) => { if (t.station !== sid || t.pax === false || !t.platformName) return; const k = String(t.platformName); let g = byPf.get(k); if (!g) byPf.set(k, g = { pf: k, routes: new Set(), dests: new Map(), dw: new Map() }); g.routes.add(sv.routeName); const dn = H.destOf(sv, i); g.dests.set(dn, (g.dests.get(dn) || 0) + 1); const dw = Math.round(t.dep - t.arr); g.dw.set(dw, (g.dw.get(dw) || 0) + 1); }));
      if (byPf.size) {
        const rows = [...byPf.values()].sort((a, b) => a.pf.localeCompare(b.pf, 'ja', { numeric: true }));
        secC('pf', '月台', `${rows.length} 個月台`, h('div', { class: 'tblwrap' }, h('table', { class: 'sp-tbl' },
          h('thead', null, h('tr', null, h('th', null, '月台'), h('th', null, '行先'), h('th', null, '路線・種別'))),
          h('tbody', null, rows.map(g => h('tr', null, h('td', null, `${g.pf} 番線`), h('td', null, [...g.dests.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(d => d[0]).join('、')), h('td', null, [...g.routes].join('、'))))))));
      }

      /* 到主要車站所要時間 */
      const hubs = (sd.hubs || []).map(n => stByName(H, n)).filter(x => x && x.id !== sid);
      if (hubs.length) {
        const cards = hubs.map(hb => { const j = H.search(sid, hb.id, 10 * 3600, 1)[0]; return j ? h('a', { class: 'sp-hub', href: 'timetable.html?tab=route&from=' + encodeURIComponent(sid) + '&to=' + encodeURIComponent(hb.id) }, h('strong', null, hb.zh), `最快約 ${Math.round((j.arr - j.dep) / 60)} 分`) : null; }).filter(Boolean);
        if (cards.length) sec('到主要車站所要時間', h('div', { class: 'sp-ng' }, cards), h('p', { class: 'note', style: 'margin:6px 0 0' }, '以 10:00 之後最早的班次計算，不含站內步行與等車時間。'));
      }
    }

    /* 站內與出口補充（stations.json 的 facilities / exits，有填才顯示） */
    if (e.exits && e.exits.length) sec('出口', h('div', { class: 'sp-ex' }, e.exits.map(x => h('div', null, h('strong', null, x.name), x.note || ''))));
    if (e.facilities && e.facilities.length) sec('站內設施', h('div', { class: 'sp-fac' }, e.facilities.map(f => typeof f === 'string' ? h('span', null, f) : h('div', { class: 'sp-floor' }, h('strong', null, f.floor), h('span', null, f.items.join('、'))))));

    /* 車站周邊 */
    const names = new Set([normZh(name)]); const rest = dining && dining.items ? dining.items.filter(r => names.has(normZh(r.station)) || normZh(r.station).startsWith(normZh(name)) || normZh(name).startsWith(normZh(r.station))) : [];
    if (sg.length || rest.length) {
      const lang = (window.HK_I18N && window.HK_I18N.lang) || 'ja', T = (dining && dining.tiers) || {};
      const kids = [];
      if (sg.length) kids.push(h('div', { class: 'sp-near' }, sg.map(d => h('a', { class: 'sp-card', href: 'sights.html#' + d.id }, d.photos && d.photos[0] ? h('img', { src: d.photos[0].src, alt: d.photos[0].alt || '', loading: 'lazy' }) : null, h('div', null, h('span', { class: 't s' }, '景點'), h('strong', null, d.name), d.lead)))));
      if (rest.length) {
        kids.push(h('h3', { class: 'sp-h3' }, '附近的餐廳'));
        kids.push(h('div', { class: 'dgrid' }, rest.sort((a, b) => a.tier - b.tier).map(r => h('article', { class: 'dcard t' + r.tier },
          h('div', { class: 'dhead' }, h('span', { class: 'dtag t' + r.tier }, (T[r.tier] || {}).label || ''), h('span', { class: 'dgenre' }, lang === 'en' && r.genreEn ? r.genreEn : r.genre)),
          h('h3', null, dn.name(r), h('small', null, dn.sub(r))), h('p', { class: 'ddish' }, h('strong', null, '推薦'), dn.dish(r)),
          h('dl', { class: 'dinfo' }, h('dt', null, '價位'), h('dd', null, dn.price(r)), h('dt', null, '營業時間'), h('dd', null, dn.hours(r)), h('dt', null, '公休'), h('dd', null, r.closed), h('dt', null, '住址'), h('dd', null, dn.addr(r)))))));
        kids.push(h('p', { style: 'margin:10px 0 0' }, h('a', { class: 'btn sm ghost', href: 'sights.html?station=' + encodeURIComponent(rest[0].station) + '#dining' }, '到餐廳頁依價位篩選')));
      }
      sec('車站周邊', ...kids);
    }
    root.append(h('p', { style: 'margin:30px 0 0' }, h('a', { class: 'btn ghost', href: 'sights.html#stations' }, '回到車站介紹一覽')));
  }

  Object.assign(HK, { dirsOf, expandSv, variantOf, lineBlock, lineBlockTop, lineBlockBottom, relT, dirLabel, stLink, chipLines, dispNote, viewLines, viewSights, viewStationPage, stationData, stationHref, sdEntry, stationPop, pidsBoard, depTimes, groupsOf });
})(window);
