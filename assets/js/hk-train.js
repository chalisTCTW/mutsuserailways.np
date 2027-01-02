/* hk-train.js — 2.35.0 列車詳細（彈出面板）。發車案內與車站時刻表的每一班車點下去都開這個。
 * 內容：種別・列車名・行先、乘車月台・編組・座席・運行狀況（ATOS）、混雜推計、停車站與時刻（區間混雜色、依時刻表推算的位置）。 */
(function () {
  'use strict';
  const HK = window.HK;
  const LVC = ['c0', 'c1', 'c2', 'c3'];

  function statusOf(sv) {
    const S = window.HK_STATUS;
    if (!S || !S.at || !S.routes) return { cls: 'na', text: '沒有即時資料' };
    const nm = String(sv.routeName || ''), r = S.routes.find(x => x.name === nm || (sv.route && x.name === sv.route.zh));
    if (!r || (!r.delayed && !r.stalled)) return { cls: 'ok', text: '平常運轉' };
    if (r.stalled) return { cls: 'bad', text: '有列車停車中' };
    return { cls: 'warn', text: `延誤 最長約 ${Math.max(1, Math.round(r.maxDelaySec / 60))} 分` };
  }

  let open = null;
  function close() { if (open) { open.remove(); open = null; document.removeEventListener('keydown', esc); } }
  function esc(e) { if (e.key === 'Escape') close(); }

  /** ev：{ sv, i, base }（H.events／H.departures 的元素）。 */
  HK.trainSheet = function (H, ev) {
    close();
    const h = HK.h, sv = ev.sv, base = ev.base, stops = sv.stops, here = ev.i, last = stops[stops.length - 1];
    const now = H.nowSec(), T = k => base + stops[k].dep, A = k => base + stops[k].arr;
    let pos = -1;
    if (now >= T(0) && now <= A(stops.length - 1)) for (let k = 0; k < stops.length; k++) if (T(k) <= now) pos = k;
    const gou = H.gouOf(sv, base), dest = H.destOf(sv, here), color = sv.isHS ? ((HK.CFG && HK.CFG.hsColor) || '#136880') : (sv.color || '#1f6b54');
    const ink = sv.isHS ? '#fff' : (sv.ink || '#fff');
    const pf = stops[here] && stops[here].platformName;
    const st = statusOf(sv);
    const cg = HK.congSegs ? HK.congSegs(H, sv, base) : null;
    let busiest = -1;
    if (cg) cg.p.forEach((p, k) => { if (k >= here && p != null && (busiest < 0 || p > cg.p[busiest])) busiest = k; });
    const lis = stops.map((s, k) => {
      const p = cg ? cg.p[k] : null, lv = p == null ? -1 : HK.congLv(p, cg.ex);
      const isLast = k === stops.length - 1, isHere = k === here;
      return h('li', { class: [T(k) < now && !isHere && k < here ? 'past' : '', isHere ? 'here' : '', k === pos ? 'pos' : ''].filter(Boolean).join(' ') || null },
        h('span', { class: 'ts-t' }, isLast ? [h('b', null, HK.hm(A(k))), h('small', null, '到')] : [k > 0 && HK.hm(A(k)) !== HK.hm(T(k)) ? h('small', null, HK.hm(A(k)) + ' 到') : null, h('b', null, HK.hm(T(k)))]),
        h('span', { class: 'ts-node', 'aria-hidden': 'true' }),
        h('span', { class: 'ts-n' }, h('b', null, H.stName(s.station)), isHere ? h('em', null, '本站') : null, k === pos && !isHere ? h('em', { class: 'pos' }, '列車約在這附近（依時刻表）') : null,
          h('small', null, s.platformName ? `${s.platformName}番線` : ''), k === busiest ? h('small', { class: 'ts-top' }, `▼ 下一區間最擁擠（約 ${p}%）`) : null),
        isLast ? null : h('span', { class: 'ts-seg ' + (lv < 0 ? 'na' : LVC[lv]), 'aria-hidden': 'true' }));
    });
    const cut = here - 2, ol = h('ol', { class: 'ts-stops' }, lis);
    if (cut >= 2) {
      lis.slice(0, cut).forEach(li => { li.hidden = true; });
      const more = h('li', { class: 'ts-more' }, h('button', { type: 'button', onclick: () => { lis.slice(0, cut).forEach(li => { li.hidden = false; }); more.remove(); } }, `顯示從始發 ${H.stName(stops[0].station)} 起的停車站（${cut} 站）`));
      ol.prepend(more);
    }
    const grp = HK.groupsOf ? HK.groupsOf(H).find(g => g.svs.includes(sv)) : null;
    const cgBox = HK.congChip ? h('div', { class: 'ts-cg' }, h('div', null, h('small', null, '從本站起的混雜（推計）'), HK.congChip(H, sv, base, here, true)),
      busiest >= 0 ? h('p', null, `最擁擠區間：${H.stName(stops[busiest].station)} → ${H.stName(stops[busiest + 1].station)}（約 ${cg.p[busiest]}%）`) : null) : null;
    const panel = h('div', { class: 'ts-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': '列車詳細' },
      h('header', { style: `--rc:${color};--ri:${ink}` },
        h('div', { class: 'ts-hl' }, HK.typeTag(sv), ev.extra ? h('span', { class: 'ttag t-xtra' }, '臨時') : null, h('span', null, gou || sv.routeName)),
        h('h2', null, dest, h('small', null, ' 行')),
        h('p', null, `${H.stName(stops[here].station)} ${HK.hm(T(here))} 發 → ${H.stName(last.station)} ${HK.hm(A(stops.length - 1))} 到`),
        h('button', { type: 'button', class: 'ts-x', 'aria-label': '關閉', onclick: close }, '×')),
      h('div', { class: 'ts-body' },
        h('div', { class: 'ts-facts' },
          h('div', null, h('small', null, '乘車月台'), h('b', null, pf ? `${pf}番線` : '—')),
          h('div', null, h('small', null, '編組'), h('b', null, H.carsLabel(sv) || '—')),
          h('div', null, h('small', null, '座席'), h('b', null, H.reserveLabel(sv) || '全車自由席')),
          h('div', null, h('small', null, '運行狀況'), h('b', { class: 'st-' + st.cls }, st.text))),
        cg && busiest >= 0 ? cgBox : null,
        h('h3', null, '停車站與時刻', cg ? h('small', null, '線的顏色＝各區間的混雜程度') : null),
        ol,
        h('div', { class: 'ts-acts' },
          h('a', { class: 'btn sm', href: 'timetable.html?tab=route&from=' + encodeURIComponent(stops[here].station) }, `從${H.stName(stops[here].station)}出發查詢路線`),
          grp ? h('a', { class: 'btn sm ghost', href: 'routes.html?r=' + encodeURIComponent(grp.name) }, '路線資訊') : null)));
    const ov = h('div', { class: 'ts-ov', onclick: e => { if (e.target === ov) close(); } }, panel);
    document.body.append(ov); open = ov;
    document.addEventListener('keydown', esc);
    panel.querySelector('.ts-x').focus();
    if (window.HK_I18N) window.HK_I18N.scan(ov);
  };
  HK.trainClose = close;
})();
