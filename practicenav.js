/* My YouTube Guitar Companion · Practice ▾ and Tools ▾ on the title rows
 *
 * Every Editors window (Chords · Scales · Tabs · Strums) and Practice window (Ear Training ·
 * Fingerpicking · Licks · Strumming · Statistics) has a row of icons after its name, to jump
 * straight to another one. The tool windows (Metronome · Pitch Pipe · Mic Tuner · Note Finder ·
 * Circle of Fifths) have the menus Editors · Practice · Tools instead.
 * The close button is always at the far right.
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
    ['Ear Training', 'Ear Training', () => window.FretEarTraining && window.FretEarTraining.open()],
    ['Fingerpicking', 'Fingerpicking', () => window.FretPicking && window.FretPicking.open()],
    ['Licks', 'Licks', () => window.FretLicks && window.FretLicks.open()],
    ['Strumming', 'Strumming Practice', () => window.FretStrumPractice && window.FretStrumPractice.open()],
  ];
  const panel = (key) => () => window.FretPanels && window.FretPanels.show(key);
  const TOOLS = [
    ['Looper', 'loops', () => { if (window.FretLoops && window.FretLoops.setOpen) window.FretLoops.setOpen(true); const l = $('loops'); if (l) l.scrollIntoView({ block: 'nearest' }); }],
    ['Metronome', 'metro', panel('metro')],
    ['Pitch Pipe', 'tuner', panel('tuner')],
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

  // ----- A menu bar on the title row: Editors · Practice · Tools (the menu bar's own menus) -----
  const BAR = [['Editors', 'libraryMenu'], ['Practice', 'practiceMenu'], ['Tools', 'toolsMenu']];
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

  // ----- Editors and Practice windows: one row of icons instead (Editors · Practice), the same style -----
  // The icons: the same colored ones as everywhere else (the editors' buttons, each window's title)
  const EDITOR_BTN = { Chords: 'chordEditorBtn', Scales: 'scaleEditorBtn', Tabs: 'tabEditorBtn', Strums: 'strumEditorBtn' };
  const PRAC_WIN = { 'Ear Training': 'Ear Training', Fingerpicking: 'Fingerpicking', Licks: 'Licks', Strumming: 'Strumming Practice' };
  function navIcon(name) {
    if (EDITOR_BTN[name]) { const s = document.querySelector(`#${EDITOR_BTN[name]} svg`); if (s) return s.outerHTML; }
    if (PRAC_WIN[name]) return titleIcon(PRAC_WIN[name]);
    if (name === 'Statistics' && window.FretPracticeStats) return window.FretPracticeStats.ICON;
    return '';
  }
  const NAV_ICONS = new Proxy({}, { get: (_, k) => navIcon(k), has: (_, k) => !!(EDITOR_BTN[k] || PRAC_WIN[k] || k === 'Statistics') });
  const LIB = [
    ['Chords', () => window.FretChordLib && window.FretChordLib.open()],
    ['Scales', () => window.FretScales && window.FretScales.open()],
    ['Tabs', () => window.FretTabs && window.FretTabs.open()],
    ['Strums', () => window.FretStrums && window.FretStrums.open()],
  ];
  const PRAC = PRACTICE.map(([name, , fn]) => [name, fn]);
  const STATS = [['Statistics', () => window.FretPracticeStats && window.FretPracticeStats.open()]];
  function iconNav(here, leave) {
    const nav = h('span', 'wn-nav wn-icons');
    const group = (label, list) => {
      const g = h('span', 'wn-igroup');
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
      if (label) g.appendChild(h('span', 'wn-ilbl', label));
      list.forEach(([name, fn]) => {
        const b = h('button', `wn-ib${name === here ? ' here' : ''}`);
        b.type = 'button';
        b.innerHTML = NAV_ICONS[name] || '';
        b.title = name === here ? `${name} (you're here)` : label ? `${label} ▸ ${name}` : name;
        b.setAttribute('aria-label', name);
        if (name === here) { b.setAttribute('aria-current', 'page'); b.disabled = true; }
        b.addEventListener('mousedown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => { e.stopPropagation(); if (leave) leave(); setTimeout(fn, 0); });
        g.appendChild(b);
      });
      return g;
    };
    nav.append(group('Editors', LIB), h('span', 'wn-isep'), group('Practice', PRAC), h('span', 'wn-isep'), group('', STATS));
    return nav;
  }

  // ----- On each window's title row -----
  function install() {
    // Editors and Practice windows: the icons
    PRACTICE.concat([['Statistics', 'Statistics'], ['Statistics', 'Strumming Timing'], ['Statistics', 'Scale Check'], ['Chords', 'Chords'], ['Scales', 'Scales'], ['Tabs', 'Tabs'], ['Strums', 'Strums']]).forEach(([name, id]) => {
      const win = winOf(id);
      const head = win && win.querySelector(':scope > .cl-head');
      if (!head || head.querySelector('.wn-nav')) return;
      head.querySelectorAll('.pr-nav, .ed-nav').forEach((x) => x.remove());
      const leave = () => { const x = win.querySelector('.cl-close'); if (x) x.click(); };
      head.querySelector('.cl-close').before(iconNav(id === 'Statistics' || (name in NAV_ICONS) ? name : '', leave));
    });
    const cf = winOf('Circle of Fifths');
    const cfHead = cf && cf.querySelector(':scope > .cl-head');
    if (cfHead && !cfHead.querySelector('.wn-nav')) cfHead.querySelector('.cl-close').before(navFor('Circle of Fifths', () => { const x = cf.querySelector('.cl-close'); if (x) x.click(); }));
    const nf = winOf('Note Finder');
    const nfHead = nf && nf.querySelector(':scope > .cl-head');
    if (nfHead && !nfHead.querySelector('.wn-nav')) nfHead.querySelector('.cl-close').before(navFor('Note Finder', () => { const x = nf.querySelector('.cl-close'); if (x) x.click(); }));
    [['metro', 'metro', 'Metronome'], ['tuner', 'tuner', 'Pitch Pipe'], ['mictuner', 'mictuner', 'Mic Tuner']].forEach(([elId, key, name]) => {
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

  // ----- Tools on the menu bar: Key Guesser last (after Note Finder and Circle of Fifths, no line) -----
  const prevTools = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prevTools) prevTools(menu);
    const kg = [...menu.children].find((x) => /Key Guesser/.test(x.textContent));
    if (kg) menu.appendChild(kg);
    // a line between the timekeeping / tuning tools and the rest
    const nf = [...menu.children].find((x) => /Note Finder/.test(x.textContent));
    if (nf && nf.previousElementSibling && nf.previousElementSibling.classList.contains('menu-item')) nf.before(E.sep());
  };

  // ----- Practice on the menu bar, in order -----
  E.builders.practiceMenu = (menu) => {
    menu.textContent = '';
    PRACTICE.forEach(([name, id, openIt]) => {
      const hint = id === 'Fingerpicking' && window.FretPicking ? String(window.FretPicking.PATTERNS.length) : '';
      menu.appendChild(E.item({ html: `${titleIcon(id)}<span>${name}</span>`, hint, onPick: () => { E.closeMenus(); openIt(); } }));
    });
    menu.appendChild(E.sep());
    const PS = window.FretPracticeStats;
    if (PS) menu.appendChild(E.item({ html: `${PS.ICON}<span>Statistics</span>`, onPick: () => { E.closeMenus(); PS.open(); } }));
  };

  // ----- The same action bar at the top left of Chords, Scales, Tabs and Strums -----
  // + New X · Insert Into Editor · Save · Delete · Copy
  const LB_ICON = {
    insed: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/></svg>',
    caret: '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  };
  let lbPop = null;
  const lbClose = () => { if (lbPop) { lbPop.remove(); lbPop = null; } };
  document.addEventListener('pointerdown', (e) => { if (lbPop && !lbPop.contains(e.target)) lbClose(); }, true);
  // o: { noun, onNew, newTitle, newDisabled, insert: {disabled, title, onClick} or {choices: [[label, fn]]},
  //      save, del, copy: {disabled, title, fn} }
  function libBar(o) {
    const bar = h('div', 'lib-bar');
    const nb = h('button', 'cl-btn small primary lib-new', `+ New ${o.noun}`);
    nb.type = 'button'; nb.title = o.newTitle || `New ${o.noun}`; nb.disabled = !!o.newDisabled;
    nb.addEventListener('click', () => o.onNew());
    const ins = o.insert || {};
    const ib = h('button', 'cl-btn small cl-insed lib-ins');
    ib.type = 'button';
    ib.innerHTML = `${LB_ICON.insed}<span>${ins.label || 'Insert Into Editor'}</span>${ins.choices ? LB_ICON.caret : ''}`;
    ib.disabled = !!ins.disabled; ib.title = ins.title || 'Insert Into Editor';
    ib.addEventListener('click', (e) => {
      if (!ins.choices) { ins.onClick(); return; }
      e.stopPropagation();
      if (lbPop) { lbClose(); return; }
      lbPop = h('div', 'menu wn-menu lib-pop');
      ins.choices.forEach(([label, fn]) => lbPop.appendChild(E.item({ html: `<span>${label}</span>`, onPick: () => { lbClose(); fn(); } })));
      document.body.appendChild(lbPop);
      const r = ib.getBoundingClientRect();
      lbPop.style.left = `${r.left}px`; lbPop.style.top = `${r.bottom + 3}px`;
    });
    bar.append(nb, ib, h('span', 'lib-sep'));
    const acts = h('div', 'lib-acts');
    const btns = {};
    [['save', 'Save'], ['del', 'Delete'], ['copy', 'Make A Copy']].forEach(([k, def]) => {
      const c = o[k] || {};
      const b = h('button', `cl-act ${k}`);
      b.type = 'button'; b.innerHTML = LB_ICON[k];
      b.title = c.title || def; b.setAttribute('aria-label', c.title || def);
      b.disabled = !c.fn || !!c.disabled;
      if (c.fn) b.addEventListener('click', (e) => { e.stopPropagation(); c.fn(); });
      acts.appendChild(b); btns[k] = b;
    });
    bar.appendChild(acts);
    bar.btns = btns; bar.newBtn = nb; bar.insBtn = ib;
    return bar;
  }
  window.FretLibBar = libBar;
})();
