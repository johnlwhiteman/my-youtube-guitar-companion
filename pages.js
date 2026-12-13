/* My YouTube Guitar Companion · page breaks, keeping song sections together, Tidy,
 * and clean cut & paste.
 *
 * Edit ▸ Insert ▸ Page Break (Ctrl+Enter): the next line starts a new page when
 *        you print or save a PDF / Word document.
 * Edit ▸ Keep Sections Intact (on by default): a song section ([Verse 1],
 *        [Chorus] … down to the next label) isn't split between two pages: if it
 *        would be, it starts on a new page. A chord line always stays with its lyric.
 * Edit ▸ Tidy ▸ All, or one part: Remove Leading Spaces (lines that line up keep
 *        lining up), Remove Trailing Spaces (an empty line keeps its line, without
 *        its spaces), Align Chords (onto the words under them), and Remove Extra
 *        Empty Lines At The End (one is kept). One Undo puts it back.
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
  // Tidy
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
  const WS = /[  \t]/;
  const lineText = (b) => b.textContent.replace(/ /g, ' ');
  const leadOf = (b) => /^[ \t]*/.exec(lineText(b))[0].length;
  const has = (b, c) => b.classList && b.classList.contains(c);
  const isAligned = (b) => has(b, 'fn-chordline') || has(b, 'fn-lyric') || has(b, 'fn-tab') || has(b, 'fn-strum');
  // Take k characters off the start of a line (across its text nodes, keeping formatting)
  function dropLeading(b, k) {
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    while (k > 0 && w.nextNode()) {
      const t = w.currentNode, m = /^[  \t]*/.exec(t.data)[0].length, cut = Math.min(m, k);
      if (cut) { t.data = t.data.slice(cut); k -= cut; }
      if (t.data) break;
    }
  }

  // ----- the parts of Tidy Up (each one is also in Edit ▸ Tidy on its own) -----
  /** Spaces at the start of lines. Lines that line up with each other (a chord line and its
   *  lyric, the lines of a tab or strum pattern) lose only the spaces they all have, so they
   *  stay lined up. Returns how many lines changed. */
  function removeLeading() {
    let n = 0;
    const blocks = [...editor.children];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.tagName === 'HR' || isBlank(b)) continue;
      // a run of lines that must stay lined up
      const run = [b];
      if (isAligned(b)) {
        const kind = has(b, 'fn-tab') ? 'fn-tab' : has(b, 'fn-strum') ? 'fn-strum' : 'pair';
        let k = i + 1;
        while (k < blocks.length && !isBlank(blocks[k])) {
          const x = blocks[k];
          if (kind === 'pair' ? !(has(x, 'fn-lyric') || has(x, 'fn-chordline')) : !has(x, kind)) break;
          if (kind === 'pair' && has(x, 'fn-chordline') && run.some((r) => has(r, 'fn-lyric'))) break;   // the next pair
          run.push(x); k++;
        }
        i = k - 1;
      }
      const cut = Math.min(...run.map((x) => (isBlank(x) ? Infinity : leadOf(x))));
      if (cut > 0 && Number.isFinite(cut)) run.forEach((x) => { dropLeading(x, cut); n++; });
    }
    return n;
  }
  /** Spaces at the end of lines. An empty line with spaces on it keeps the line, without the spaces. */
  function removeTrailing() {
    let n = 0;
    for (const b of editor.children) {
      if (b.tagName === 'HR' || b.querySelector('img')) continue;
      if (!lineText(b).trim()) {                                    // empty (or only spaces): keep the line
        if (b.textContent.length && !isHead(b)) { b.textContent = ''; b.appendChild(document.createElement('br')); n++; }
        continue;
      }
      let t;
      while ((t = lastText(b)) && /[  \t]+$/.test(t.data)) { t.data = t.data.replace(/[  \t]+$/, ''); n++; if (t.data) break; t.remove(); }
    }
    return n;
  }
  /** Verse labels numbered 1, 2, 3 … from the top: [Verse 3] [Verse 1] → [Verse 1] [Verse 2].
   *  Works for [Verse 2], Verse 2, Verse 2:, (Verse 2) and an unnumbered [Verse]. */
  const VERSE_LBL = /^(\s*[[(]?\s*verse)(\s*(?:#|no\.?\s*)?\d*)(\s*[\])]?\s*:?\s*)$/i;
  function numberVerses() {
    let k = 0, n = 0;
    for (const b of editor.children) {
      if (isHead(b) || b.querySelector('img')) continue;
      const m = VERSE_LBL.exec(lineText(b));
      if (!m || !(isLabel(b) || window.FretSections && window.FretSections.isLabel(b))) continue;
      k++;
      const want = `${m[1]} ${k}${m[3]}`.replace(/^\s+/, '');
      if (lineText(b) === want) continue;
      const texts = []; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t;
      while ((t = w.nextNode())) texts.push(t);
      if (texts.length) { texts[0].data = want; texts.slice(1).forEach((x) => { x.data = ''; }); } else b.textContent = want;
      n++;
    }
    return { changed: n, verses: k };
  }
  /** Chords lined up with the words under them: a chord sitting over a space (or one
   *  column off a word) moves onto the start of the nearest word, and chords never run
   *  into each other. A chord placed in the middle of a word on purpose stays there. */
  function alignChords() {
    let n = 0;
    for (const b of [...editor.children]) {
      if (!has(b, 'fn-chordline')) continue;
      const ly = b.nextElementSibling;
      if (!ly || !has(ly, 'fn-lyric')) continue;
      const line = lineText(b), lyr = lineText(ly);
      const toks = []; const re = /\S+/g; let m;
      while ((m = re.exec(line))) toks.push({ text: m[0], at: m.index });
      if (!toks.length) continue;
      const isStart = (p) => p >= 0 && p < lyr.length && lyr[p] !== ' ' && (p === 0 || lyr[p - 1] === ' ');
      let moved = false;
      for (const t of toks) {
        const c = t.at;
        if (c >= lyr.length || isStart(c)) continue;
        const inWord = lyr[c] !== ' ' && c > 0 && lyr[c - 1] !== ' ';
        // nearest word start: one to the left, or up to two to the right (over a space: up to three)
        const tries = inWord ? [-1, 1] : [1, -1, 2, 3, -2];
        for (const d of tries) if (isStart(c + d)) { t.at = c + d; moved = true; break; }
      }
      // keep at least one space between chords
      for (let k = 1; k < toks.length; k++) {
        const min = toks[k - 1].at + toks[k - 1].text.length + 1;
        if (toks[k].at < min) { toks[k].at = min; moved = true; }
      }
      if (!moved) continue;
      let out = '';
      toks.forEach((t) => { out += ' '.repeat(Math.max(0, t.at - out.length)) + t.text; });
      if (out !== line.replace(/\s+$/, '')) { b.textContent = out; n++; }
    }
    return n;
  }
  /** Empty lines at the very end: one is fine, more go. */
  function trimEnd() {
    let n = 0;
    const blanks = [];
    for (let b = editor.lastElementChild; b && isBlank(b); b = b.previousElementSibling) blanks.push(b);
    blanks.slice(1).forEach((b) => { b.remove(); n++; });
    return n;
  }
  const chordsShowing = () => !(window.FretChords && window.FretChords.isLyricsOnly && window.FretChords.isLyricsOnly());

  /** Run one part (or all of them) as one Undo step, and say what changed. */
  function runTidy(which) {
    E.closeMenus();
    classify();
    const was = editor.innerHTML;
    const done = [];
    let verses = null;
    E.asOneStep(() => {
      const all = which === 'all';
      if (all || which === 'trailing') { if (removeTrailing()) done.push('trailing spaces'); }
      // chords onto their words first, then the spaces in front of both can go
      if ((all && chordsShowing()) || which === 'align') { classify(); if (alignChords()) done.push('chords lined up'); }
      if (all || which === 'leading') { classify(); if (removeLeading()) done.push('leading spaces'); classify(); }
      if (which === 'verses') { verses = numberVerses(); if (verses.changed) done.push('verse numbers'); }
      if (all || which === 'end') { if (trimEnd()) done.push('empty lines at the end'); }
    });
    classify();
    if (which === 'verses' && verses && !verses.verses) { E.toast('No verse labels in your notes (like [Verse 1]).'); return; }
    if (which === 'align' && !chordsShowing()) E.toast('Chords are hidden (View ▸ Lyrics Only): they were lined up anyway.');
    else E.toast(editor.innerHTML !== was ? `Tidied up: ${done.join(', ') || 'done'} (Undo puts it back)` : 'Already tidy');
  }
  const tidy = () => runTidy('all');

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
    const tidyItem = E.item({
      html: `${TIDY_ICON}<span>Tidy</span>`,
      sub: (m) => m.append(
        E.item({ html: '<span>All</span>', onPick: () => runTidy('all') }),
        E.sep(),
        E.item({ html: '<span>Remove Leading Spaces</span>', onPick: () => runTidy('leading') }),
        E.item({ html: '<span>Remove Trailing Spaces</span>', onPick: () => runTidy('trailing') }),
        E.item({ html: '<span>Align Chords</span>', onPick: () => runTidy('align') }),
        E.item({ html: '<span>Remove Extra Empty Lines At The End</span>', onPick: () => runTidy('end') }),
      ),
    });
    const brk = E.item({ html: `${BREAK_ICON}<span>Insert Page Break</span>`, hint: E.key ? E.key('Enter') : 'Ctrl+Enter', onPick: insertPageBreak });
    const keepItem = E.item({ html: `${KEEP_ICON}<span>Keep Sections Intact</span>`, selected: keep, onPick: () => { keep = !keep; E.store.set({ keepParts: keep }).catch(() => {}); E.closeMenus(); E.toast(keep ? 'Sections won’t be broken up: one that would be split between pages starts on a new page when you print or export.' : 'Sections can now be split between pages.'); } });
    // after "Lines Between Lyrics" (or at the end)
    const anchor = [...menu.children].find((x) => /Guess the Key/.test(x.textContent)) || [...menu.children].find((x) => /Lyrics Only/.test(x.textContent));
    if (anchor && anchor.nextSibling) { anchor.after(tidyItem, brk, keepItem); } else menu.append(tidyItem, brk, keepItem);
  };

  window.FretPages = { groups, mark, unmark, tidy, runTidy, removeLeading, removeTrailing, numberVerses, alignChords, keep: () => keep, isBreak };
})();
