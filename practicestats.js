/* My YouTube Guitar Companion · Practice ▸ Statistics
 *
 * How long you've practiced (each Practice window counts while it's open and the page is
 * in front, up to 2 hours at a time), day by day, with a streak; what you've learned in
 * Chords, Fingerpicking, Licks, Scales and Strumming; and the all-time counts from Ear Training
 * and Scale Check. Times are kept as { days: { 'YYYY-MM-DD': { chords: seconds, … } } }.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // [id, name, the window's aria-label, learned key, how many there are]
  const KINDS = [
    ['ear', 'Ear Training', 'Ear Training', null, null],
    ['picking', 'Fingerpicking', 'Fingerpicking', 'pickLearned', () => window.FretPicking && window.FretPicking.PATTERNS.length],
    ['licks', 'Licks & Scales', 'Licks', 'lickLearned', () => window.FretLicks && window.FretLicks.LICKS.length + (window.FretScaleLib ? window.FretScaleLib.ITEMS.length : 0)],
    ['strum', 'Strumming', 'Strumming Practice', 'strumPracLearned', () => window.FretStrumPractice && window.FretStrumPractice.STRUMS.length + window.FretStrumPractice.PROGS.length],
    ['timing', 'Timing Check', 'Strumming Timing', null, null],
    ['scalecheck', 'Scale Check', 'Scale Check', null, null],
  ];
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let log = { days: {} };
  const loaded = E.store.get('practiceLog').then((r) => { const l = r && r.practiceLog; if (l && l.days && typeof l.days === 'object') log = l; }).catch(() => {});
  function add(id, secs) {
    if (!(secs > 1)) return;
    loaded.then(() => {
      const k = dayKey();
      const d = log.days[k] = log.days[k] || {};
      d[id] = Math.round((d[id] || 0) + Math.min(secs, 7200));
      const keys = Object.keys(log.days).sort();
      while (keys.length > 400) delete log.days[keys.shift()];
      E.store.set({ practiceLog: log }).catch(() => {});
      if (!ov.hidden) render();
    });
  }

  // ----- Counting: while a Practice window is open and the page is in front -----
  const since = {};
  const winOf = (label) => document.querySelector(`.cl-overlay > .cl-win[aria-label="${label}"]`);
  const counting = (ovl) => !ovl.hidden && document.visibilityState === 'visible';
  function watch() {
    KINDS.forEach(([id, , label]) => {
      const w = winOf(label);
      const ovl = w && w.parentElement;
      if (!ovl || ovl.dataset.psWatch) return;
      ovl.dataset.psWatch = '1';
      const tick = () => {
        if (counting(ovl)) { if (since[id] == null) since[id] = Date.now(); }
        else if (since[id] != null) { add(id, (Date.now() - since[id]) / 1000); since[id] = null; }
      };
      new MutationObserver(tick).observe(ovl, { attributes: true, attributeFilter: ['hidden'] });
      ovl.psTick = tick;
    });
  }
  const tickAll = () => KINDS.forEach(([, , label]) => { const w = winOf(label); if (w && w.parentElement.psTick) w.parentElement.psTick(); });
  document.addEventListener('visibilitychange', tickAll);
  window.addEventListener('pagehide', () => { KINDS.forEach(([id]) => { if (since[id] != null) { add(id, (Date.now() - since[id]) / 1000); since[id] = Date.now(); } }); });
  // every few minutes, keep what's been counted so far
  setInterval(() => { KINDS.forEach(([id]) => { if (since[id] != null) { add(id, (Date.now() - since[id]) / 1000); since[id] = Date.now(); } }); }, 180000);
  setTimeout(watch, 0); setTimeout(watch, 800);

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M3 3.5V20.5H21" class="ln"/><path d="M5.5 16l4-5 3.5 3 4.5-7 3 2.5" class="ln"/><circle cx="17.5" cy="7" r="1.9" class="dot root"/><circle cx="9.5" cy="11" r="1.9" class="dot"/></svg>';
  const ov = h('div', 'cl-overlay ps-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win ps-win" role="dialog" aria-modal="true" aria-label="Statistics">
    <div class="cl-head"><span class="cl-title">${ICON}Statistics</span><button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="ps-body"></div>
  </div>`;
  document.body.appendChild(ov);
  const body = ov.querySelector('.ps-body');
  const fmt = (s) => { s = Math.round(s || 0); if (s < 60) return s ? `${s} s` : '—'; const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
  const sumDay = (d) => Object.values(d || {}).reduce((a, b) => a + b, 0);
  async function render() {
    await loaded;
    // what's counting now is included
    const live = {};
    KINDS.forEach(([id]) => { if (since[id] != null) live[id] = (Date.now() - since[id]) / 1000; });
    const days = JSON.parse(JSON.stringify(log.days));
    const today = dayKey();
    days[today] = days[today] || {};
    Object.entries(live).forEach(([id, s]) => { days[today][id] = (days[today][id] || 0) + s; });
    const last = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return dayKey(d); });
    const week = last(7);
    const tot = (keys, id) => keys.reduce((a, k) => a + (id ? (days[k] && days[k][id]) || 0 : sumDay(days[k])), 0);
    const all = Object.keys(days);
    // streak: days in a row (to today, or to yesterday) with at least a minute
    let streak = 0;
    for (let i = 0; ; i++) { const d = new Date(); d.setDate(d.getDate() - i); const s = sumDay(days[dayKey(d)]); if (s >= 60) streak++; else if (i === 0) continue; else break; if (i > 800) break; }
    const r = await E.store.get(['lickLearned', 'pickLearned', 'strumPracLearned', 'earStats', 'scaleStats']).catch(() => ({}));
    body.textContent = '';
    // the top: today, this week, all time, streak
    const tiles = h('div', 'ps-tiles');
    [['Today', fmt(tot([today]))], ['This Week', fmt(tot(week))], ['All Time', fmt(tot(all))], ['Day Streak', `${streak} ${streak === 1 ? 'day' : 'days'}`]].forEach(([l, v]) => { const t = h('div', 'ps-tile'); t.append(h('div', 'ps-tv', v), h('div', 'ps-tl', l)); tiles.appendChild(t); });
    body.appendChild(tiles);
    // the last 7 days
    const chart = h('div', 'ps-chart');
    const max = Math.max(60, ...week.map((k) => sumDay(days[k])));
    week.forEach((k) => {
      const col = h('div', 'ps-day');
      const s = sumDay(days[k]);
      const bar = h('div', 'ps-bar'); bar.style.height = `${Math.round((s / max) * 100)}%`; bar.title = `${k}: ${fmt(s)}`;
      const wrap = h('div', 'ps-barwrap'); wrap.appendChild(bar);
      const d = new Date(`${k}T12:00:00`);
      col.append(h('div', 'ps-dv', s ? fmt(s) : ''), wrap, h('div', 'ps-dl', k === today ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })));
      chart.appendChild(col);
    });
    body.appendChild(h('div', 'ps-h', 'The Last 7 Days'));
    body.appendChild(chart);
    // each practice
    body.appendChild(h('div', 'ps-h', 'By Practice'));
    const tbl = h('div', 'ps-table');
    const head = h('div', 'ps-row ps-headrow');
    ['', 'Today', 'This Week', 'All Time', 'Learned'].forEach((x) => head.appendChild(h('span', null, x)));
    tbl.appendChild(head);
    KINDS.forEach(([id, name, , lk, count]) => {
      const row = h('div', 'ps-row');
      row.append(h('span', 'ps-name', name), h('span', null, fmt(tot([today], id))), h('span', null, fmt(tot(week, id))), h('span', null, fmt(tot(all, id))));
      const cell = h('span', 'ps-learned');
      if (lk && count) {
        const n = count() || 0, got = Array.isArray(r[lk]) ? r[lk].length : 0;
        const meter = h('span', 'ps-meter'); const fill = h('span', 'ps-fill'); fill.style.width = `${n ? Math.round((got / n) * 100) : 0}%`; meter.appendChild(fill);
        cell.append(meter, h('span', 'ps-lc', `${got} of ${n}`));
      } else cell.textContent = '';
      row.appendChild(cell);
      tbl.appendChild(row);
    });
    body.appendChild(tbl);
    // ear training and scales, all time
    const more = h('div', 'ps-more');
    const ear = r.earStats;
    const earBox = h('div', 'ps-box');
    earBox.appendChild(h('div', 'ps-bh', 'Ear Training'));
    earBox.appendChild(h('div', 'ps-bt', ear && ear.notes ? `${ear.right} of ${ear.notes} right (${Math.round((ear.right / ear.notes) * 100)}%) · ${ear.firstTry} first try · best streak ${ear.best}` : 'No notes yet.'));
    const sc = r.scaleStats && r.scaleStats.all;
    const scBox = h('div', 'ps-box');
    scBox.appendChild(h('div', 'ps-bh', 'Scale Check'));
    scBox.appendChild(h('div', 'ps-bt', sc && sc.notes ? `${sc.good} of ${sc.notes} notes right (${Math.round((sc.good / sc.notes) * 100)}%) · ${sc.runs || 0} runs · best streak ${sc.best}${r.scaleStats.since ? ` · since ${new Date(r.scaleStats.since).toLocaleDateString()}` : ''}` : 'No notes yet.'));
    more.append(earBox, scBox);
    body.appendChild(more);
    // timing check (the strumming timing practice, with the microphone) · reset
    const acts = h('div', 'ps-acts');
    const tc = h('button', 'cl-btn small', 'Open Timing Check');
    tc.type = 'button';
    tc.title = 'Strum along over chord changes while the microphone marks each strum on time, early, late or missed';
    tc.addEventListener('click', () => { close(); setTimeout(() => window.FretPractice && window.FretPractice.open(), 40); });
    const rs = h('button', 'cl-btn small', 'Reset Practice Times');
    rs.type = 'button';
    rs.addEventListener('click', () => {
      acts.textContent = '';
      const yes = h('button', 'cl-btn small primary', 'Reset'), no = h('button', 'cl-btn small', 'Cancel');
      yes.type = no.type = 'button';
      yes.addEventListener('click', () => { log = { days: {} }; KINDS.forEach(([id]) => { if (since[id] != null) since[id] = Date.now(); }); E.store.set({ practiceLog: log }).catch(() => {}); render(); });
      no.addEventListener('click', render);
      acts.append(h('span', 'ps-ask', 'Reset all practice times to zero? (What you’ve learned and the Ear Training and Scales counts stay.)'), yes, no);
    });
    const sc2 = h('button', 'cl-btn small', 'Open Scale Check');
    sc2.type = 'button';
    sc2.title = 'Play a scale while the microphone checks each note';
    sc2.addEventListener('click', () => { close(); setTimeout(() => window.FretScalePractice && window.FretScalePractice.open(), 40); });
    acts.append(tc, sc2, h('span', 'lk-sp'), rs);
    body.appendChild(acts);
  }
  let liveT = 0;
  function open() { E.closeMenus(); ov.hidden = false; render(); clearInterval(liveT); liveT = setInterval(() => { if (!ov.hidden) render(); }, 30000); }
  function close() { ov.hidden = true; clearInterval(liveT); }
  ov.querySelector('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  window.FretPracticeStats = { open, close, add, ICON };
})();
