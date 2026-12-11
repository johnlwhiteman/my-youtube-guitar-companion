/* My YouTube Guitar Companion · page breaks, keeping song sections together, Tidy Up,
 * and clean cut & paste.
 *
 * Edit ▸ Insert Page Break (Ctrl+Enter): the next line starts a new page when
 *        you print or save a PDF / Word document.
 * Edit ▸ Keep Song Sections On One Page (on by default): a song section ([Verse 1],
 *        [Chorus] … down to the next label) isn't split between two pages: if it
 *        would be, it starts on a new page. A chord line always stays with its lyric.
 * Edit ▸ Tidy Up: trailing spaces, stray spaces at the start of lines, extra empty
 *        lines, spaces inside [ labels ], empty formatting. One Undo puts it back.
 * Cut & paste: no stray space left at the start of a line, and a whole line
 *        pasted at the start of another goes in as its own line (no extra blank).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const editor = document.getElementById('editor');
  if (!E || !editor) return;

  const BREAK_ICON = '<svg viewBox="0 0 24 24"><path d="M6 3v5h12V3M6 21v-5h12v5"/><path d="M3 12h3M9 12h2M13 12h2M18 12h3"/></svg>';
  const KEEP_ICON = '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>';
  const TIDY_ICON = '<svg viewBox="0 0 24 24"><path d="M4 20l8-8"/><path d="M14 4l6 6-5 5-6-6z"/><path d="M3 15l2 2M6 12l1 1"/></svg>';
  const isBreak = (b) => b && b.tagName === 'HR' && b.classList.contains('fn-pagebreak');
  const isHead = (b) => /^H[1-6]$/.test(b.tagName);
  const isBlank = (b) => !isHead(b) && b.tagName !== 'HR' && !b.textContent.replace(/ /g, ' ').trim() && !b.querySelector('img, hr');
  const isLabel = (b) => b.classList.contains('fn-section');
  const classify = () => { if (window.FretChords && window.FretChords.classify) window.FretChords.classify(); };

  // ---------------------------------------------------------------------------
  // Page breaks
  // ---------------------------------------------------------------------------
  function insertPageBreak() {
    E.closeMenus();
    E.insertHtml('<hr class="fn-pagebreak">');
    E.toast('Page break: what follows starts on a new page when you print or save.');
  }
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); insertPageBreak(); }
  });

  // ---------------------------------------------------------------------------
  // Keep song sections on one page
  // ---------------------------------------------------------------------------
  let keep = true;
  E.store.get('keepParts').then((r) => { keep = !(r && r.keepParts === false); }).catch(() => {});
  const S = window.FretSections;
  const groups = (root = editor) => S.groups(root);
  // Print: each song section goes in a box that can't be split, so a section that would
  // run over the end of a page starts on the next one. Undone straight after printing.
  function mark(root = editor) {
    unmark(root);
    S.blocksToKeep(root, keep).forEach((g) => {
      if (g.length < 2) return;
      const box = document.createElement('div');
      box.className = 'fn-keepsec';
      g[0].before(box);
      g.forEach((b) => box.appendChild(b));
    });
  }
  function unmark(root = editor) {
    root.querySelectorAll(':scope > .fn-keepsec').forEach((box) => box.replaceWith(...box.childNodes));
  }
  window.addEventListener('beforeprint', () => { classify(); mark(); });
  window.addEventListener('afterprint', () => unmark());

  // ---------------------------------------------------------------------------
  // Tidy Up
  // ---------------------------------------------------------------------------
  function lastText(node) {
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let t = null;
    while (w.nextNode()) t = w.currentNode;
    return t;
  }
  function firstText(node) {
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.data) return w.currentNode;
    return null;
  }
  function tidy() {
    E.closeMenus();
    classify();
    let n = 0;
    const was = editor.innerHTML;
    E.asOneStep(() => {
      const blocks = [...editor.children];
      // 1. each line: trailing spaces; stray spaces at the start of text lines (not chords,
      //    tab, strum patterns, or a lyric lined up under chords); doubled spaces in text;
      //    [ labels ] written neatly; empty formatting
      for (const b of blocks) {
        if (b.tagName === 'HR' || isHead(b) && !b.textContent.trim()) continue;
        b.querySelectorAll('span, b, i, u, strong, em, font').forEach((s) => { if (!s.textContent && !s.querySelector('img, br') && !s.classList.contains('fn-loop')) { s.remove(); n++; } });
        let t;
        while ((t = lastText(b)) && /[  \t]+$/.test(t.data)) { const v = t.data.replace(/[  \t]+$/, ''); if (v === t.data) break; t.data = v; n++; if (v) break; }
        const fixed = b.classList.contains('fn-chordline') || b.classList.contains('fn-tab') || b.classList.contains('fn-strum') || b.classList.contains('fn-lyric');
        if (!fixed) {
          const f = firstText(b);
          if (f && /^[  \t]+/.test(f.data) && b.textContent.trim()) { f.data = f.data.replace(/^[  \t]+/, ''); n++; }
          if (!isLabel(b)) {
            const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) { const v = w.currentNode.data.replace(/([^ \u00a0])[ \u00a0]{2,}(?=[^ \u00a0])/g, '$1 '); if (v !== w.currentNode.data) { w.currentNode.data = v; n++; } }
          }
        }
        if (isLabel(b)) {
          const m = /^\s*\[\s*([^\]]*?)\s*\]\s*$/.exec(b.textContent.replace(/ /g, ' '));
          if (m && b.textContent !== `[${m[1]}]` && !b.querySelector('*')) { b.textContent = `[${m[1]}]`; n++; }
        }
      }
      // 2. empty lines: none at the top (under the title) or the bottom, none right under a
      //    label, at most one in a row, and one before each section label
      const all = [...editor.children];
      const content = all.filter((b) => !isBlank(b));
      const before = new Map();               // block → empty lines wanted before it
      for (let i = 0; i < content.length; i++) {
        const b = content[i], prev = content[i - 1];
        if (!prev || isHead(prev) || isBreak(prev) || isBreak(b)) { before.set(b, 0); continue; }
        if (isLabel(prev)) { before.set(b, 0); continue; }
        if (isLabel(b)) { before.set(b, 1); continue; }
        // otherwise keep one empty line if there was at least one
        let had = 0, x = b.previousElementSibling;
        while (x && isBlank(x)) { had++; x = x.previousElementSibling; }
        before.set(b, Math.min(1, had));
      }
      all.filter(isBlank).forEach((b) => { b.remove(); n++; });
      for (const b of content) {
        for (let k = 0; k < (before.get(b) || 0); k++) { const p = document.createElement('p'); p.appendChild(document.createElement('br')); b.before(p); n--; }
      }
    });
    classify();
    E.toast(editor.innerHTML !== was ? 'Tidied up: spaces and empty lines (Undo puts them back)' : 'Already tidy');
  }

  // ---------------------------------------------------------------------------
  // Cut & paste without stray spaces
  // ---------------------------------------------------------------------------
  const SP = /[  ]/;
  function caretInfo() {
    const s = getSelection();
    if (!s.rangeCount || !s.isCollapsed) return null;
    const r = s.getRangeAt(0);
    if (!editor.contains(r.startContainer)) return null;
    const block = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement).closest('#editor > *');
    if (!block) return null;
    const pre = document.createRange(); pre.selectNodeContents(block); pre.setEnd(r.startContainer, r.startOffset);
    const post = document.createRange(); post.selectNodeContents(block); post.setStart(r.startContainer, r.startOffset);
    return { block, before: pre.toString(), after: post.toString() };
  }
  // After a cut: a space left at the start of the line, or two spaces left side by side, goes.
  editor.addEventListener('cut', () => {
    setTimeout(() => {
      const c = caretInfo();
      if (!c || c.block.classList.contains('fn-chordline') || c.block.classList.contains('fn-tab')) return;
      const atStart = !c.before.length;
      // a plain text line (not lined up under chords) never starts with spaces
      if (atStart && !c.block.classList.contains('fn-lyric') && /^[ \u00a0]+\S/.test(c.after)) {
        const k = /^[ \u00a0]+/.exec(c.after)[0].length;
        for (let i = 0; i < k; i++) document.execCommand('forwardDelete');
        return;
      }
      if ((atStart && SP.test(c.after[0] || '') && !SP.test(c.after[1] || ''))
        || (!atStart && SP.test(c.before[c.before.length - 1]) && SP.test(c.after[0] || '') && !SP.test(c.after[1] || ''))) {
        document.execCommand('forwardDelete');
      }
    }, 0);
  });
  // Paste: trailing line breaks don't add an empty line; a single stray space before
  // the text at the start of a line is dropped (several spaces line chords up, so they stay).
  editor.addEventListener('paste', (e) => {
    const raw = e.clipboardData && e.clipboardData.getData('text/plain');
    if (raw == null) return;
    let text = raw.replace(/\r\n?/g, '\n');
    const c = caretInfo();
    const wholeLines = /\n$/.test(text);
    text = text.replace(/\n+$/, '');
    if (c && !c.before.length) {
      text = text.replace(/^[  ](?=[^  ])/, '');
      if (wholeLines && c.after.length) text += '\n';     // a whole line pasted before a line: its own line
    }
    if (text === raw) return;                            // nothing to fix: the usual paste
    e.preventDefault();
    e.stopImmediatePropagation();
    document.execCommand('insertText', false, text);
  }, true);

  // ---------------------------------------------------------------------------
  // Edit menu
  // ---------------------------------------------------------------------------
  const prev = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prev) prev(menu);
    const tidyItem = E.item({ html: `${TIDY_ICON}<span>Tidy Up</span>`, onPick: tidy });
    const brk = E.item({ html: `${BREAK_ICON}<span>Insert Page Break</span>`, hint: E.key ? E.key('Enter') : 'Ctrl+Enter', onPick: insertPageBreak });
    const keepItem = E.item({ html: `${KEEP_ICON}<span>Keep Song Sections On One Page</span>`, selected: keep, onPick: () => { keep = !keep; E.store.set({ keepParts: keep }).catch(() => {}); E.closeMenus(); E.toast(keep ? 'Song sections stay on one page: one that would be split starts on a new page when you print or save.' : 'Song sections can now be split between pages.'); } });
    // after "Lines Between Lyrics" (or at the end)
    const anchor = [...menu.children].find((x) => /Guess the Key/.test(x.textContent)) || [...menu.children].find((x) => /Lyrics Only/.test(x.textContent));
    if (anchor && anchor.nextSibling) { anchor.after(tidyItem, brk, keepItem); } else menu.append(tidyItem, brk, keepItem);
  };

  window.FretPages = { groups, mark, unmark, tidy, keep: () => keep, isBreak };
})();
