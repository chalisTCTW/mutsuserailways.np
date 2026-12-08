/* 天照神楽鉄道 獨立頁面（kagura.html）。班次資料沿用本站 data/snapshot.json，篩出路線名稱含「神楽」的班次。 */
(function (root) {
  'use strict';
  const HK = root.HK || {};
  const h = HK.h;
  const DAY = 86400;
  const pad = n => String(n).padStart(2, '0');
  const hm = t => { const s = ((t % DAY) + DAY) % DAY; return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)); };
  const el = (tag, cls, ...kids) => h(tag, cls ? { class: cls } : null, ...kids);
  let KS = new Set(), KL = new Set();
  const isKg = sv => /神楽/.test((sv.routeName || '') + (sv.line || '')) || sv.stops.some(x => KS.has(x.station));
  const isRapid = sv => /快速/.test((sv.type || '') + (sv.routeName || '')) || (sv.stops.some(x => KS.has(x.station)) && !sv.stops.some(x => KL.has(x.station)));

  const PH = {
    'shrine-gate': '御天照大神宮的朱紅樓門',
    'obetsu': '川形鷗別站的巴洛克式站房',
    'train': '與光瀨都市鉄道新5080形連結運轉的神楽線快速',
    'rapid': '停靠川形鷗別站的神楽線快速',
    'kamihatsumi': '上初海站的月台',
    'ikea': '上初海站附近的大型家具賣場',
    'shrine-hall': '御天照大神宮的拜殿與廣場',
    'shrine-night': '夜晚點燈的鳥居參道',
    'obetsu-platform': '川形鷗別站的月台與站房',
    'tensho': '天照站的站房與站前道路',
    'tensho-platform': '天照站的月台與雨棚',
    'kawagata': '夜晚的川形站與山坡上的老町並'
  };
  const img = (k, eager) => h('img', {
    src: 'assets/img/kagura/' + k + '.jpg',
    srcset: 'assets/img/kagura/' + k + '-s.jpg 640w, assets/img/kagura/' + k + '.jpg 1600w',
    sizes: '(max-width: 760px) 100vw, 1000px', alt: PH[k] || '', loading: eager ? 'eager' : 'lazy'
  });
  const sec = (en, zh) => h('h2', { class: 'kg-h' }, el('span', 'en', en), zh);

  const STN = {
    '千瀨初海': { town: '初海市', note: '光瀨都市鉄道花川本線轉乘站。神楽線的列車在這裡分出，往西南駛向天照。', link: '千瀨初海' },
    '上初海': { town: '初海市', note: '站前就是大型家具賣場與新興住宅區，假日有不少搭電車來買家具的家庭。', photo: 'kamihatsumi', link: '上初海' },
    '北天照': { town: '天照市', note: '天照市北邊的住宅區車站，普通列車在這裡交會。', link: '北天照' },
    '天照': { town: '天照市', note: '天照市的傳統市中心。步行約 480 公尺就是御天照大神宮，快速全部停車。', photo: 'tensho', link: '天照', sight: 'otensho' },
    '川形': { town: '鷗別町', note: '鷗別町東側的小站。站旁的山坡上是保留著木造老屋的町並，夜晚亮起燈的窗戶一路延伸到月台邊。', photo: 'kawagata', link: '川形' },
    '川形鷗別': { town: '鷗別町', note: '鷗別町的中央車站，保存著少見的巴洛克式站房，是神楽線的終點。', photo: 'obetsu', link: '川形鷗別' }
  };

  function model(H) {
    KS = new Set(); KL = new Set();
    (H.stations || []).forEach(st => { const n = H.stName(st.id); if (['上初海', '北天照', '天照', '川形', '川形鷗別'].indexOf(n) >= 0) KS.add(st.id); if (['上初海', '北天照', '川形'].indexOf(n) >= 0) KL.add(st.id); });
    const svcs = (H.svcs || []).filter(isKg);
    const longest = svcs.filter(sv => !isRapid(sv)).concat(svcs).sort((a, b) => b.stops.length - a.stops.length)[0];
    const order = [];
    if (longest) longest.stops.forEach(x => { if (order.indexOf(x.station) < 0) order.push(x.station); });
    if (order.length && H.stName(order[0]).indexOf('鷗別') >= 0) order.reverse();
    const ends = order.length > 1 ? [order[order.length - 1], order[0]] : [];
    const rapidStops = new Set();
    svcs.filter(isRapid).forEach(sv => sv.stops.forEach(x => rapidStops.add(x.station)));
    return { svcs, order, ends, rapidStops };
  }

  function statusBar(H, M) {
    const now = H.nowSec();
    const any = M.svcs.length > 0;
    const act = any ? (H.activeTrains(now) || []).filter(a => isKg(a.sv)).length : 0;
    return h('div', { class: 'kg-status' + (any ? '' : ' warn') },
      el('span', 'lbl', '運行情報'),
      el('b', null, !any ? '本日無運行' : '神楽線　平常運轉'),
      el('span', 'sub', !any ? '快照裡還沒有神楽線的班次資料。' : act ? '目前有 ' + act + ' 列列車運行中。' : '目前沒有運行中的列車。'),
      el('span', 'time', hm(now)));
  }

  function hero() {
    const slides = ['shrine-gate', 'obetsu', 'train', 'kamihatsumi'];
    const box = el('div', 'kg-hero');
    const figs = slides.map((k, i) => { const f = h('figure', { class: i ? '' : 'on' }, img(k, i === 0), h('figcaption', null, PH[k])); box.append(f); return f; });
    box.append(h('div', { class: 'kg-hero-copy' }, el('b', 'kg-catch', '搭一節小火車，去神明的城鎮。'), el('span', null, '千瀨初海～天照～川形鷗別　神楽線')));
    let k = 0;
    setInterval(() => { figs[k].className = ''; k = (k + 1) % figs.length; figs[k].className = 'on'; }, 6000);
    return box;
  }

  function newsCard(D) {
    const c = el('section', 'kg-card');
    c.append(sec('News', '最新消息'));
    const ul = el('ul', 'kg-news');
    (D.news || []).forEach(n => ul.append(h('li', null, h('time', null, n.date), h('span', { class: 'kg-tag t-' + (n.kind || 'info') }, n.tag), h('span', null, n.title))));
    c.append(ul);
    return c;
  }

  function eventCards(D, go) {
    const c = el('section', 'kg-card kg-ev-wrap');
    c.append(sec('Events & Campaigns', '活動與企劃'));
    const g = el('div', 'kg-ev');
    (D.events || []).forEach(e => g.append(h('article', { class: 'kg-evc', id: 'ev-' + e.id },
      e.photo ? h('div', { class: 'ph' }, img(e.photo), e.stamp ? el('span', 'kg-stamp', e.stamp) : null) : null,
      h('div', { class: 'bd' }, h('span', { class: 'kg-tag t-' + (e.kind || 'event') }, e.tag), h('h3', null, e.title), el('p', 'when', e.when), ...(e.body || []).map(p => h('p', null, p))))));
    c.append(g);
    return c;
  }

  function banners(go) {
    const b = (t, s, cls, tab) => h('a', { class: 'kg-bn ' + cls, href: '#' + tab, onclick: ev => { ev.preventDefault(); go(tab); } }, el('b', null, t), el('span', null, s));
    return h('div', { class: 'kg-bns' },
      b('神楽一日乘車券', '全線一天自由上下車', 'b1', 'ticket'),
      b('神楽線集章之旅', '沿線 6 站蓋章收集', 'b2', 'home'),
      b('時刻表', '查詢各站發車時刻', 'b3', 'timetable'),
      b('沿線散步', '車站與周邊景點', 'b4', 'along'));
  }

  function tabHome(H, M, p, go, D) {
    p.append(statusBar(H, M), hero(), banners(go));
    const two = el('div', 'kg-two');
    two.append(newsCard(D));
    const side = el('section', 'kg-card kg-side');
    side.append(sec('Next trains', '各站下一班'));
    const now = H.nowSec();
    const ks = M.order.filter(id => STN[H.stName(id)]);
    const tb = h('table', { class: 'kg-tb' }, h('thead', null, h('tr', null, h('th', null, '車站'), h('th', null, '鷹田方向'), h('th', null, '川形鷗別方向'))));
    const body = h('tbody');
    ks.forEach(id => {
      const nx = dir => {
        const e = deps(H, M, id, dir).find(e => e.t >= now);
        return e ? h('span', null, isRapid(e.sv) ? el('i', 'kg-r', '快') : null, hm(e.t)) : '—';
      };
      body.append(h('tr', null, h('td', null, H.stName(id)), h('td', { class: 'num' }, nx(1)), h('td', { class: 'num' }, nx(0))));
    });
    tb.append(body);
    side.append(el('div', 'kg-scroll', tb), el('p', 'kg-note', '「快」＝快速。'));
    two.append(side);
    p.append(two, eventCards(D, go));
  }

  function deps(H, M, id, dir) {
    const want = M.ends[dir], idx = M.order.indexOf(id), wi = M.order.indexOf(want);
    if (id === want) return [];
    return (H.departures(id) || []).filter(e => {
      if (!isKg(e.sv)) return false;
      const nxt = e.sv.stops[e.i + 1]; if (!nxt) return false;
      const a = M.order.indexOf(e.sv.stops[e.i].station), b = M.order.indexOf(nxt.station);
      if (a < 0 || b < 0) return false;
      return (b > a) === (wi > idx);
    }).sort((a, b) => a.t - b.t);
  }

  function tabTimetable(H, M, p) {
    const c = el('section', 'kg-card');
    c.append(sec('Timetable', '時刻表'), el('p', 'lead', '選擇車站與方向。粉紅色的時刻是快速，底線是當日最終班車。'));
    const sel = h('select', null, ...M.order.map(id => h('option', { value: id }, H.stName(id))));
    const t0 = M.order.find(id => H.stName(id) === '天照'); if (t0) sel.value = t0;
    let dir = 0;
    const seg = el('div', 'kg-seg');
    const bs = M.ends.map((id, i) => { const b = h('button', { type: 'button', onclick: () => { dir = i; sync(); } }, H.stName(id) + ' 方向'); seg.append(b); return b; });
    const out = el('div', null);
    function sync() {
      bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === dir)));
      const ev = deps(H, M, sel.value, dir);
      out.replaceChildren();
      if (!ev.length) { out.append(el('div', 'kg-empty', '這個方向沒有發車（可能是終點站，或快照裡還沒有神楽線班次）。')); return; }
      const last = ev[ev.length - 1].t, by = new Map();
      ev.forEach(e => { const k = Math.floor((e.t % DAY) / 3600); if (!by.has(k)) by.set(k, []); by.get(k).push(e); });
      const tb = el('div', 'kg-tt');
      [...by.keys()].sort((a, b) => a - b).forEach(k => tb.append(h('div', { class: 'row' }, el('b', null, pad(k)),
        h('div', null, ...by.get(k).map(e => h('span', { class: 'm' + (isRapid(e.sv) ? ' r' : '') + (e.t === last ? ' last' : ''), title: '開往 ' + H.destOf(e.sv, e.i) }, pad(Math.floor(e.t % 3600 / 60)), isRapid(e.sv) ? el('sup', null, '快') : null))))));
      out.append(tb);
      const fl = H.firstLast(ev.map(e => e.t % DAY));
      if (fl) out.append(el('p', 'kg-note', '首班 ' + hm(fl[0]) + '／末班 ' + hm(fl[1])));
    }
    sel.addEventListener('change', sync);
    c.append(h('div', { class: 'kg-f' }, h('label', null, '車站', sel), h('div', null, el('span', 'lab', '方向'), seg)), out);
    p.append(c);
    sync();
  }

  function tabTicket(H, M, p) {
    const c = el('section', 'kg-card');
    c.append(sec('How to ride', '搭乘方式'), el('p', 'lead', '神楽線的列車採一人服務（司機兼收票）。千瀨初海以外的車站大多為無人站，請依下列步驟搭乘。'));
    const st = [['上車時抽取整理券', '從車廂後方的車門上車，抽取整理券。從有人站上車並已購票的旅客不需要。'],
      ['確認車資', '駕駛座上方的車資表會依整理券號碼顯示應付金額。'],
      ['下車時付款', '從前方車門下車，把整理券和車資投入運賃箱。車上可以兌換零錢。']];
    c.append(h('ol', { class: 'kg-steps' }, ...st.map(([a, b], i) => h('li', null, el('span', 'n', String(i + 1)), h('div', null, el('b', null, a), h('p', null, b))))));
    c.append(el('p', 'kg-warn', '神楽線無法使用 IC 卡乘車，請以現金或車票搭乘。'));
    p.append(c);
    const t = el('section', 'kg-card');
    t.append(sec('Tickets', '優惠車票'));
    const tk = (name, price, body, stamp) => h('div', { class: 'kg-tk' }, stamp ? el('span', 'kg-stamp', stamp) : null, el('b', null, name), el('span', 'pr', price), h('p', null, body));
    t.append(h('div', { class: 'kg-tks' },
      tk('神楽一日乘車券', '成人 ¥1,200／兒童 ¥600', '當天可在神楽線全線（千瀨初海～川形鷗別）自由上下車。在千瀨初海、天照、川形鷗別的窗口，或直接向列車司機購買。', '人氣'),
      tk('營運移管紀念入場券', '¥800（5 枚一組）', '紀念府鉄天照線移交天照神楽鉄道營運，收錄上初海、北天照、天照、川形、川形鷗別五站的硬券入場券。數量有限，售完為止。', '限定'),
      tk('御天照大神宮 參拜車票', '成人 ¥900', '千瀨初海～天照來回車票，附大神宮授與所的御守兌換券。年末年始期間也可以使用。', ''),
      tk('天照・千瀨地方二日券', '¥27,500（光瀨都市鉄道發售）', '連續兩天搭乘神楽線各停與快速，加上特急しらたか 3 往復、花川本線 滝井川～音織、新御笠～三浦，以及御笠市煤礦產業博物館的免費參觀券。', '周遊')));
    t.append(h('div', { class: 'kg-warn' }, el('b', null, '與光瀨都市鉄道連結運轉的快速'), h('p', null, '部分快速會和光瀨都市鉄道的列車連結運轉，1～3 號車為指定席。指定席的費用與規則，以光瀨都市鉄道的規定為準。'), h('p', null, h('a', { href: 'booking.html' }, '光瀨都市鉄道 線上訂票'))));
    t.append(el('p', 'kg-note', '從鷹田、井上、四万、井上追分搭乘直通列車時，該區間的車資依光瀨都市鉄道的規定另計。'));
    p.append(t);
  }

  function tabAlong(H, M, p) {
    const c = el('section', 'kg-card');
    c.append(sec('Along the line', '沿線散步'), el('p', 'lead', '神楽線從千瀨初海出發，穿過初海的新興住宅區，經過天照的老市街，抵達鷗別町的田園。'));
    const list = el('ol', 'kg-line');
    const ids = M.order.length ? M.order.filter(id => STN[H.stName(id)]) : [];
    const names = ids.length ? ids.map(id => H.stName(id)) : Object.keys(STN);
    names.forEach((nm, i) => {
      const s = STN[nm] || {}, id = ids[i];
      const rapid = id ? M.rapidStops.has(id) : false;
      list.append(h('li', { class: rapid ? 'rp' : '' },
        h('div', { class: 'dot' }),
        h('div', { class: 'tx' },
          h('div', { class: 'nm' }, el('b', null, nm), s.town ? el('span', 'town', s.town) : null, rapid ? el('span', 'kg-tag t-rapid', '快速停車') : null),
          s.note ? h('p', null, s.note) : null,
          h('p', { class: 'lk' }, h('a', { href: 'station.html?n=' + encodeURIComponent(s.link || nm) }, '車站介紹'), s.sight ? h('a', { href: 'sights.html#' + s.sight }, '御天照大神宮') : null)),
        s.photo ? h('div', { class: 'ph' }, img(s.photo)) : null));
    });
    c.append(list);
    p.append(c);
    const g = el('section', 'kg-card');
    g.append(sec('Photo gallery', '沿線風景'));
    g.append(h('div', { class: 'kg-gal' }, ...['shrine-hall', 'shrine-night', 'obetsu-platform', 'tensho-platform', 'ikea', 'train'].map(k => h('figure', null, img(k), h('figcaption', null, PH[k])))));
    p.append(g);
  }

  function tabFleet(H, M, p) {
    const c = el('section', 'kg-card');
    c.append(sec('Rolling stock', '車輛介紹'));
    c.append(h('div', { class: 'kg-fleet' }, h('div', { class: 'ph' }, img('rapid')), h('div', null,
      h('h3', null, '5010形'),
      h('p', null, '天照神楽鉄道的主力車輛，以光瀨都市鉄道新5080形為基礎打造的單節柴油客車，車頭兩端都有駕駛室，一節就能來回行駛。'),
      h('p', null, '車內是通勤型的長條座椅，原本中門的位置也延長成座位，讓一節車廂坐得下更多人。車身側面是三層的粉紫色飾帶，以及「KAGURA RAILWAYS」的標誌。'),
      h('p', null, '尖峰時段會兩節連結運轉，快速與普通共用同一款車輛。'),
      h('p', null, '部分快速會和光瀨都市鉄道新5080形連結運轉，1～3 號車（新5080形）為指定席，指定席規則以光瀨都市鉄道為準。'))),
      h('figure', { class: 'kg-fig' }, img('train'), h('figcaption', null, PH.train)));
    p.append(c);
  }

  function tabAbout(H, M, p) {
    const c = el('section', 'kg-card');
    c.append(sec('About us', '公司簡介'));
    const row = (k, v) => h('tr', null, h('th', null, k), h('td', null, v));
    c.append(el('div', 'kg-scroll', h('table', { class: 'kg-tb kg-kv' }, h('tbody', null,
      row('公司名稱', '天照神楽鉄道'),
      row('營運路線', '神楽線　千瀨初海～川形鷗別（全線單線）'),
      row('車站數', '6 站（千瀨初海、上初海、北天照、天照、川形、川形鷗別）'),
      row('直通運轉', '部分列車直通光瀨都市鉄道花川本線 鷹田'),
      row('沿線地區', '初海市・天照市・鷗別町')))));
    p.append(c);
    const h2 = el('section', 'kg-card');
    h2.append(sec('History', '沿革'));
    h2.append(h('ul', { class: 'kg-hist' },
      h('li', null, el('b', null, '府鉄時代'), h('p', null, '這條路線原本是府鉄天照線，連接千瀨初海與天照、鷗別町一帶，川形鷗別的巴洛克式站房就是當年留下來的。')),
      h('li', null, el('b', null, '2026 年'), h('p', null, '府鉄天照線交由天照神楽鉄道營運，改名為神楽線。新設的快速在千瀨初海～川形鷗別之間只停天照，並直通到鷹田。')),
      h('li', null, el('b', null, '今後'), h('p', null, '以「搭電車去參拜、去散步」為目標，和沿線的市町、店家一起舉辦各種活動，讓更多人來到天照與鷗別。'))));
    p.append(h2);
  }

  const TABS = [
    { id: 'home', zh: '首頁', en: 'Home', fn: tabHome },
    { id: 'timetable', zh: '時刻表', en: 'Timetable', fn: tabTimetable },
    { id: 'ticket', zh: '搭乘方式・車票', en: 'Tickets', fn: tabTicket },
    { id: 'along', zh: '沿線散步', en: 'Along the line', fn: tabAlong },
    { id: 'fleet', zh: '車輛介紹', en: 'Trains', fn: tabFleet },
    { id: 'about', zh: '公司簡介', en: 'About', fn: tabAbout }
  ];

  async function boot() {
    const tabsEl = document.getElementById('kgTabs'), host = document.getElementById('kgPanels');
    if (!tabsEl || !host) return;
    let H, M, D = { news: [], events: [] };
    try { const r = await fetch('data/kagura-news.json', { cache: 'no-store' }); if (r.ok) D = await r.json(); } catch (e) { }
    try { H = await HK.load(); M = model(H); }
    catch (e) { host.replaceChildren(h('div', { class: 'kg-card' }, h('h2', null, '資料暫時無法顯示'), h('p', null, '載入快照時發生問題，請稍後再試。'))); return; }
    const panels = new Map();
    const btns = TABS.map(t => { const b = h('button', { class: 'kg-tab', type: 'button', role: 'tab', id: 'tab-' + t.id }, t.zh, el('span', 'en', t.en)); b.addEventListener('click', () => select(t.id, true)); tabsEl.append(b); return b; });
    function select(id, push) {
      const i = Math.max(0, TABS.findIndex(t => t.id === id)), t = TABS[i];
      btns.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
      if (!panels.has(t.id)) {
        const p = h('div', { class: 'kg-panel', role: 'tabpanel' });
        panels.set(t.id, p); host.append(p);
        try { t.fn(H, M, p, x => select(x, true), D); } catch (e) { p.append(h('div', { class: 'kg-card' }, h('p', null, '這個分頁暫時無法顯示。'))); }
      }
      panels.forEach((q, k) => { q.hidden = k !== t.id; });
      if (push && location.hash !== '#' + t.id) history.replaceState(null, '', '#' + t.id);
      if (push) root.scrollTo({ top: 0, behavior: 'smooth' });
      document.title = t.zh + '｜天照神楽鉄道';
    }
    root.addEventListener('hashchange', () => select((location.hash || '').slice(1) || 'home', false));
    select((location.hash || '').slice(1) || 'home', false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
