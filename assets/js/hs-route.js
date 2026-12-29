/* hs-route.js — 2.36.0 万瀨高速鉄道專頁：班次查詢（含地圖外延伸站）＋直式路線圖與轉乘面板。 */
(function () {
  'use strict';
  const DAY = 86400;
  const GO = {
    '汐崎': '往衣川・本磯島', '新勝守': '往勝守市區・天鳥地方', '新光瀨': '往光瀨市區・尾羽川地方・松沢空港',
    '東平倉': '往平倉・五原地方・光瀨市區', '咲海': '往滝井川・花川本線北段', '新御笠': '往御笠市', '新岩沢': '往高之川市中心'
  };
  const HUB = ['新勝守', '新光瀨', '東平倉'];
  const STJSON = { '新光瀨': '幸村/新光瀨' };
  const EXTRA_LINES = { '新岩沢': [['秋葉鉄道 新都心線', '#7a5aa8']] };
  const KIND = { in: ['站內轉乘', 'k-in'], walk: ['出站步行', 'k-walk'], ticket: ['需另購車票', 'k-tk'] };
  const pad = n => String(n).padStart(2, '0');
  const hm = t => { t = ((Math.round(t) % DAY) + DAY) % DAY; return pad(Math.floor(t / 3600)) + ':' + pad(Math.floor(t % 3600 / 60)); };
  const yen = v => '¥' + Number(v).toLocaleString('en-US');
  const scan = el => { if (window.HK_I18N && window.HK_I18N.scan) window.HK_I18N.scan(el); };

  async function init() {
    const HK = window.HK; if (!HK || !HK.load) return;
    const qBox = document.getElementById('hs-q'), mBox = document.getElementById('hs-line');
    if (!qBox && !mBox) return;
    const H = await HK.load(), h = HK.h, CFG = HK.CFG || {};
    const anchor = (CFG.hsExt && CFG.hsExt.afterZh) || '新御笠';
    const seenT = new Set(), hsTrips = (H.trips || []).filter(tr => { if (!tr.sv.isHS) return false; const k = tr.sv.idx + '|' + (((Math.round(tr.base) % DAY) + DAY) % DAY); if (seenT.has(k)) return false; seenT.add(k); return true; });

    /* 車站順序：從班次推（最長的停車順序為骨架），再接上地圖外延伸站 */
    const order = [];
    const seqs = hsTrips.map(tr => tr.sv.stops.filter(s => s.pax !== false).map(s => H.stName(s.station)));
    const downSeqs = seqs.filter(q => q.indexOf('新光瀨') >= 0 && q.indexOf('東平倉') > q.indexOf('新光瀨'));
    downSeqs.sort((a, b) => b.length - a.length).forEach(q => q.forEach((n, k) => {
      if (order.includes(n)) return;
      const nx = q.slice(k + 1).find(x => order.includes(x));
      if (nx) order.splice(order.indexOf(nx), 0, n); else order.push(n);
    }));
    (H.hsExtStops || []).forEach(e => { if (!order.includes(e.zh)) order.push(e.zh); });
    const extSet = new Set((H.hsExtStops || []).map(e => e.zh));
    const idOf = zh => { const q = (H.hsQueryStations || []).find(s => s.zh === zh); if (q) return q.id; const s = H.stations.find(x => x.zh === zh); return s ? s.id : null; };

    /* 延伸後的班次：真實班次＋（以新御笠為終點／起點時）地圖外段的時刻 */
    const trips = hsTrips.map(tr => {
      const sv = tr.sv, gou = H.gouOf(sv, tr.base) || '', t = {};
      const st = sv.stops.filter(s => s.pax !== false);
      st.forEach(s => { t[H.stName(s.station)] = [tr.base + (s.arr != null ? s.arr : s.dep), tr.base + s.dep]; });
      const first = H.stName(st[0].station), last = H.stName(st[st.length - 1].station);
      if (H.hsExtProfile && (H.hsExtStops || []).length) {
        if (last === anchor) {
          const P = H.hsExtProfile(gou, t[anchor][1], true);
          if (P) P.stops.forEach(o => { if (o.zh !== anchor && !o.pass) t[o.zh] = [o.arr, o.dep]; });
        } else if (first === anchor) {
          const P = H.hsExtProfile(gou, t[anchor][0], false);
          if (P) P.stops.forEach(o => { if (o.zh !== anchor && !o.pass) t[o.zh] = [o.arr, o.dep]; });
        }
      }
      return { sv, gou, t };
    });
    const stopsAt = zh => { const k = new Set(); trips.forEach(x => { if (x.t[zh]) k.add(String(x.gou).replace(/\d+号$/, '')); }); return k; };
    const kinds = [...new Set(trips.map(x => String(x.gou).replace(/\d+号$/, '')).filter(Boolean))];
    const KCOL = k => /みさこ/.test(k) ? 'ms' : 'tr';

    function fareOf(f, t) {
      const inQ = zh => (H.hsQueryStations || []).some(s => s.zh === zh);
      if (inQ(f) && inQ(t) && H.hsFareExt) { const r = H.hsFareExt(f, t); if (r) return { base: r.zoneFee, seat: r.seat }; }
      if (!extSet.has(f) && !extSet.has(t) && H.searchEx && H.ticketFaresFor) {
        try {
          const L = H.searchEx(idOf(f), idOf(t), H.nowSec(), 10, { allowHighSpeed: true });
          const j = L.find(j => j.legs.every(l => l.sv && l.sv.isHS));
          const tf = j && H.ticketFaresFor(j.legs);
          if (tf) return { base: tf.adult, seat: null };
        } catch (_) { }
      }
      return null;
    }

    if (qBox) {
      const now0 = H.nowSec();
      const opt = sel => order.map(n => h('option', { value: n, selected: n === sel ? 'selected' : null }, n));
      const fSel = h('select', { 'aria-label': '出發站', onchange: run }, opt('新勝守'));
      const tSel = h('select', { 'aria-label': '到達站', onchange: run }, opt(order.includes('新岩沢') ? '新岩沢' : order[order.length - 1]));
      const sw = h('button', { type: 'button', class: 'hsq-sw', 'aria-label': '對調出發站與到達站', onclick: () => { const v = fSel.value; fSel.value = tSel.value; tSel.value = v; run(); } }, '⇅');
      const out = h('div', { class: 'hsq-out', 'aria-live': 'polite' });
      qBox.replaceChildren(
        h('div', { class: 'hsq-h' }, h('b', null, '查詢班次'), h('small', null, `${hm(now0)} 以後`)),
        h('div', { class: 'hsq-in' }, h('label', null, h('small', null, '出發'), fSel), sw, h('label', null, h('small', null, '到達'), tSel)), out);
      function run() {
        const f = fSel.value, t = tSel.value, now = H.nowSec();
        if (f === t) { out.replaceChildren(h('p', { class: 'hsq-msg' }, '出發站與到達站相同。')); scan(out); return; }
        const rel = s => ((s - now) % DAY + DAY) % DAY;
        const list = trips.filter(x => x.t[f] && x.t[t] && x.t[t][0] > x.t[f][1])
          .sort((a, b) => rel(a.t[f][1]) - rel(b.t[f][1])).filter(x => rel(x.t[f][1]) < DAY - 60).slice(0, 3);
        if (!list.length) { out.replaceChildren(h('p', { class: 'hsq-msg' }, '這兩站之間沒有直達的高速鉄道班次。')); scan(out); return; }
        const fr = fareOf(f, t);
        const bk = 'booking.html?from=' + encodeURIComponent(idOf(f) || '') + '&to=' + encodeURIComponent(idOf(t) || '') + '&hs=1&t=' + hm(list[0].t[f][1]);
        out.replaceChildren(
          h('ul', { class: 'hsq-res' }, list.map((x, i) => {
            const d = x.t[f][1], a = x.t[t][0], m = Math.round((a - d) / 60);
            return h('li', { class: i === 0 ? 'first' : null },
              h('span', { class: 'hsq-t' }, h('b', null, hm(d)), h('i', { 'aria-hidden': 'true' }, '→'), h('b', null, hm(a))),
              h('span', { class: 'hsq-m' }, x.gou ? h('span', { class: 'hsq-g ' + KCOL(x.gou) }, x.gou) : null, h('small', null, m >= 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m} 分`)),
              i === 0 ? h('span', { class: 'hsq-nx' }, '下一班') : null);
          })),
          h('div', { class: 'hsq-f' },
            h('span', null, fr ? [h('small', null, '乘車券 '), h('b', null, yen(fr.base)), fr.seat ? h('small', null, `　指定席特急券 +${yen(fr.seat)}`) : null] : h('small', null, '票價請在訂票頁確認')),
            h('a', { class: 'hsq-bk', href: bk }, '訂票 →')));
        scan(out);
      }
      HK.hsQuerySet = (f) => { if (order.includes(f)) { fSel.value = f; run(); qBox.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
      run(); scan(qBox);
    }

    if (mBox) {
      const sd = await HK.getJSON('data/stations.json', true).catch(() => null);
      const info = zh => ((sd && sd.stations) || []).find(x => x.name === (STJSON[zh] || zh));
      const linesAt = zh => {
        const id = idOf(zh); if (!id || extSet.has(zh)) return [];
        const ids = new Set([id]); (H.walkLinks || []).forEach(w => { if (w.a === id) ids.add(w.b); if (w.b === id) ids.add(w.a); });
        const m = new Map();
        H.svcs.forEach(sv => { if (sv.isHS || !sv.stops.some(s => ids.has(s.station) && s.pax !== false)) return; const nm = String(sv.line || sv.routeName).replace(/（.*$/, ''); if (!m.has(nm)) m.set(nm, sv.color || '#888'); });
        return [...m.entries()];
      };
      const kindOf = zh => {
        if (zh === '新岩沢') return 'ticket';
        const id = idOf(zh); if (!id || extSet.has(zh)) return null;
        const direct = H.svcs.some(sv => !sv.isHS && sv.stops.some(s => s.station === id && s.pax !== false));
        if (direct) return 'in';
        return (H.walkLinks || []).some(w => w.a === id || w.b === id) ? 'walk' : null;
      };
      const viaOf = zh => { const id = idOf(zh); const w = (H.walkLinks || []).find(w => w.a === id || w.b === id); return w ? H.stName(w.a === id ? w.b : w.a) : null; };
      const chip = ([n, c]) => h('span', { class: 'hsr-lc' }, h('i', { style: `background:${c}` }), n);
      const firstUeha = order[0] === '新勝守' ? null : order[0], afterTohe = order[order.indexOf('東平倉') + 1];
      const rows = [];
      const legend = h('div', { class: 'hsr-lg' }, kinds.map((k, i) => h('span', null, h('i', { class: 'on t' + i }), '特急' + k)), h('span', { class: 'hsr-mute' }, '● 停車　○ 通過'));
      order.forEach(zh => {
        if (zh === firstUeha) rows.push(h('li', { class: 'hsr-sec' }, h('span', null, '上羽本線直通')));
        if (zh === afterTohe) rows.push(h('li', { class: 'hsr-sec' }, h('span', null, '白令鉄道 管轄')));
        if (zh === '新勝守') rows.push(h('li', { class: 'hsr-sec' }, h('span', null, '光瀨都市鉄道 管轄')));
        const at = stopsAt(zh), hub = HUB.includes(zh), kd = (hub || GO[zh]) ? kindOf(zh) : null, lines = linesAt(zh).concat(EXTRA_LINES[zh] || []);
        const ext = (H.hsExtStops || []).find(e => e.zh === zh);
        const dots = h('span', { class: 'hsr-dots' }, kinds.map((k, i) => h('i', { class: (at.has(k) ? 'on' : 'off') + ' t' + i })));
        const body = h('span', { class: 'hsr-b' },
          h('span', { class: 'hsr-n' }, h('b', null, zh), ext && ext.en ? h('small', null, ext.en) : null, kd ? h('em', { class: KIND[kd][1] }, KIND[kd][0]) : null),
          GO[zh] ? h('span', { class: 'hsr-go' }, GO[zh]) : null,
          hub && lines.length ? h('span', { class: 'hsr-lcs' }, lines.map(chip)) : null);
        const e = info(zh);
        const can = !!(e || lines.length || GO[zh]);
        rows.push(h('li', { class: 'hsr-st' + (hub ? ' hub' : '') }, can
          ? h('button', { type: 'button', onclick: () => sheet(zh, kd, lines, e) }, dots, body, h('span', { class: 'hsr-chev', 'aria-hidden': 'true' }, '›'))
          : h('div', null, dots, body)));
      });
      mBox.replaceChildren(legend, h('ol', { class: 'hsr-line' }, rows));
      scan(mBox);

      let ov = null;
      const close = () => { if (ov) { ov.remove(); ov = null; document.removeEventListener('keydown', esc); } };
      const esc = ev => { if (ev.key === 'Escape') close(); };
      function sheet(zh, kd, lines, e) {
        close();
        const ph = e && e.photos && e.photos[0], via = kd === 'walk' ? viaOf(zh) : null;
        const pane = h('div', { class: 'hsr-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': zh },
          h('div', { class: 'hsr-head' }, h('b', null, zh), h('button', { type: 'button', class: 'hsr-x', 'aria-label': '關閉', onclick: close }, '×')),
          h('div', { class: 'hsr-body' },
            ph ? h('figure', null, h('img', { src: ph.src, alt: ph.alt || '' }), ph.cap ? h('figcaption', null, ph.cap) : null) : null,
            kd ? h('div', { class: 'hsr-how' }, h('em', { class: KIND[kd][1] }, KIND[kd][0]), via ? h('span', null, `轉乘車站：${via}`) : null) : null,
            e && e.intro ? e.intro.map(t => h('p', null, t)) : null,
            zh === '新岩沢' ? h('p', null, '持光瀨都市鉄道車票前往高之川市中心，請在本站轉乘秋葉鉄道新都心線，並另外購買秋葉鉄道新都心線的車票。') : null,
            GO[zh] ? h('p', { class: 'hsr-go2' }, GO[zh]) : null,
            lines.length ? [h('h3', null, '可轉乘路線'), h('div', { class: 'hsr-lcs' }, lines.map(chip))] : null,
            h('div', { class: 'hsr-acts' },
              h('button', { type: 'button', class: 'btn sm', onclick: () => { close(); HK.hsQuerySet && HK.hsQuerySet(zh); } }, '從這站出發查詢'),
              e ? h('a', { class: 'btn sm ghost', href: 'station.html?n=' + encodeURIComponent(e.name) }, '車站介紹') : null)));
        ov = h('div', { class: 'hsr-ov', onclick: ev => { if (ev.target === ov) close(); } }, pane);
        document.body.append(ov); document.addEventListener('keydown', esc);
        pane.querySelector('.hsr-x').focus(); scan(ov);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
