/* My YouTube Guitar Companion · sections and tool windows
 *
 * Loops and the Editor are always on the page; the arrow on their title rows
 * (or the title) shows or hides their controls. The Metronome, the Tuner and
 * the Note Finder each open in their own small window (Tools menu, or their
 * buttons), which you can move by its title row and close with ×. Closing one
 * stops its sound. Where each window was is remembered.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;

  // ----- The Editor's title row -----
  function editorOpen(v, save = true) {
    root.classList.toggle('editor-closed', !v);
    $('edCollapse').setAttribute('aria-expanded', String(v));
    if (save) E.store.set({ editorOpen: v }).catch(() => {});
  }
  const isEditorOpen = () => !root.classList.contains('editor-closed');
  $('edCollapse').addEventListener('click', () => editorOpen(!isEditorOpen()));
  $('edTitle').addEventListener('click', () => editorOpen(!isEditorOpen()));
  // Loops and the Editor are always there (an older "hidden" setting no longer applies)
  [$('loops'), $('editorSec')].forEach((el) => { if (el) el.hidden = false; });
  root.classList.remove('editor-hidden');

  // ----- Tool windows -----
  const ICONS = {
    metro: '<svg viewBox="0 0 24 24"><path d="M9 3h6l3.5 18h-13z"/><path d="M12 15l5-9" /><path d="M7 15h10"/></svg>',
    tuner: '<svg viewBox="0 0 24 24"><path d="M9 2v8a3 3 0 0 0 6 0V2"/><path d="M12 13v9"/></svg>',
    keyfinder: '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 5v8M12 5v8M16 5v8"/><path d="M8 13v6M12 13v6M16 13v6" stroke-width="1.2"/></svg>',
    mictuner: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>',
    loops: '<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  };
  const WINS = [
    { key: 'metro', label: 'Metronome', el: () => $('metro'), open: () => window.FretMetronome && window.FretMetronome.setOpen(true), stop: () => window.FretMetronome && window.FretMetronome.setOn(false) },
    { key: 'tuner', label: 'Tuner', el: () => $('tuner'), open: () => window.FretTuner && window.FretTuner.setOpen(true), stop: () => window.FretTuner && window.FretTuner.stop() },
    { key: 'mictuner', label: 'Mic Tuner', el: () => $('mictuner'), open: () => window.FretMicTuner && window.FretMicTuner.open(), stop: () => window.FretMicTuner && window.FretMicTuner.stop() },
    { key: 'keyfinder', label: 'Note Finder', el: () => $('keyfinder'), open: () => window.FretTuner && window.FretTuner.keyFinder.setOpen(true), stop: () => window.FretTuner && window.FretTuner.keyFinder.stop() },
  ];
  let pos = {};          // key → { x, y }
  let top = 70;          // the window clicked last is on top
  function place(w, el) {
    const ww = el.offsetWidth || 400, hh = el.offsetHeight || 150;
    // Not moved yet: near the top right, a little apart from the others, always fully on screen
    const k = WINS.indexOf(w);
    const p = pos[w.key] ? pos[w.key] : { x: window.innerWidth - ww - 12 - k * 22, y: 60 + k * 34 };
    p.x = Math.max(4, Math.min(window.innerWidth - ww - 4, p.x));
    p.y = Math.max(4, Math.min(window.innerHeight - Math.min(hh, 60) - 4, p.y));
    p.x = Math.max(6, p.x);
    el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; el.style.right = 'auto';
  }
  function show(key) {
    const w = WINS.find((x) => x.key === key);
    const el = w && w.el();
    if (!el) return;
    E.closeMenus();
    el.hidden = false;
    try { w.open(); } catch (_) {}
    el.style.zIndex = String(++top);
    place(w, el);
    el.focus({ preventScroll: true });
  }
  function hide(key) {
    const w = WINS.find((x) => x.key === key);
    const el = w && w.el();
    if (!el) return;
    try { w.stop(); } catch (_) {}        // nothing keeps playing where you can't see it
    el.hidden = true;
  }
  const isShown = (key) => { const w = WINS.find((x) => x.key === key); const el = w && w.el(); return !!el && !el.hidden; };

  // Each start-up: the windows start closed; their places are remembered.
  function setup(w, k) {
    const el = w.el();
    if (!el || el.classList.contains('tool-float')) return;
    el.classList.add('tool-float', `tool-${w.key}`);
    el.classList.remove('collapsed');
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.tabIndex = -1;
    el.style.setProperty('--stack', String(k));
    const head = el.querySelector(':scope > .mt-head');
    if (!head) return;
    // × closes; the fold arrow isn't needed in a window
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'icon-btn sec-x';
    x.title = `Close ${w.label} (Esc)`;
    x.setAttribute('aria-label', `Close ${w.label}`);
    x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.addEventListener('click', (e) => { e.stopPropagation(); hide(w.key); });
    // Metronome · Tuner · Note Finder: jump to another tool, in the same place (like the editors)
    const nav = document.createElement('span');
    nav.className = 'ed-nav tool-nav';
    nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Other tools');
    WINS.forEach((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `icon-btn ed-nav-btn${o === w ? ' on' : ''}`;
      b.title = o === w ? `${o.label} (this one)` : `Go to the ${o.label}`;
      b.innerHTML = `${ICONS[o.key]}<span class="ed-nav-lbl">${o.label}</span>`;
      if (o === w) b.disabled = true;
      else b.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = el.getBoundingClientRect();
        hide(w.key);
        if (!pos[o.key]) pos[o.key] = { x: r.left, y: r.top };
        show(o.key);
      });
      nav.appendChild(b);
    });
    head.append(nav, x);
    head.title = 'Drag to move';
    // move it by its title row
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, input, select, label, .mt-cat')) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const move = (ev) => { pos[w.key] = { x: ev.clientX - dx, y: ev.clientY - dy }; place(w, el); };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); E.store.set({ toolWinPos: pos }).catch(() => {}); };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    el.addEventListener('pointerdown', () => { el.style.zIndex = String(++top); }, true);
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); hide(w.key); } });
  }
  WINS.forEach(setup);
  window.addEventListener('resize', () => WINS.forEach((w) => { const el = w.el(); if (el && !el.hidden) place(w, el); }));

  // Tools ▸ Loops (opens its controls), Metronome, and (from tuner.js) Tuner, Note Finder
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const loops = E.item({ html: `${ICONS.loops}<span>Loops</span>`, onPick: () => { E.closeMenus(); if (window.FretLoops && window.FretLoops.setOpen) window.FretLoops.setOpen(true); $('loops').scrollIntoView({ block: 'nearest' }); } });
    const metro = E.item({ html: `${ICONS.metro}<span>Metronome</span>`, onPick: () => show('metro') });
    const tuner = [...menu.children].find((x) => /^\s*Tuner\s*$/.test(x.textContent));
    if (tuner) { menu.insertBefore(loops, tuner); menu.insertBefore(metro, tuner); } else menu.append(loops, metro);
  };

  window.FretPanels = { show, hide, isShown };

  E.store.get(['toolWinPos', 'editorOpen']).then((r) => {
    const p = r && r.toolWinPos;
    if (p && typeof p === 'object') for (const w of WINS) { const q = p[w.key]; if (q && Number.isFinite(q.x) && Number.isFinite(q.y)) pos[w.key] = { x: q.x, y: q.y }; }
    editorOpen(!(r && r.editorOpen === false), false);
  }).catch(() => {});
})();
