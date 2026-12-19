/* My YouTube Guitar Companion · Practice ▾ and Tools ▾ on the title rows
 *
 * Every Practice window (Chords · Ear Training · Fingerpicking · Licks · Scales · Strumming)
 * and every tool window (Metronome · Tuner · Mic Tuner · Note Finder) has two small menus on
 * its title row, Practice ▾ and Tools ▾, to jump straight to another one.
 * It also puts the Practice menu (on the menu bar) in that order.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const $ = (id) => document.getElementById(id);
  const winOf = (label) => document.querySelector(`.cl-overlay > .cl-win[aria-label="${label}"]`);
  const titleIcon = (label) => { const w = winOf(label); const s = w && w.querySelector('.cl-title svg'); return s ? s.outerHTML : ''; };
  const toolIcon = (sel) => { const s = document.querySelector(sel); return s ? s.outerHTML : ''; };

  // [name, the window, open it]
  const PRACTICE = [
    ['Chords', 'Chords Practice', () => window.FretChordPractice && window.FretChordPractice.open()],
    ['Ear Training', 'Ear Training', () => window.FretEarTraining && window.FretEarTraining.open()],
    ['Fingerpicking', 'Fingerpicking', () => window.FretPicking && window.FretPicking.open()],
    ['Licks', 'Licks', () => window.FretLicks && window.FretLicks.open()],
    ['Scales', 'Scales Practice', () => window.FretScaleLib && window.FretScaleLib.open()],
    ['Strumming', 'Strumming Practice', () => window.FretStrumPractice && window.FretStrumPractice.open()],
  ];
  const panel = (key) => () => window.FretPanels && window.FretPanels.show(key);
  const TOOLS = [
    ['Loops', 'loops', () => { if (window.FretLoops && window.FretLoops.setOpen) window.FretLoops.setOpen(true); const l = $('loops'); if (l) l.scrollIntoView({ block: 'nearest' }); }],
    ['Metronome', 'metro', panel('metro')],
    ['Tuner', 'tuner', panel('tuner')],
    ['Mic Tuner', 'mictuner', panel('mictuner')],
    ['Note Finder', 'notefinder', () => window.FretFinders && window.FretFinders.open()],
  ];
  const TOOL_ICONS = {
    loops: '<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
    metro: '<svg viewBox="0 0 24 24"><path d="M9 3h6l3.5 18h-13z"/><path d="M12 15l5-9" /><path d="M7 15h10"/></svg>',
    tuner: '<svg viewBox="0 0 24 24"><path d="M9 2v8a3 3 0 0 0 6 0V2"/><path d="M12 13v9"/></svg>',
    mictuner: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>',
  };
  const iconFor = (kind, id) => (kind === 'tools' ? (TOOL_ICONS[id] || titleIcon('Note Finder')) : titleIcon(id));

  // ----- A menu bar on the title row: Library · Tools · Practice · Notebook (the menu bar's own menus) -----
  const BAR = [['Library', 'libraryMenu'], ['Tools', 'toolsMenu'], ['Practice', 'practiceMenu'], ['Notebook', 'notebookMenu']];
  let pop = null, popBtn = null, leaveNow = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } if (popBtn) { popBtn.classList.remove('open'); popBtn = null; } }
  document.addEventListener('mousedown', (e) => { if (pop && !pop.contains(e.target) && !e.target.closest('.wn-btn')) closePop(); }, true);
  document.addEventListener('keydown', (e) => { if (pop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePop(); } }, true);
  window.addEventListener('resize', closePop);
  function openPop(btn, menuId, here, leave) {
    if (popBtn === btn) { closePop(); return; }
    closePop();
    E.closeMenus();
    pop = h('div', 'menu open wn-menu');
    pop.setAttribute('role', 'menu');
    const build = E.builders[menuId];
    if (build) build(pop);
    // the window you're in: ticked, and greyed out
    pop.querySelectorAll('.menu-item').forEach((it) => { const t = it.textContent.replace(/\d+$/, '').trim(); if (t === here) { it.classList.add('selected'); it.disabled = true; } });
    // leave this window first, then open the one picked
    leaveNow = leave;
    pop.addEventListener('click', (e) => {
      const it = e.target.closest('.menu-item');
      if (!it || it.disabled || it.classList.contains('has-sub') || it.classList.contains('lp-empty')) return;
      const l = leaveNow; leaveNow = null;
      if (l) l();
      setTimeout(closePop, 0);
    }, true);
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    pop.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, r.left))}px`;
    pop.style.top = `${r.bottom + 3}px`;
    btn.classList.add('open');
    popBtn = btn;
  }
  // here: the name of this window in the menus (to tick it)
  function navFor(here, leave) {
    const nav = h('span', 'wn-nav');
    nav.setAttribute('role', 'menubar');
    BAR.forEach(([label, menuId]) => {
      const b = h('button', 'wn-btn', label);
      b.type = 'button';
      b.setAttribute('aria-haspopup', 'menu');
      b.addEventListener('mousedown', (e) => e.stopPropagation());
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => { e.stopPropagation(); openPop(b, menuId, here, leave); });
      b.addEventListener('mouseenter', () => { if (pop && popBtn && popBtn !== b && popBtn.parentElement === nav) openPop(b, menuId, here, leave); });
      nav.appendChild(b);
    });
    return nav;
  }

  // ----- On each window's title row -----
  function install() {
    PRACTICE.concat([['Practice Stats', 'Practice Stats'], ['Timing Check', 'Strumming Timing'], ['Scale Check', 'Scale Check']]).forEach(([name, id]) => {
      const win = winOf(id);
      const head = win && win.querySelector(':scope > .cl-head');
      if (!head || head.querySelector('.wn-nav')) return;
      head.querySelectorAll('.pr-nav, .ed-nav').forEach((x) => x.remove());
      head.querySelector('.cl-close').before(navFor(name, () => { const x = win.querySelector('.cl-close'); if (x) x.click(); }));
    });
    const nf = winOf('Note Finder');
    const nfHead = nf && nf.querySelector(':scope > .cl-head');
    if (nfHead && !nfHead.querySelector('.wn-nav')) nfHead.querySelector('.cl-close').before(navFor('Note Finder', () => { const x = nf.querySelector('.cl-close'); if (x) x.click(); }));
    [['metro', 'metro', 'Metronome'], ['tuner', 'tuner', 'Tuner'], ['mictuner', 'mictuner', 'Mic Tuner']].forEach(([elId, key, name]) => {
      const el = $(elId);
      const head = el && el.querySelector(':scope > .mt-head');
      if (!head || head.querySelector('.wn-nav')) return;
      const old = head.querySelector('.tool-nav');
      const nav = navFor(name, () => window.FretPanels && window.FretPanels.hide(key));
      if (old) old.replaceWith(nav); else { const x = head.querySelector('.sec-x'); if (x) x.before(nav); else head.appendChild(nav); }
    });
  }
  install();
  setTimeout(install, 0);
  setTimeout(install, 600);

  // ----- Practice on the menu bar, in order -----
  E.builders.practiceMenu = (menu) => {
    menu.textContent = '';
    PRACTICE.forEach(([name, id, openIt]) => {
      const hint = id === 'Licks' && window.FretLicks ? String(window.FretLicks.LICKS.length) : id === 'Fingerpicking' && window.FretPicking ? String(window.FretPicking.PATTERNS.length) : id === 'Scales Practice' && window.FretScaleLib ? String(window.FretScaleLib.ITEMS.length) : '';
      menu.appendChild(E.item({ html: `${titleIcon(id).replace(/ class="edicon"/, '')}<span>${name}</span>`, hint, onPick: () => { E.closeMenus(); openIt(); } }));
    });
    menu.appendChild(E.sep());
    const PS = window.FretPracticeStats;
    if (PS) menu.appendChild(E.item({ html: `${PS.ICON.replace(/ class="edicon"/, '')}<span>Practice Stats</span>`, onPick: () => { E.closeMenus(); PS.open(); } }));
    if (window.FretPractice) menu.appendChild(E.item({ html: `${titleIcon('Strumming Timing').replace(/ class="edicon"/, '')}<span>Timing Check</span>`, onPick: () => { E.closeMenus(); window.FretPractice.open(); } }));
    if (window.FretScalePractice) menu.appendChild(E.item({ html: `${titleIcon('Scale Check').replace(/ class="edicon"/, '')}<span>Scale Check</span>`, onPick: () => { E.closeMenus(); window.FretScalePractice.open(); } }));
  };
})();
