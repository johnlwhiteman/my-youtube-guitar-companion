/* My YouTube Guitar Companion side panel editor */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const editor = $('editor');

  // ---------------------------------------------------------------------------
  // Option data
  // ---------------------------------------------------------------------------
  const FONTS = [
    { group: 'Monospaced' },
    { name: 'Roboto Mono', stack: "'Roboto Mono', monospace" },
    { name: 'Consolas',    stack: "Consolas, 'Cascadia Mono', 'Liberation Mono', monospace" },
    { name: 'Courier',     stack: "'Courier New', Courier, monospace" },
    { name: 'System Mono', stack: "ui-monospace, 'SF Mono', Menlo, Monaco, 'Cascadia Mono', 'Segoe UI Mono', monospace" },
    { group: 'Proportional' },
    { name: 'Handwriting', stack: "'Patrick Hand', 'Comic Sans MS', cursive" },
    { name: 'Sans',        stack: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" },
    { name: 'Serif',       stack: "Georgia, 'Times New Roman', serif" },
  ];
  const DEFAULT_FONT = 'Roboto Mono';
  const DEFAULT_SIZE = 14;

  const SIZES = [10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 40];

  const BLOCKS = [
    { tag: 'p',          label: 'Paragraph', style: 'font-size:13px' },
    { tag: 'h1',         label: 'Heading 1', style: 'font-size:19px;font-weight:700' },
    { tag: 'h2',         label: 'Heading 2', style: 'font-size:16px;font-weight:700' },
    { tag: 'h3',         label: 'Heading 3', style: 'font-size:14px;font-weight:700' },
    { tag: 'blockquote', label: 'Quote',     style: 'font-style:italic;color:var(--muted)' },
  ];

  // Each color gets a unique "sentinel" RGB. We apply the sentinel with
  // execCommand, then swap it for a CSS variable so colors follow the theme.
  const FONT_COLORS = [
    { key: 'black',  label: 'Black'  },
    { key: 'red',    label: 'Red'    },
    { key: 'blue',   label: 'Blue'   },
    { key: 'green',  label: 'Green'  },
    { key: 'orange', label: 'Orange' },
    { key: 'purple', label: 'Purple' },
    { key: 'grey',   label: 'Grey'   },
  ];
  const HIGHLIGHTS = [
    { key: 'yellow', label: 'Yellow' },
    { key: 'green',  label: 'Green'  },
    { key: 'blue',   label: 'Blue'   },
    { key: 'pink',   label: 'Pink'   },
    { key: 'orange', label: 'Orange' },
    { key: 'none',   label: 'No Highlight' },
  ];
  FONT_COLORS.forEach((c, i) => { c.sentinel = `rgb(1, 3, ${i + 10})`; });
  HIGHLIGHTS.forEach((c, i) => { c.sentinel = `rgb(1, 5, ${i + 10})`; });

  const TEXT_STYLES = [
    { key: 'strike', label: 'Strikethrough', html: '<s>Strikethrough</s>', hint: 'Ctrl+Shift+X' },
    { key: 'code',   label: 'Code',          html: '<code style="font-family:Roboto Mono,monospace;background:var(--code-bg);padding:0 4px;border-radius:3px">Code</code>', hint: 'Ctrl+E' },
    { key: 'sup',    label: 'Superscript',   html: 'Super<sup>script</sup>', hint: 'Ctrl+.' },
    { key: 'sub',    label: 'Subscript',     html: 'Sub<sub>script</sub>',   hint: 'Ctrl+,' },
  ];

  const CHECK_SVG = '<svg class="check" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';

  // ---------------------------------------------------------------------------
  // Selection helpers
  // ---------------------------------------------------------------------------
  let savedRange = null;

  function selectionInEditor() {
    const sel = getSelection();
    return sel.rangeCount > 0 && editor.contains(sel.getRangeAt(0).commonAncestorContainer);
  }

  document.addEventListener('selectionchange', () => {
    if (selectionInEditor()) {
      savedRange = getSelection().getRangeAt(0).cloneRange();
      scheduleToolbarUpdate();
    }
  });

  /** Put focus + selection back into the editor (after a menu or input took focus). */
  function restoreSelection() {
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
    if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
    } else if (!selectionInEditor()) {
      const r = document.createRange();
      r.selectNodeContents(editor);
      r.collapse(false);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    }
  }

  // Serialise a position as a path of child indexes from the editor root,
  // so undo/redo can put the caret back after replacing innerHTML.
  function nodePath(node) {
    const path = [];
    while (node && node !== editor) {
      const parent = node.parentNode;
      if (!parent) return null;
      path.unshift(Array.prototype.indexOf.call(parent.childNodes, node));
      node = parent;
    }
    return node === editor ? path : null;
  }
  function nodeFromPath(path) {
    let node = editor;
    for (const i of path) {
      if (!node.childNodes[i]) return null;
      node = node.childNodes[i];
    }
    return node;
  }
  function captureSelection() {
    if (!selectionInEditor()) return null;
    const r = getSelection().getRangeAt(0);
    const s = nodePath(r.startContainer), e = nodePath(r.endContainer);
    return s && e ? { s, so: r.startOffset, e, eo: r.endOffset } : null;
  }
  function applySelection(snap) {
    const r = document.createRange();
    try {
      const s = snap && nodeFromPath(snap.s);
      const e = snap && nodeFromPath(snap.e);
      if (!s || !e) throw 0;
      r.setStart(s, Math.min(snap.so, maxOffset(s)));
      r.setEnd(e, Math.min(snap.eo, maxOffset(e)));
    } catch (_) {
      r.selectNodeContents(editor);
      r.collapse(false);
    }
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }
  const maxOffset = (n) => (n.nodeType === Node.TEXT_NODE ? n.length : n.childNodes.length);

  // ---------------------------------------------------------------------------
  // Undo / redo history (our own, so custom commands undo cleanly too)
  // ---------------------------------------------------------------------------
  const history = { stack: [], index: -1, timer: null, limit: 300 };

  function commit() {
    clearTimeout(history.timer);
    history.timer = null;
    const html = editor.innerHTML;
    const cur = history.stack[history.index];
    if (cur && cur.html === html) { cur.sel = captureSelection(); return; }
    history.stack.splice(history.index + 1);
    history.stack.push({ html, sel: captureSelection() });
    if (history.stack.length > history.limit) history.stack.shift();
    history.index = history.stack.length - 1;
    updateUndoButtons();
    scheduleSave();
  }
  const commitSoon = () => { clearTimeout(history.timer); history.timer = setTimeout(commit, 450); };

  function restore(i) {
    const snap = history.stack[i];
    history.index = i;
    editor.innerHTML = snap.html;
    editor.focus({ preventScroll: true });
    applySelection(snap.sel);
    updateEmpty();
    updateUndoButtons();
    scheduleToolbarUpdate();
    scheduleSave();
  }
  function undo() {
    if (history.timer) commit();
    if (history.index > 0) restore(history.index - 1);
  }
  function redo() {
    if (history.timer) commit();
    if (history.index < history.stack.length - 1) restore(history.index + 1);
  }
  function updateUndoButtons() {
    $('undoBtn').disabled = history.index <= 0;
    $('redoBtn').disabled = history.index >= history.stack.length - 1;
  }

  // ---------------------------------------------------------------------------
  // Commands
  // ---------------------------------------------------------------------------
  let pendingSizePx = null;

  function exec(cmd, value = null, css = true) {
    document.execCommand('styleWithCSS', false, css);
    document.execCommand(cmd, false, value);
  }

  /** Run a formatting action as one undo step. */
  function run(fn) {
    restoreSelection();
    if (history.timer) commit();
    fn();
    normalize();
    commit();
    updateEmpty();
    scheduleToolbarUpdate();
  }

  function setFont(font) {
    run(() => exec('fontName', font.stack));
    $('fontLabel').textContent = font.name;
  }

  function setSize(px) {
    px = Math.round(Math.max(6, Math.min(200, Number(px))) * 10) / 10;
    if (!isFinite(px)) return;
    pendingSizePx = px;
    $('sizeInput').value = px;
    run(() => exec('fontSize', '7', false)); // marker size, replaced in normalize()
  }

  function setBlock(tag) {
    run(() => {
      const current = (document.queryCommandValue('formatBlock') || '').toLowerCase();
      // Toggling Quote again returns to a paragraph.
      exec('formatBlock', tag === 'blockquote' && current === 'blockquote' ? 'p' : tag);
    });
  }

  function setColor(c) {
    run(() => exec('foreColor', c.sentinel));
    $('colorBar').style.background = `var(--fc-${c.key})`;
  }

  // Highlighter
  //  - Text already selected → pick a colour → it's highlighted once, then off.
  //  - Nothing selected → pick a colour → "pen" stays on: every selection you
  //    make is highlighted, until you click the highlighter again (or Esc).
  let pen = null;

  function showHlColor(c) {
    $('hlBar').style.background = c.key === 'none' ? 'transparent' : `var(--hl-${c.key})`;
    $('hlBar').style.boxShadow = c.key === 'none' ? 'inset 0 0 0 1px var(--muted)' : '';
  }

  function setPen(c) {
    pen = c;
    $('hlBtn').classList.toggle('pen-on', !!c);
    editor.classList.toggle('pen-on', !!c);
    $('hlBtn').title = c ? 'Highlighter On' : 'Highlighter';
  }

  function highlightSelection(c) {
    run(() => exec('hiliteColor', c.sentinel));
    const sel = getSelection();
    if (sel.rangeCount) sel.collapseToEnd();
  }

  function setHighlight(c) {
    showHlColor(c);
    const hasSelection = savedRange && !savedRange.collapsed && editor.contains(savedRange.commonAncestorContainer);
    if (hasSelection) highlightSelection(c);
    else { setPen(c); restoreSelection(); }
  }

  function penApply() {
    if (!pen || !selectionInEditor()) return;
    if (getSelection().getRangeAt(0).collapsed) return;
    highlightSelection(pen);
  }
  editor.addEventListener('mouseup', () => setTimeout(penApply, 0));
  editor.addEventListener('keyup', (e) => { if (e.key === 'Shift') penApply(); });

  function textStyle(key) {
    if (key === 'strike') run(() => exec('strikeThrough'));
    else if (key === 'sup') run(() => exec('superscript'));
    else if (key === 'sub') run(() => exec('subscript'));
    else if (key === 'code') run(toggleCode);
  }

  function closestIn(node, selector) {
    let el = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
    el = el && el.closest(selector);
    return el && editor.contains(el) && el !== editor ? el : null;
  }

  function unwrap(el) {
    const parent = el.parentNode;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  }

  function toggleCode() {
    const sel = getSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const existing = closestIn(range.commonAncestorContainer, 'code');
    if (existing) {
      const first = existing.firstChild, last = existing.lastChild;
      unwrap(existing);
      if (first && last) {
        const r = document.createRange();
        r.setStartBefore(first); r.setEndAfter(last);
        sel.removeAllRanges(); sel.addRange(r);
      }
      return;
    }
    const code = document.createElement('code');
    if (range.collapsed) {
      code.textContent = '​';
      range.insertNode(code);
      const r = document.createRange();
      r.setStart(code.firstChild, 1); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      return;
    }
    const frag = range.extractContents();
    frag.querySelectorAll('code').forEach(unwrap);
    code.appendChild(frag);
    range.insertNode(code);
    const r = document.createRange();
    r.selectNodeContents(code);
    sel.removeAllRanges(); sel.addRange(r);
  }

  /**
   * Turn execCommand's marker output into real styles:
   *  - <font size=7> / xxx-large  -> font-size: Npx
   *  - sentinel colors            -> var(--fc-*) / var(--hl-*)
   * Elements are edited in place, so the caret's node path stays valid.
   */
  function normalize() {
    const snap = captureSelection();
    let changed = false;

    editor.querySelectorAll('font').forEach((font) => {
      const span = document.createElement('span');
      const size = font.getAttribute('size');
      if (size === '7') span.style.fontSize = `${pendingSizePx || DEFAULT_SIZE}px`;
      else if (size) span.style.fontSize = font.style.fontSize || '';
      if (font.getAttribute('face')) span.style.fontFamily = font.getAttribute('face');
      if (font.getAttribute('color')) span.style.color = font.getAttribute('color');
      if (font.getAttribute('style')) span.style.cssText += ';' + font.getAttribute('style');
      while (font.firstChild) span.appendChild(font.firstChild);
      font.replaceWith(span);
      changed = true;
    });

    editor.querySelectorAll('[style]').forEach((el) => {
      const st = el.style;
      if (st.fontSize === 'xxx-large') { st.fontSize = `${pendingSizePx || DEFAULT_SIZE}px`; changed = true; }
      const fc = FONT_COLORS.find((c) => c.sentinel === st.color);
      if (fc) { st.color = `var(--fc-${fc.key})`; changed = true; }
      const hl = HIGHLIGHTS.find((c) => c.sentinel === st.backgroundColor);
      if (hl) {
        if (hl.key === 'none') st.removeProperty('background-color');
        else st.backgroundColor = `var(--hl-${hl.key})`;
        changed = true;
      }
      if (!el.getAttribute('style').trim()) el.removeAttribute('style');
    });

    if (changed && snap) applySelection(snap);
  }

  // ---------------------------------------------------------------------------
  // Editor events
  // ---------------------------------------------------------------------------
  function updateEmpty() {
    const empty = editor.textContent.length === 0 && !editor.querySelector('img,hr');
    editor.classList.toggle('is-empty', empty);
  }

  // Set while one of our own inserts (lyrics, tabs, scales, pictures) types
  // into the notes: the whole insert becomes one undo step.
  let batching = false;
  /** Run fn (which may type many lines) as a single undo step. */
  function asOneStep(fn) {
    if (history.timer) commit();
    batching = true;
    try { return fn(); } finally {
      batching = false;
      normalize();
      updateEmpty();
      commit();
      scheduleToolbarUpdate();
    }
  }

  editor.addEventListener('input', (e) => {
    if (batching) return;           // committed once when the insert is done
    normalize();
    updateEmpty();
    // Typing is grouped into one undo step; everything else is its own step.
    if (/^(insertText|deleteContent|insertCompositionText)/.test(e.inputType || '')) commitSoon();
    else commit();
  });

  editor.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'historyUndo') { e.preventDefault(); undo(); }
    else if (e.inputType === 'historyRedo') { e.preventDefault(); redo(); }
  });

  editor.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) {
      if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '    '); }
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    else if (k === 'e') { e.preventDefault(); textStyle('code'); }
    else if (k === 'x' && e.shiftKey) { e.preventDefault(); textStyle('strike'); }
    else if (e.key === '.') { e.preventDefault(); textStyle('sup'); }
    else if (e.key === ',') { e.preventDefault(); textStyle('sub'); }
  });

  // Paste as plain text so YouTube/web styles don't leak in.
  editor.addEventListener('paste', (e) => {
    const text = e.clipboardData && e.clipboardData.getData('text/plain');
    if (text == null) return;
    e.preventDefault();
    if (history.timer) commit();
    document.execCommand('insertText', false, text);
  });

  // Dropped text comes in as plain text too (nothing from other pages).
  editor.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (!dt || [...dt.types].includes('Files')) { e.preventDefault(); return; }
    const text = dt.getData('text/plain');
    e.preventDefault();
    if (!text) return;
    const pos = document.caretPositionFromPoint ? document.caretPositionFromPoint(e.clientX, e.clientY) : null;
    const r = pos ? (() => { const x = document.createRange(); x.setStart(pos.offsetNode, pos.offset); return x; })()
      : document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY);
    if (r && editor.contains(r.startContainer)) { getSelection().removeAllRanges(); getSelection().addRange(r); }
    if (history.timer) commit();
    document.execCommand('insertText', false, text);
  });

  // ---------------------------------------------------------------------------
  // Putting things in the notes (tabs, scales): at the caret, on lines of their own
  // ---------------------------------------------------------------------------
  /** Put the caret back at `range` (or where it last was in the notes, or the end). */
  function caretTo(range) {
    editor.focus({ preventScroll: true });
    const s = getSelection();
    const r = range && editor.contains(range.commonAncestorContainer) ? range
      : savedRange && editor.contains(savedRange.commonAncestorContainer) ? savedRange : null;
    s.removeAllRanges();
    if (r) s.addRange(r);
    else { const x = document.createRange(); x.selectNodeContents(editor); x.collapse(false); s.addRange(x); }
  }
  function startOwnLine() {
    const s = getSelection();
    if (!s.rangeCount) return;
    const at = s.getRangeAt(0);
    if (!at.collapsed) at.collapse(false);
    let n = at.startContainer.nodeType === 3 ? at.startContainer.parentElement : at.startContainer;
    if (n === editor) n = editor.childNodes[Math.max(0, at.startOffset - 1)] || null;
    if (n && n.nodeType === 3) n = n.parentElement;
    const block = n && n.closest && n.closest('#editor > *');
    if (block && block.textContent.trim()) { document.execCommand('insertParagraph'); return; }
    // a truly empty line (no <br> in it): Chrome would type into the line above, so give it one
    if (block && !block.querySelector('br, img, hr')) {
      block.appendChild(document.createElement('br'));
      const r = document.createRange();
      r.setStart(block, 0); r.collapse(true);
      s.removeAllRanges(); s.addRange(r);
    }
  }
  // ---------------------------------------------------------------------------
  // Edit ▸ Lowercase / Uppercase / Capitalize / Remove Trailing Spaces
  // On the selection, or on all the notes when nothing is selected. Formatting
  // stays as it is. Chord lines and tab lines keep their case (chord names
  // depend on it: Am is not AM). One undo step.
  // ---------------------------------------------------------------------------
  const BLOCK_SEL = 'p,div,h1,h2,h3,h4,h5,h6,li,pre,blockquote';
  const caseFns = {
    lower: (t) => t.toLowerCase(),
    upper: (t) => t.toUpperCase(),
  };
  // Same length out as in, so the selection still fits afterwards.
  const sameLen = (orig, fn) => [...orig].map((ch) => { const c = fn(ch); return c.length === ch.length ? c : ch; }).join('');
  const isWordChar = (ch) => /[\p{L}\p{N}'’]/u.test(ch || '');
  function transformText(kind) {
    closeMenus();
    if (history.timer) commit();
    const r0 = savedRange && editor.contains(savedRange.commonAncestorContainer) && !savedRange.collapsed ? savedRange.cloneRange() : null;
    const whole = !r0;
    const range = r0 || (() => { const r = document.createRange(); r.selectNodeContents(editor); return r; })();
    const keep = r0 ? [r0.startContainer, r0.startOffset, r0.endContainer, r0.endOffset] : null;
    const skipCase = (n) => n.parentElement && n.parentElement.closest('.fn-chordline, .fn-tab, [contenteditable="false"]');
    let changed = 0;
    if (kind === 'trim') {
      // Each line (a paragraph, or a part of one ended by a line break) loses the
      // spaces and tabs at its end.
      const blocks = [...editor.querySelectorAll(BLOCK_SEL)].filter((b) => !b.querySelector(BLOCK_SEL) && range.intersectsNode(b));
      if (!blocks.length && whole) blocks.push(editor);
      for (const b of blocks) {
        const lines = [[]];
        const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
        let n;
        while ((n = w.nextNode())) {
          if (n.nodeType === 1 && n.tagName === 'BR') lines.push([]);
          else if (n.nodeType === 3 && !(n.parentElement && n.parentElement.closest('[contenteditable="false"]'))) lines[lines.length - 1].push(n);
        }
        for (const line of lines) {
          for (let k = line.length - 1; k >= 0; k--) {
            const t = line[k];
            const m = /[ \t\u00a0]+$/.exec(t.data);
            if (!m) { if (t.data.length) break; continue; }
            t.deleteData(m.index, m[0].length);
            changed++;
            if (t.data.length) break;          // stopped at real text
          }
        }
      }
    } else {
      const w = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      let n, prevBlock = null, prevChar = ' ';
      while ((n = w.nextNode())) {
        if (!range.intersectsNode(n)) continue;
        const block = n.parentElement && n.parentElement.closest(BLOCK_SEL);
        if (block !== prevBlock) { prevBlock = block; prevChar = ' '; }
        const s0 = n === range.startContainer ? range.startOffset : 0;
        const e0 = n === range.endContainer ? range.endOffset : n.data.length;
        if (e0 <= s0) continue;
        if (skipCase(n)) { prevChar = n.data[e0 - 1]; continue; }
        if (s0 > 0) prevChar = n.data[s0 - 1];
        const part = n.data.slice(s0, e0);
        let out;
        if (kind === 'cap') {
          // First letter of each word up, the rest down ("don't" stays one word).
          out = '';
          for (const ch of part) {
            out += isWordChar(prevChar) ? sameLen(ch, caseFns.lower) : sameLen(ch, caseFns.upper);
            prevChar = ch;
          }
        } else {
          out = sameLen(part, caseFns[kind]);
          prevChar = part[part.length - 1];
        }
        if (out !== part) { n.replaceData(s0, part.length, out); changed++; }
      }
    }
    normalize();
    updateEmpty();
    commit();
    // Put the selection back where it was (case changes keep every offset).
    if (keep) {
      try {
        const r = document.createRange();
        r.setStart(keep[0], Math.min(keep[1], maxOffset(keep[0])));
        r.setEnd(keep[2], Math.min(keep[3], maxOffset(keep[2])));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        savedRange = r.cloneRange();
      } catch (_) {}
    }
    editor.focus({ preventScroll: true });
    scheduleToolbarUpdate();
    const where = whole ? 'all your notes' : 'the selection';
    const what = { lower: 'Lowercase', upper: 'Uppercase', cap: 'Capitalized', trim: 'Removed trailing spaces in' }[kind];
    if (!changed) toast(kind === 'trim' ? `No trailing spaces in ${where}` : `Nothing to change in ${where}`);
    else toast(kind === 'trim' ? `${what} ${where}` : `${what}: ${where}${kind !== 'trim' ? ' (chord and tab lines kept as they are)' : ''}`);
  }

  /** Lines of text, each a paragraph; returns the caret after them. */
  function insertLines(lines, range) {
    caretTo(range);
    return asOneStep(() => {
      startOwnLine();
      lines.forEach((line, i) => {
        if (i) document.execCommand('insertParagraph');
        if (line) document.execCommand('insertText', false, line);
      });
      const s = getSelection();
      return s.rangeCount ? s.getRangeAt(0).cloneRange() : null;
    });
  }
  const IMG_SRC_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
  const IMG_MAX = 600000;
  /** A picture (a PNG made by My YouTube Guitar Companion) on its own line. */
  function insertImage(src, alt, width, range) {
    if (!IMG_SRC_RE.test(src) || src.length > IMG_MAX) return null;
    caretTo(range);
    const w = Math.max(40, Math.min(1200, Math.round(+width || 300)));
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    return asOneStep(() => {
      startOwnLine();
      document.execCommand('insertHTML', false, `<img class="fn-img" alt="${esc(String(alt || '').slice(0, 120))}" style="width:${w}px" src="${src}">`);
      document.execCommand('insertParagraph');
      const s = getSelection();
      return s.rangeCount ? s.getRangeAt(0).cloneRange() : null;
    });
  }

  /** Formatted lines (already-escaped HTML) at the caret, as one undo step. */
  function insertHtml(html, range) {
    caretTo(range);
    return asOneStep(() => {
      startOwnLine();
      document.execCommand('insertHTML', false, html);
      document.execCommand('insertParagraph');
      const s = getSelection();
      return s.rangeCount ? s.getRangeAt(0).cloneRange() : null;
    });
  }

  // ---------------------------------------------------------------------------
  // Toolbar state
  // ---------------------------------------------------------------------------
  let tbRaf = 0;
  function scheduleToolbarUpdate() {
    cancelAnimationFrame(tbRaf);
    tbRaf = requestAnimationFrame(updateToolbar);
  }

  function updateToolbar() {
    if (!selectionInEditor()) return;
    $('boldBtn').classList.toggle('is-active', document.queryCommandState('bold'));
    $('italicBtn').classList.toggle('is-active', document.queryCommandState('italic'));

    const node = getSelection().getRangeAt(0).startContainer;
    const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!el) return;
    const cs = getComputedStyle(el);

    if (document.activeElement !== $('sizeInput')) {
      $('sizeInput').value = Math.round(parseFloat(cs.fontSize) * 10) / 10;
    }
    const first = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    const font = FONTS.find((f) => f.stack && f.stack.split(',')[0].replace(/["']/g, '').trim().toLowerCase() === first);
    $('fontLabel').textContent = font ? font.name : first;
    $('fontBtn').title = $('fontLabel').textContent;
  }

  // ---------------------------------------------------------------------------
  // Menus
  // ---------------------------------------------------------------------------
  function item({ html, onPick, selected = false, hint = '', indent = false, disabled = false, sub = null }) {
    const b = document.createElement('button');
    b.className = 'menu-item' + (selected ? ' selected' : '') + (indent ? ' indent' : '') + (sub ? ' has-sub' : '');
    b.setAttribute('role', 'menuitem');
    b.disabled = !!disabled;
    b.innerHTML = html + (hint ? `<span class="hint">${hint}</span>` : '') + (sub ? SUB_SVG : CHECK_SVG);
    b.addEventListener('mousedown', (e) => e.preventDefault()); // keep editor selection
    if (sub) {
      // A submenu opens beside the item (hover or click)
      b.setAttribute('aria-haspopup', 'menu');
      // (a submenu inside a submenu opens one level further out)
      const show = () => { if (!b.disabled) openSub(b, sub, levelOf(b) + 1); };
      b.addEventListener('mouseenter', show);
      b.addEventListener('click', show);
      return b;
    }
    b.addEventListener('mouseenter', () => closeSub(levelOf(b) + 1));
    b.addEventListener('click', () => { closeMenus(); onPick(); });
    return b;
  }
  const SUB_SVG = '<svg class="sub-arrow" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  // Submenus, one per level (Edit ▸ From Another Video ▸ Chorus ▸ a song)
  const subMenus = [];
  const subAt = (lvl) => {
    while (subMenus.length < lvl) {
      const m = document.createElement('div');
      m.className = 'menu sub-menu';
      m.setAttribute('role', 'menu');
      m.dataset.level = String(subMenus.length + 1);
      document.body.appendChild(m);
      subMenus.push(m);
    }
    return subMenus[lvl - 1];
  };
  const subMenu = subAt(1);
  const levelOf = (b) => { const m = b.closest('.sub-menu'); return m ? +m.dataset.level : 0; };
  function openSub(anchor, build, lvl = 1) {
    const sm = subAt(lvl);
    if (sm.anchor === anchor && sm.classList.contains('open')) return;
    closeSub(lvl);
    sm.textContent = '';
    build(sm);
    sm.classList.add('open');
    sm.anchor = anchor;
    anchor.classList.add('sub-open');
    const a = anchor.getBoundingClientRect();
    const w = sm.offsetWidth, hgt = sm.offsetHeight;
    const left = a.right + 2 + w > window.innerWidth - 4 ? Math.max(4, a.left - w - 2) : a.right + 2;
    sm.style.left = `${left}px`;
    sm.style.top = `${Math.max(4, Math.min(a.top - 5, window.innerHeight - hgt - 6))}px`;
  }
  function closeSub(from = 1) {
    subMenus.slice(from - 1).forEach((sm) => {
      if (sm.anchor) sm.anchor.classList.remove('sub-open');
      sm.anchor = null;
      sm.classList.remove('open');
    });
  }
  function group(label) {
    const d = document.createElement('div');
    d.className = 'menu-group';
    d.textContent = label;
    return d;
  }

  const builders = {
    fontMenu(menu) {
      const current = $('fontLabel').textContent;
      FONTS.forEach((f) => {
        if (f.group) return menu.appendChild(group(f.group));
        menu.appendChild(item({
          html: `<span style="font-family:${f.stack.replace(/"/g, '&quot;')};font-size:14px">${f.name}</span>`,
          selected: f.name === current,
          indent: true,
          onPick: () => setFont(f),
        }));
      });
    },
    sizeMenu(menu) {
      const cur = Number($('sizeInput').value);
      SIZES.forEach((s) => menu.appendChild(item({ html: String(s), selected: s === cur, onPick: () => setSize(s) })));
    },
    blockMenu(menu) {
      let cur = (document.queryCommandValue('formatBlock') || 'p').toLowerCase();
      if (cur === 'div' || cur === '') cur = 'p';
      BLOCKS.forEach((b) => menu.appendChild(item({
        html: `<span style="${b.style}">${b.label}</span>`,
        selected: b.tag === cur,
        onPick: () => setBlock(b.tag),
      })));
    },
    colorMenu(menu) {
      FONT_COLORS.forEach((c) => menu.appendChild(item({
        html: `<span class="swatch" style="background:var(--fc-${c.key})"></span><span style="color:var(--fc-${c.key})">${c.label}</span>`,
        onPick: () => setColor(c),
      })));
    },
    textMenu(menu) {
      const state = {
        strike: document.queryCommandState('strikeThrough'),
        sup: document.queryCommandState('superscript'),
        sub: document.queryCommandState('subscript'),
        code: !!(savedRange && closestIn(savedRange.commonAncestorContainer, 'code')),
      };
      TEXT_STYLES.forEach((t) => menu.appendChild(item({
        html: `<span>${t.html}</span>`, hint: t.hint, selected: state[t.key], onPick: () => textStyle(t.key),
      })));
    },
    hlMenu(menu) {
      HIGHLIGHTS.forEach((c) => menu.appendChild(item({
        html: c.key === 'none'
          ? `<span class="swatch none"></span><span>${c.label}</span>`
          : `<span class="swatch" style="background:var(--hl-${c.key})"></span><span style="background:var(--hl-${c.key});padding:0 3px;border-radius:2px">${c.label}</span>`,
        onPick: () => setHighlight(c),
      })));
    },
  };

  let openMenu = null;

  function positionMenu(menu, anchor) {
    const a = anchor.getBoundingClientRect();
    menu.style.left = '0px';
    menu.style.top = `${a.bottom + 4}px`;
    const w = menu.offsetWidth;
    menu.style.left = `${Math.max(6, Math.min(a.left, window.innerWidth - w - 6))}px`;
  }

  function toggleMenu(menuId, anchor) {
    const menu = $(menuId);
    if (openMenu === menu) return closeMenus();
    closeMenus();
    if (builders[menuId]) { menu.textContent = ''; builders[menuId](menu); }
    menu.classList.add('open');
    anchor.classList.add('menu-open');
    positionMenu(menu, anchor);
    openMenu = menu;
    openMenu.anchor = anchor;
  }

  function closeMenus() {
    closeSub();
    if (!openMenu) return;
    openMenu.classList.remove('open');
    if (openMenu.anchor) openMenu.anchor.classList.remove('menu-open');
    openMenu = null;
  }

  document.addEventListener('mousedown', (e) => {
    if (openMenu && !openMenu.contains(e.target) && !subMenus.some((m) => m.contains(e.target)) && !(openMenu.anchor && openMenu.anchor.contains(e.target))) closeMenus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (openMenu) { closeMenus(); restoreSelection(); }
    else if (pen) setPen(null);
  });
  window.addEventListener('resize', closeMenus);
  $('editor').parentElement.addEventListener('scroll', closeMenus);
  $('tbScroll').addEventListener('scroll', closeMenus);

  // Toolbar buttons never steal focus from the editor.
  document.querySelectorAll('.toolbar button').forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
  document.querySelectorAll('[data-menu]').forEach((b) => {
    b.addEventListener('click', () => {
      const anchor = b.id === 'sizeBtn' ? b.parentElement : b;
      toggleMenu(b.dataset.menu, anchor);
    });
  });

  $('hlBtn').addEventListener('click', () => {
    if (pen) { setPen(null); closeMenus(); return; }
    toggleMenu('hlMenu', $('hlBtn'));
  });

  // Menu bar (File / View / Help): hovering switches between open menus.
  document.querySelectorAll('.menubar').forEach((b) => b.addEventListener('mouseenter', () => {
    if (openMenu && openMenu.anchor && openMenu.anchor.classList.contains('menubar') && openMenu.anchor !== b) {
      toggleMenu(b.dataset.menu, b);
    }
  }));

  $('undoBtn').addEventListener('click', () => { undo(); });
  $('redoBtn').addEventListener('click', () => { redo(); });
  $('boldBtn').addEventListener('click', () => run(() => exec('bold', null, false)));
  $('italicBtn').addEventListener('click', () => run(() => exec('italic', null, false)));

  // Font size: pick from the list or type any value and press Enter.
  const sizeInput = $('sizeInput');
  sizeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); closeMenus(); setSize(parseFloat(sizeInput.value)); }
    else if (e.key === 'Escape') { restoreSelection(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const cur = parseFloat(sizeInput.value) || DEFAULT_SIZE;
      const next = e.key === 'ArrowUp' ? SIZES.find((s) => s > cur) : [...SIZES].reverse().find((s) => s < cur);
      if (next) setSize(next);
      sizeInput.focus();
    }
  });
  sizeInput.addEventListener('focus', () => sizeInput.select());

  // ---------------------------------------------------------------------------
  // Mode, theme, top row
  // ---------------------------------------------------------------------------
  const params = new URLSearchParams(location.search);
  const DOCKED = params.get('mode') === 'docked';
  // Docked: only ever talk to the YouTube page that hosts this panel.
  const YT_ORIGIN_RE = /^https:\/\/(www\.|m\.)?youtube\.com$/;
  const PARENT_ORIGIN = (() => {
    const o = location.ancestorOrigins && location.ancestorOrigins[0];
    return o && YT_ORIGIN_RE.test(o) ? o : 'https://www.youtube.com';
  })();
  const toParent = (data) => { if (DOCKED) window.parent.postMessage(data, PARENT_ORIGIN); };
  document.documentElement.classList.toggle('docked', DOCKED);
  const hasChrome = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

  // Theme: Day, Night, or System (follows the operating system).
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  let themeMode = 'system';
  function applyTheme() {
    const dark = themeMode === 'dark' || (themeMode === 'system' && darkMQ.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  function setTheme(mode) {
    themeMode = ['light', 'dark', 'system'].includes(mode) ? mode : 'system';
    applyTheme();
    store.set({ theme: themeMode }).catch(() => {});
  }
  darkMQ.addEventListener('change', applyTheme);
  if (hasChrome) {
    chrome.storage.local.get('theme').then((r) => { if (r && r.theme) { themeMode = r.theme; applyTheme(); } }).catch(() => {});
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.theme) { themeMode = ch.theme.newValue || 'system'; applyTheme(); } });
  }

  let toastTimer = null;
  function toast(message, isError = false) {
    const t = $('toast');
    t.textContent = message;
    t.classList.toggle('error', isError);
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }


  $('closeBtn').addEventListener('click', () => exitApp());

  $('dockBtn').title = DOCKED ? 'Undock' : 'Dock';
  $('dockBtn').addEventListener('click', async () => {
    if (!hasChrome) return;
    await flushSave();
    chrome.runtime.sendMessage({ type: DOCKED ? 'mygc:undock' : 'mygc:dock' });
  });

  // Fade the edge of the formatting tools when some are scrolled out of view.
  const tbScroll = $('tbScroll');
  function updateScrollHints() {
    const max = tbScroll.scrollWidth - tbScroll.clientWidth;
    tbScroll.classList.toggle('more-left', tbScroll.scrollLeft > 1);
    tbScroll.classList.toggle('more-right', tbScroll.scrollLeft < max - 1);
  }
  tbScroll.addEventListener('scroll', updateScrollHints);
  tbScroll.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tbScroll.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  new ResizeObserver(updateScrollHints).observe(tbScroll);

  // ---------------------------------------------------------------------------
  // Per-video notes
  // Stored as  notes:<videoId> = { title, html, updated }.
  // Pages that aren't a video (YouTube home, search…) share "General notes".
  // ---------------------------------------------------------------------------
  const store = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local)
    ? chrome.storage.local
    : { get: async () => ({}), set: async () => {}, remove: async () => {} }; // lets the HTML open standalone for testing

  const NOTE_PREFIX = 'notes:';
  const GENERAL = '_general';
  let currentVideo = null;   // video id (or GENERAL) whose notes are in the editor
  let ytTabId = null;        // window mode: the YouTube tab this editor follows
  const videoListeners = [];
  let currentTitle = '';
  let loadToken = 0;

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 600);
    window.dispatchEvent(new Event('mygc:notes-changed'));
  }
  function flushSave() {
    clearTimeout(saveTimer);
    if (!currentVideo) return Promise.resolve();
    return store.set({
      [NOTE_PREFIX + currentVideo]: { title: currentTitle, html: editor.innerHTML, updated: Date.now() },
    });
  }
  window.addEventListener('pagehide', () => { flushSave(); });

  const cleanTitle = (t) => (t || '').replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*YouTube\s*$/, '').trim();

  async function fetchTitle(videoId, hint) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    try {
      const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
      const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`, { signal: ctrl.signal });
      if (res.ok) {
        const data = await res.json();
        if (data && data.title) return data.title;
      }
    } catch (_) { /* offline or blocked: fall back to the page title */ }
    finally { clearTimeout(timer); }
    return cleanTitle(hint) || 'Untitled video';
  }

  function emptyLine() {
    const p = document.createElement('p');
    p.appendChild(document.createElement('br'));
    return p;
  }

  function placeCaret(target) {
    const r = document.createRange();
    if (target) { r.setStart(target, 0); r.collapse(true); }
    else { r.selectNodeContents(editor); r.collapse(false); }
    editor.focus({ preventScroll: true });
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    savedRange = r.cloneRange();
  }

  function resetHistory() {
    clearTimeout(history.timer);
    history.timer = null;
    history.stack = [{ html: editor.innerHTML, sel: captureSelection() }];
    history.index = 0;
    updateUndoButtons();
  }

  let leaveHook = null;          // set by loops.js: saves (or lets go of) a video when you leave it
  let loadChain = Promise.resolve();
  let wantedVideo;                     // the video asked for last (it may still be loading)
  function loadVideo(videoId, titleHint) {
    wantedVideo = videoId || null;
    loadChain = loadChain.then(() => loadVideoNow(videoId, titleHint)).catch((e) => console.error(e));
    return loadChain;
  }
  async function loadVideoNow(videoId, titleHint) {
    const id = videoId || GENERAL;
    if (id === currentVideo) return;
    if (videoId && hasChrome) store.set({ lastVideo: videoId }).catch(() => {});   // the toolbar icon opens it again from any page
    const token = ++loadToken;
    if (currentVideo) {
      if (history.timer) commit();
      const choice = leaveHook ? await leaveHook(currentVideo === GENERAL ? null : currentVideo) : 'keep';
      if (choice === 'discard') clearTimeout(saveTimer);   // Videos already put things back
      else await flushSave();
    }

    const key = NOTE_PREFIX + id;
    let note = null;
    try { note = (await store.get(key))[key]; } catch (_) {}
    if (token !== loadToken) return;

    let caretTarget = null;
    let isNew = false;
    if (note && typeof note.html === 'string') {
      editor.innerHTML = note.html;
      currentTitle = note.title || '';
    } else if (videoId) {
      // First time this video is opened: its title as Heading 1,
      // then the cursor two lines below.
      const title = await fetchTitle(videoId, titleHint);
      if (token !== loadToken) return;
      const h1 = document.createElement('h1');
      h1.textContent = title;
      editor.textContent = '';
      editor.append(h1, emptyLine(), emptyLine());       // (Edit ▸ Insert ▸ Song Details adds the details line)
      caretTarget = editor.lastChild;
      currentTitle = title;
      isNew = true;
    } else {
      editor.innerHTML = '';
      currentTitle = 'General notes';
    }

    currentVideo = id;
    videoListeners.forEach((fn) => { try { fn(videoId || null); } catch (e) { console.error(e); } });
    editor.scrollTop = 0;
    updateEmpty();
    placeCaret(caretTarget);
    resetHistory();
    if (isNew) flushSave();
    scheduleToolbarUpdate();
  }

  // Keep two open editors (e.g. two YouTube tabs on the same video) in sync.
  if (hasChrome) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !currentVideo) return;
      const ch = changes[NOTE_PREFIX + currentVideo];
      if (!ch || !ch.newValue || ch.newValue.html === editor.innerHTML || document.hasFocus()) return;
      editor.innerHTML = ch.newValue.html;
      updateEmpty();
      history.stack.splice(history.index + 1);
      history.stack.push({ html: editor.innerHTML, sel: null });
      history.index = history.stack.length - 1;
      updateUndoButtons();
    });
  }

  // ---------------------------------------------------------------------------
  // File menu: Open (.json) · Save ▸ PDF · Print · Exit
  // ---------------------------------------------------------------------------
  const PICKER_ID = 'mygc';   // the picker remembers the last folder per id
  const FILE_TYPES = [{ description: 'My YouTube Guitar Companion backup (.json)', accept: { 'application/json': ['.json'] } }];

  let openedHandle = null;   // the file File ▸ Open read (Save then writes back to it)
  async function pickImportFile() {
    openedHandle = null;
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ id: PICKER_ID, types: FILE_TYPES, multiple: false });
        openedHandle = h;
        return await h.getFile();
      } catch (e) {
        if (e.name === 'AbortError') return null;
      }
    }
    return new Promise((resolve) => {
      const input = $('fileInput');
      input.value = '';
      input.onchange = () => resolve(input.files[0] || null);
      input.click();
    });
  }

  // Imported notes are HTML: strip anything that isn't plain formatting.
  function sanitize(html) {
    const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
    doc.querySelectorAll('script,style,link,iframe,frame,object,embed,meta,base,form,input,button,textarea,select,svg,math,picture,video,audio,source,track,template')
      .forEach((n) => n.remove());
    // Pictures: only images stored inside the notes (PNG/JPEG data), nothing fetched from anywhere.
    doc.querySelectorAll('img').forEach((n) => {
      const src = n.getAttribute('src') || '';
      if (!IMG_SRC_RE.test(src) || src.length > IMG_MAX) n.remove();
    });
    doc.querySelectorAll('*').forEach((el) => {
      // Loop chips: a span with a loop id (checked) that isn't editable text.
      const chip = el.tagName === 'SPAN' && el.classList.contains('fn-loop') && /^[\w-]{1,40}$/.test(el.getAttribute('data-loop') || '');
      for (const a of [...el.attributes]) {
        const n = a.name.toLowerCase();
        if (chip && (n === 'data-loop' || (n === 'contenteditable' && a.value === 'false'))) continue;
        // A chord's own fingering: <span class="fn-chord" data-v="3">
        if (n === 'data-v' && el.tagName === 'SPAN' && el.classList.contains('fn-chord') && /^\d{1,2}$/.test(a.value)) continue;
        if (el.tagName === 'IMG' && (n === 'src' || n === 'alt')) continue;      // src checked above
        if (n !== 'style' && n !== 'class') el.removeAttribute(a.name);       // keep formatting only
        else if (n === 'style' && /url\s*\(|expression|@import|javascript:/i.test(a.value)) el.removeAttribute(a.name);
      }
    });
    return doc.body.innerHTML;
  }

  // ---- Export: everything to one .json file (saved videos, their loops, notes, settings)
  // ---- Save / Save As: everything (all your songs and settings) in one .json file.
  // Save writes to the file you picked last time (Save As picks it: where, and its name);
  // the first Save asks, like any program.
  const DEFAULT_NAME = 'My-YouTube-Guitar-Companion.json';   // default names: no spaces, dashes between words
  let saveName = '';                         // the file Save writes to
  if (hasChrome) store.get('saveFileName').then((r) => { saveName = (r && r.saveFileName) || ''; }).catch(() => {});
  // The picked file is remembered in IndexedDB (a file handle can't go in chrome.storage)
  function idb() {
    return new Promise((resolve, reject) => {
      const rq = indexedDB.open('mygc', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('handles');
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
  }
  async function handleGet() {
    try { const db = await idb(); return await new Promise((res) => { const g = db.transaction('handles').objectStore('handles').get('saveFile'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); }); } catch (_) { return null; }
  }
  async function handleSet(h) {
    try { const db = await idb(); await new Promise((res) => { const t = db.transaction('handles', 'readwrite'); t.objectStore('handles').put(h, 'saveFile'); t.oncomplete = res; t.onerror = res; }); } catch (_) {}
  }
  async function writeTo(handle, json) {
    const w = await handle.createWritable();
    await w.write(json);
    await w.close();
  }
  // Your file's name is kept exactly as it is; only the first-time default has dashes.
  const suggestName = () => saveName || DEFAULT_NAME;
  function rememberName(name) { saveName = name; if (hasChrome) store.set({ saveFileName: name }).catch(() => {}); }
  // Docked in the YouTube page, Chrome won't let this frame show the file explorer or
  // write to your file: the YouTube page around it does (content.js), on your click.
  const fileReqs = new Map();
  const fileAcks = new Set();
  function viaPage(op, extra = {}) {
    const reqId = `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    return new Promise((resolve) => {
      fileReqs.set(reqId, resolve);
      toParent({ mygc: 'file', reqId, op, ...extra });
      // the YouTube page answers at once; no answer: it still runs the extension from before an update
      setTimeout(() => {
        if (fileAcks.has(reqId) || !fileReqs.has(reqId)) { fileAcks.delete(reqId); return; }
        fileReqs.delete(reqId);
        resolve({ error: 'the YouTube page needs a refresh after the extension was updated. Refresh the YouTube tab (F5), then try again.' });
      }, 1500);
    });
  }
  if (DOCKED) {
    window.addEventListener('message', (e) => {
      if (e.source !== window.parent || e.origin !== PARENT_ORIGIN) return;
      const d = e.data || {};
      if (d.mygc === 'file-ack') { fileAcks.add(d.reqId); return; }
      if (d.mygc !== 'file' || !fileReqs.has(d.reqId)) return;
      const done = fileReqs.get(d.reqId); fileReqs.delete(d.reqId);
      done(d.result && typeof d.result === 'object' ? d.result : { error: 'No answer' });
    });
  }
  // Where Save writes: { kind: 'downloads' } (a file in Downloads, overwritten with no
  // prompt), 'handle' (a file you picked here), 'page' (picked while docked), or 'none'.
  const setSaveTarget = (kind) => store.set({ saveTarget: { kind } }).catch(() => {});
  const AB = () => window.FretAutoBackup || null;
  async function saveAll(as = false) {
    closeMenus();
    const data = await backupData();
    const json = JSON.stringify(data, null, 2);
    // Save: back to the file your songs were loaded from, when it's in Downloads
    if (!as && AB() && AB().saveToTarget) {
      const r = await AB().saveToTarget(json).catch((e) => ({ error: e.message }));
      if (r && r.ok) { rememberName(r.name); return; }
      if (r && r.error) toast(`${r.error} Pick where to save it.`, true);
    }
    if (DOCKED) {
      const r = await viaPage(as ? 'saveas' : 'save', { json, name: suggestName() });
      if (r.ok) { rememberName(String(r.name || '')); await setSaveTarget('page'); }
      else if (r.error) toast(`Save failed: ${r.error}`, true);
      return;
    }
    const done = () => {};                     // (no message, and no download bubble)
    try {
      // Save: the same file again (Chrome may ask once to let the companion write to it)
      if (!as && window.showSaveFilePicker) {
        const h = await handleGet();
        if (h) {
          let ok = (await h.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (!ok) ok = (await h.requestPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (ok) {
            try { await writeTo(h, json); rememberName(h.name); done(h.name); return; }
            catch (e) { toast(`Couldn't write to ${h.name} (was it moved, renamed or deleted?). Pick where to save it.`, true); }
          } else {
            return toast(`Chrome didn't allow saving to ${h.name}. Press Save again and choose “Save changes” (or “Allow”), or use Save As.`, true);
          }
        }
      }
      // Save As (or the first Save): pick where, and the name
      if (window.showSaveFilePicker) {
        let h = null;
        try {
          h = await window.showSaveFilePicker({ id: PICKER_ID, suggestedName: suggestName(), types: FILE_TYPES });
        } catch (e) {
          if (e.name === 'AbortError') return;
          h = null;                            // not allowed here (docked in the YouTube page): Chrome's Save As instead
        }
        if (h) { await writeTo(h, json); await handleSet(h); await setSaveTarget('handle'); rememberName(h.name); done(h.name); return; }
      }
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const ui = (on) => (chrome.downloads.setUiOptions ? chrome.downloads.setUiOptions({ enabled: on }).catch(() => {}) : Promise.resolve());
      await ui(false);                         // no "file downloaded" bubble afterwards
      let id;
      try { id = await chrome.downloads.download({ url, filename: suggestName(), saveAs: true, conflictAction: 'overwrite' }); }
      catch (e) { ui(true); throw e; }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      const back = () => { chrome.downloads.onChanged.removeListener(watch); ui(true); };
      const watch = (c) => { if (c.id === id && c.state && c.state.current !== 'in_progress') setTimeout(back, 1500); };
      chrome.downloads.onChanged.addListener(watch);
      setTimeout(back, 120000);
      const [d] = await chrome.downloads.search({ id }).catch(() => []);
      const name = d && d.filename ? d.filename.split(/[\\/]/).pop() : (saveName || DEFAULT_NAME);
      // saved in Downloads: Save writes back there next time, with no prompt
      if (d && d.filename && AB() && !(await AB().setTarget(d.filename).catch(() => false))) await setSaveTarget('none');
      rememberName(name); done(name);
    } catch (e) {
      toast(`Save failed: ${e.message}`, true);
    }
  }
  // Saving a tab, strum, chord or scale also saves your file (the one File ▸ Save writes to), quietly:
  // no file explorer, no message. With no file yet, it says once how to pick one.
  let quietTimer = 0, quietBusy = false, quietTold = false;
  const toldOnce = new Set();
  const tellOnce = (m, bad) => { if (toldOnce.has(m)) return; toldOnce.add(m); toast(m, bad); };
  async function saveQuiet() {
    if (quietBusy) { clearTimeout(quietTimer); quietTimer = setTimeout(saveQuiet, 800); return; }
    quietBusy = true;
    try {
      const json = JSON.stringify(await backupData({ flush: false }), null, 2);
      if (AB() && AB().saveToTarget) {
        const r = await AB().saveToTarget(json).catch(() => null);
        if (r && r.ok) { rememberName(r.name); return; }
      }
      if (DOCKED) {
        const r = await viaPage('savequiet', { json, name: suggestName() });
        if (r && r.ok) { rememberName(String(r.name || '')); return; }
        if (r && r.denied) { tellOnce(`Saved here. Chrome needs your OK to write to ${r.name}: use File ▸ Save once.`, true); return; }
      } else if (window.showSaveFilePicker) {
        const h = await handleGet();
        if (h) {
          let ok = (await h.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (!ok) ok = (await h.requestPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (ok) { try { await writeTo(h, json); rememberName(h.name); return; } catch (_) {} }
          tellOnce(`Saved here, but not in ${h.name} (Chrome didn’t allow it, or it was moved). Use File ▸ Save once.`, true);
          return;
        }
      }
      if (!quietTold) { quietTold = true; toast('Saved. To keep it in your file too, use File ▸ Save once; after that, saving does it by itself.'); }
    } catch (_) {
    } finally { quietBusy = false; }
  }
  window.addEventListener('mygc:item-saved', () => { clearTimeout(quietTimer); quietTimer = setTimeout(saveQuiet, 400); });
  /** Everything, as the object File ▸ Save writes (and the auto backup). */
  async function backupData({ flush = true } = {}) {
    if (flush) {
      if (history.timer) commit();
      await flushSave();
      window.dispatchEvent(new Event('mygc:flush'));
      await new Promise((r) => setTimeout(r, 50));
    }
    const all = (await store.get(null)) || {};
    const pick = (prefix) => Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]));
    const data = {
      app: 'My YouTube Guitar Companion',
      format: 2,
      exportedAt: new Date().toISOString(),
      settings: { mode: all.mode || 'window', dockWidth: all.dockWidth2 || null, zoom: all.zoom || 1 },
      videos: all.videos || {},
      loops: pick('loops:'),
      notes: pick(NOTE_PREFIX),
      tabs: pick('tabs:'),
      info: pick('info:'),
      strums: pick('strums:'),
      scales: { custom: all.customScales || [] },
      chords: { custom: all.customChords || [], prefs: all.chordPrefs || {}, toolbox: pick('toolbox:'), tunings: pick('tuning:'), instruments: pick('instrument:'), capos: pick('capo:'), times: pick('time:'), lefty: !!all.lefty },
    };
    return data;
  }

  // ---- Open: read a .json file back (everything is checked before it's used)
  const ID_RE = /^[\w-]{1,40}$/;
  const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };
  const point = (v) => (v == null || !Number.isFinite(+v) || +v < 0 || +v > 86400 ? null : Math.round(+v * 10) / 10);
  function cleanLoopSettings(c) {
    c = c && typeof c === 'object' ? c : {};
    const out = {
      a: point(c.a), b: point(c.b), on: c.on !== false, speedOn: c.speedOn !== false,
      speed: num(c.speed, 25, 500, 100), pause: num(c.pause, 0, 60, 0), rampOn: c.rampOn === true,
      rampFrom: num(c.rampFrom, 25, 500, 50), rampTo: num(c.rampTo, 25, 500, 100), rampStep: num(c.rampStep, 1, 100, 5),
    };
    // Metronome (kept only when it's there, so older loops keep following the metronome)
    const bpm = num(c.bpm, 20, 300, null), beats = num(c.beats, 1, 12, null);
    if (bpm != null) out.bpm = Math.round(bpm);
    if (beats != null) out.beats = Math.round(beats);
    if (out.a == null || (out.b != null && out.b <= out.a)) out.b = null;
    if (out.a == null) out.b = null;
    return out;
  }
  function cleanLoops(x) {
    x = x && typeof x === 'object' ? x : {};
    const loops = (Array.isArray(x.loops) ? x.loops : [])
      .filter((l) => l && ID_RE.test(String(l.id)))
      .slice(0, 500)
      .map((l) => ({ id: String(l.id), name: String(l.name || 'Loop').slice(0, 60), ...cleanLoopSettings(l) }))
      .filter((l) => l.a != null && l.b != null);
    const selectedId = loops.some((l) => l.id === x.selectedId) ? x.selectedId : null;
    return { loops, selectedId, cur: cleanLoopSettings(x.cur) };
  }

  // Files exported before the rename say app: 'My YouTube Guitar Companion'; they still open.
  const APP_NAMES = ['My YouTube Guitar Companion', 'Fret' + 'Notes'];
  async function importFile() {
    if (DOCKED) {
      const r = await viaPage('open');
      if (r.ok) {
        const name = String(r.name || 'file.json');
        const done = await importText(name, String(r.text || ''));
        if (done.ok && !(AB() && await AB().adoptOpened(name, r.size, r.modified).catch(() => false))) await setSaveTarget('page');
      } else if (r.error) toast(`Couldn't open it: ${r.error}`, true);
      return;
    }
    const file = await pickImportFile();
    if (!file) return;
    const r = await importText(file.name, await file.text());
    // Save goes back to the file you opened, under the same name (case, spaces and dashes as they are):
    // in Downloads it's simply written over; elsewhere Chrome asks once to let it change the file.
    if (r.ok && !(AB() && await AB().adoptOpened(file.name, file.size, file.lastModified).catch(() => false))) {
      await handleSet(openedHandle);
      await setSaveTarget('handle');
    }
  }
  async function importText(name, text) {
    let data;
    try { data = JSON.parse(text); }
    catch (_) { const error = `"${name}" isn't a valid JSON file.`; toast(error, true); return { ok: false, error }; }
    if (!isBackup(data)) {
      const error = `"${name}" isn't a My YouTube Guitar Companion file (a .json from File ▸ Save).`;
      toast(error, true); return { ok: false, error };
    }
    const nv = await restoreData(data);
    rememberName(name);
    toast(`Opened ${name} (${nv} song${nv === 1 ? "" : "s"})`);
    return { ok: true };
  }
  const isBackup = (data) => !!data && typeof data === 'object' && APP_NAMES.includes(data.app);
  /** Read a backup (File ▸ Open, File ▸ Recover) into this browser. Returns the number of videos. */
  async function restoreData(data) {
    if (history.timer) commit();
    await flushSave();

    const items = {};
    let nv = 0;
    const notes = data.notes && typeof data.notes === 'object' ? data.notes : {};
    for (const [id, note] of Object.entries(notes)) {
      if (!note || typeof note.html !== 'string' || !ID_RE.test(id)) continue;
      items[NOTE_PREFIX + id] = { title: String(note.title || '').slice(0, 300), html: sanitize(note.html), updated: Number(note.updated) || Date.now() };
    }
    const loops = data.loops && typeof data.loops === 'object' ? data.loops : {};
    for (const [id, x] of Object.entries(loops)) {
      if (ID_RE.test(id)) items[`loops:${id}`] = cleanLoops(x);
    }
    const videos = { ...(((await store.get('videos')) || {}).videos || {}) };
    const inVideos = data.videos && typeof data.videos === 'object' ? data.videos : {};
    for (const [id, v] of Object.entries(inVideos)) {
      if (!/^[\w-]{6,20}$/.test(id) || !v || typeof v !== 'object') continue;
      const n = items[`loops:${id}`] ? items[`loops:${id}`].loops.length : num(v.loops, 0, 500, 0);
      videos[id] = { title: String(v.title || id).slice(0, 300), savedAt: num(v.savedAt, 0, 9e15, Date.now()), loops: n };
      nv++;
    }
    items.videos = videos;
    const st = data.settings || {};
    if (st.mode === 'docked' || st.mode === 'window') items.mode = st.mode;
    if (Number(st.dockWidth) > 0) items.dockWidth2 = Math.round(num(st.dockWidth, 340, 900, 640));
    // Tab sections, per song
    if (data.tabs && typeof data.tabs === 'object' && window.FretTabs) {
      for (const [id, list] of Object.entries(data.tabs).slice(0, 2000)) {
        if (!(ID_RE.test(id) || id === '_general') || !Array.isArray(list)) continue;
        items[`tabs:${id}`] = list.slice(0, 200).map(window.FretTabs.cleanTab).filter(Boolean);
      }
    }
    // Strum patterns, per song
    if (data.strums && typeof data.strums === 'object' && window.FretStrums) {
      for (const [id, list] of Object.entries(data.strums).slice(0, 2000)) {
        if (!(ID_RE.test(id) || id === '_general') || !Array.isArray(list)) continue;
        items[`strums:${id}`] = list.slice(0, 200).map(window.FretStrums.cleanStrum).filter(Boolean);
      }
    }
    // Song Info, per song
    if (data.info && typeof data.info === 'object' && window.FretSongInfo) {
      for (const [id, x] of Object.entries(data.info).slice(0, 2000)) {
        if (ID_RE.test(id)) items[`info:${id}`] = window.FretSongInfo.cleanInfo(x);
      }
    }
    // Scales: your own scales (merged with yours)
    const sc = data.scales && typeof data.scales === 'object' ? data.scales : null;
    if (sc && window.FretScales && Array.isArray(sc.custom)) {
      const S = window.FretScales;
      const mine = (((await store.get('customScales')) || {}).customScales || []).map(S.cleanScale).filter(Boolean);
      for (const c of sc.custom.map(S.cleanScale).filter(Boolean)) if (!mine.some((m) => m.name === c.name && m.iv.join() === c.iv.join())) mine.push(c);
      items.customScales = mine.slice(0, 300);
    }
    // Chords: custom chords (merged with yours), fingering choices, each song's toolbox
    const ch = data.chords && typeof data.chords === 'object' ? data.chords : null;
    if (ch && window.FretChords) {
      const F = window.FretChords;
      const mine = (((await store.get('customChords')) || {}).customChords || []).map(F.cleanCustom).filter(Boolean);
      const same = (a, b) => a.name === b.name && a.frets.join() === b.frets.join();
      for (const c of (Array.isArray(ch.custom) ? ch.custom : []).map(F.cleanCustom).filter(Boolean)) if (!mine.some((m) => same(m, c))) mine.push(c);
      items.customChords = mine.slice(0, 500);
      if (ch.prefs && typeof ch.prefs === 'object') {
        const prefs = {};
        for (const [k, v] of Object.entries(ch.prefs).slice(0, 500)) if (typeof k === 'string' && k.length <= 20 && Number.isInteger(v) && v >= 0 && v < 100) prefs[k] = v;
        items.chordPrefs = prefs;
      }
      for (const [id, list] of Object.entries(ch.toolbox && typeof ch.toolbox === 'object' ? ch.toolbox : {})) {
        if (ID_RE.test(id) || id === '_general') items[`toolbox:${id}`] = F.cleanToolbox(list);
      }
      for (const [id, t] of Object.entries(ch.tunings && typeof ch.tunings === 'object' ? ch.tunings : {}).slice(0, 2000)) {
        const x = F.cleanTuning(t);
        if (x && (ID_RE.test(id) || id === '_general')) items[`tuning:${id}`] = x;
      }
      for (const [id, v] of Object.entries(ch.instruments && typeof ch.instruments === 'object' ? ch.instruments : {}).slice(0, 2000)) {
        if ((ID_RE.test(id) || id === '_general') && F.INSTRUMENTS.some((x) => x.id === v)) items[`instrument:${id}`] = v;
      }
      for (const [id, v] of Object.entries(ch.capos && typeof ch.capos === 'object' ? ch.capos : {}).slice(0, 2000)) {
        if ((ID_RE.test(id) || id === '_general') && Number.isInteger(v) && v >= 0 && v <= 12) items[`capo:${id}`] = v;
      }
      for (const [id, v] of Object.entries(ch.times && typeof ch.times === 'object' ? ch.times : {}).slice(0, 2000)) {
        if ((ID_RE.test(id) || id === '_general') && [2, 3, 4, 6, 12].includes(v)) items[`time:${id}`] = v;
      }
      if (typeof ch.lefty === 'boolean') items.lefty = ch.lefty;
    }
    await store.set(items);

    // Reload what's on screen from the opened file: the video being shown, or the one still
    // loading (on start-up the backup can be read in while the playing video is loading).
    await loadChain;
    const showing = wantedVideo !== undefined ? wantedVideo : (currentVideo === GENERAL ? null : currentVideo);
    currentVideo = null;
    await loadVideo(showing);
    window.dispatchEvent(new Event('mygc:data-changed'));
    return nv;
  }

  const openFile = () => { closeMenus(); importFile().catch((e) => toast(`Couldn't open it: ${e.message}`, true)); };

  async function savePdf() {
    closeMenus();
    if (history.timer) commit();
    const name = window.FretPDF.fileName(currentTitle);
    // Ask where first (the folder is remembered), then create the PDF.
    const handle = await window.FretPDF.pickSaveLocation(name);
    if (handle === false) return;
    toast('Creating PDF…');
    try {
      const blob = await window.FretPDF.build(editor, { title: currentTitle || 'My YouTube Guitar Companion' });
      const saved = await window.FretPDF.save(blob, name, handle);
      toast(handle ? `Saved ${saved}` : 'Choose where to save the PDF');
    } catch (e) {
      toast(`Save failed: ${e.message}`, true);
    }
  }

  async function openPreview(print = false) {
    closeMenus();
    if (history.timer) commit();
    await flushSave();
    if (!hasChrome) return;
    chrome.runtime.sendMessage({ type: 'mygc:openPreview', note: currentVideo || GENERAL, print });
  }

  /** Print: Chrome's print dialog (with its own preview) for the notes. */
  async function printNotes() {
    closeMenus();
    if (history.timer) commit();
    await flushSave();
    document.documentElement.classList.add('printing');
    setTimeout(() => {
      try { window.print(); } finally { document.documentElement.classList.remove('printing'); }
    }, 30);
  }

  function openHelp() {
    closeMenus();
    if (hasChrome) chrome.runtime.sendMessage({ type: 'mygc:openHelp' });
  }

  async function exitApp() {
    closeMenus();
    if (history.timer) commit();
    await flushSave();
    if (DOCKED) toParent({ mygc: 'close' });
    else if (window.top !== window && hasChrome) chrome.windows.getCurrent().then((w) => chrome.windows.remove(w.id)).catch(() => {});
    else window.close();
  }

  function toggleDock() {
    closeMenus();
    $('dockBtn').click();
  }

  // ----- Zoom (editor text only; remembered) -----
  const ZOOMS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  let zoom = 1;
  function setZoom(z, announce = true) {
    zoom = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100));
    editor.style.zoom = zoom === 1 ? '' : String(zoom);
    store.set({ zoom });
    if (announce) toast(`Zoom ${Math.round(zoom * 100)}%`);
  }

  const zoomIn = () => { closeMenus(); setZoom(ZOOMS.find((z) => z > zoom + 0.001) || ZOOMS[ZOOMS.length - 1]); };
  const zoomOut = () => { closeMenus(); setZoom([...ZOOMS].reverse().find((z) => z < zoom - 0.001) || ZOOMS[0]); };

  // ----- About -----
  const ABOUT = {
    author: 'John L. Whiteman',
    website: 'https://github.com/johnlwhiteman/my-youtube-guitar-companion',
  };
  function showAbout() {
    closeMenus();
    const m = hasChrome ? chrome.runtime.getManifest() : { version: '', description: '' };
    $('aboutVersion').textContent = `Version ${m.version}`;
    $('aboutDesc').textContent = m.description;
    $('aboutAuthor').textContent = ABOUT.author;
    const site = $('aboutWebsite');
    site.textContent = '';
    if (ABOUT.website) {
      const a = document.createElement('a');
      a.href = ABOUT.website; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = ABOUT.website.replace(/^https?:\/\//, '');
      site.appendChild(a);
    } else site.textContent = '—';
    $('aboutModal').hidden = false;
    $('aboutOk').focus();
  }
  function hideAbout() { $('aboutModal').hidden = true; restoreSelection(); }
  $('aboutOk').addEventListener('click', hideAbout);
  $('aboutModal').addEventListener('mousedown', (e) => { if (e.target === $('aboutModal')) hideAbout(); });
  $('aboutModal').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); hideAbout(); } });

  // ----- Menus -----
  const ICON = {
    open: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    exportJson: '<svg viewBox="0 0 24 24"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 21h14"/></svg>',
    preview: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    print: '<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    exit: '<svg viewBox="0 0 24 24"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
    dock: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/><path d="M8 9l3 3-3 3"/></svg>',
    undock: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
    zoomIn: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6M11 8v6"/></svg>',
    zoomOut: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17.2h.01"/></svg>',
    about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
  };
  const isMac = /Mac/.test(navigator.platform);
  const key = (k) => (isMac ? '⌘' : 'Ctrl+') + k;
  const sep = () => { const d = document.createElement('div'); d.className = 'menu-sep'; return d; };

  // File: Open / Save / Save As (all your songs, as one .json file),
  // Export (this song's notes as a PDF or a Word document), Preview, Print, Exit.
  const WORD_ICON = '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M7.5 12l1.5 6 1.5-4.5 1.5 4.5 1.5-6" stroke-width="1.4"/></svg>';
  const PDF_ICON = '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 17v-4h1.5a1.2 1.2 0 0 1 0 2.4H8M13 13v4h1a2 2 0 0 0 0-4zM18 13h-2v4M16 15h1.5" stroke-width="1.2"/></svg>';
  builders.fileMenu = (menu) => {
    const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    menu.append(
      item({ html: `${ICON.open}<span>Open…</span>`, hint: key('O'), onPick: openFile }),
      item({ html: `${ICON.save}<span>Save</span>`, hint: key('S'), onPick: () => saveAll(false).catch((e) => toast(e.message, true)) }),
      item({ html: `${ICON.save}<span>Save As…</span>`, hint: key('Shift+S'), onPick: () => saveAll(true).catch((e) => toast(e.message, true)) }),
      sep(),
      item({
        html: `${ICON.exportJson}<span>Export</span>`,
        sub: (m) => {
          m.appendChild(item({ html: `${PDF_ICON}<span>PDF</span>`, hint: '.pdf', onPick: savePdf }));
          if (window.FretDocx) m.appendChild(item({ html: `${WORD_ICON}<span>Word Document</span>`, hint: '.docx', onPick: () => { closeMenus(); window.FretDocx.save(); } }));
        },
      }),
      item({ html: `${ICON.preview}<span>Preview</span>`, onPick: () => openPreview(false) }),
      item({ html: `${ICON.print}<span>Print…</span>`, hint: key('P'), onPick: printNotes }),
      sep(),
      item({ html: `${ICON.exit}<span>Exit</span>`, onPick: exitApp }),
    );
  };
  // Show/hide items other modules add to View (Chords, Loops), with a check mark.
  const viewToggles = [];
  builders.viewMenu = (menu) => {
    menu.append(
      item({ html: `${ICON.zoomIn}<span>Zoom In</span>`, hint: key('='), onPick: zoomIn }),
      item({ html: `${ICON.zoomOut}<span>Zoom Out</span>`, hint: key('−'), onPick: zoomOut }),
    );
    // Things other parts switch on and off from here (Chords On The Video), with a check mark.
    // Grouped by .group (sections, then Chords On The Video), a line between groups.
    let lastGroup = null;
    viewToggles.slice().sort((a, b) => (a.order ?? 100) - (b.order ?? 100)).forEach((t) => {
      const g = t.group || 'other';
      if (g !== lastGroup) { menu.appendChild(sep()); lastGroup = g; }
      // (greyed out when it has nothing to show, e.g. no chords in the notes yet)
      const off = typeof t.enabled === 'function' && !t.enabled();
      menu.appendChild(item({ html: `${t.icon || ''}<span>${t.label}</span>`, selected: !!t.get(), disabled: off, hint: off && t.offHint ? t.offHint : '', onPick: () => t.set(!t.get()) }));
    });
  };
  // Day / Night / System: the icon at the top right
  builders.themeMenu = (menu) => {
    menu.append(
      item({ html: '<span>Day</span>', selected: themeMode === 'light', onPick: () => { closeMenus(); setTheme('light'); } }),
      item({ html: '<span>Night</span>', selected: themeMode === 'dark', onPick: () => { closeMenus(); setTheme('dark'); } }),
      item({ html: '<span>System</span>', selected: themeMode === 'system', onPick: () => { closeMenus(); setTheme('system'); } }),
    );
  };
  builders.helpMenu = (menu) => {
    menu.append(
      item({ html: `${ICON.help}<span>Help</span>`, hint: 'F1', onPick: openHelp }),
      item({ html: `${ICON.about}<span>About My YouTube Guitar Companion</span>`, onPick: showAbout }),
    );
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') { e.preventDefault(); openHelp(); return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'o' && !e.shiftKey) { e.preventDefault(); openFile(); }
    else if (k === 's' && !e.shiftKey) { e.preventDefault(); saveAll(false); }
    else if (k === 's' && e.shiftKey) { e.preventDefault(); saveAll(true); }
    else if (k === 'p' && !e.shiftKey) { e.preventDefault(); printNotes(); }
    else if (k === '=' || k === '+') { e.preventDefault(); zoomIn(); }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomOut(); }
    else if (k === '0') { e.preventDefault(); setZoom(1); }
  });

  // ---------------------------------------------------------------------------
  // Start-up: find out which video we're on
  // ---------------------------------------------------------------------------
  async function init() {
    applyTheme();
    try {
      const { zoom: z } = await store.get('zoom');
      if (Number(z) > 0) setZoom(Number(z), false);
    } catch (_) {}
    resetHistory();

    // One-time move of the old single draft into "General notes".
    try {
      const { doc } = await store.get('doc');
      if (doc) {
        const k = NOTE_PREFIX + GENERAL;
        if (!(await store.get(k))[k]) await store.set({ [k]: { title: 'General notes', html: doc, updated: Date.now() } });
        await store.remove('doc');
      }
    } catch (_) {}

    const testVideo = params.get('v');
    if (DOCKED) {
      // Docked: the YouTube page (content script) tells us the video.
      window.addEventListener('message', (e) => {
        if (e.source !== window.parent || e.origin !== PARENT_ORIGIN) return;
        const d = e.data || {};
        if (d.mygc === 'video') loadVideo(d.videoId, d.title);
      });
      toParent({ mygc: 'ready' });
    } else if (hasChrome && !testVideo) {
      // Window: the background script tracks the YouTube tab.
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && msg.type === 'mygc:video') {
          if (msg.tabId != null) ytTabId = msg.tabId;
          loadVideo(msg.videoId, msg.title);
        }
      });
      const ask = async () => { try { return await chrome.runtime.sendMessage({ type: 'mygc:getContext' }); } catch (_) { return null; } };
      const ctx = await ask();
      if (ctx && ctx.tabId != null) ytTabId = ctx.tabId;
      await loadVideo(ctx && ctx.videoId, ctx && ctx.title);
      // Just opened, the window may not know its YouTube tab yet: ask again for a few seconds
      if (!(ctx && ctx.videoId)) {
        (async () => {
          for (let k = 0; k < 8; k++) {
            await new Promise((r) => setTimeout(r, k < 3 ? 400 : 1000));
            if (currentVideo && currentVideo !== GENERAL) return;       // a video arrived (mygc:video)
            const again = await ask();
            if (again && again.videoId) { if (again.tabId != null) ytTabId = again.tabId; loadVideo(again.videoId, again.title); return; }
          }
        })();
      }
    } else {
      await loadVideo(testVideo);
    }
  }
  // Shared with loops.js
  window.FretEditor = {
    DOCKED, hasChrome, store, toast, toParent, PARENT_ORIGIN, item, sep, builders, toggleMenu, closeMenus,
    placeCaret: caretTo, insertLines, insertImage, insertHtml, restoreSelection, transformText, asOneStep,
    caretRange: () => (savedRange && editor.contains(savedRange.commonAncestorContainer) ? savedRange.cloneRange() : null),
    addViewToggle: (t) => viewToggles.push(t),
    getTabId: () => ytTabId,
    getTitle: () => (currentVideo && currentVideo !== GENERAL ? currentTitle : ''),
    getNotes: () => editor.innerHTML,
    flushNotes: () => { if (history.timer) commit(); return flushSave(); },
    setLeaveHook: (fn) => { leaveHook = fn; },
    getVideo: () => (currentVideo && currentVideo !== GENERAL ? currentVideo : null),
    onVideo: (fn) => videoListeners.push(fn),
    loadVideo: (id, title) => loadVideo(id, title),   // switch the editor to a video (its link was replaced)
    backupData, restoreData, isBackup, pickImportFile,
  };

  init();
})();
