/* My YouTube Guitar Companion · Tabs Editor
 *
 * Write tab, save it as named sections for this song (Intro, Solo, Riff …),
 * and put a section in your notes where the cursor is.
 *
 * Left: your sections (New · search). Right: the grid. Click a spot and type:
 *   digits = fret (two in a row for 10–24) · h p b r / \ ~ x = techniques
 *   arrows / Space move · Backspace clears · | adds a bar line
 * Stored per song: tabs:<videoId> = [{ id, name, strings[], cols[], updated }]
 *   strings: names, thinnest string first · cols: { bar: true } or { c: [cell per string] }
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
      return { c: cells };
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
    while (tabs.some((t) => t.name === `Tab ${n}`)) n++;
    return { id: newId(), name: `Tab ${n}`, strings: names, cols, updated: Date.now() };
  }

  // Tab as text in rows that fit the page: bars are kept together, a row is at
  // most `width` characters, rows are separated by a blank line.
  function toRows(t, width = 44) {
    const bars = [];
    let curBar = [];
    t.cols.forEach((c) => { if (c.bar) { bars.push(curBar); curBar = []; } else curBar.push(c); });
    if (curBar.length) bars.push(curBar);
    const barText = (cols) => toText({ strings: t.strings, cols }).map((l) => l.slice(l.indexOf('|') + 1));   // "-0--3-|"
    const pad = Math.max(...t.strings.map((x) => x.length));
    const rows = [];
    let line = null;
    for (const b of bars.filter((x) => x.length)) {
      const bt = barText(b);
      if (line && line[0].length + bt[0].length > width) { rows.push(line); line = null; }
      line = line ? line.map((l, r) => l + bt[r]) : t.strings.map((x, r) => x.padEnd(pad) + '|' + bt[r]);
    }
    if (line) rows.push(line);
    const out = [];
    rows.forEach((r, i) => { if (i) out.push(''); out.push(...r); });
    return out.length ? out : toText(t);
  }

  // Tab as text, like a tab site:  e|-0---3-|
  function toText(t) {
    const w = Math.max(...t.strings.map((s) => s.length));
    return t.strings.map((s, r) => {
      let line = s.padEnd(w) + '|-';
      t.cols.forEach((col, k) => {
        if (col.bar) { line += k === t.cols.length - 1 ? '|' : '|-'; return; }
        const cw = Math.max(1, ...col.c.map((x) => x.length));
        line += (col.c[r] || '-').padEnd(cw, '-') + '-';
      });
      if (!t.cols.length || !t.cols[t.cols.length - 1].bar) line += '|';
      return line;
    });
  }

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
    mDel: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M16.5 10.5l5 5M21.5 10.5l-5 5"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg>',
    measure: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M19 9v8M15 13h8"/></svg>',
  };
  const overlay = h('div', 'cl-overlay tb-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Tabs Editor">
      <div class="cl-head">
        <span class="cl-title"><svg viewBox="0 0 24 24" class="edicon"><path d="M2 4.5h15M2 10h15M2 15.5h9" class="ln"/><text x="6.5" y="7.2" text-anchor="middle" class="dg">3</text><text x="12.5" y="12.7" text-anchor="middle" class="dg">5</text><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>Tabs Editor</span>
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
  // Unsaved changes are kept (saved) when you close or move to another tab; Cancel undoes them.
  async function keepChanges() { if (current && dirty) await saveTab(true); }
  async function close() {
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
  let undoBtn = null, redoBtn = null, delMBtn = null, clearBtn = null;
  function histButtons() {
    if (undoBtn) undoBtn.disabled = hist.i <= 0;
    if (redoBtn) redoBtn.disabled = hist.i >= hist.stack.length - 1;
    if (delMBtn) delMBtn.disabled = false;
    if (clearBtn) clearBtn.disabled = !msel.size;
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
  // Empty the highlighted measures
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
  function renderEditor(focusName) {
    right.textContent = '';
    if (!current) { right.appendChild(h('p', 'cl-none', 'Pick a tab on the left, or click New Tab.')); return; }
    const top = h('div', 'tb-top');
    const name = h('input', 'cl-name tb-name');
    name.value = current.name; name.maxLength = 40; name.title = 'Tab Name'; name.setAttribute('aria-label', 'Tab Name');
    name.addEventListener('input', () => { current.name = name.value; changed(); renderList(); });
    const acts = h('div', 'tb-acts');
    const act = (cls, title, icon, fn) => { const b = h('button', `cl-act ${cls}`); b.title = title; b.setAttribute('aria-label', title); b.innerHTML = icon; b.addEventListener('click', fn); acts.appendChild(b); return b; };
    saveBtn = act('save', 'Save', ICON.save, () => saveTab());
    const delBtn = act('del', 'Delete', ICON.del, () => removeTab(current.id));
    delBtn.disabled = !tabs.some((x) => x.id === current.id);      // only a saved tab
    act('new', 'New Tab', ICON.newTab, async () => {
      await keepChanges();
      current = blankTab(); dirty = false; sel = { col: 0, row: 0 }; clearSel();
      renderList(); renderEditor(true);
    });
    const nb = h('button', 'cl-btn small primary tb-newbtn', '+ New Tab');
    nb.type = 'button'; nb.title = 'Start a new tab (this one keeps its changes)';
    nb.addEventListener('click', async () => {
      await keepChanges();
      current = blankTab(); dirty = false; sel = { col: 0, row: 0 }; clearSel();
      renderList(); renderEditor(true);
    });
    // + New Tab, and under it Insert Into Editor (this tab, at your cursor in the notes)
    const ib = h('button', 'cl-btn small cl-insed');
    ib.type = 'button';
    ib.innerHTML = `${'<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/></svg>'}<span>Insert Into Editor</span>`;
    ib.disabled = !current.cols.some((c) => !c.bar && c.c.some((v) => v));
    ib.title = ib.disabled ? 'Write something in the tab first' : 'Put this tab in your notes, where your cursor was';
    ib.addEventListener('click', insertIntoNotes);
    const grp = h('div', 'cl-newgroup'); grp.append(nb, ib);
    top.append(name, acts, grp);
    right.appendChild(top);

    // tools for the grid
    const tools = h('div', 'tb-tools');
    const tool = (label, title, fn) => { const b = h('button', label.length === 1 ? 'cl-btn small sq' : 'cl-btn small', label); b.title = title; b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', () => { fn(); grid.focus(); }); tools.appendChild(b); return b; };
    const icon = (cls, title, svg, fn) => {
      const b = h('button', `cl-act ${cls}`);
      b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = svg;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { fn(); grid.focus(); });
      tools.appendChild(b);
      return b;
    };
    undoBtn = icon('tb-undo', 'Undo', ICON.undo, () => histGo(-1));
    redoBtn = icon('tb-redo', 'Redo', ICON.redo, () => histGo(1));
    tools.appendChild(h('span', 'tb-gap'));
    tool('+', 'Insert A Step', () => { current.cols.splice(sel.col, 0, { c: current.strings.map(() => '') }); changed(true); });
    tool('−', 'Delete A Step', () => { if (current.cols.length > 1) { current.cols.splice(sel.col, 1); sel.col = Math.min(sel.col, current.cols.length - 1); changed(true); } });
    tools.appendChild(h('span', 'tb-gap'));
    icon('tb-mbefore', 'Insert Measure Before', ICON.mBefore, () => insertMeasure(false));
    icon('tb-mafter', 'Insert Measure After', ICON.mAfter, () => insertMeasure(true));
    delMBtn = icon('tb-mdel', 'Delete Measure (the one the cursor is in, or the highlighted ones)', ICON.mDel, deleteMeasures);
    tools.appendChild(h('span', 'tb-gap'));
    clearBtn = tool('Clear', 'Clear Highlighted Measures (Backspace)', clearMeasures);
    // symbols: pick one to put it in the selected spot (or just type its key)
    const sym = h('select', 'cl-select tb-sym');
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
    right.appendChild(tools);

    grid = h('div', 'tb-grid');
    grid.tabIndex = 0;
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', 'Tab: click a spot and type a fret');
    grid.addEventListener('keydown', onKey);
    right.appendChild(grid);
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
    const hl = new Set();
    measureList().forEach(([a, b], i) => { if (msel.has(i)) for (let k = a; k <= b; k++) hl.add(k); });
    // bars: runs of steps, each ending with its bar line
    const segs = [];
    let seg = [];
    current.cols.forEach((col, k) => { seg.push(k); if (col.bar) { segs.push(seg); seg = []; } });
    if (seg.length) segs.push(seg);
    const avail = Math.max(200, grid.clientWidth - 16);
    const rows = [];
    let row = null, w = 0;
    for (const sg of segs) {
      const sw = sg.reduce((t, k) => t + (current.cols[k].bar ? BAR_W : CELL_W), 0);
      if (row && w + sw > avail) { rows.push(row); row = null; }
      if (!row) { row = []; w = LABEL_W; }
      row.push(...sg); w += sw;
    }
    if (row) rows.push(row);
    rows.forEach((cols) => {
      const line = h('div', 'tb-system');
      const labels = h('div', 'tb-col tb-labels');
      labels.title = 'Select The Whole Tab';
      labels.addEventListener('mousedown', (e) => { e.preventDefault(); selectRange(0, measureList().length - 1); drawGrid(); grid.focus(); });
      current.strings.forEach((s) => labels.appendChild(h('span', 'tb-cell tb-label', s)));
      line.appendChild(labels);
      cols.forEach((k) => {
        const col = current.cols[k];
        const cEl = h('div', (col.bar ? 'tb-col tb-bar' : 'tb-col') + (hl.has(k) ? ' in-measure' : ''));
        for (let r = 0; r < n; r++) {
          const cell = h('span', 'tb-cell');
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
        if (col.bar) cEl.addEventListener('mousedown', (e) => { e.preventDefault(); const m = mIndex(k); if (e.shiftKey && anchorM != null) selectRange(anchorM, m); else { msel = new Set([m]); anchorM = m; } sel = { col: k, row: 0 }; drawGrid(); grid.focus(); });
        line.appendChild(cEl);
      });
      grid.appendChild(line);
    });
    const s = grid.querySelector('.sel');
    if (s) s.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updatePreview();
  }
  // re-wrap when the window is resized
  new ResizeObserver(() => { if (!overlay.hidden && current && grid && grid.isConnected) drawGrid(); }).observe(right);

  let typed = 0;          // when the last digit was typed (for two-digit frets)
  document.addEventListener('mouseup', () => { dragM = null; });
  function onKey(e) {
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
  window.FretTabs = { open, toText, toRows, cleanTab, notesFit, insertSaved, list: () => tabs.map((x) => ({ id: x.id, name: x.name })), all: () => JSON.parse(JSON.stringify(tabs)) };
})();
