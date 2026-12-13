/* My YouTube Guitar Companion · Find, and Find and Replace (Edit menu, Ctrl+F, Ctrl+H)
 *
 * A bar above the notes: type to find; every match is highlighted and the current one
 * is selected (Enter / ↓ next, Shift+Enter / ↑ previous). Options:
 *   Whole Word  only whole words (red matches red, not bored); off: any text
 *   Match Case  capitals count
 * Find and Replace adds a second row: Replace (this one, then the next) and Replace All
 * (one Undo puts everything back). Matches are found line by line, across formatting.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const editor = document.getElementById('editor');
  if (!E || !editor) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = {
    find: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>',
    replace: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="5"/><path d="M12.6 12.6l3 3"/><path d="M14 20h7M18.5 17.5L21 20l-2.5 2.5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  // ----- the bar -----
  const bar = h('div', 'find-bar');
  bar.hidden = true;
  bar.setAttribute('role', 'search');
  bar.innerHTML = `
    <div class="find-row">
      <span class="find-ic">${ICON.find}</span>
      <input class="find-in" type="text" placeholder="Find" aria-label="Find" spellcheck="false">
      <span class="find-count" aria-live="polite"></span>
      <button class="find-btn find-prev" type="button" title="Previous (Shift+Enter)">${ICON.up}</button>
      <button class="find-btn find-next" type="button" title="Next (Enter)">${ICON.down}</button>
      <button class="find-opt find-word" type="button" aria-pressed="false" title="Whole Word: only whole words (off: any text, inside words too)">Whole Word</button>
      <button class="find-opt find-case" type="button" aria-pressed="false" title="Match Case: capitals count">Aa</button>
      <button class="find-btn find-x" type="button" title="Close (Esc)">${ICON.x}</button>
    </div>
    <div class="find-row find-rep">
      <span class="find-ic">${ICON.replace}</span>
      <input class="find-with" type="text" placeholder="Replace with" aria-label="Replace with" spellcheck="false">
      <button class="find-act find-one" type="button" title="Replace this match, then go to the next">Replace</button>
      <button class="find-act find-all" type="button" title="Replace every match (one Undo puts them back)">Replace All</button>
    </div>`;
  const row = editor.closest('.editor-row') || editor.parentElement;   // above the notes (and the Chords toolbox)
  row.parentElement.insertBefore(bar, row);
  const $b = (s) => bar.querySelector(s);
  const input = $b('.find-in'), withIn = $b('.find-with');
  let opts = { word: false, cs: false };
  let matches = [], cur = -1;

  E.store.get('findPrefs').then((r) => { const p = r && r.findPrefs; if (p) { opts.word = !!p.word; opts.cs = !!p.cs; renderOpts(); } }).catch(() => {});
  function renderOpts() {
    $b('.find-word').setAttribute('aria-pressed', String(opts.word));
    $b('.find-case').setAttribute('aria-pressed', String(opts.cs));
  }

  // ----- finding: each line's text, mapped back to its text nodes -----
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function regex() {
    const q = input.value;
    if (!q) return null;
    const body = escRe(q).replace(/ /g, '[ \\u00a0]');
    return new RegExp(opts.word ? `(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])` : body, opts.cs ? 'gu' : 'giu');
  }
  function lines() {
    // the blocks that hold text (a line each); nested blocks are walked too
    return [...editor.querySelectorAll('p, div, h1, h2, h3, h4, li, pre')].filter((b) => !b.querySelector('p, div, h1, h2, h3, h4, li, pre'));
  }
  function find() {
    const re = regex();
    matches = [];
    if (!re) return;
    for (const b of lines()) {
      const nodes = [];
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      let n, text = '';
      while ((n = w.nextNode())) { nodes.push({ n, from: text.length }); text += n.data; }
      if (!text) continue;
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        const at = (pos, end) => {
          for (const x of nodes) {
            const len = x.n.data.length;
            if (end ? (pos > x.from && pos <= x.from + len) : (pos >= x.from && pos < x.from + len)) return [x.n, pos - x.from];
          }
          const last = nodes[nodes.length - 1];
          return [last.n, last.n.data.length];
        };
        const r = document.createRange();
        const [sn, so] = at(m.index, false), [en, eo] = at(m.index + m[0].length, true);
        r.setStart(sn, so); r.setEnd(en, eo);
        matches.push(r);
      }
    }
  }
  const HL = typeof Highlight !== 'undefined' && window.CSS && CSS.highlights;
  function paint() {
    if (!HL) return;
    CSS.highlights.set('mygc-find', new Highlight(...matches));
    if (cur >= 0 && matches[cur]) CSS.highlights.set('mygc-find-cur', new Highlight(matches[cur])); else CSS.highlights.delete('mygc-find-cur');
  }
  function unpaint() { if (HL) { CSS.highlights.delete('mygc-find'); CSS.highlights.delete('mygc-find-cur'); } }
  function count() {
    const c = $b('.find-count');
    c.textContent = !input.value ? '' : matches.length ? `${cur + 1} of ${matches.length}` : 'No matches';
    c.classList.toggle('none', !!input.value && !matches.length);
    bar.querySelectorAll('.find-prev, .find-next, .find-one, .find-all').forEach((b) => { b.disabled = !matches.length; });
  }
  // the match at or after the caret (or the first)
  function nearest() {
    const s = getSelection();
    if (!s.rangeCount || !editor.contains(s.anchorNode)) return 0;
    const r = s.getRangeAt(0);
    const k = matches.findIndex((m) => m.compareBoundaryPoints(Range.START_TO_START, r) >= 0);
    return k < 0 ? 0 : k;
  }
  function show(select = false) {
    paint(); count();
    const m = matches[cur];
    if (!m) return;
    const el = m.startContainer.parentElement;
    if (el) el.scrollIntoView({ block: 'nearest' });
    const rect = m.getBoundingClientRect(), box = editor.getBoundingClientRect();
    if (rect.top < box.top || rect.bottom > box.bottom) editor.scrollTop += rect.top - box.top - box.height / 3;
    if (select) { const s = getSelection(); s.removeAllRanges(); s.addRange(m.cloneRange()); }
  }
  function refresh(keep = true) {
    const was = cur;
    find();
    cur = matches.length ? (keep && was >= 0 ? Math.min(was, matches.length - 1) : nearest()) : -1;
    show(false);
  }
  function step(d) {
    if (!matches.length) refresh(false);
    if (!matches.length) return;
    cur = (cur + d + matches.length) % matches.length;
    show(true);
    input.focus();
  }

  // ----- replacing -----
  function putText(r, text) {
    // the replacement takes the formatting of where the match starts
    r.deleteContents();
    if (text) r.insertNode(document.createTextNode(text));
  }
  function replaceOne() {
    if (!matches.length) return;
    if (cur < 0) cur = 0;
    const r = matches[cur], with_ = withIn.value;
    E.asOneStep(() => putText(r, with_));
    editor.normalize();
    find();
    if (!matches.length) { cur = -1; show(); return; }
    // carry on from where that one was
    cur = Math.min(cur, matches.length - 1);
    show(true);
    withIn.focus();
  }
  function replaceAll() {
    if (!matches.length) return;
    const n = matches.length, with_ = withIn.value;
    E.asOneStep(() => { for (let k = matches.length - 1; k >= 0; k--) putText(matches[k], with_); });
    editor.normalize();
    if (window.FretChords && window.FretChords.classify) window.FretChords.classify();
    find(); cur = matches.length ? 0 : -1; show();
    E.toast(`Replaced ${n} match${n === 1 ? '' : 'es'} (Undo puts them back)`);
  }

  // ----- open / close -----
  function open(replace = false) {
    E.closeMenus();
    const s = getSelection();
    const picked = s.rangeCount && editor.contains(s.anchorNode) ? s.toString() : '';
    const wasOpen = !bar.hidden;
    bar.hidden = false;
    bar.classList.toggle('with-replace', !!replace);
    if (picked && !picked.includes('\n') && picked.length < 80 && picked !== input.value) { input.value = picked; refresh(false); }
    else refresh(wasOpen);
    (replace && input.value ? withIn : input).focus();
    (replace && input.value ? withIn : input).select();
  }
  function close() {
    bar.hidden = true;
    unpaint();
    matches = []; cur = -1;
    editor.focus({ preventScroll: true });
  }

  // ----- wiring -----
  let t = 0;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => refresh(false), 120); });
  const keys = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Enter' && e.target === withIn) { e.preventDefault(); if (e.ctrlKey || e.metaKey) replaceAll(); else replaceOne(); }
    else if (e.key === 'ArrowDown' && e.target === input) { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp' && e.target === input) { e.preventDefault(); step(-1); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') { e.preventDefault(); open(true); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); input.focus(); input.select(); }
  };
  input.addEventListener('keydown', keys);
  withIn.addEventListener('keydown', keys);
  $b('.find-next').addEventListener('click', () => step(1));
  $b('.find-prev').addEventListener('click', () => step(-1));
  $b('.find-x').addEventListener('click', close);
  $b('.find-one').addEventListener('click', replaceOne);
  $b('.find-all').addEventListener('click', replaceAll);
  const toggle = (k) => { opts[k] = !opts[k]; renderOpts(); E.store.set({ findPrefs: opts }).catch(() => {}); refresh(false); input.focus(); };
  $b('.find-word').addEventListener('click', () => toggle('word'));
  $b('.find-case').addEventListener('click', () => toggle('cs'));
  bar.querySelectorAll('button').forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
  // the notes changed while the bar is open: find again
  let et = 0;
  editor.addEventListener('input', () => { if (bar.hidden) return; clearTimeout(et); et = setTimeout(() => refresh(true), 200); });
  E.onVideo(() => { if (!bar.hidden) setTimeout(() => refresh(false), 100); });
  // Ctrl+F / Ctrl+H anywhere in the companion (not Chrome's own find)
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'f' && !e.shiftKey) { e.preventDefault(); open(false); }
    else if (k === 'h' && !e.shiftKey) { e.preventDefault(); open(true); }
  }, true);
  renderOpts();

  // Edit menu: Find…, Find and Replace… (at the top, after Select All)
  const key = (k) => (E.key ? E.key(k) : `Ctrl+${k}`);
  const prev = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prev) prev(menu);
    const a = E.item({ html: `${ICON.find}<span>Find…</span>`, hint: key('F'), onPick: () => open(false) });
    const b = E.item({ html: `${ICON.replace}<span>Find and Replace…</span>`, hint: key('H'), onPick: () => open(true) });
    const sa = [...menu.children].find((x) => /Select All/.test(x.textContent));
    if (sa) sa.after(a, b); else menu.prepend(a, b);
  };

  window.FretFind = { open, close, step, replaceOne, replaceAll, count: () => matches.length };
})();
