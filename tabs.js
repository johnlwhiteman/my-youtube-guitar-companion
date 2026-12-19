/* My YouTube Guitar Companion · Tabs Editor
 *
 * Write tab, save it as named sections for this song (Intro, Solo, Riff …),
 * and put a section in your notes where the cursor is.
 *
 * Left: your sections (New · search). Right: the grid. Click a spot and type:
 *   digits = fret (two in a row for 10–24) · h p b r / \ ~ x = techniques
 *   arrows / Space move · Backspace clears · | adds a bar line
 * Stored per song: tabs:<videoId> = [{ id, name, strings[], cols[], updated }]
 *   strings: names, thinnest string first · cols: { bar: true } or { c: [cell per string], ch?: chord name shown above }
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const editorEl = document.getElementById('editor');
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const CELL_RE = /^(\d{1,2}|[hpbrstx\/\\~^().*])?$/;
  // Tab symbols (type the key, or pick from the Symbol list)
  const SYMBOLS = [
    ['h', 'Hammer On'], ['p', 'Pull Off'], ['b', 'Bend'], ['r', 'Release'], ['/', 'Slide Up'], ['\\', 'Slide Down'],
    ['s', 'Slide'], ['~', 'Vibrato'], ['t', 'Tap'], ['x', 'Muted'], ['*', 'Harmonic'], ['(', 'Ghost Note (Open)'],
    [')', 'Ghost Note (Close)'], ['^', 'Bend Up'], ['.', 'Staccato'],
  ];

  // ---------------------------------------------------------------------------
  // Data
  // ---------------------------------------------------------------------------
  let tabs = [];
  const key = () => `tabs:${E.getVideo() || '_general'}`;
  function cleanTab(t) {
    if (!t || typeof t !== 'object') return null;
    const name = String(t.name || '').trim().slice(0, 40) || 'Tab';
    const strings = Array.isArray(t.strings) ? t.strings.slice(0, 9).map((s) => String(s).slice(0, 3)) : [];
    if (strings.length < 1) return null;
    const cols = (Array.isArray(t.cols) ? t.cols : []).slice(0, 400).map((c) => {
      if (c && c.bar) return { bar: true };
      const cells = strings.map((_, i) => { const v = c && Array.isArray(c.c) ? String(c.c[i] ?? '') : ''; return CELL_RE.test(v) ? v : ''; });
      const ch = c && typeof c.ch === 'string' ? c.ch.trim().slice(0, 14) : '';
      const o = ch ? { c: cells, ch } : { c: cells };
      if (c && (c.mk === 'ring' || c.mk === 'pm')) o.mk = c.mk;          // let ring / palm mute line over this step
      return o;
    });
    const id = /^t[\w]{1,24}$/.test(String(t.id || '')) ? String(t.id) : newId();
    return { id, name, strings, cols, updated: Number(t.updated) || Date.now() };
  }
  const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  async function load() {
    const k = key();
    try { const r = await E.store.get(k); tabs = (Array.isArray(r && r[k]) ? r[k] : []).map(cleanTab).filter(Boolean); } catch (_) { tabs = []; }
    window.dispatchEvent(new Event('mygc:lists-changed'));
  }
  const persist = () => { window.dispatchEvent(new Event('mygc:lists-changed')); return E.store.set({ [key()]: tabs }).catch(() => {}); };
  E.onVideo(() => { load().then(() => { if (!overlay.hidden) { current = null; renderList(); renderEditor(); } }); });
  window.addEventListener('mygc:data-changed', () => load());
  load();

  function blankTab() {
    const names = C.stringNames(C.getTuning()).slice().reverse();   // thinnest first
    const cols = [];
    for (let b = 0; b < 2; b++) {
      for (let k = 0; k < 8; k++) cols.push({ c: names.map(() => '') });
      cols.push({ bar: true });
    }
    let n = 1;
    while (tabs.some((t) => t.name === `Tab-${n}` || t.name === `Tab ${n}`)) n++;
    return { id: newId(), name: `Tab-${n}`, strings: names, cols, updated: Date.now() };   // default names: dashes, no spaces
  }

  // Tab as text in rows that fit the page: bars are kept together, a row is at
  // most `width` characters, rows are separated by a blank line.
  // Bar lines between measures: on, or off (a View switch; the tab keeps its measures either way)
  const barLines = true;                                   // (always: the Bar Lines switch is gone)
  // How the tab looks here: solid string lines (or dashes), and how big (Ctrl/size buttons)
  let solidLines = true, tabZoom = 1.25;
  E.store.get(['tabSolid', 'tabZoom']).then((r) => {
    if (r && r.tabSolid === false) solidLines = false;
    if (r && Number.isFinite(r.tabZoom)) tabZoom = Math.max(0.8, Math.min(2.4, r.tabZoom));
  }).catch(() => {});
  // Ticks: the little lines under the notes (in the grid and in your notes); off to start
  const showTicks = true;                                  // (always: the stems under the notes)
  let beams = false;
  E.store.get('tabBeams').then((r) => { if (r && r.tabBeams === true) beams = true; }).catch(() => {});
  /** Tab as text, like a tab site, with the chord names above and a tick under every
   *  step that has a note (like printed tab):
   *        G          Am/7
   *    e|-3---5---0---3---|
   *    …
   *       |   |   |   |                                                         */
  function layout(t, cols = t.cols, withLabels = true, closing = true) {
    const w = withLabels ? Math.max(...t.strings.map((s) => s.length)) : 0;
    const lines = t.strings.map((s) => (withLabels ? s.padEnd(w) + '|-' : ''));
    let chords = withLabels ? ' '.repeat(w + 2) : '';
    let ticks = chords;
    let marks = chords;
    const spans = [];                                  // where each step is in the line, and its let ring / P.M.
    let chordEnd = 0;                                  // keep chord names from running into each other
    cols.forEach((col, k) => {
      const last = k === cols.length - 1 && closing;     // the tab's own end: always a bar line
      if (col.bar) {
        const mark = barLines || last ? '|' : '-';
        const add = last ? mark : `${mark}-`;
        for (let r = 0; r < lines.length; r++) lines[r] += add;
        chords += ' '.repeat(add.length); ticks += ' '.repeat(add.length);
        return;
      }
      const cw = Math.max(1, ...col.c.map((x) => x.length));
      const at = lines[0].length;
      for (let r = 0; r < lines.length; r++) lines[r] += (col.c[r] || '-').padEnd(cw, '-') + '-';
      if (col.ch) {
        const pos = Math.max(at, chordEnd);
        chords = chords.padEnd(pos) + col.ch;
        chordEnd = pos + col.ch.length + 1;
      }
      ticks = ticks.padEnd(at) + (col.c.some((v) => /\d/.test(v)) ? '|' : ' ');   // (a fret; not a h, p, b … mark)
      spans.push({ at, end: lines[0].length, mk: col.mk || null });
      chords = chords.padEnd(lines[0].length); ticks = ticks.padEnd(lines[0].length); marks = marks.padEnd(lines[0].length);
    });
    if (withLabels && (!cols.length || !cols[cols.length - 1].bar)) { for (let r = 0; r < lines.length; r++) lines[r] += '|'; }
    // let ring / P.M.: the name at the start of a run of steps, then  - - -  to a | at its end
    const mk = [...' '.repeat(lines[0].length + 12)];
    for (let i = 0; i < spans.length;) {
      if (!spans[i].mk) { i++; continue; }
      let j = i;
      while (j + 1 < spans.length && spans[j + 1].mk === spans[i].mk) j++;
      const from = spans[i].at, to = spans[j].end - 1;
      const name = spans[i].mk === 'ring' ? 'let ring' : 'P.M.';
      for (let q = 0; q < name.length; q++) mk[from + q] = name[q];
      for (let q = from + name.length + 1; q < to; q += 2) mk[q] = '-';
      mk[Math.max(to, from + name.length)] = '|';
      i = j + 1;
    }
    marks = mk.join('').trimEnd();
    return { lines, chords: chords.trimEnd(), ticks: ticks.trimEnd(), marks };
  }
  // A tab as rows of text that fit the notes: each row its chord names (if any), the
  // strings, and the ticks under the notes.
  function toRows(t, width = 44) {
    const bars = [];
    let curBar = [];
    t.cols.forEach((c) => { if (c.bar) { bars.push(curBar.concat([c])); curBar = []; } else curBar.push(c); });
    if (curBar.length) bars.push(curBar);
    const pad = Math.max(...t.strings.map((x) => x.length));
    const rows = [];
    let row = null;
    const kept = bars.filter((b) => b.some((c) => !c.bar));
    kept.forEach((b, bi) => {
      const L = layout(t, b, false, bi === kept.length - 1);
      // inner bar lines follow the switch; the last one of a row always closes it
      if (row && row.lines[0].length + L.lines[0].length > width) { rows.push(row); row = null; }
      if (!row) row = { lines: t.strings.map((x) => `${x.padEnd(pad)}|-`), chords: ' '.repeat(pad + 2), ticks: ' '.repeat(pad + 2), marks: ' '.repeat(pad + 2) };
      const base = row.lines[0].length;
      row.lines = row.lines.map((l, r) => l + L.lines[r]);
      row.chords = row.chords.padEnd(base) + L.chords;
      row.ticks = row.ticks.padEnd(base) + L.ticks;
      row.marks = row.marks.padEnd(base) + L.marks;
    });
    if (row) rows.push(row);
    const out = [];
    rows.forEach((r, i) => {
      // the end of each row: a closing bar line
      r.lines = r.lines.map((l) => (l.endsWith('|-') ? l.slice(0, -1) : l.endsWith('|') ? l : `${l.replace(/-$/, '')}|`));
      if (i) out.push('');
      if (r.marks && r.marks.trim()) out.push(r.marks.trimEnd());
      if (r.chords.trim()) out.push(r.chords.trimEnd());
      out.push(...r.lines);
      if (showTicks && r.ticks.trim()) out.push(r.ticks.trimEnd());
    });
    return out.length ? out : toText(t);
  }

  // Tab as text, like a tab site:  e|-0---3-|
  function toText(t) { return layout(t).lines; }

  // ---------------------------------------------------------------------------
  // Window
  // ---------------------------------------------------------------------------
  const ICON = {
    insert: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    // the same icons as the Loops row (Save · Delete · New)
    newTab: '<svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M18.5 2.5v4h-4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/></svg>',
    mBefore: '<svg viewBox="0 0 24 24"><path d="M10 7h12M10 11h12M10 15h12M10 19h12" stroke-width="1.3"/><path d="M10 6v14" stroke-width="2"/><path d="M5 9v8M1 13h8"/></svg>',
    mAfter: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M19 9v8M15 13h8"/></svg>',
    grip: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.3" class="fill"/><circle cx="15" cy="6" r="1.3" class="fill"/><circle cx="9" cy="12" r="1.3" class="fill"/><circle cx="15" cy="12" r="1.3" class="fill"/><circle cx="9" cy="18" r="1.3" class="fill"/><circle cx="15" cy="18" r="1.3" class="fill"/></svg>',
    mLeft: '<svg viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6"/></svg>',
    mRight: '<svg viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></svg>',
    mCopy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    mDel: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M16.5 10.5l5 5M21.5 10.5l-5 5"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg>',
    measure: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M19 9v8M15 13h8"/></svg>',
  };
  const overlay = h('div', 'cl-overlay tb-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Tabs">
      <div class="cl-head">
        <span class="cl-title"><svg viewBox="0 0 24 24" class="edicon"><path d="M2 4.5h15M2 10h15M2 15.5h9" class="ln"/><text x="6.5" y="7.2" text-anchor="middle" class="dg">3</text><text x="12.5" y="12.7" text-anchor="middle" class="dg">5</text><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>Tabs</span>
        <button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-headctl"></div>
      <div class="cl-body">
        <div class="cl-left">
          <input class="cl-search" type="search" placeholder="Find A Tab" aria-label="Find A Tab" maxlength="40" spellcheck="false">
          <div class="cl-results tb-list"></div>
        </div>
        <div class="cl-right tb-right"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  const list = $o('.tb-list'), right = $o('.tb-right'), search = $o('.cl-search');
  let current = null;       // the tab being edited (a copy until saved)
  let dirty = false;
  let caret = null;
  let sel = { col: 0, row: 0 };
  // Highlighted measures (by number). Drag across measures, Shift+click / Shift+arrows
  // for a run, Ctrl+click / Ctrl+Enter to add or remove one, Ctrl+A or the string names for all.
  let msel = new Set(), anchorM = null, dragM = null;

  function open() {
    E.closeMenus();
    window.FretChordLib.fillHead(overlay);
    msel = new Set(); anchorM = null;
    const s = getSelection();
    caret = s.rangeCount && editorEl.contains(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0).cloneRange() : null;
    overlay.hidden = false;
    load().then(() => {
      current = blankTab(); dirty = false; sel = { col: 0, row: 0 };
      renderList(); renderEditor();
    });
  }
  // ----- Library ▸ Licks: a lick into the tab you're editing (after the cursor), or a new tab -----
  async function addLick(cols, name, names) {
    const lickCols = JSON.parse(JSON.stringify(cols));
    const n = names ? names.length : 6;
    if (!overlay.hidden && current) {
      if (current.strings.length !== n) { E.toast(`This lick is for ${n} strings; this tab has ${current.strings.length}. Change Strings in Licks to ${current.strings.length}.`, true); return false; }
      const at = Math.min(current.cols.length, sel.col + 1);
      current.cols.splice(at, 0, ...lickCols);
      sel = { col: at, row: 0 };
      changed(true);
      E.toast(`${name} put in the tab`);
      return true;
    }
    E.closeMenus();
    window.FretChordLib.fillHead(overlay);
    msel = new Set(); anchorM = null;
    overlay.hidden = false;
    await load();
    const tuned = C.stringNames(C.getTuning()).slice().reverse();
    const strings = names ? names.slice() : (tuned.length === 6 ? tuned : ['e', 'B', 'G', 'D', 'A', 'E']);
    if (!lickCols.length || !lickCols[lickCols.length - 1].bar) lickCols.push({ bar: true });
    current = { id: newId(), name: String(name || 'Lick').slice(0, 40), strings, cols: lickCols, updated: Date.now() };
    dirty = true; sel = { col: 0, row: 0 };
    renderList(); renderEditor();
    return true;
  }
  // A new saved tab (from Licks or Fingerpicking: Save As Tab), in this song's tabs.
  async function saveNew(t) {
    await load();
    const clean = cleanTab({ ...t, id: newId(), updated: Date.now() });
    if (!clean) return null;
    tabs.push(clean);
    await persist();
    window.dispatchEvent(new Event('mygc:song-saved'));
    if (!overlay.hidden) renderList();
    return clean;
  }
  // Unsaved changes are kept (saved) when you close or move to another tab; Cancel undoes them.
  async function keepChanges() { if (current && dirty) await saveTab(true); }
  async function close() {
    if (playerObj) playerObj.stop();
    await keepChanges();
    overlay.hidden = true; current = null; dirty = false;
  }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden || e.key !== 'Escape') return;
    if (document.activeElement && document.activeElement.classList.contains('tb-rename')) return;   // Esc cancels the rename
    e.preventDefault(); e.stopPropagation();
    close();
  }, true);
  search.addEventListener('input', renderList);

  function edit(t) {
    if (playerObj) playerObj.stop();
    current = JSON.parse(JSON.stringify(t));
    dirty = false; sel = { col: 0, row: 0 };
    hist.id = null;
    if (followTuning()) dirty = true;
  }
  // The tab uses the song's tuning: string names follow it; with more or fewer strings
  // the lowest strings stay lined up (guitar → bass keeps E A D G). Returns true if changed.
  function followTuning() {
    if (!current) return false;
    const names = C.stringNames(C.getTuning()).slice().reverse();     // thinnest first
    const old = current.strings;
    if (names.join() === old.join()) return false;
    const d = old.length - names.length;
    current.cols = current.cols.map((c) => (c.bar ? c : { c: names.map((_, i) => (c.c[i + d] != null ? c.c[i + d] : '')) }));
    current.strings = names;
    sel.row = Math.min(sel.row, names.length - 1);
    return true;
  }
  window.addEventListener('mygc:tuning-changed', () => {
    if (overlay.hidden || !current || !grid) return;
    if (followTuning()) { changed(true); E.toast('Tab follows the new tuning'); }
    else drawGrid();                                              // capo shown above the strings
  });

  // Undo / Redo (the notes in the grid)
  const hist = { id: null, stack: [], i: 0 };
  function histReset() { hist.id = current.id; hist.stack = [JSON.stringify(current.cols)]; hist.i = 0; histButtons(); }
  function histPush() {
    const s = JSON.stringify(current.cols);
    if (s === hist.stack[hist.i]) return;
    hist.stack = hist.stack.slice(0, hist.i + 1);
    hist.stack.push(s);
    if (hist.stack.length > 200) hist.stack.shift();
    hist.i = hist.stack.length - 1;
  }
  function histGo(d) {
    const i = hist.i + d;
    if (i < 0 || i >= hist.stack.length) return;
    hist.i = i;
    current.cols = JSON.parse(hist.stack[i]);
    clearSel();
    sel.col = Math.max(0, Math.min(sel.col, current.cols.length - 1));
    dirty = true; current.updated = Date.now();
    drawGrid();
  }
  let undoBtn = null, redoBtn = null, delMBtn = null, clearBtn = null, evenBtn = null, mergeBtn = null;
  function histButtons() {
    if (undoBtn) undoBtn.disabled = hist.i <= 0;
    if (redoBtn) redoBtn.disabled = hist.i >= hist.stack.length - 1;
    if (delMBtn) delMBtn.disabled = false;
    if (clearBtn) clearBtn.disabled = !msel.size;
    if (mergeBtn) mergeBtn.disabled = msel.size ? msel.size < 2 : mIndex(sel.col) >= measureList().length - 1;
  }

  // Measures: the steps up to and including a bar line
  function measureAt(k) {
    const cols = current.cols;
    k = Math.max(0, Math.min(k, cols.length - 1));
    let end = k;
    if (!cols[k].bar) while (end < cols.length - 1 && !cols[end].bar) end++;
    let start = k;
    while (start > 0 && !cols[start - 1].bar) start--;
    return [start, end];
  }

  const newMeasure = () => [...Array.from({ length: 8 }, () => ({ c: current.strings.map(() => '') })), { bar: true }];
  function insertMeasure(after) {
    let [start, end] = measureAt(sel.col);
    if (msel.size) { const ms = measureList(); const m = ms[after ? Math.max(...msel) : Math.min(...msel)]; if (m) [start, end] = m; }
    clearSel();
    if (after) {
      if (!current.cols[end].bar) { current.cols.splice(end + 1, 0, { bar: true }); end++; }
      current.cols.splice(end + 1, 0, ...newMeasure());
      sel.col = end + 1;
    } else {
      current.cols.splice(start, 0, ...newMeasure());
      sel.col = start;
    }
    changed(true);
  }
  // Move, repeat (copy after) or delete one measure (from its header in the grid)
  function measureSlices() {
    if (current.cols.length && !current.cols[current.cols.length - 1].bar) current.cols.push({ bar: true });
    return measureList().map(([a, b]) => current.cols.slice(a, b + 1));
  }
  function moveMeasure(from, to) {
    const ms = measureSlices();
    if (from < 0 || from >= ms.length || to < 0 || to >= ms.length || from === to) return;
    const inM = sel.col - measureList()[from][0];
    ms.splice(to, 0, ms.splice(from, 1)[0]);
    current.cols = ms.flat();
    clearSel();
    sel.col = measureList()[to][0] + Math.max(0, inM);
    changed(true);
  }
  function repeatMeasure(i) {
    const ms = measureSlices();
    if (!ms[i]) return;
    ms.splice(i + 1, 0, JSON.parse(JSON.stringify(ms[i])));
    current.cols = ms.flat();
    clearSel();
    sel.col = measureList()[i + 1][0];
    changed(true);
  }
  function deleteMeasure(i) { msel = new Set([i]); deleteMeasures(); }
  function measureList() {
    const out = [];
    let s = 0;
    current.cols.forEach((c, k) => { if (c.bar) { out.push([s, k]); s = k + 1; } });
    if (s < current.cols.length) out.push([s, current.cols.length - 1]);
    return out;
  }
  const mIndex = (col) => Math.max(0, measureList().findIndex(([a, b]) => col >= a && col <= b));
  function selectRange(a, b) { msel = new Set(); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) msel.add(i); }
  function clearSel() { msel = new Set(); anchorM = null; }
  // Delete the highlighted measures, or the one the cursor is in (at least one empty measure is always left)
  function deleteMeasures() {
    if (!msel.size) msel = new Set([mIndex(sel.col)]);
    const ms = measureList();
    const first = Math.min(...msel);
    [...msel].sort((a, b) => b - a).forEach((i) => { const m = ms[i]; if (m) current.cols.splice(m[0], m[1] - m[0] + 1); });
    if (!current.cols.some((c) => !c.bar)) current.cols = newMeasure();
    const left = measureList();
    sel.col = (left[Math.min(first, left.length - 1)] || [0])[0];
    clearSel();
    changed(true);
  }
  // Let Ring / P.M. over the highlighted bars' steps (or the step you're on); on all already: off
  function markSteps(kind) {
    const ks = [];
    if (msel.size) { const ms = measureList(); msel.forEach((i) => { const m = ms[i]; if (m) for (let k = m[0]; k <= m[1]; k++) if (!current.cols[k].bar) ks.push(k); }); }
    else if (current.cols[sel.col] && !current.cols[sel.col].bar) ks.push(sel.col);
    if (!ks.length) return;
    const off = ks.every((k) => current.cols[k].mk === kind);
    ks.forEach((k) => { if (off) delete current.cols[k].mk; else current.cols[k].mk = kind; });
    changed(true);
  }
  // Merge: the highlighted bars (a run) become one bar; or this bar and the next
  function mergeMeasures() {
    const ms = measureList();
    let a, b;
    if (msel.size >= 2) { a = Math.min(...msel); b = Math.max(...msel); } else { a = mIndex(sel.col); b = a + 1; }
    if (!ms[a] || !ms[b]) { E.toast('Highlight two or more bars to merge (or put the cursor in a bar that has one after it).'); return; }
    // take out the bar lines between them (from the right, so the places stay put)
    for (let i = b - 1; i >= a; i--) { const end = ms[i][1]; if (current.cols[end] && current.cols[end].bar) current.cols.splice(end, 1); }
    clearSel();
    sel.col = ms[a][0];
    changed(true);
    E.toast(`Bars ${a + 1}–${b + 1} merged into one`);
  }
  // Copy / paste: the highlighted bars (pasted after the bar you're in), or the step you're on
  // (pasted onto the step you're on)
  let clip = null;
  function copySel() {
    if (msel.size) {
      const ms = measureList();
      const idx = [...msel].sort((x, y) => x - y);
      const cols = idx.flatMap((i) => { const [a, b] = ms[i]; const sl = current.cols.slice(a, b + 1).map((c) => JSON.parse(JSON.stringify(c))); if (!sl.length || !sl[sl.length - 1].bar) sl.push({ bar: true }); return sl; });
      clip = { kind: 'bars', cols, n: current.strings.length };
      E.toast(`Copied ${idx.length} bar${idx.length === 1 ? '' : 's'}`);
    } else {
      const c = current.cols[sel.col];
      if (!c || c.bar) return;
      clip = { kind: 'step', col: JSON.parse(JSON.stringify(c)), n: current.strings.length };
      E.toast('Copied the step');
    }
  }
  function pasteSel() {
    if (!clip) { E.toast('Copy a step or some bars first (Ctrl+C).'); return; }
    if (clip.n !== current.strings.length) { E.toast(`That was copied from a ${clip.n}-string tab; this one has ${current.strings.length}.`, true); return; }
    if (clip.kind === 'step') {
      let k = sel.col;
      if (current.cols[k] && current.cols[k].bar) { k += 1; if (k >= current.cols.length || current.cols[k].bar) current.cols.splice(k, 0, { c: current.strings.map(() => '') }); }
      current.cols[k] = JSON.parse(JSON.stringify(clip.col));
      sel.col = Math.min(k + 1, current.cols.length - 1);
      if (current.cols[sel.col].bar) sel.col = k;
    } else {
      const ms = measureList();
      const m = ms[msel.size ? Math.max(...msel) : mIndex(sel.col)];
      let at = m[1];
      if (!current.cols[at].bar) { current.cols.splice(at + 1, 0, { bar: true }); at++; }
      current.cols.splice(at + 1, 0, ...JSON.parse(JSON.stringify(clip.cols)));
      sel.col = at + 1;
      clearSel();
    }
    changed(true);
  }
  // Empty the highlighted measures
  // ----- Chord: a chord's notes on the strings of the selected step, its name above -----
  let lastChord = 'C';
  function pickChord() {
    if (!current || !window.FretChordLib) return;
    let col = current.cols[sel.col];
    if (col && col.bar) {                            // on a bar line: the step after it
      sel.col += 1;
      if (sel.col >= current.cols.length || current.cols[sel.col].bar) current.cols.splice(sel.col, 0, { c: current.strings.map(() => '') });
      col = current.cols[sel.col];
    }
    if (C.getTuning().length !== current.strings.length) { E.toast(`This tab has ${current.strings.length} strings; the instrument set now has ${C.getTuning().length}. Switch the instrument to put a chord in.`, true); return; }
    const k = sel.col;
    const step = k + 1 - current.cols.slice(0, k).filter((c) => c.bar).length;
    overlay.hidden = true;                           // the Chords Editor comes up in its place
    window.FretChordLib.open({ replace: {
      name: col.ch || lastChord, v: 0, quiet: true,
      label: `Pick a chord for step ${step} of “${current.name}”: click a fingering. Its notes go on the strings, its name above.`,
      extra: col.ch ? [{ label: `Remove ${col.ch}`, fn: () => { delete current.cols[k].ch; changed(true); } }] : [],
      onPick: (name, i) => {
        const v = C.voicings(name)[i] || C.voicings(name)[0];
        const c = current.cols[k];
        if (!v || !c || c.bar) return;
        const n = current.strings.length;
        c.c = current.strings.map((_, r) => { const f = v.frets[n - 1 - r]; return f == null || f < 0 ? '' : String(f); });
        c.ch = name;
        lastChord = name;
        changed(true);
      },
      after: () => { overlay.hidden = false; drawGrid(); if (grid) grid.focus(); },
    } });
  }

  // ----- Even Out: the notes of the highlighted measures (or this one) spaced evenly,
  // using the gap between the first two notes -----
  function evenOut() {
    if (!current) return;
    const ms = measureList();
    const targets = (msel.size ? [...msel].sort((a, b) => a - b) : [mIndex(sel.col)]).filter((i) => ms[i]);
    const stepsOf = ([a, b]) => { const out = []; for (let k = a; k <= b; k++) if (!current.cols[k].bar) out.push(k); return out; };
    const hasNote = (c) => c.c.some((v) => v) || !!c.ch;
    // the first gap between two notes in the measures picked
    let gap = 0;
    for (const i of targets) {
      const notes = stepsOf(ms[i]).map((k, j) => [k, j]).filter(([k]) => hasNote(current.cols[k]));
      if (notes.length >= 2) { gap = notes[1][1] - notes[0][1]; break; }
    }
    if (gap < 1) { E.toast('Even Out needs two notes in a measure to measure the gap from.', true); return; }
    // last measure first, so the earlier ones keep their places
    let moved = false;
    [...targets].reverse().forEach((i) => {
      const steps = stepsOf(ms[i]);
      if (!steps.length) return;
      const cols = steps.map((k) => current.cols[k]);
      const notes = cols.filter(hasNote);
      if (notes.length < 2) return;
      const first = cols.indexOf(notes[0]);
      const len = Math.max(cols.length, first + (notes.length - 1) * gap + 1);
      const out = Array.from({ length: len }, () => ({ c: current.strings.map(() => '') }));
      notes.forEach((c, j) => { out[first + j * gap] = c; });
      if (out.some((c, j) => c !== cols[j])) moved = true;
      current.cols.splice(steps[0], cols.length, ...out);
    });
    if (!moved) { E.toast(`Already evenly spaced (every ${gap} step${gap === 1 ? '' : 's'}).`); return; }
    sel.col = Math.min(sel.col, current.cols.length - 1);
    changed(true);
    E.toast(`Notes spaced every ${gap} step${gap === 1 ? '' : 's'}`);
  }

  function clearMeasures() {
    if (!msel.size) return;
    const ms = measureList();
    msel.forEach((i) => { const m = ms[i]; if (m) for (let k = m[0]; k <= m[1]; k++) { const c = current.cols[k]; if (!c.bar) c.c = c.c.map(() => ''); } });
    changed(true);
  }


  // ---------------------------------------------------------------------------
  // List
  // ---------------------------------------------------------------------------
  function renderList() {
    list.textContent = '';
    search.disabled = !tabs.length;                   // nothing to find yet
    if (!tabs.length) search.value = '';
    const q = search.value.trim().toLowerCase();
    const shown = tabs.filter((t) => !q || t.name.toLowerCase().includes(q)).sort((a, b) => b.updated - a.updated);
    for (const t of shown) {
      const row = h('div', 'tb-item' + (current && current.id === t.id ? ' on' : ''));
      const nm = h('button', 'tb-item-name', t.name);
      nm.title = 'Edit';
      const side = h('span', 'tb-item-acts');
      const act = (cls, title, icon, fn) => { const b = h('button', `tb-mini ${cls}`); b.title = title; b.setAttribute('aria-label', `${title}: ${t.name}`); b.innerHTML = icon; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); side.appendChild(b); };
      const pick = async () => {
        if (current && current.id === t.id) return;
        await keepChanges();
        edit(tabs.find((x) => x.id === t.id) || t); renderList(); renderEditor();
      };
      nm.addEventListener('click', pick);
      nm.title = 'Edit (Double-Click To Rename)';
      nm.addEventListener('dblclick', (e) => { e.preventDefault(); rename(row, nm, t.id); });
      act('ins', 'Insert Into Editor', ICON.insert, async () => { await pick(); insertIntoNotes(); });
      act('edit', 'Edit', ICON.edit, pick);
      act('del', 'Delete', ICON.del, () => removeTab(t.id));
      row.append(nm, side);
      list.appendChild(row);
    }
    if (!list.childNodes.length) list.appendChild(h('p', 'cl-none', q ? 'No tabs found.' : 'No tabs yet.'));
  }

  // Rename in the list: Enter or clicking away keeps it, Esc leaves it as it was.
  function rename(row, nm, id) {
    const t = tabs.find((x) => x.id === id);
    if (!t) return;
    const input = h('input', 'cl-name tb-rename');
    input.value = t.name; input.maxLength = 40; input.spellcheck = false;
    input.setAttribute('aria-label', 'Tab Name');
    nm.replaceWith(input);
    row.classList.add('renaming');
    input.focus(); input.select();
    let done = false;
    const finish = async (keep) => {
      if (done) return;
      done = true;
      const v = input.value.trim().slice(0, 40);
      if (keep && v && v !== t.name) {
        t.name = v; t.updated = Date.now();
        if (current && current.id === id) current.name = v;
        await persist();
        E.toast(`Renamed to ${v}`);
      }
      renderList();
      if (current && current.id === id) { const n = right.querySelector('.tb-name'); if (n) n.value = current.name; }
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', () => finish(true));
    input.addEventListener('click', (e) => e.stopPropagation());
  }

  // ---------------------------------------------------------------------------
  // Editor
  // ---------------------------------------------------------------------------
  let grid = null, saveBtn = null;
  // The player (from Practice ▸ Licks): plays the tab as it is, on the song's instrument and tuning
  let playerObj = null;
  const tabPrac = {};
  let pracLoaded = false;
  function player() {
    const PL = window.FretPracticeLib;
    if (!PL || !PL.makePlayer) return null;
    if (!pracLoaded) {
      pracLoaded = true;
      PL.cleanPrac({}, tabPrac);
      E.store.get('tabPlayPrefs').then((r) => { PL.cleanPrac(r && r.tabPlayPrefs, tabPrac); if (!overlay.hidden && current && !playerObj.isPlaying()) { const old = right.querySelector('.tb-player'); if (old) { const n = playerObj.render(); n.classList.add('tb-player'); old.replaceWith(n); } } }).catch(() => {});
    }
    if (!playerObj) {
      playerObj = PL.makePlayer({
        prac: tabPrac,
        save: () => E.store.set({ tabPlayPrefs: { ...tabPrac } }).catch(() => {}),
        sound: () => C.getInstrument(),
        getLine: () => {
          if (!current) return { events: [], beats: 0 };
          const t = C.getTuning(), n = current.strings.length;
          let low = t.length === n ? t.slice() : n === 6 ? [40, 45, 50, 55, 59, 64] : t.slice(0, n);
          while (low.length < n) low.unshift(low[0] - 5);
          const open = low.slice().reverse();
          const line = PL.eventsOf(current.cols, open, C.getCapo());
          // let ring: each note sounds to the end of its run; palm mute: short and soft
          const runEnd = {};
          let end = null;
          for (let k = current.cols.length - 1; k >= 0; k--) { const c = current.cols[k]; if (c.bar) continue; if (c.mk === 'ring') { if (end == null) end = k; runEnd[k] = end; } else end = null; }
          const beatOf = {};
          line.events.forEach((e) => { beatOf[e.col] = e.beat; });
          line.events.forEach((e) => {
            const c = current.cols[e.col];
            if (c && c.mk === 'ring') {
              let stopAt = line.beats;
              const last = runEnd[e.col];
              for (const f of line.events) if (f.col > last) { stopAt = f.beat; break; }
              e.len = Math.max(e.len, stopAt - e.beat);
            } else if (c && c.mk === 'pm') { e.len = Math.min(e.len, 0.2); e.soft = true; }
          });
          return line;
        },
        onNote: (e) => {
          if (!grid) return;
          grid.querySelectorAll('.tb-col.play').forEach((x) => x.classList.remove('play'));
          if (e) e.cols.forEach((k) => { const c = grid.querySelector(`.tb-col[data-k="${k}"]`); if (c) c.classList.add('play'); });
        },
      });
    }
    return playerObj;
  }
  function renderEditor(focusName) {
    right.textContent = '';
    if (!current) { right.appendChild(h('p', 'cl-none', 'Pick a tab on the left, or click New Tab.')); return; }
    const top = h('div', 'tb-top');
    const name = h('input', 'cl-name tb-name');
    name.value = current.name; name.maxLength = 40; name.title = 'Tab Name'; name.setAttribute('aria-label', 'Tab Name');
    name.addEventListener('input', () => { current.name = name.value; changed(); renderList(); });
    const fresh = async () => {
      await keepChanges();
      current = blankTab(); dirty = false; sel = { col: 0, row: 0 }; clearSel();
      renderList(); renderEditor(true);
    };
    const saved = tabs.some((x) => x.id === current.id);
    const empty = !current.cols.some((c) => !c.bar && c.c.some((v) => v));
    const bar = window.FretLibBar({
      noun: 'Tab',
      newTitle: 'Start a new tab (this one keeps its changes)',
      onNew: fresh,
      insert: { disabled: empty, title: empty ? 'Write something in the tab first' : 'Put this tab in your notes, where your cursor was', onClick: insertIntoNotes },
      save: { title: 'Save (Ctrl+S)', fn: () => saveTab() },
      del: { title: saved ? 'Delete This Tab' : 'Delete: save it first', disabled: !saved, fn: () => removeTab(current.id) },
      copy: { title: 'Make A Copy Of This Tab', fn: async () => {
        await keepChanges();
        const c = JSON.parse(JSON.stringify(current));
        c.id = newId(); c.name = `${(current.name || 'Tab').slice(0, 34)}-Copy`; c.updated = Date.now();
        current = c; dirty = true; sel = { col: 0, row: 0 }; clearSel();
        renderList(); renderEditor(true);
        E.toast(`Copied: ${c.name} (not saved yet)`);
      } },
    });
    saveBtn = bar.btns.save;
    top.append(bar, name);
    right.appendChild(top);

    // tools for the grid
    // the tools and the bars, in one card (like the Licks)
    const box = h('div', 'lk-card lk-barsbox tb-box');
    const tools = h('div', 'lk-tools tb-tools');
    const tool = (label, title, fn) => { const b = h('button', 'lk-tool', label); b.title = title; b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', () => { fn(); grid.focus(); }); tools.appendChild(b); return b; };
    const icon = (cls, title, svg, fn) => {
      const b = h('button', `lk-tool ${cls}`);
      b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = svg;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { fn(); grid.focus(); });
      tools.appendChild(b);
      return b;
    };
    undoBtn = icon('tb-undo', 'Undo', ICON.undo, () => histGo(-1));
    redoBtn = icon('tb-redo', 'Redo', ICON.redo, () => histGo(1));
    tools.appendChild(h('span', 'lk-tsep'));
    mergeBtn = tool('Merge Bars', 'Join the highlighted bars into one (or this bar and the next)', mergeMeasures);
    tools.appendChild(h('span', 'lk-tsep'));
    clearBtn = tool('Clear', 'Clear Highlighted Measures (Backspace)', clearMeasures);
    // the long lines over the tab: Let Ring (the notes keep sounding) and P.M. (palm mute)
    tool('Let Ring', 'Let Ring: the notes keep sounding (a dashed line over the steps). Over the highlighted bars, or the step you’re on; again to take it off. (L)', () => markSteps('ring'));
    tool('P.M.', 'Palm Mute: rest the side of your hand on the strings by the bridge (a dashed line over the steps). Over the highlighted bars, or the step you’re on; again to take it off. (M)', () => markSteps('pm'));
    // symbols: pick one to put it in the selected spot (or just type its key)
    const sym = h('select', 'cl-select tb-sym lk-symsel');
    sym.title = 'Insert Symbol';
    sym.setAttribute('aria-label', 'Insert Symbol');
    sym.appendChild(Object.assign(h('option', null, 'Symbol…'), { value: '' }));
    for (const [k, label] of SYMBOLS) sym.appendChild(Object.assign(h('option', null, `${k}   ${label}`), { value: k }));
    sym.addEventListener('change', () => {
      const k = sym.value;
      sym.value = '';
      if (!k) return;
      putSymbol(k);
      grid.focus();
    });
    tools.appendChild(sym);
    tools.appendChild(h('span', 'lk-tsep'));
    const chordB = tool('Chord…', 'Put a chord in the selected step: its notes go on the strings and its name above (C)', pickChord);
    chordB.classList.add('tb-chordbtn');
    tool('Lick…', 'Put a lick from Library ▸ Licks after the cursor (in the song’s key)', () => { if (window.FretLicks) window.FretLicks.open({ toTab: true }); });
    tools.appendChild(h('span', 'lk-tsep'));
    // Beams: the stems of two eighths joined (with Ticks)
    const bml = h('label', 'tb-switch');
    bml.title = 'Join the stems of each pair of eighth notes with a beam, like printed tab (with Ticks on)';
    const bcb = h('input'); bcb.type = 'checkbox'; bcb.checked = beams;
    bcb.addEventListener('change', () => { beams = bcb.checked; E.store.set({ tabBeams: beams }).catch(() => {}); drawGrid(); grid.focus(); });
    bml.append(bcb, h('span', null, 'Beams'));
    tools.appendChild(bml);
    // Size: smaller / bigger
    tools.appendChild(h('span', 'lk-tsep'));
    const zoomBox = h('span', 'tb-zoom');
    const zv = h('span', 'tb-zoomv');
    const setZoom = (z) => {
      tabZoom = Math.round(Math.max(0.8, Math.min(2.4, z)) * 100) / 100;
      zv.textContent = `${Math.round(tabZoom * 100)}%`;
      if (grid) grid.style.setProperty('--tbz', String(tabZoom));
      zm.disabled = tabZoom <= 0.8; zp.disabled = tabZoom >= 2.4;
      E.store.set({ tabZoom }).catch(() => {});
    };
    const zm = h('button', 'lk-tool tb-zbtn', 'A−'); zm.type = 'button'; zm.title = 'Make the tab smaller (Ctrl+−)';
    const zp = h('button', 'lk-tool tb-zbtn big', 'A+'); zp.type = 'button'; zp.title = 'Make the tab bigger (Ctrl+=)';
    [zm, zp].forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
    zm.addEventListener('click', () => { setZoom(tabZoom - 0.15); grid.focus(); });
    zp.addEventListener('click', () => { setZoom(tabZoom + 0.15); grid.focus(); });
    zv.title = 'Tab size (click for the usual size)';
    zv.addEventListener('mousedown', (e) => e.preventDefault());
    zv.addEventListener('click', () => { setZoom(1.25); grid.focus(); });
    zoomBox.append(zm, zv, zp);
    tools.appendChild(zoomBox);
    resizeTab = (d) => setZoom(tabZoom + d);
    box.appendChild(tools);
    right.appendChild(box);

    grid = h('div', 'tb-grid');
    grid.style.setProperty('--tbz', String(tabZoom));
    zv.textContent = `${Math.round(tabZoom * 100)}%`; zm.disabled = tabZoom <= 0.8; zp.disabled = tabZoom >= 2.4;
    grid.tabIndex = 0;
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', 'Tab: click a spot and type a fret');
    grid.addEventListener('keydown', onKey);
    box.appendChild(grid);
    // Play it like the Licks: Tempo, Repeat, Pause, Speed Up (the notes light up as they play)
    const pl = player();
    if (pl) { const card = pl.render(); card.classList.add('tb-player'); right.appendChild(card); }
    analysis = h('div', 'tb-analysis');
    right.appendChild(analysis);
    if (hist.id !== current.id) histReset();
    drawGrid();
    analyze();
    if (focusName) { name.focus(); name.select(); } else grid.focus();
  }
  function changed(redraw) {
    dirty = true;
    current.updated = Date.now();
    histPush();
    if (redraw) drawGrid(); else updatePreview();
  }
  function updatePreview() { if (saveBtn) saveBtn.disabled = !dirty; histButtons(); analyze(); }

  // ---------------------------------------------------------------------------
  // What the tab is in: the likely key, the scales that hold all its notes, and the
  // chords (those played as chords in the tab, and the ones that fit the key)
  // ---------------------------------------------------------------------------
  let analysis = null, anaT = 0;
  const PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const prettyN = (n) => String(n).replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
  const MAJ_P = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MIN_P = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function analyze() {
    clearTimeout(anaT);
    anaT = setTimeout(analyzeNow, 150);
  }
  function analyzeNow() {
    if (!analysis || !current) return;
    analysis.textContent = '';
    const n = current.strings.length, t = C.getTuning(), capo = C.getCapo();
    if (t.length !== n) return;
    const w = new Array(12).fill(0);
    let first = null, last = null;
    const shapes = new Map();
    current.cols.forEach((col) => {
      if (col.bar) return;
      const frets = new Array(n).fill(-1);
      col.c.forEach((v, r) => {
        const m = /^\(?(\d{1,2})/.exec(String(v || ''));
        if (!m) return;
        const f = +m[1], s2 = n - 1 - r;                 // rows: thinnest string first
        frets[s2] = f;
        const pc = (t[s2] + capo + f) % 12;
        w[pc] += 1;
        if (first == null) first = pc;
        last = pc;
      });
      if (frets.filter((f) => f >= 0).length >= 3 && C.namesFor) {
        const nm = C.namesFor(frets, 1)[0];
        if (nm) shapes.set(nm, (shapes.get(nm) || 0) + 1);
      }
    });
    const used = w.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (used.length < 2) { analysis.appendChild(h('span', 'tb-ana-none', 'Add some notes: it suggests the key, scales and chords they fit.')); return; }
    // Key: how well the notes match each major and minor key's profile
    const corr = (prof, r) => {
      const xs = w, ys = prof.map((_, i) => prof[(i - r + 12) % 12]);
      const mx = xs.reduce((a, b) => a + b) / 12, my = ys.reduce((a, b) => a + b) / 12;
      let num = 0, dx = 0, dy = 0;
      for (let i = 0; i < 12; i++) { num += (xs[i] - mx) * (ys[i] - my); dx += (xs[i] - mx) ** 2; dy += (ys[i] - my) ** 2; }
      return num / Math.sqrt(dx * dy || 1);
    };
    const keys = [];
    for (let r = 0; r < 12; r++) {
      keys.push({ name: `${PC[r]} major`, r, minor: false, score: corr(MAJ_P, r) + (r === last ? 0.05 : 0) + (r === first ? 0.03 : 0) });
      keys.push({ name: `${PC[(r + 9) % 12]} minor`, r: (r + 9) % 12, minor: true, score: corr(MIN_P, (r + 9) % 12) + ((r + 9) % 12 === last ? 0.05 : 0) + ((r + 9) % 12 === first ? 0.03 : 0) });
    }
    keys.sort((a, b) => b.score - a.score);
    const key = keys[0];
    // Scales holding every note, the key's own first, then the fewest extra notes
    const SC = (window.FretScales && window.FretScales.SCALES) || [];
    const fits = [];
    for (let r = 0; r < 12; r++) for (const sc of SC) {
      if (sc.id === 'chromatic' || sc.group === 'Modes' && sc.id === 'ionian' || sc.id === 'aeolian') continue;
      const set = new Set(sc.iv.map((x) => (r + x) % 12));
      if (!used.every((pc) => set.has(pc))) continue;
      const extra = sc.iv.length - used.length;
      const home = r === key.r ? 0 : r === last ? 1 : 2;
      const grp = { 'Major & Minor': 0, Modes: 1, 'Pentatonic & Blues': 1 }[sc.group] ?? 3;
      const fitsKey = r !== key.r || (key.minor ? sc.iv.includes(3) && !sc.iv.includes(4) : sc.iv.includes(4) && !sc.iv.includes(3));
      fits.push({ name: `${PC[r]} ${sc.name}`, rank: home * 10 + extra * 0.5 + grp + (fitsKey ? 0 : 2) });
    }
    fits.sort((a, b) => a.rank - b.rank);
    // Chords that fit the key (its triads), and those played in the tab
    const MAJ = [0, 2, 4, 5, 7, 9, 11], NMIN = [0, 2, 3, 5, 7, 8, 10];
    const QM = ['', 'm', 'm', '', '', 'm', 'dim'], QN = ['m', 'dim', '', 'm', 'm', '', ''];
    const scale = key.minor ? NMIN : MAJ, qual = key.minor ? QN : QM;
    const diat = scale.map((x, k) => PC[(key.r + x) % 12] + qual[k]);
    const row = (label, text, title) => { const d = h('div', 'tb-ana-row'); d.append(h('span', 'tb-ana-lbl', label)); const v = h('span', 'tb-ana-val'); if (Array.isArray(text)) text.forEach((x) => v.appendChild(x)); else v.textContent = text; if (title) d.title = title; d.appendChild(v); analysis.appendChild(d); };
    const chip = (txt, cls = '') => h('span', `tb-ana-chip ${cls}`, txt);
    analysis.appendChild(h('div', 'tb-ana-title', 'This tab fits'));
    row('Key', [chip(prettyN(key.name), 'main'), ...keys.slice(1, 3).map((k) => chip(`or ${prettyN(k.name)}`))], 'From which notes are played and how often, and the first and last notes');
    row('Notes', used.map((pc) => prettyN(PC[pc])).join(' '));
    row('Scales', fits.length ? fits.slice(0, 5).map((f, k) => chip(prettyN(f.name), k === 0 ? 'main' : '')) : 'None in the library holds all of these notes');
    if (shapes.size) row('Played', [...shapes.keys()].slice(0, 8).map((nm) => chip(prettyN(nm))), 'Chords played as chords (3 or more strings at once) in the tab');
    row('Chords', diat.map((nm, k) => chip(`${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][k]} ${prettyN(nm)}`)), `The chords of ${prettyN(key.name)}: these go with the tab`);
  }

  // The grid, wrapped into rows of whole bars that fit the window.
  const CELL_W = 16, BAR_W = 8, LABEL_W = 16;
  function drawGrid() {
    analyze();
    const ib = right.querySelector('.cl-insed');
    if (ib) ib.disabled = !current.cols.some((c) => !c.bar && c.c.some((v) => v));
    grid.textContent = '';
    const n = current.strings.length;
    const capo = C.getCapo();
    if (capo) grid.appendChild(h('div', 'tb-capo', `Capo ${capo}`));
    grid.classList.toggle('no-ticks', !showTicks);
    grid.classList.add('solid');
    const hl = new Set();
    const mlist = measureList();
    mlist.forEach(([a, b], i) => { if (msel.has(i)) for (let k = a; k <= b; k++) hl.add(k); });
    const mCount = mlist.length;
    const curM = mIndex(sel.col);
    // each measure a card, like the Licks: its header (move, repeat, delete; drag it), then the strings
    const cards = h('div', 'lk-bars tb-cards');
    mlist.forEach(([a, b], mi) => {
      const card = h('div', `lkm tb-card${mi === curM ? ' cur' : ''}${msel.has(mi) ? ' msel' : ''}`);
      card.dataset.m = String(mi);
      const head = h('div', 'lkm-head');
      head.draggable = true;
      head.title = `Bar ${mi + 1}: click to highlight it (Shift: a run, Ctrl: add), drag to move it`;
      const grip = h('span', 'lkm-grip'); grip.innerHTML = ICON.grip;
      head.append(grip, h('span', 'lkm-n', `Bar ${mi + 1}`), h('span', 'lk-sp'));
      const mb = (svg, title, fn, off) => { const x = h('button', 'lkm-b'); x.type = 'button'; x.innerHTML = svg; x.title = title; x.setAttribute('aria-label', title); x.disabled = !!off; x.draggable = false; x.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); }); x.addEventListener('click', (e) => { e.stopPropagation(); fn(); grid.focus(); }); head.appendChild(x); };
      // steps and bars, right here on the bar: − Step · + Step · a bar before · a bar after
      const inBar = sel.col >= a && sel.col <= b && !current.cols[sel.col].bar;
      const steps = (() => { let c = 0; for (let k = a; k <= b; k++) if (!current.cols[k].bar) c++; return c; })();
      const tb = (label, title, fn, off) => { const x = h('button', 'lkm-b lkm-tb', label); x.type = 'button'; x.title = title; x.setAttribute('aria-label', title); x.disabled = !!off; x.draggable = false; x.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); }); x.addEventListener('click', (e) => { e.stopPropagation(); fn(); grid.focus(); }); head.appendChild(x); };
      tb('−', inBar ? 'Delete the selected step' : 'Delete the last step of this bar', () => {
        const k = inBar ? sel.col : (current.cols[b].bar ? b - 1 : b);
        if (current.cols[k] && !current.cols[k].bar) { current.cols.splice(k, 1); sel.col = Math.max(a, Math.min(k, current.cols.length - 1)); changed(true); }
      }, steps < 2);
      tb('+', inBar ? 'Add a step before the selected one' : 'Add a step at the end of this bar', () => {
        const k = inBar ? sel.col : (current.cols[b].bar ? b : b + 1);
        current.cols.splice(k, 0, { c: current.strings.map(() => '') });
        sel.col = k; changed(true);
      });
      mb(ICON.mBefore, 'Add an empty bar before this one', () => { clearSel(); sel.col = a; insertMeasure(false); });
      mb(ICON.mAfter, 'Add an empty bar after this one', () => { clearSel(); sel.col = a; insertMeasure(true); });
      head.appendChild(h('span', 'lkm-hsep'));
      mb(ICON.mLeft, 'Move this bar left', () => moveMeasure(mi, mi - 1), mi === 0);
      mb(ICON.mRight, 'Move this bar right', () => moveMeasure(mi, mi + 1), mi === mCount - 1);
      mb(ICON.mCopy, 'Repeat this bar (a copy after it)', () => repeatMeasure(mi));
      mb(ICON.del, 'Delete this bar', () => deleteMeasure(mi), mCount < 2);
      head.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        if (e.shiftKey && anchorM != null) selectRange(anchorM, mi);
        else if (e.ctrlKey || e.metaKey) { if (msel.has(mi)) msel.delete(mi); else msel.add(mi); anchorM = mi; }
        else { msel = new Set([mi]); anchorM = mi; }
        sel = { col: a, row: sel.row };
        drawGrid(); grid.focus();
      });
      head.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-tb-measure', String(mi)); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
      head.addEventListener('dragend', () => { grid.querySelectorAll('.dragging,.drop-l,.drop-r').forEach((x) => x.classList.remove('dragging', 'drop-l', 'drop-r')); });
      card.addEventListener('dragover', (e) => {
        if (![...e.dataTransfer.types].includes('text/x-tb-measure')) return;
        e.preventDefault();
        const r = card.getBoundingClientRect();
        const after = e.clientX > r.left + r.width / 2;
        card.classList.toggle('drop-r', after); card.classList.toggle('drop-l', !after);
      });
      card.addEventListener('dragleave', () => card.classList.remove('drop-l', 'drop-r'));
      card.addEventListener('drop', (e) => {
        const from = +e.dataTransfer.getData('text/x-tb-measure');
        if (!Number.isInteger(from)) return;
        e.preventDefault();
        const r = card.getBoundingClientRect();
        let to = mi + (e.clientX > r.left + r.width / 2 ? 1 : 0);
        if (from < to) to--;
        if (to === from) { drawGrid(); return; }
        moveMeasure(from, to);
      });
      card.appendChild(head);
      const body = h('div', 'lkm-grid tb-mgrid');
      const labels = h('div', 'tb-col tb-labels');
      labels.appendChild(h('span', 'tb-cell tb-markcell'));        // (let ring / P.M. lines)
      labels.appendChild(h('span', 'tb-cell tb-chordcell'));       // (row of chord names)
      labels.title = 'Select The Whole Tab';
      labels.addEventListener('mousedown', (e) => { e.preventDefault(); selectRange(0, measureList().length - 1); drawGrid(); grid.focus(); });
      current.strings.forEach((x) => labels.appendChild(h('span', 'tb-cell tb-label', x)));
      labels.appendChild(h('span', 'tb-cell tb-tickcell'));        // (row of ticks)
      body.appendChild(labels);
      let lastAuto = '';
      for (let k = a; k <= b; k++) {
        const col = current.cols[k];
      const cEl = h('div', (col.bar ? 'tb-col tb-bar' : 'tb-col') + (hl.has(k) ? ' in-measure' : '') + (col.bar && k === current.cols.length - 1 ? ' last' : ''));
      cEl.dataset.k = String(k);
      // let ring / palm mute: a dashed line over the steps, its name at the start
      {
        const near = (d) => { for (let j = k + d; j >= 0 && j < current.cols.length; j += d) if (!current.cols[j].bar) return current.cols[j]; return null; };
        const mk = col.bar ? (near(-1) && near(1) && near(-1).mk && near(-1).mk === near(1).mk ? near(-1).mk : null) : col.mk;
        const mc = h('span', `tb-cell tb-markcell${mk ? ` mk ${mk}` : ''}`);
        if (mk && !col.bar) {
          const p = near(-1), q = near(1);
          if (!p || p.mk !== mk) { mc.classList.add('mk-start'); mc.appendChild(h('span', 'tb-mkname', mk === 'ring' ? 'let ring' : 'P.M.')); }
          if (!q || q.mk !== mk) mc.classList.add('mk-end');
        }
        cEl.appendChild(mc);
      }
      // the chord name above the step (click it to change the chord)
      const chEl = h('span', 'tb-cell tb-chordcell');
      if (!col.bar && col.ch) {
        const nm = h('span', 'tb-chname', col.ch);
        nm.title = `${col.ch}: click to change it or take it off`;
        nm.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); sel = { col: k, row: sel.row }; pickChord(); });
        chEl.appendChild(nm);
        lastAuto = col.ch;
      } else if (!col.bar) {
        // three or more notes played together: name the chord above them (lighter), once until it changes
        const nums = col.c.filter((v) => /^\d+$/.test(v || ''));
        if (nums.length >= 3 && C.nameFor) {
          let nmTxt = '';
          try { nmTxt = C.nameFor(col.c.slice().reverse().map((v) => (/^\d+$/.test(v || '') ? +v : -1))); } catch (_) {}
          if (nmTxt && nmTxt !== lastAuto) {
            const nm = h('span', 'tb-chname auto', nmTxt);
            nm.title = `${nmTxt} (from the notes): click to name it yourself`;
            nm.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); sel = { col: k, row: sel.row }; pickChord(); });
            chEl.appendChild(nm);
          }
          if (nmTxt) lastAuto = nmTxt;
        }
      }
      cEl.appendChild(chEl);
      for (let r = 0; r < n; r++) {
        const cell = h('span', `tb-cell${r === 0 ? ' s-top' : r === n - 1 ? ' s-bot' : ''}`);
        if (!col.bar && col.c[r]) cell.appendChild(h('span', null, col.c[r]));
        if (k === sel.col && r === sel.row) cell.classList.add('sel');
        if (!col.bar) {
          cell.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const m = mIndex(k);
            if (e.shiftKey) { if (anchorM == null) anchorM = mIndex(sel.col); selectRange(anchorM, m); }
            else if (e.ctrlKey || e.metaKey) { if (msel.has(m)) msel.delete(m); else msel.add(m); anchorM = m; }
            else {
              clearSel(); anchorM = m; dragM = m;
              if (sel.col === k && sel.row === r) {                // click the selected spot again: 0, 1 … 12, empty
                const v = col.c[r];
                col.c[r] = v === '' ? '0' : /^\d+$/.test(v) && +v < 12 ? String(+v + 1) : '';
                typed = 0;
                changed(true);
                grid.focus();
                return;
              }
            }
            sel = { col: k, row: r }; typed = 0; drawGrid(); grid.focus();
          });
          // drag across measures to highlight them
          cell.addEventListener('mouseenter', (e) => {
            if (dragM == null || !(e.buttons & 1)) return;
            const m = mIndex(k);
            if (m === dragM && !msel.size) return;
            selectRange(dragM, m);
            sel = { col: k, row: r };
            drawGrid();
          });
        }
        cEl.appendChild(cell);
      }
      // a tick under every step with a note (like printed tab)
      const tk = h('span', 'tb-cell tb-tickcell');
      cEl.appendChild(tk);
      // the stem: from under the tab up to the lowest note of the step (like printed tab)
      if (!col.bar) {
        let lo = -1;
        col.c.forEach((v, r) => { if (/\d/.test(v || '')) lo = r; });
        if (lo >= 0) {
          const st = h('i', 'tb-stem'); st.style.setProperty('--lo', String(lo)); st.style.setProperty('--n', String(n));
          // Beams: two eighths in a beat joined at the bottom
          if (beams) {
            const j = k - a - current.cols.slice(a, k).filter((x) => x.bar).length;      // the step's place in its bar
            const nx = current.cols[k + 1];
            if (j % 2 === 0 && nx && !nx.bar && nx.c.some((v) => /\d/.test(v || ''))) st.classList.add('beam');
          }
          cEl.appendChild(st);
        }
      }
      if (col.bar) cEl.addEventListener('mousedown', (e) => { e.preventDefault(); const m = mIndex(k); if (e.shiftKey && anchorM != null) selectRange(anchorM, m); else { msel = new Set([m]); anchorM = m; } sel = { col: k, row: 0 }; drawGrid(); grid.focus(); });
        body.appendChild(cEl);
      }
      card.appendChild(body);
      cards.appendChild(card);
    });
    const add = h('button', 'lkm-add');
    add.type = 'button';
    add.innerHTML = '<span>+</span>Add Bar';
    add.title = 'Add an empty bar at the end';
    add.addEventListener('mousedown', (e) => e.preventDefault());
    add.addEventListener('click', () => { addMeasureEnd(); grid.focus(); });
    cards.appendChild(add);
    grid.appendChild(cards);
    const sEl = grid.querySelector('.sel');
    if (sEl) sEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updatePreview();
  }
  function addMeasureEnd() {
    if (current.cols.length && !current.cols[current.cols.length - 1].bar) current.cols.push({ bar: true });
    const at = current.cols.length;
    current.cols.push(...newMeasure());
    clearSel();
    sel.col = at;
    changed(true);
  }
  // re-wrap when the window is resized
  new ResizeObserver(() => { if (!overlay.hidden && current && grid && grid.isConnected) drawGrid(); }).observe(right);

  let resizeTab = () => {};
  let typed = 0;          // when the last digit was typed (for two-digit frets)
  document.addEventListener('mouseup', () => { dragM = null; });
  function onKey(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '=' || e.key === '+' || e.key === '-')) { e.preventDefault(); resizeTab(e.key === '-' ? -0.15 : 0.15); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a') { e.preventDefault(); selectRange(0, measureList().length - 1); drawGrid(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {          // add / remove this measure
      e.preventDefault();
      const m = mIndex(sel.col);
      if (msel.has(m)) msel.delete(m); else msel.add(m);
      anchorM = m; drawGrid(); return;
    }
    if (msel.size && e.key === 'Delete') { e.preventDefault(); deleteMeasures(); return; }
    if (msel.size && e.key === 'Backspace') { e.preventDefault(); clearMeasures(); return; }
    if (e.shiftKey && e.key.startsWith('Arrow')) {                 // Shift+arrows: highlight a run of measures
      e.preventDefault();
      const ms = measureList();
      const cur = mIndex(sel.col);
      if (anchorM == null || !msel.size) { anchorM = cur; selectRange(cur, cur); drawGrid(); return; }
      const m = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? Math.min(ms.length - 1, cur + 1) : Math.max(0, cur - 1);
      selectRange(anchorM, m);
      sel.col = ms[m][0];
      drawGrid(); return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[cx]$/i.test(e.key)) { e.preventDefault(); copySel(); if (e.key.toLowerCase() === 'x') { if (msel.size) deleteMeasures(); else { const c0 = current.cols[sel.col]; if (c0 && !c0.bar) { c0.c = c0.c.map(() => ''); delete c0.ch; changed(true); } } } return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^v$/i.test(e.key)) { e.preventDefault(); pasteSel(); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); markSteps('ring'); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'M' || e.key === 'm')) { e.preventDefault(); markSteps('pm'); return; }
    if (msel.size && !['Shift', 'Control', 'Meta', 'Alt'].includes(e.key) && !((e.ctrlKey || e.metaKey) && /^[zyc]$/i.test(e.key))) { clearSel(); drawGrid(); }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key)) {
      e.preventDefault();
      histGo(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1);
      return;
    }
    const n = current.strings.length;
    const col = current.cols[sel.col];
    const move = (dc, dr) => {
      sel.row = Math.max(0, Math.min(n - 1, sel.row + dr));
      sel.col += dc;
      if (sel.col >= current.cols.length) current.cols.push({ c: current.strings.map(() => '') });
      sel.col = Math.max(0, sel.col);
      typed = 0;
      drawGrid();
    };
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); pickChord(); return; }
    if (e.key === ' ') { e.preventDefault(); move(current.cols[sel.col + 1] && current.cols[sel.col + 1].bar ? 2 : 1, 0); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1, 0); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1, 0); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(0, -1); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(0, 1); return; }
    if (e.key === 'Tab') {                                       // next measure (a new one after the last); Shift+Tab: back
      e.preventDefault();
      const ms = measureList();
      const m = mIndex(sel.col);
      if (e.shiftKey) { sel.col = ms[Math.max(0, m - 1)][0]; typed = 0; drawGrid(); return; }
      if (m >= ms.length - 1) {
        const last = current.cols.length - 1;
        if (!current.cols[last].bar) current.cols.push({ bar: true });
        const first = current.cols.length;
        current.cols.push(...newMeasure());
        sel.col = first; typed = 0;
        changed(true);
      } else { sel.col = ms[m + 1][0]; typed = 0; drawGrid(); }
      return;
    }
    if (e.key === '|') { e.preventDefault(); current.cols.splice(sel.col + 1, 0, { bar: true }); sel.col += 2; if (sel.col >= current.cols.length) current.cols.push({ c: current.strings.map(() => '') }); changed(true); return; }
    if (col && col.bar) {
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); current.cols.splice(sel.col, 1); sel.col = Math.max(0, sel.col - 1); changed(true); return; }
      // typing on a bar line: go on to the next step and type there
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      sel.col += 1;
      if (sel.col >= current.cols.length || current.cols[sel.col].bar) current.cols.splice(sel.col, 0, { c: current.strings.map(() => '') });
      return onKey(e);
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      if (col.c[sel.row]) col.c[sel.row] = '';
      else if (e.key === 'Backspace' && sel.col > 0) sel.col -= 1;
      typed = 0; changed(true); return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // a fret one up or down: + or = (up), _ (Shift+−) or ~ (down)
    const fretNow = col.c[sel.row];
    if (/^\d+$/.test(fretNow || '') && ['+', '=', '_', '~'].includes(e.key)) {
      e.preventDefault();
      const up = e.key === '+' || e.key === '=';
      col.c[sel.row] = String(Math.max(0, Math.min(24, +fretNow + (up ? 1 : -1))));
      typed = 0; changed(true); return;
    }
    const k = e.key.length === 1 ? e.key.toLowerCase() : '';
    if (/^\d$/.test(k)) {
      e.preventDefault();
      const cur = col.c[sel.row];
      const now = Date.now();
      if (/^\d$/.test(cur) && now - typed < 900 && +(cur + k) <= 24) col.c[sel.row] = cur + k;
      else col.c[sel.row] = k;
      typed = now;
      changed(true); return;
    }
    if (/^[hpbrstx\/\\~^().*]$/.test(k)) { e.preventDefault(); col.c[sel.row] = k; typed = 0; changed(true); }
  }

  function putSymbol(k) {
    let col = current.cols[sel.col];
    if (col && col.bar) {
      sel.col += 1;
      if (sel.col >= current.cols.length || current.cols[sel.col].bar) current.cols.splice(sel.col, 0, { c: current.strings.map(() => '') });
      col = current.cols[sel.col];
    }
    col.c[sel.row] = k;
    typed = 0;
    changed(true);
  }

  async function saveTab(quiet) {
    current.name = (current.name || '').trim().slice(0, 40) || 'Tab';
    const clean = cleanTab(current);
    const i = tabs.findIndex((t) => t.id === clean.id);
    if (i >= 0) tabs[i] = clean; else tabs.push(clean);
    await persist();
    window.dispatchEvent(new Event('mygc:song-saved'));
    if (quiet === true) { dirty = false; return; }
    edit(clean);
    renderList(); renderEditor();
    E.toast(`Saved ${clean.name}`);
  }
  async function removeTab(id) {
    const gone = tabs.find((t) => t.id === id);
    tabs = tabs.filter((t) => t.id !== id);
    await persist();
    if (gone) E.toast(`Deleted ${gone.name}`);
    if (current && current.id === id) { current = blankTab(); dirty = false; sel = { col: 0, row: 0 }; }
    renderList(); renderEditor();
  }

  // A tab as lines for the notes: a [Name] line, then rows that fit across the notes.
  function notesFit() {
    const probe = document.createElement('span');
    probe.textContent = 'MMMMMMMMMM';
    probe.style.cssText = "font-family:'Roboto Mono',monospace;visibility:hidden;position:absolute;white-space:pre";
    editorEl.appendChild(probe);
    const chW = probe.getBoundingClientRect().width / 10 || 8.4;
    probe.remove();
    const cs = getComputedStyle(editorEl);
    return Math.max(24, Math.floor((editorEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / chW) - 1);
  }
  function tabLines(t) {
    const capo = C.getCapo();
    return [`[${t.name}${capo ? ` · Capo ${capo}` : ''}]`, ...toRows(t, notesFit()), ''];
  }
  // Put the tab in the notes where the cursor was.
  function insertIntoNotes() {
    overlay.hidden = true;
    caret = E.insertLines(tabLines(current), caret);
    E.toast('Tab Inserted');
    if (dirty) { overlay.hidden = false; }      // unsaved changes: stay so you can save
  }
  // Edit ▸ Insert ▸ Tab and the right-click menu: a saved tab at the cursor.
  async function insertSaved(id, range) {
    await load();
    const t = tabs.find((x) => x.id === id);
    if (!t) return;
    E.insertLines(tabLines(t), range);
    E.toast('Tab Inserted');
  }

  // ---------------------------------------------------------------------------
  // Tools menu and the icon on the chord row
  // ---------------------------------------------------------------------------
  const btn = document.getElementById('tabEditorBtn');
  if (btn) btn.addEventListener('click', open);

  /** A tab drawn the same way as here (solid strings, bar lines, chord names above), to look at:
   *  for Scales and anywhere else that shows tab. tab: { strings (top first), cols: [{ c, ch } | { bar }] } */
  function view(t, opts = {}) {
    const wrap = h('div', 'tb-overlay tb-view');
    const g = h('div', `tb-grid solid${opts.ticks ? '' : ' no-ticks'}`);
    g.style.setProperty('--tbz', String(opts.zoom || tabZoom));
    const cards = h('div', 'lk-bars tb-cards');
    const n = t.strings.length;
    const bars = [];
    let cur = [];
    t.cols.forEach((c, k) => { if (c.bar) { bars.push(cur); cur = []; } else cur.push({ ...c, k: (opts.base || 0) + k }); });
    if (cur.length) bars.push(cur);
    bars.filter((b) => b.length).forEach((cols) => {
      const card = h('div', 'lkm tb-card tb-rocard');
      const body = h('div', 'lkm-grid tb-mgrid');
      const lab = h('div', 'tb-col tb-labels');
      lab.appendChild(h('span', 'tb-cell tb-markcell'));
      lab.appendChild(h('span', 'tb-cell tb-chordcell'));
      t.strings.forEach((x) => lab.appendChild(h('span', 'tb-cell tb-label', x)));
      lab.appendChild(h('span', 'tb-cell tb-tickcell'));
      body.appendChild(lab);
      const col = (c, bar) => {
        const el = h('div', bar ? 'tb-col tb-bar last' : 'tb-col');
        if (!bar) el.dataset.k = String(c.k);
        el.appendChild(h('span', 'tb-cell tb-markcell'));
        const ch = h('span', 'tb-cell tb-chordcell');
        if (!bar && c.ch) ch.appendChild(h('span', 'tb-chname', c.ch));
        el.appendChild(ch);
        for (let r = 0; r < n; r++) {
          const cell = h('span', `tb-cell${r === 0 ? ' s-top' : r === n - 1 ? ' s-bot' : ''}`);
          if (!bar && c.c[r]) cell.appendChild(h('span', null, c.c[r]));
          el.appendChild(cell);
        }
        el.appendChild(h('span', 'tb-cell tb-tickcell'));
        if (!bar && opts.ticks) {
          let lo = -1;
          c.c.forEach((v, r) => { if (/\d/.test(v || '')) lo = r; });
          if (lo >= 0) { const st = h('i', 'tb-stem'); st.style.setProperty('--lo', String(lo)); el.appendChild(st); }
        }
        body.appendChild(el);
      };
      cols.forEach((c) => col(c, false));
      if (!opts.noEnd) col(null, true);
      card.appendChild(body);
      cards.appendChild(card);
    });
    g.appendChild(cards);
    wrap.appendChild(g);
    /** Light up the step(s) playing (their indexes), or none. */
    wrap.light = (ks) => {
      wrap.querySelectorAll('.tb-col.play').forEach((x) => x.classList.remove('play'));
      (ks || []).forEach((k) => { const el = wrap.querySelector(`.tb-col[data-k="${k}"]`); if (el) el.classList.add('play'); });
    };
    return wrap;
  }
  window.FretTabs = { open, view, toText, toRows, cleanTab, notesFit, insertSaved, addLick, saveNew, linesFor: (t) => tabLines(t), isOpen: () => !overlay.hidden && !!current, list: () => tabs.map((x) => ({ id: x.id, name: x.name })), all: () => JSON.parse(JSON.stringify(tabs)) };
})();
