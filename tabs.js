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
      if (c && typeof c.tx === 'string' && c.tx.trim()) o.tx = c.tx.trim().slice(0, 60);   // a note over the step
      const rowsOf = (a) => (Array.isArray(a) ? [...new Set(a.map(Number).filter((r) => Number.isInteger(r) && r >= 0 && r < strings.length && /\d/.test(cells[r])))] : []);
      const tie = rowsOf(c && c.tie), pr = rowsOf(c && c.pr);
      if (tie.length) o.tie = tie;
      const tu = rowsOf(c && c.tu).filter((r) => tie.includes(r));
      if (tu.length) o.tu = tu;                                           // that curve goes under the notes                                        // joined by a curve from the note before on that string
      if (pr.length) o.pr = pr;                                           // shown in parentheses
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
  const persist = () => { window.dispatchEvent(new Event('mygc:lists-changed')); return E.store.set({ [key()]: tabs }).then(() => window.dispatchEvent(new Event('mygc:item-saved'))).catch(() => {}); };
  E.onVideo(() => { load().then(() => { if (!overlay.hidden) { current = null; renderList(); renderEditor(); } }); });
  window.addEventListener('mygc:data-changed', () => load());
  load();

  function blankTab() {
    const names = C.stringNames(C.getTuning()).slice().reverse();   // thinnest first
    const cols = [];
    for (let k = 0; k < 8; k++) cols.push({ c: names.map(() => '') });   // one bar, no bar line (put one in with | when you like)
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
  // a spot as written: a held (tied, same fret) note or one put in parentheses shows as (7)
  const prevNote = (cols, k, r) => { for (let j = k - 1; j >= 0; j--) { const c = cols[j]; if (!c || c.bar) continue; if (/\d/.test(c.c[r] || '')) return j; } return -1; };
  const heldOf = (cols, k, r) => { const c = cols[k]; if (!c || !c.tie || !c.tie.includes(r)) return false; const j = prevNote(cols, k, r); return j >= 0 && cols[j].c[r] === c.c[r]; };
  const cellText = (cols, k, r) => { const c = cols[k], v = (c.c[r] || ''); return v && ((c.pr && c.pr.includes(r)) || heldOf(cols, k, r)) ? `(${v})` : v; };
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
      const txt = col.c.map((_, r) => cellText(cols, k, r));
      const cw = Math.max(1, ...txt.map((x) => x.length));
      const at = lines[0].length;
      for (let r = 0; r < lines.length; r++) lines[r] += (txt[r] || '-').padEnd(cw, '-') + '-';
      if (col.ch || col.tx) {
        const word = [col.ch, col.tx].filter(Boolean).join(' ');
        const pos = Math.max(at, chordEnd);
        chords = chords.padEnd(pos) + word;
        chordEnd = pos + word.length + 1;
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
  let rsel = null, dragFrom = null;
  let nsel = new Set();                       // notes picked with Ctrl+click: 'step:string'                     // highlighted steps { a, b } (column indexes); a drag in progress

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
    current = { id: newId(), name: String(name || 'Lick').slice(0, 40), strings, cols: lickCols.filter((c) => !c.bar), updated: Date.now() };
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
  function clearSel() { msel = new Set(); anchorM = null; rsel = null; nsel = new Set(); }
  function selectAllSteps() { rsel = current.cols.length ? { a: 0, b: current.cols.length - 1 } : null; }
  // Delete: the highlighted steps out (the tab closes up); Clear: emptied, the space kept
  function deleteRange() {
    if (!rsel) return;
    current.cols.splice(rsel.a, rsel.b - rsel.a + 1);
    if (!current.cols.some((c) => !c.bar)) current.cols = Array.from({ length: 8 }, () => ({ c: current.strings.map(() => '') }));
    sel = { col: Math.min(rsel.a, current.cols.length - 1), row: sel.row };
    rsel = null;
    changed(true);
  }
  function clearRange() {
    if (!rsel) return;
    for (let k = rsel.a; k <= rsel.b; k++) { const c = current.cols[k]; if (c && !c.bar) { c.c = c.c.map(() => ''); delete c.ch; delete c.mk; delete c.tx; } }
    changed(true);
  }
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
  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ----- Insert ▾ (on the toolbar) -----
  let insPop = null;
  const insClose = () => { if (insPop) { insPop.remove(); insPop = null; E.closeMenus(); unpreview(); } };
  document.addEventListener('mousedown', (e) => { if (insPop && !insPop.contains(e.target) && !e.target.closest('.sub-menu, .tb-insbtn')) insClose(); }, true);
  // steps put in after the one you're on (bar lines left out: one bar to write in)
  function putSteps(cols, what) {
    const add = cols.filter((c) => !c.bar).map((c) => JSON.parse(JSON.stringify(c)));
    if (!add.length) return;
    const at = Math.min(current.cols.length, sel.col + 1);
    current.cols.splice(at, 0, ...add);
    rsel = { a: at, b: at + add.length - 1 };
    sel = { col: at, row: sel.row };
    changed(true);
    E.toast(`${what} put in (highlighted)`);
  }
  async function otherVideosTabs() {
    const cur = E.getVideo();
    const r = await E.store.get('videos').catch(() => ({}));
    const vids = Object.entries((r && r.videos) || {}).filter(([id]) => id !== cur);
    if (!vids.length) return [];
    const got = await E.store.get(vids.map(([id]) => `tabs:${id}`)).catch(() => ({}));
    return vids.map(([id, v]) => ({ id, title: (v && v.title) || id, tabs: (Array.isArray(got[`tabs:${id}`]) ? got[`tabs:${id}`] : []).map(cleanTab).filter(Boolean) }))
      .filter((x) => x.tabs.length).sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  }
  // a lick from Practice ▸ Licks, worked out for this instrument, tuning and capo, in the song's key
  function lickCols(lk) {
    const L = window.FretLicks, PL = window.FretPracticeLib;
    if (!L || !L.lineOf) return null;
    const st = { inst: C.getInstrument ? C.getInstrument() : 'guitar', tune: C.getTuning(), capo: C.getCapo ? C.getCapo() : 0 };
    let key = null;
    try { key = PL && PL.songRoot ? PL.songRoot() : null; } catch (_) {}
    if (key == null && PL && PL.PC) key = PL.PC[lk.key];
    try { return L.lineOf([lk], key, st, null).cols; } catch (_) { return null; }
  }
  const putTab = (t) => { insClose(); if (t.strings.length !== current.strings.length) { E.toast(`“${t.name}” has ${t.strings.length} strings; this tab has ${current.strings.length}.`, true); return; } putSteps(t.cols, t.name); };
  function tabSub(m) {
    const others = tabs.filter((t) => !current || t.id !== current.id);
    const g = (txt) => { const x = h('div', 'menu-group'); x.textContent = txt; m.appendChild(x); };
    g('This Video');
    if (!others.length) m.appendChild(E.item({ html: '<span>No other tabs yet</span>', disabled: true }));
    others.forEach((t) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => putTab(t) })));
    const wait = E.item({ html: '<span>Other videos…</span>', disabled: true });
    m.appendChild(wait);
    otherVideosTabs().then((list) => {
      wait.remove();
      if (!list.length) return;
      g('Other Videos');
      list.forEach((v) => m.appendChild(E.item({
        html: `<span class="sub-name">${esc(v.title)}</span>`,
        sub: (sm) => v.tabs.forEach((t) => sm.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => putTab(t) }))),
      })));
    });
  }
  function lickSub(m) {
    const L = window.FretLicks;
    if (!L || !L.LICKS) { m.appendChild(E.item({ html: '<span>Licks aren’t ready</span>', disabled: true })); return; }
    const genres = [...new Set(L.LICKS.map((x) => x.genre))];
    genres.forEach((gn) => m.appendChild(E.item({
      html: `<span>${esc(gn)}</span>`,
      hint: String(L.LICKS.filter((x) => x.genre === gn).length),
      sub: (sm) => L.LICKS.filter((x) => x.genre === gn).forEach((lk) => sm.appendChild(E.item({ html: `<span class="sub-name">${esc(lk.name)}</span>`, onPick: () => {
        insClose();
        const cols = lickCols(lk);
        const one = cols && cols.find((c) => c.c);
        if (!one) { E.toast('Couldn’t work that lick out for this tuning.', true); return; }
        if (one.c.length !== current.strings.length) { E.toast(`That lick is worked out for ${one.c.length} strings; this tab has ${current.strings.length}.`, true); return; }
        putSteps(cols, lk.name);
      } }))),
    })));
  }
  function openInsertMenu(btn) {
    if (insPop) { insClose(); return; }
    E.closeMenus();
    insPop = h('div', 'menu open wn-menu tb-insmenu');
    insPop.setAttribute('role', 'menu');
    const it = (html, fn, hint) => insPop.appendChild(E.item({ html, hint, onPick: () => { insClose(); fn(); } }));
    chordAt = sel.col; chordKeep = null;
    insPop.appendChild(E.item({ html: '<span>Chord</span>', sub: chordSub }));
    insPop.appendChild(E.item({ html: '<span>Tab</span>', sub: tabSub }));
    insPop.appendChild(E.item({ html: '<span>Lick</span>', sub: lickSub }));
    insPop.appendChild(E.sep());
    it('<span>Bar Line |</span>', putBarLine, '|');
    it('<span>Note…</span>', editNote, 'N');
    it('<span>Let Ring</span>', () => markSteps('ring'), 'L');
    it('<span>P.M. (Palm Mute)</span>', () => markSteps('pm'), 'M');
    const gh = h('div', 'menu-group'); gh.textContent = 'Symbols'; insPop.appendChild(gh);
    it('<span class="tb-symk">⌒</span><span>Tie / Slur, Curve Up</span>', () => tieNotes('up'), 'Ctrl+click 2');
    it('<span class="tb-symk">‿</span><span>Tie / Slur, Curve Down</span>', () => tieNotes('down'), 'Ctrl+click 2');
    it('<span class="tb-symk">( )</span><span>Parentheses (Held / Ghost Note)</span>', parenNotes);
    for (const [k, label] of SYMBOLS) if (k !== '(' && k !== ')') it(`<span class="tb-symk">${esc(k)}</span><span>${esc(label)}</span>`, () => putSymbol(k));
    document.body.appendChild(insPop);
    // beside the tab and the fretboard, so you can watch them change as you go through the chords
    const r = btn.getBoundingClientRect();
    let right = 0;
    if (grid) { const cs = grid.querySelectorAll('.tb-col:not(.tb-edge)'); if (cs.length) right = cs[cs.length - 1].getBoundingClientRect().right; }
    const bs = boardSvg && boardSvg.querySelector('svg');
    if (bs) right = Math.max(right, bs.getBoundingClientRect().right);
    if (right && right + 16 + 3 * 240 < window.innerWidth) {
      insPop.style.left = `${right + 16}px`;
      insPop.style.top = `${Math.max(6, Math.min(r.bottom + 3, window.innerHeight - insPop.offsetHeight - 6))}px`;
    } else {
      insPop.style.left = `${Math.max(6, Math.min(window.innerWidth - insPop.offsetWidth - 6, r.left))}px`;
      insPop.style.top = `${r.bottom + 3}px`;
    }
  }
  // ----- Insert ▸ Chord: pick a chord, then a fingering; pointing at one shows it in the tab and on the fretboard -----
  let chordAt = 0, chordKeep = null;
  const QUAL = ['', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', '6', 'm6', '9', '7sus4', 'dim', 'aug', 'm7b5'];
  const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const hasVoicings = (nm) => { try { return (C.voicings(nm) || []).length > 0; } catch (_) { return false; } };
  const fretWord = (v) => v.frets.map((f) => (f == null || f < 0 ? 'x' : f > 9 ? `(${f})` : String(f))).join('');
  function previewChord(v, nm) {
    const c = current.cols[chordAt];
    if (!c || c.bar) return;
    if (!chordKeep) chordKeep = JSON.parse(JSON.stringify(c));
    const n = current.strings.length;
    if (v) c.c = current.strings.map((_, r) => { const f = v.frets[n - 1 - r]; return f == null || f < 0 ? '' : String(f); });
    else c.c = chordKeep.c.slice();
    c.ch = nm;
    drawGrid();
  }
  function unpreview() {
    if (!chordKeep) return;
    const c = current.cols[chordAt];
    if (c) { c.c = chordKeep.c; if (chordKeep.ch) c.ch = chordKeep.ch; else delete c.ch; }
    chordKeep = null;
    drawGrid();
  }
  function putChord(v, nm) {
    unpreview();
    const c = current.cols[chordAt];
    if (!c || c.bar) return;
    const n = current.strings.length;
    if (v) c.c = current.strings.map((_, r) => { const f = v.frets[n - 1 - r]; return f == null || f < 0 ? '' : String(f); });
    if (nm) { c.ch = nm; lastChord = nm; } else delete c.ch;
    sel = { col: chordAt, row: sel.row };
    changed(true);
    insClose();
  }
  function chordItem(m, nm) {
    m.appendChild(E.item({
      html: `<span class="sub-name">${esc(nm)}</span>`,
      sub: (vm) => {
        const just = E.item({ html: '<span>Just The Name (above the step)</span>', onPick: () => putChord(null, nm) });
        just.addEventListener('mouseenter', () => previewChord(null, nm));
        vm.appendChild(just);
        if (C.getTuning().length !== current.strings.length) return;
        const g = h('div', 'menu-group'); g.textContent = 'Fingerings (point to see them)'; vm.appendChild(g);
        (C.voicings(nm) || []).slice(0, 24).forEach((v, i) => {
          const fr = v.frets.filter((f) => f > 0);
          const it2 = E.item({ html: `<span class="tb-symk tb-vfr">${esc(fretWord(v))}</span><span>${fr.length ? `Frets ${Math.min(...fr)}–${Math.max(...fr)}` : 'Open'}</span>`, hint: i === 0 ? 'usual' : '', onPick: () => putChord(v, nm) });
          it2.addEventListener('mouseenter', () => previewChord(v, nm));
          vm.appendChild(it2);
        });
      },
    }));
  }
  function chordSub(m) {
    const c = current.cols[chordAt];
    if (c && c.ch) m.appendChild(E.item({ html: `<span>Take Off ${esc(c.ch)}</span>`, onPick: () => { insClose(); delete current.cols[chordAt].ch; changed(true); } }));
    let song = [];
    try { song = C.songChords().map((x) => (typeof x === 'string' ? x : x.name)).filter(hasVoicings); } catch (_) {}
    song = [...new Set(song)];
    const g = (t) => { const x = h('div', 'menu-group'); x.textContent = t; m.appendChild(x); };
    if (song.length) { g('This Song'); song.forEach((nm) => chordItem(m, nm)); }
    g('All Chords');
    ROOTS.forEach((root) => m.appendChild(E.item({
      html: `<span>${root}</span>`,
      sub: (rm) => QUAL.map((q) => root + q).filter(hasVoicings).forEach((nm) => chordItem(rm, nm)),
    })));
  }

  // ----- Other positions: the same notes somewhere else on the neck, the shape kept as close as can be -----
  function openNow() {
    const t = C.getTuning(), n = current.strings.length;
    let low = t.length === n ? t.slice() : n === 6 ? [40, 45, 50, 55, 59, 64] : t.slice(0, n);
    while (low.length < n) low.unshift(low[0] - 5);
    return low.slice().reverse();                                   // top row first, like the tab
  }
  function scopeCols() {
    if (rsel) { const ks = []; for (let k = rsel.a; k <= rsel.b; k++) if (current.cols[k] && !current.cols[k].bar) ks.push(k); return ks; }
    return current.cols.map((c, k) => (c.bar ? -1 : k)).filter((k) => k >= 0);
  }
  // every way to play the notes inside a 5-fret window, each note on the string nearest its own
  function otherPositions(cols, ks) {
    const open = openNow(), n = open.length;
    const notes = [];
    ks.forEach((k) => cols[k].c.forEach((v, r) => { if (/^\d+$/.test(v || '')) notes.push({ k, r, f: +v, m: open[r] + +v }); }));
    if (!notes.length) return { notes, list: [] };
    const sig = (pl) => pl.map((x) => `${x.r}:${x.f}`).join(',');
    const out = new Map();
    const nowSig = sig(notes);
    for (const oct of [0, -12, 12]) for (let w = 0; w <= 17; w++) {
      const place = [];
      const used = {};
      let ok = true;
      for (const nt of notes) {
        const choices = [];
        for (let r = 0; r < n; r++) {
          const f = nt.m + oct - open[r];
          if (f < 0 || f > 22) continue;
          if (!(f === 0 && w <= 2) && (f < w || f > w + 4)) continue;
          if ((used[nt.k] || []).includes(r)) continue;
          choices.push({ r, f, cost: Math.abs(r - nt.r) * 3 + (f === 0 ? 0.5 : 0) });
        }
        if (!choices.length) { ok = false; break; }
        choices.sort((a, b) => a.cost - b.cost);
        place.push({ k: nt.k, r: choices[0].r, f: choices[0].f, from: nt.r });
        (used[nt.k] = used[nt.k] || []).push(choices[0].r);
      }
      if (!ok) continue;
      const sg = sig(place);
      if (out.has(sg)) continue;
      const frets = place.map((x) => x.f).filter((f) => f > 0);
      const lo = frets.length ? Math.min(...frets) : 0, hi = frets.length ? Math.max(...frets) : 0;
      const moved = place.reduce((a, x) => a + Math.abs(x.r - x.from), 0);
      out.set(sg, { place, lo, hi, now: sg === nowSig, moved, oct });
    }
    const ORD = { 0: 0, 12: 1, '-12': 2 };                            // the same notes first, then an octave higher, then lower
    const list = [...out.values()].sort((a, b) => ORD[a.oct] - ORD[b.oct] || a.lo - b.lo || a.moved - b.moved);
    if (!list.some((x) => x.now)) list.unshift({ place: notes.map((x) => ({ k: x.k, r: x.r, f: x.f, from: x.r })), lo: Math.min(...notes.map((x) => x.f).filter((f) => f > 0).concat([99])) % 99, hi: Math.max(0, ...notes.map((x) => x.f)), now: true, moved: 0 });
    return { notes, list };
  }
  // the columns with the notes moved to a position (symbols go along with the note after them)
  function placeAt(base, ks, cand) {
    const cols = JSON.parse(JSON.stringify(base));
    const moveRow = {};                                            // k:oldRow → newRow
    cand.place.forEach((x) => { moveRow[`${x.k}:${x.from}`] = x.r; });
    ks.forEach((k) => { cols[k].c = cols[k].c.map((v) => (/^\d+$/.test(v || '') ? '' : v)); });
    cand.place.forEach((x) => { cols[x.k].c[x.r] = String(x.f); });
    // a symbol (h p b / …) on a string: to where the next note on that string went
    ks.forEach((k, i) => base[k].c.forEach((v, r) => {
      if (!v || /^\d+$/.test(v)) return;
      const nk = ks.slice(i + 1).find((j) => /^\d+$/.test(base[j].c[r] || ''));
      const to = nk != null ? moveRow[`${nk}:${r}`] : r;
      if (to != null && to !== r && !cols[k].c[to]) { cols[k].c[r] = ''; cols[k].c[to] = v; }
    }));
    return cols;
  }
  let posBase = null, posKs = null, posList = null, posBoard = null, selbar = null;
  let boardBox = null, boardSvg = null;
  const boardLook = { vertical: false, flip: false };
  E.store.get('scalesLook').then((r) => { const b = r && r.scalesLook; if (b) { boardLook.vertical = !!b.vertical; boardLook.flip = !!b.flip; } }).catch(() => {});
  const saveBoardLook = () => E.store.set({ scalesLook: { ...boardLook } }).catch(() => {});   // the same look as Scales
  const lowTop = () => boardLook.flip;   // the tab flips with the fretboard, as in Scales
  // the notes for the fretboard: [string (low = 0), fret] of the highlighted steps, or the whole tab
  function boardSpots(ks) {
    const n = current.strings.length, out = [], seen = new Set();
    (ks || scopeCols()).forEach((k) => { const c = current.cols[k]; if (c && c.c) c.c.forEach((v, r) => { if (/^\d+$/.test(v || '')) { const f = +v, key = `${n - 1 - r}:${f}`; if (!seen.has(key)) { seen.add(key); out.push([n - 1 - r, f]); } } }); });
    return out;
  }
  // ties and slurs: a curve from the note before on the string to this one
  function drawTies(body) {
    const list = [];
    current.cols.forEach((c, k) => { if (!c.bar && c.tie) c.tie.forEach((r) => { const j = prevNote(current.cols, k, r); if (j >= 0) list.push([j, k, r]); }); });
    if (!list.length) return;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'tb-ties');
    body.appendChild(svg);
    const br = body.getBoundingClientRect();
    svg.setAttribute('width', String(br.width)); svg.setAttribute('height', String(br.height));
    const n = current.strings.length;
    for (const [j, k, r] of list) {
      const a = body.querySelector(`.tb-col[data-k="${j}"] .tb-cell[data-r="${r}"]`), b = body.querySelector(`.tb-col[data-k="${k}"] .tb-cell[data-r="${r}"]`);
      if (!a || !b) continue;
      const ra = (a.firstChild || a).getBoundingClientRect(), rb = (b.firstChild || b).getBoundingClientRect();
      const under = !!(current.cols[k].tu && current.cols[k].tu.includes(r));   // curve down (else up)
      // from just after the first number to just before the second, a low curve (like printed tab)
      const x1 = ra.left + ra.width * 0.7 - br.left, x2 = rb.left + rb.width * 0.3 - br.left;
      const mid = (ra.top + ra.bottom) / 2 - br.top;
      const y = mid + (under ? 5 : -5), dy = Math.min(5, Math.max(3, (x2 - x1) / 8)) * (under ? 1 : -1);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${x1} ${y} Q${(x1 + x2) / 2} ${y + dy * 2} ${x2} ${y}`);
      svg.appendChild(p);
    }
  }
  // Ctrl+clicked notes (or the one you're on): their [step, string]
  function pickedNotes() {
    const isNote = (k, r) => current.cols[k] && !current.cols[k].bar && /\d/.test(current.cols[k].c[r] || '');
    const out = [...nsel].map((x) => x.split(':').map(Number)).filter(([k, r]) => isNote(k, r));
    // the highlighted steps: every note in them
    if (!out.length && rsel) for (let k = rsel.a; k <= rsel.b; k++) for (let r = 0; r < current.strings.length; r++) if (isNote(k, r)) out.push([k, r]);
    if (!out.length && current.cols[sel.col] && !current.cols[sel.col].bar && /\d/.test(current.cols[sel.col].c[sel.row] || '')) out.push([sel.col, sel.row]);
    return out.sort((a, b) => a[0] - b[0]);
  }
  // Tie (same fret: hold it, don't pick it again) or slur (a different fret: hammer on / pull off): the curve between two notes on a string
  function tieNotes(dir = 'up') {
    const ps = pickedNotes();
    let pairs = [];
    if (ps.length === 1) { const [k, r] = ps[0]; const j = prevNote(current.cols, k, r); if (j < 0) { E.toast('Highlight (or Ctrl+click) two notes on the same string, then Insert ▸ Tie / Slur.', true); return; } pairs = [[j, k, r]]; }
    else {
      const byRow = {};
      ps.forEach(([k, r]) => { (byRow[r] = byRow[r] || []).push(k); });
      Object.entries(byRow).forEach(([r, ks]) => { for (let i = 1; i < ks.length; i++) pairs.push([ks[i - 1], ks[i], +r]); });
      if (!pairs.length) { E.toast('The two notes need to be on the same string.', true); return; }
      // the curve joins a note to the next one on its string: none in between
      const between = pairs.find(([j, k, r]) => prevNote(current.cols, k, r) !== j);
      if (between) { E.toast('There’s another note on that string between them: pick two notes that are next to each other on the string.', true); return; }
    }
    const down = dir === 'down';
    const on = pairs.every(([, k, r]) => current.cols[k].tie && current.cols[k].tie.includes(r) && !!(current.cols[k].tu && current.cols[k].tu.includes(r)) === down);
    for (const [j, k, r] of pairs) {
      const c = current.cols[k];
      const t = new Set(c.tie || []);
      if (on) t.delete(r); else t.add(r);
      if (t.size) c.tie = [...t]; else delete c.tie;
      const u = new Set(c.tu || []);
      if (down && !on) u.add(r); else u.delete(r);
      if (u.size) c.tu = [...u]; else delete c.tu;
    }
    nsel = new Set();
    changed(true);
    const same = pairs.every(([j, k, r]) => current.cols[j].c[r] === current.cols[k].c[r]);
    E.toast(on ? 'Curve taken off' : same ? 'Tie: hold the first note; the second isn’t picked again' : 'Slur: pick the first note, hammer on or pull off to the next');
  }
  // ( ) around the notes: a note that's held from before, or a ghost note (played very softly)
  function parenNotes() {
    const ps = pickedNotes();
    if (!ps.length) { E.toast('Click a note first (Ctrl+click to pick more than one).', true); return; }
    const on = ps.every(([k, r]) => current.cols[k].pr && current.cols[k].pr.includes(r));
    for (const [k, r] of ps) {
      const c = current.cols[k];
      const t = new Set(c.pr || []);
      if (on) t.delete(r); else t.add(r);
      if (t.size) c.pr = [...t]; else delete c.pr;
    }
    nsel = new Set();
    changed(true);
  }
  let playCols = null;                                  // the step(s) sounding now, while it plays
  function drawBoard() {
    if (!boardSvg || !current) return;
    boardSvg.textContent = '';
    const S = window.FretScales;
    boardBox.hidden = !S || !S.spotsBoard || C.getTuning().length !== current.strings.length;
    if (boardBox.hidden) return;
    // just the note(s) playing, or the ones at your cursor; the neck stays the same size
    const spots = boardSpots(playCols || [sel.col]);
    const all = boardSpots(current.cols.map((_, k) => k));
    const hi = Math.max(0, ...all.map(([, f]) => f));
    let root = null;
    try { const PL = window.FretPracticeLib; root = PL && PL.songRoot ? PL.songRoot() : null; } catch (_) {}
    // line it up with the tab: the string names under the tab's, the nut (or capo) under the tab's start (or capo line)
    const bx = boardSvg.getBoundingClientRect().left;
    const lab = grid && grid.querySelector('.tb-labels'), cap = grid && grid.querySelector('.tb-capocol');
    const first = grid && grid.querySelector('.tb-col[data-k]');
    void first;
    let margin = 0;
    if (lab && bx) { const lr = lab.getBoundingClientRect(); margin = Math.max(0, lr.left + lr.width / 2 - bx - 11); }
    const svg = S.spotsBoard({ spots, rootPc: root, vertical: false, flip: boardLook.flip, to: Math.max(12, Math.min(22, hi + 1)) });
    svg.style.marginLeft = `${margin}px`;
    boardSvg.appendChild(svg);
    // the tab's capo line right over the fretboard's capo
    if (cap && bx) {
      const nut = [...svg.querySelectorAll('line')].find((l) => +l.getAttribute('stroke-width') === 4.5);
      if (nut) {
        cap.style.marginLeft = '0px';
        const d = nut.getBoundingClientRect().left + nut.getBoundingClientRect().width / 2 - (cap.getBoundingClientRect().left + 4.5);
        if (d > 0) cap.style.marginLeft = `${d}px`;
      }
    }
    if (playCols) boardSvg.querySelectorAll('circle[data-sf]').forEach((x) => x.classList.add('sc-on'));
  }
  // while it plays: the note(s) sounding, lit up
  function lightBoard(e) {
    playCols = e ? e.cols : null;
    drawBoard();
  }

  // the bar over the tab while steps are highlighted: Delete · Clear · Positions… · ✕
  function makeSelbar() {
    const bar = h('div', 'tb-selbar');
    bar.hidden = true;
    const info = h('span', 'tb-selinfo');
    bar.appendChild(info);
    const sb = (label, title, fn) => { const x = h('button', 'lk-tool', label); x.type = 'button'; x.title = title; x.addEventListener('mousedown', (e) => e.preventDefault()); x.addEventListener('click', () => { fn(); if (grid) grid.focus(); }); bar.appendChild(x); return x; };
    sb('Delete', 'Take these steps out (the tab closes up) (Delete)', deleteRange);
    sb('Clear', 'Empty these steps, keeping the space (Backspace)', clearRange);
    sb('✕', 'Stop highlighting (Esc)', () => { rsel = null; drawGrid(); });
    bar.info = info;
    return bar;
  }
  function syncSelbar() {
    if (!selbar) return;
    selbar.hidden = !rsel;
    if (!rsel) return;
    const nSteps = current.cols.slice(rsel.a, rsel.b + 1).filter((c) => !c.bar).length;
    selbar.info.textContent = `${nSteps} step${nSteps === 1 ? '' : 's'} highlighted · the player loops just these`;
  }
  // Positions…: the same notes elsewhere on the neck (the highlighted steps, or the whole tab)
  function posSelect() {
    const posSel = h('select', 'cl-select tb-possel');
    posSel.title = 'Other places to play the same notes: pick one, or arrow through them';
    const fillPos = () => {
      posBase = JSON.parse(JSON.stringify(current.cols)); posKs = scopeCols();
      const r = otherPositions(posBase, posKs);
      posList = r.list;
      posSel.textContent = '';
      const o0 = h('option', null, r.notes.length ? `Positions (${posList.length})…` : 'Positions…'); o0.value = ''; posSel.appendChild(o0);
      let grp = null, gk = null;
      posList.forEach((c, i) => {
        const g = c.oct ? (c.oct < 0 ? 'An Octave Lower' : 'An Octave Higher') : 'The Same Notes';
        if (g !== gk) { grp = h('optgroup'); grp.label = g; posSel.appendChild(grp); gk = g; }
        const o = h('option', null, `${c.now ? '● ' : ''}${c.lo ? `Frets ${c.lo}–${c.hi}` : 'Open position'}${c.now ? ' (now)' : c.oct ? (c.oct < 0 ? ' · an octave lower' : ' · an octave higher') : c.moved ? '' : ' (same strings)'}`);
        o.value = String(i); grp.appendChild(o);
      });
      posSel.value = '';
    };
    posSel.addEventListener('mousedown', () => { if (!posBase) fillPos(); });
    posSel.addEventListener('focus', () => { if (!posBase) fillPos(); });
    posSel.addEventListener('keydown', (e) => e.stopPropagation());
    posSel.addEventListener('change', () => {
      if (!posBase || posSel.value === '') return;
      const c = posList[+posSel.value];
      const keep = rsel, v = posSel.value;
      current.cols = placeAt(posBase, posKs, c);
      changed(true);
      rsel = keep;
    });
    posSel.addEventListener('blur', () => { posBase = null; posKs = null; });
    fillPos(); posBase = null;
    return posSel;
  }
  // Let Ring / P.M. over the highlighted bars' steps (or the step you're on); on all already: off
  function markSteps(kind) {
    const ks = [];
    if (rsel) { for (let k = rsel.a; k <= rsel.b; k++) if (current.cols[k] && !current.cols[k].bar) ks.push(k); }
    else if (current.cols[sel.col] && !current.cols[sel.col].bar) ks.push(sel.col);
    if (!ks.length) return;
    const off = ks.every((k) => current.cols[k].mk === kind);
    ks.forEach((k) => { if (off) delete current.cols[k].mk; else current.cols[k].mk = kind; });
    changed(true);
  }
  // A note over a step (optional): typed in a little box right above it
  function editNote() {
    let k = sel.col;
    if (!current.cols[k] || current.cols[k].bar) return;
    const cell = grid && grid.querySelector(`.tb-col[data-k="${k}"] .tb-markcell`);
    if (!cell) return;
    const inp = h('input', 'cl-name tb-noteinput');
    inp.value = current.cols[k].tx || '';
    inp.maxLength = 60;
    inp.placeholder = 'A note over this step';
    const r = cell.getBoundingClientRect(), br = right.getBoundingClientRect();
    inp.style.left = `${r.left - br.left + right.scrollLeft}px`;
    inp.style.top = `${r.top - br.top + right.scrollTop - 6}px`;
    right.appendChild(inp);
    inp.focus(); inp.select();
    let done = false;
    const finish = (keep) => {
      if (done) return; done = true;
      const v = inp.value.trim();
      inp.remove();
      if (keep && v !== (current.cols[k].tx || '')) { if (v) current.cols[k].tx = v.slice(0, 60); else delete current.cols[k].tx; changed(true); }
      if (grid) grid.focus();
    };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    inp.addEventListener('blur', () => finish(true));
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
    if (rsel) {
      const cols = current.cols.slice(rsel.a, rsel.b + 1).map((c) => JSON.parse(JSON.stringify(c)));
      clip = { kind: 'steps', cols, n: current.strings.length };
      E.toast(`Copied ${cols.filter((c) => !c.bar).length} steps`);
    } else {
      const c = current.cols[sel.col];
      if (!c || c.bar) return;
      clip = { kind: 'step', col: JSON.parse(JSON.stringify(c)), n: current.strings.length };
      E.toast('Copied the step');
    }
  }
  function pasteSel() {
    if (!clip) { E.toast('Copy a step or some highlighted steps first (Ctrl+C).'); return; }
    if (clip.n !== current.strings.length) { E.toast(`That was copied from a ${clip.n}-string tab; this one has ${current.strings.length}.`, true); return; }
    if (clip.kind === 'step') {
      let k = sel.col;
      if (current.cols[k] && current.cols[k].bar) { k += 1; if (k >= current.cols.length || current.cols[k].bar) current.cols.splice(k, 0, { c: current.strings.map(() => '') }); }
      current.cols[k] = JSON.parse(JSON.stringify(clip.col));
      sel.col = Math.min(k + 1, current.cols.length - 1);
      if (current.cols[sel.col].bar) sel.col = k;
    } else {
      const at = Math.min(current.cols.length, (rsel ? rsel.b : sel.col) + 1);   // after the highlight, or the step you're on
      current.cols.splice(at, 0, ...JSON.parse(JSON.stringify(clip.cols)));
      rsel = { a: at, b: at + clip.cols.length - 1 };
      sel.col = at;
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
    list.appendChild(h('div', 'tb-foldhead tb-thisvid', 'This Video'));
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
    if (!shown.length) list.appendChild(h('p', 'cl-none', q ? 'No tabs found.' : 'No tabs yet.'));
    // under them: the tabs of your other videos, and the licks (each opens as a new tab here)
    const fold = (label, key, fill) => {
      const d = h('details', 'tb-fold');
      d.open = !!foldOpen[key];
      const sm = h('summary', null, label);
      d.appendChild(sm);
      const inner = h('div', 'tb-foldin');
      d.appendChild(inner);
      let filled = false;
      const go = () => { if (d.open && !filled) { filled = true; fill(inner); } };
      d.addEventListener('toggle', () => { foldOpen[key] = d.open; go(); });
      go();
      list.appendChild(d);
    };
    const opener = (name, cols, strings) => async () => {
      await keepChanges();
      const tuned = C.stringNames(C.getTuning()).slice().reverse();
      const strs = strings || tuned;
      const cs = JSON.parse(JSON.stringify(cols)).filter((c) => !c.bar);
      edit({ id: newId(), name: String(name).slice(0, 40), strings: strs.slice(), cols: cs.length ? cs : Array.from({ length: 8 }, () => ({ c: strs.map(() => '') })), updated: Date.now() });
      dirty = true; clearSel();
      renderList(); renderEditor();
      E.toast(`${name}: a new tab for this video (Save to keep it)`);
    };
    const row2 = (txt, fn, title) => { const b = h('button', 'tb-item-name tb-foldrow', txt); b.title = title; b.addEventListener('click', fn); return b; };
    fold('Other Videos', 'other', (box) => {
      box.appendChild(h('p', 'cl-none', 'Looking…'));
      otherVideosTabs().then((vids) => {
        box.textContent = '';
        if (!vids.length) { box.appendChild(h('p', 'cl-none', 'No tabs in your other videos yet.')); return; }
        vids.forEach((v) => {
          box.appendChild(h('div', 'tb-foldhead', v.title));
          v.tabs.forEach((t) => box.appendChild(row2(t.name, opener(t.name, t.cols, t.strings), `Open “${t.name}” from “${v.title}” as a new tab here`)));
        });
      });
    });
    fold('Licks', 'licks', (box) => {
      const L = window.FretLicks;
      if (!L || !L.LICKS) { box.appendChild(h('p', 'cl-none', 'Licks aren’t ready.')); return; }
      [...new Set(L.LICKS.map((x) => x.genre))].forEach((gn) => {
        const d = h('details', 'tb-fold tb-fold2');
        d.appendChild(h('summary', null, gn));
        const inner = h('div', 'tb-foldin');
        d.appendChild(inner);
        d.addEventListener('toggle', () => {
          if (!d.open || inner.childNodes.length) return;
          L.LICKS.filter((x) => x.genre === gn).forEach((lk) => inner.appendChild(row2(lk.name, () => { const cols = lickCols(lk); if (!cols) return; opener(lk.name, cols, null)(); }, `Open “${lk.name}” as a new tab here (in the song's key, for your tuning)`)));
        });
        box.appendChild(d);
      });
    });
  }
  const foldOpen = {};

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
          // highlighted steps: just those
          const off = rsel ? rsel.a : 0;
          const line = PL.eventsOf(rsel ? current.cols.slice(rsel.a, rsel.b + 1) : current.cols, open, C.getCapo());
          if (off) line.events.forEach((e) => { e.col += off; e.cols = e.cols.map((x) => x + off); });
          // a tie: the first note rings on through the second, which isn't picked; ( ) on its own: soft (a ghost note)
          {
            const at = {};
            line.events.forEach((e) => { at[e.col] = e; });
            const capo = C.getCapo() || 0, head = {};
            current.cols.forEach((c, k) => {
              const e = at[k];
              if (!e || c.bar) return;
              (c.tie || []).forEach((r) => {
                const j = prevNote(current.cols, k, r);
                if (j < 0 || current.cols[j].c[r] !== c.c[r]) return;     // a slur: both are heard
                const from = head[`${j}:${r}`] ?? j, ej = at[from];         // a chain of ties (7 ⌒ (7) ⌒ (7)): the first one rings on
                if (!ej) return;
                head[`${k}:${r}`] = from;
                const m = /(\d{1,2})/.exec(c.c[r]); if (!m) return;
                const pitch = open[r] + capo + +m[1];
                const i = e.notes.indexOf(pitch);
                if (i >= 0) e.notes.splice(i, 1);
                ej.len = Math.max(ej.len, e.beat + e.len - ej.beat);
                ej.cols.push(k);
              });
              if (c.pr && c.pr.some((r) => !heldOf(current.cols, k, r))) e.soft = true;
            });
            line.events = line.events.filter((e) => e.notes.length || e.mute);
          }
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
          lightBoard(e);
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
      insert: (() => {
        const there = !empty && !!findInNotes(current);
        return { disabled: empty, label: there ? 'Update In Editor' : 'Insert Into Editor', title: empty ? 'Write something in the tab first' : there ? 'This tab is in your notes: bring it up to date there' : 'Put this tab in your notes, where your cursor was', onClick: insertIntoNotes };
      })(),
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
    // Insert ▾: Chord, Tab, Lick; Note, Let Ring, P.M.; the symbols
    const insB = h('button', 'lk-tool tb-insbtn');
    insB.type = 'button';
    insB.innerHTML = '<span>Insert</span><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';
    insB.title = 'Put something in at the step you’re on: a chord, another tab, a lick, a note, let ring / P.M., or a symbol';
    insB.addEventListener('mousedown', (e) => e.preventDefault());
    insB.addEventListener('click', (e) => { e.stopPropagation(); openInsertMenu(insB); });
    tools.appendChild(insB);
    // other positions, the fretboard's look (shared with Scales), then the size: all on this line, from the left
    const flipB = h('button', 'cl-btn small');
    flipB.type = 'button';
    const paintFlip = () => {
      const low = (C.stringNames(C.getTuning())[0] || 'E');
      flipB.innerHTML = `<svg viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/></svg><span>Low ${low}: ${boardLook.flip ? 'Top' : 'Bottom'}</span>`;
    };
    paintFlip();
    flipB.addEventListener('click', () => { boardLook.flip = !boardLook.flip; saveBoardLook(); drawGrid(); paintFlip(); });
    flipB.classList.add('tb-flip');
    tools.append(posSelect(), flipB);
    // Size: smaller / bigger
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
    selbar = makeSelbar();
    box.appendChild(selbar);
    box.appendChild(grid);
    // the fretboard: the tab's notes (or the highlighted ones), the one playing lit up; like Scales
    boardBox = h('div', 'tb-boardbox');
    boardSvg = h('div', 'tb-boardsvg');
    boardBox.append(boardSvg);
    box.appendChild(boardBox);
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
  // + / − at either end: more space there, or take off an empty step there
  const emptyStep = (c) => c && !c.bar && !c.c.some((v) => v) && !c.ch && !c.tx && !c.mk;
  function edgeCol(side) {
    const L = side === 'L';
    const col = h('div', `tb-col tb-edge tb-edge-${L ? 'l' : 'r'}`);
    const btn = (txt, title, fn, off) => {
      const b = h('button', 'tb-edgebtn', txt);
      b.type = 'button'; b.title = title; b.disabled = !!off;
      b.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); grid.focus(); });
      col.appendChild(b);
    };
    const edge = L ? current.cols[0] : current.cols[current.cols.length - 1];
    const steps = current.cols.filter((c) => !c.bar).length;
    btn('+', `More space at the ${L ? 'start' : 'end'} (a step)`, () => addEdge(L));
    btn('−', emptyStep(edge) ? `Take off the empty step at the ${L ? 'start' : 'end'}` : `The ${L ? 'first' : 'last'} step isn't empty`, () => trimEdge(L), !emptyStep(edge) || steps <= 1);
    return col;
  }
  function addEdge(L) {
    const blank = { c: current.strings.map(() => '') };
    if (L) {
      current.cols.unshift(blank);
      sel = { col: sel.col + 1, row: sel.row };
      if (rsel) rsel = { a: rsel.a + 1, b: rsel.b + 1 };
      nsel = new Set([...nsel].map((x) => { const [k, r] = x.split(':'); return `${+k + 1}:${r}`; }));
    } else current.cols.push(blank);
    changed(true);
  }
  function trimEdge(L) {
    const k = L ? 0 : current.cols.length - 1;
    if (!emptyStep(current.cols[k]) || current.cols.filter((c) => !c.bar).length <= 1) return;
    current.cols.splice(k, 1);
    if (L) {
      sel = { col: Math.max(0, sel.col - 1), row: sel.row };
      if (rsel) rsel = rsel.b - 1 >= 0 ? { a: Math.max(0, rsel.a - 1), b: rsel.b - 1 } : null;
      nsel = new Set([...nsel].map((x) => { const [k2, r] = x.split(':'); return `${+k2 - 1}:${r}`; }).filter((x) => +x.split(':')[0] >= 0));
    } else sel = { col: Math.min(sel.col, current.cols.length - 1), row: sel.row };
    // a bar line left at that end goes too
    if (L) { while (current.cols.length > 1 && current.cols[0].bar) current.cols.shift(); }
    changed(true);
  }
  // type a chord name over a step (just the name; the notes stay)
  function typeChordName(cell, k) {
    cell.textContent = '';
    const inp = h('input', 'tb-chin');
    inp.type = 'text'; inp.maxLength = 14; inp.spellcheck = false; inp.placeholder = 'G';
    let song = [];
    try { song = [...new Set(C.songChords().map((x) => (typeof x === 'string' ? x : x.name)))]; } catch (_) {}
    if (song.length) { const dl = h('datalist'); dl.id = `tbch${Date.now()}`; song.forEach((nm) => { const o = h('option'); o.value = nm; dl.appendChild(o); }); cell.appendChild(dl); inp.setAttribute('list', dl.id); }
    cell.appendChild(inp);
    let done = false;
    const finish = (keep) => {
      if (done) return; done = true;
      const v = inp.value.trim().slice(0, 14);
      if (keep && v && current.cols[k] && !current.cols[k].bar) { current.cols[k].ch = v; lastChord = v; sel = { col: k, row: sel.row }; changed(true); }
      else drawGrid();
      if (grid) grid.focus();
    };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } else if (e.key === 'Tab') { e.preventDefault(); finish(true); } });
    inp.addEventListener('mousedown', (e) => e.stopPropagation());
    inp.addEventListener('blur', () => finish(true));
    setTimeout(() => inp.focus(), 0);
  }
  // a bar line where you want it: after the step you're on (on a bar line: takes it off)
  function putBarLine() {
    const c = current.cols[sel.col];
    if (c && c.bar) { current.cols.splice(sel.col, 1); sel.col = Math.max(0, sel.col - 1); changed(true); return; }
    if (sel.col >= current.cols.length - 1) { E.toast('A bar line goes between steps: add a step after this one first (the + at the right).', true); return; }
    if (current.cols[sel.col + 1] && current.cols[sel.col + 1].bar) return;
    current.cols.splice(sel.col + 1, 0, { bar: true });
    changed(true);
  }
  function drawGrid() {
    // the bar lines are yours: none at the very end (or start) unless you put one in the middle
    while (current.cols.length > 1 && current.cols[current.cols.length - 1].bar) current.cols.pop();
    while (current.cols.length > 1 && current.cols[0].bar) current.cols.shift();
    analyze();
    const ib = right.querySelector('.cl-insed');
    if (ib) ib.disabled = !current.cols.some((c) => !c.bar && c.c.some((v) => v));
    grid.textContent = '';
    const n = current.strings.length;
    const capo = C.getCapo();
    grid.classList.toggle('no-ticks', !showTicks);
    grid.classList.add('solid');
    const hl = new Set();
    if (rsel) for (let k = rsel.a; k <= rsel.b; k++) hl.add(k);
    syncSelbar();
    // one bar to write in: it grows and shrinks with the notes
    const cards = h('div', 'lk-bars tb-cards');
    const card = h('div', 'lkm tb-card tb-single cur');
    const body = h('div', 'lkm-grid tb-mgrid');
    const labels = h('div', 'tb-col tb-labels');
    labels.appendChild(h('span', 'tb-cell tb-markcell'));
    labels.appendChild(h('span', 'tb-cell tb-chordcell'));
    labels.title = 'Highlight the whole tab (Ctrl+A)';
    labels.addEventListener('mousedown', (e) => { e.preventDefault(); selectAllSteps(); drawGrid(); grid.focus(); });
    const rowsShown = Array.from({ length: n }, (_, i) => (lowTop() ? n - 1 - i : i));   // top to bottom on screen
    rowsShown.forEach((r) => labels.appendChild(h('span', 'tb-cell tb-label', current.strings[r])));
    labels.appendChild(h('span', 'tb-cell tb-tickcell'));
    body.appendChild(edgeCol('L'));                 // + / − for the start, before the string names
    body.appendChild(labels);
    // the capo: a thick line after the string names, its fret above
    if (capo) {
      const cc = h('div', 'tb-col tb-capocol');
      cc.title = `Capo on fret ${capo} (the frets in the tab count from it)`;
      cc.appendChild(h('span', 'tb-cell tb-markcell'));
      const top = h('span', 'tb-cell tb-chordcell'); top.appendChild(h('span', 'tb-capon', String(capo))); cc.appendChild(top);
      for (let i = 0; i < n; i++) cc.appendChild(h('span', `tb-cell tb-capoln${i === 0 ? ' s-top' : i === n - 1 ? ' s-bot' : ''}`));
      cc.appendChild(h('span', 'tb-cell tb-tickcell'));
      body.appendChild(cc);
    }
    const a = 0, b = current.cols.length - 1;
      let lastAuto = '';
      for (let k = a; k <= b; k++) {
        const col = current.cols[k];
      const cEl = h('div', (col.bar ? 'tb-col tb-bar' : 'tb-col') + (hl.has(k) ? ' in-range' : '') + (col.bar && k === current.cols.length - 1 ? ' last' : ''));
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
        // a note over the step (in the same row as let ring / P.M.)
        if (!col.bar && col.tx) {
          const tx = h('span', 'tb-note', col.tx);
          tx.title = 'A note over this step: click to change it';
          tx.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); sel = { col: k, row: sel.row }; editNote(); });
          mc.appendChild(tx);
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
      // an empty box to type a chord name in (shows when the pointer is over the top of the tab)
      if (!col.bar && !chEl.firstChild) {
        const slot = h('span', 'tb-chslot');
        slot.title = 'Type a chord name here (it goes above this step)';
        slot.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); typeChordName(chEl, k); });
        chEl.appendChild(slot);
      }
      cEl.appendChild(chEl);
      for (let i = 0; i < n; i++) {
        const r = rowsShown[i];
        const cell = h('span', `tb-cell${i === 0 ? ' s-top' : i === n - 1 ? ' s-bot' : ''}`);
        if (!col.bar && col.c[r]) cell.appendChild(h('span', null, cellText(current.cols, k, r)));
        cell.dataset.r = String(r);
        if (k === sel.col && r === sel.row) cell.classList.add('sel');
        if (nsel.has(`${k}:${r}`)) cell.classList.add('nsel');
        if (!col.bar) {
          cell.addEventListener('mousedown', (e) => {
            e.preventDefault();
            if (e.ctrlKey || e.metaKey) {                           // Ctrl+click: pick notes one by one (for a tie, parentheses …)
              const id = `${k}:${r}`;
              if (nsel.has(id)) nsel.delete(id); else nsel.add(id);
              sel = { col: k, row: r }; drawGrid(); grid.focus(); return;
            }
            nsel = new Set();
            if (e.shiftKey) {                                       // Shift+click: highlight from the step you're on
              const from = rsel ? (sel.col === rsel.a ? rsel.b : rsel.a) : sel.col;
              rsel = { a: Math.min(from, k), b: Math.max(from, k) };
              sel = { col: k, row: r }; drawGrid(); grid.focus(); return;
            }
            const had = !!rsel;
            rsel = null; dragFrom = k;
            if (!had && sel.col === k && sel.row === r) {          // click the selected spot again: 0, 1 … 12, empty
              const v = col.c[r];
              col.c[r] = v === '' ? '0' : /^\d+$/.test(v) && +v < 12 ? String(+v + 1) : '';
              typed = 0;
              changed(true);
              grid.focus();
              return;
            }
            sel = { col: k, row: r }; typed = 0; drawGrid(); grid.focus();
          });
          // drag across steps to highlight them
          cell.addEventListener('mouseenter', (e) => {
            if (dragFrom == null || !(e.buttons & 1) || k === dragFrom) return;
            rsel = { a: Math.min(dragFrom, k), b: Math.max(dragFrom, k) };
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
        col.c.forEach((v, r) => { if (/\d/.test(v || '')) lo = Math.max(lo, lowTop() ? n - 1 - r : r); });   // the lowest on screen
        if (lo >= 0) {
          const st = h('i', 'tb-stem'); st.style.setProperty('--lo', String(lo)); st.style.setProperty('--n', String(n));
          // Beams: two eighths in a beat joined at the bottom
          if (beams) {
            const j = k - current.cols.slice(0, k).filter((x) => x.bar).length;      // the step's place in its bar
            const nx = current.cols[k + 1];
            if (j % 2 === 0 && nx && !nx.bar && nx.c.some((v) => /\d/.test(v || ''))) st.classList.add('beam');
          }
          cEl.appendChild(st);
        }
      }
      if (col.bar) cEl.addEventListener('mousedown', (e) => { e.preventDefault(); rsel = null; sel = { col: k, row: 0 }; drawGrid(); grid.focus(); });
        body.appendChild(cEl);
      }
      body.appendChild(edgeCol('R'));
      card.appendChild(body);
    cards.appendChild(card);
    grid.appendChild(cards);
    drawTies(body);
    drawBoard();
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
  document.addEventListener('mouseup', () => { dragM = null; dragFrom = null; });
  function onKey(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '=' || e.key === '+' || e.key === '-')) { e.preventDefault(); resizeTab(e.key === '-' ? -0.15 : 0.15); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAllSteps(); drawGrid(); return; }
    if (rsel && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rsel = null; drawGrid(); return; }
    if (rsel && e.key === 'Delete') { e.preventDefault(); deleteRange(); return; }
    if (rsel && e.key === 'Backspace') { e.preventDefault(); clearRange(); return; }
    if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {   // Shift+arrows: highlight steps
      e.preventDefault();
      const anchor = rsel ? (sel.col === rsel.b ? rsel.a : rsel.b) : sel.col;
      const to = Math.max(0, Math.min(current.cols.length - 1, sel.col + (e.key === 'ArrowRight' ? 1 : -1)));
      rsel = { a: Math.min(anchor, to), b: Math.max(anchor, to) };
      sel.col = to;
      drawGrid(); return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[cx]$/i.test(e.key)) { e.preventDefault(); copySel(); if (e.key.toLowerCase() === 'x') { if (rsel) deleteRange(); else { const c0 = current.cols[sel.col]; if (c0 && !c0.bar) { c0.c = c0.c.map(() => ''); delete c0.ch; changed(true); } } } return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^v$/i.test(e.key)) { e.preventDefault(); pasteSel(); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'N' || e.key === 'n')) { e.preventDefault(); editNote(); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); markSteps('ring'); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'M' || e.key === 'm')) { e.preventDefault(); markSteps('pm'); return; }
    if (rsel && !['Shift', 'Control', 'Meta', 'Alt', 'l', 'L', 'm', 'M', 'n', 'N'].includes(e.key) && !((e.ctrlKey || e.metaKey) && /^[zycv]$/i.test(e.key))) { rsel = null; drawGrid(); }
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
      const L = current.cols.length;
      let grew = false;
      // past the end (or onto the closing bar line): the tab grows by a step, in the same bar
      if (dc > 0 && (sel.col >= L || (sel.col === L - 1 && current.cols[L - 1].bar))) {
        const at = current.cols[L - 1] && current.cols[L - 1].bar ? L - 1 : L;
        current.cols.splice(at, 0, { c: current.strings.map(() => '') });
        sel.col = at; grew = true;
      }
      sel.col = Math.max(0, sel.col);
      typed = 0;
      if (grew) changed(true); else drawGrid();
    };
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); pickChord(); return; }
    if (e.key === ' ') { e.preventDefault(); move(current.cols[sel.col + 1] && current.cols[sel.col + 1].bar ? 2 : 1, 0); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1, 0); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1, 0); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(0, lowTop() ? 1 : -1); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(0, lowTop() ? -1 : 1); return; }
    if (e.key === '|') { e.preventDefault(); putBarLine(); return; }
    if (e.key === 'Tab') {                                       // next measure (a new one after the last); Shift+Tab: back
      e.preventDefault();
      const ms = measureList();
      const m = mIndex(sel.col);
      if (e.shiftKey) { sel.col = ms[Math.max(0, m - 1)][0]; typed = 0; drawGrid(); return; }
      if (m >= ms.length - 1) {                                 // the last bar: a step more at the end (no new bar)
        let end = current.cols.length;
        if (current.cols[end - 1] && current.cols[end - 1].bar) end--;
        current.cols.splice(end, 0, { c: current.strings.map(() => '') });
        sel.col = end; typed = 0;
        changed(true);
      } else { sel.col = ms[m + 1][0]; typed = 0; drawGrid(); }
      return;
    }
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
    // not on a note: + adds a step (space) where you are, − takes the step out if it's empty
    if (!/\d/.test(fretNow || '') && (e.key === '+' || e.key === '=' || e.key === '-')) {
      e.preventDefault();
      if (e.key === '-') {
        if (!emptyStep(col)) { E.toast('This step isn’t empty (a note, chord name, note over it or let ring / P.M.).', true); return; }
        if (current.cols.filter((c) => !c.bar).length <= 1) return;
        current.cols.splice(sel.col, 1);
        if (sel.col >= current.cols.length) sel.col = current.cols.length - 1;
      } else current.cols.splice(sel.col, 0, { c: current.strings.map(() => '') });
      rsel = null; nsel = new Set(); typed = 0; changed(true); return;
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
    const upd = updateInNotes(clean, true);                 // the copy in your notes follows
    if (quiet === true) { dirty = false; return; }
    edit(clean);
    renderList(); renderEditor();
    E.toast(upd ? `Saved ${clean.name}, and updated it in your notes` : `Saved ${clean.name}`);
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
  // Where this tab already is in the notes (its [Name] line and the lines under it), if it is
  function findInNotes(t) {
    const ed = document.getElementById('editor');
    if (!ed || !t) return null;
    const all = [...ed.children];
    const escRe = t.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^\\s*\\[${escRe}(?: · Capo \\d+)?\\]\\s*$`);
    const a = all.findIndex((b) => re.test(b.textContent));
    if (a < 0) return null;
    const isTabLine = (b) => /^\s*[A-Ga-g][#b]?\s*\|/.test(b.textContent.replace(/\u00a0/g, ' '));
    let z = a, gap = 0;
    for (let j = a + 1; j < all.length; j++) {
      const b = all[j];
      if (b.classList.contains('fn-section') || /^H[1-6]$/.test(b.tagName)) break;
      if (isTabLine(b)) { z = j; gap = 0; continue; }
      if (++gap > 3) break;                                   // (chord names, notes, ticks, a blank line between rows)
    }
    if (z === a) return null;
    // the ticks right under the last row, and one empty line after
    while (z + 1 < all.length && /^[\s\u00a0|]+$/.test(all[z + 1].textContent) && all[z + 1].textContent.includes('|')) z++;
    if (z + 1 < all.length && !all[z + 1].textContent.trim() && !all[z + 1].querySelector('img')) z++;
    return all.slice(a, z + 1);
  }
  // Put the new version where the old one is
  function updateInNotes(t, quiet) {
    const blocks = findInNotes(t);
    if (!blocks) return false;
    const next = blocks[blocks.length - 1].nextSibling;
    const ed = document.getElementById('editor');
    E.asOneStep(() => { blocks.forEach((b) => b.remove()); });
    const r = document.createRange();
    if (next && next.parentNode === ed) { r.setStart(next, 0); r.collapse(true); } else { r.selectNodeContents(ed); r.collapse(false); }
    E.insertLines(tabLines(t), r);
    if (!quiet) E.toast(`Updated “${t.name}” in your notes`);
    return true;
  }
  // Put the tab in the notes where the cursor was (or bring the copy already there up to date).
  function insertIntoNotes() {
    overlay.hidden = true;
    if (updateInNotes(current)) { overlay.hidden = false; return; }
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
