/* My YouTube Guitar Companion · Edit menu items, the Section dropdown, View ▸ Chords/Tabs Only, and
 * the right-click menu in the notes.
 *
 * Edit ▸ Insert ▸ Chord (opens the Chords Editor) · Loop ▸ · Tab ▸ · Strum ▸ · Chorus · Verse ▸ ·
 *        Song Details · Section ▸ (editmenu.js puts them under an Insert heading)
 * Edit ▸ Lines Between ▸ Lyrics: None/One/Two · Sections: None/One/Two/Three
 * Edit ▸ Transformations ▸ Lowercase · Uppercase · Capitalize (selection, or everything)
 * Section dropdown: the labels, [Chords], then the same Insert items, then Renumber Verses.
 * Right-click in the notes: My YouTube Guitar Companion ▸ Insert Chord · Loop · Tab (background.js builds it).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const editorEl = document.getElementById('editor');
  const ICON = {
    chordEd: '<svg viewBox="0 0 24 24" class="edicon"><path d="M3 3h11M3 3v13M6.7 3v13M10.3 3v13M14 3v7M3 7.5h11M3 12h7" class="ln"/><circle cx="6.7" cy="9.7" r="2.1" class="dot root"/><circle cx="10.3" cy="5.2" r="2.1" class="dot"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>',
    scaleEd: '<svg viewBox="0 0 24 24" class="edicon"><path d="M1.5 3.5h17M1.5 9h17M1.5 14.5h10M7 2v14M13 2v9" class="ln"/><circle cx="4" cy="14.5" r="1.9" class="dot root"/><circle cx="4" cy="9" r="1.9" class="dot"/><circle cx="10" cy="9" r="1.9" class="dot"/><circle cx="10" cy="3.5" r="1.9" class="dot"/><circle cx="16" cy="3.5" r="1.9" class="dot"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>',
    tabEd: '<svg viewBox="0 0 24 24" class="edicon"><path d="M2 4.5h15M2 10h15M2 15.5h9" class="ln"/><text x="6.5" y="7.2" text-anchor="middle" class="dg">3</text><text x="12.5" y="12.7" text-anchor="middle" class="dg">5</text><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>',
    loop: '<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loops = () => (window.FretLoops ? window.FretLoops.list() : []);
  const tabs = () => (window.FretTabs ? window.FretTabs.list() : []);

  // Where the cursor was in the notes before the menu opened
  const caret = () => E.caretRange();
  // At your cursor, or right after the chord you were pointing at (if you haven't clicked or typed since)
  const insertChord = () => {
    const after = window.FretChords && window.FretChords.hoverInsert ? window.FretChords.hoverInsert() : null;
    if (!after) E.placeCaret(caret());
    window.FretChordLib.open({ once: true, insertAfter: after });
  };
  const insertLoop = (id) => window.FretLoops.insert(id, caret());
  const insertTab = (id) => window.FretTabs.insertSaved(id, caret());
  const strums = () => (window.FretStrums ? window.FretStrums.list() : []);
  const insertStrum = (id) => window.FretStrums.insertSaved(id, caret());
  const STRUM_ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M5 3v11M2.5 11.5L5 14l2.5-2.5" class="ln"/><path d="M12 14V3M9.5 5.5L12 3l2.5 2.5" class="ln"/><path d="M17 4l4 4M21 4l-4 4" class="ln"/></svg>';

  // Section labels, like Ultimate Guitar: [Intro], [Verse], [Verse 2], [Chorus] …
  // Verse # is the next verse number in these notes.
  function nextVerse() {
    let max = 0;
    editorEl.querySelectorAll('p, div, h1, h2, h3').forEach((b) => {
      const m = /^\s*\[\s*verse\s*(\d+)\s*\]/i.exec(b.textContent);
      if (m) max = Math.max(max, +m[1]);
    });
    if (!max && [...editorEl.querySelectorAll('p, div')].some((b) => /^\s*\[\s*verse\s*\]/i.test(b.textContent))) max = 1;
    return max + 1;
  }
  // A new verse label gets its number in order: the verses after it move up one.
  const insertSection = (label) => { E.insertLines([`[${label}]`, ''], caret()); if (/^verse/i.test(label)) setTimeout(() => renumberVerses({ quiet: true }), 0); };
  // [Verse], [Verse 2], [Verse #] … (with or without a comment after it on the line)
  const VERSE_RE = /^\s*\[\s*verse\s*(?:#|no\.?|\d+)?\s*\]/i;
  const VERSE_IN = /\[\s*verse\s*(?:#|no\.?|\d+)?\s*\]/i;
  /** Number every verse label in order: [Verse 1], [Verse 2] … (unnumbered or wrong ones too). One undo step. */
  function renumberVerses({ quiet = false } = {}) {
    if (!quiet) E.closeMenus();
    const labels = [...editorEl.querySelectorAll('p, div, h1, h2, h3, h4')].filter((b) => !b.querySelector('p, div') && VERSE_RE.test(b.textContent));
    if (!labels.length) { if (!quiet) E.toast('No verse labels in your notes: add one with Insert Section ▸ [Verse #].'); return; }
    let changed = 0;
    E.asOneStep(() => {
      labels.forEach((b, k) => {
        const want = `[Verse ${k + 1}]`;
        const cur = VERSE_RE.exec(b.textContent)[0].trim();
        if (cur === want) return;
        // Keep the label's own formatting and any comment after it: rewrite just the [Verse …] text.
        const texts = []; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) texts.push(n);
        const one = texts.find((x) => VERSE_IN.test(x.data));
        if (one) one.data = one.data.replace(VERSE_IN, want);
        else if (texts.length) { texts[0].data = want; texts.slice(1).forEach((x) => { x.data = ''; }); } else b.textContent = want;
        changed++;
      });
    });
    if (quiet) return;
    E.toast(changed ? `Renumbered ${changed} verse${changed === 1 ? '' : 's'} (${labels.length} in all)` : `Your ${labels.length} verse${labels.length === 1 ? ' is' : 's are'} already numbered 1–${labels.length}`);
  }
  // ---------------------------------------------------------------------------
  // Insert Chorus / Insert Verse ▸ Verse 1, Verse 2 …: a copy of that part of the song
  // (its label and every line down to the next label) at the cursor. There once the
  // chorus or a verse has been written.
  // ---------------------------------------------------------------------------
  const isLbl = (b) => b.classList.contains('fn-section') || (window.FretSections && window.FretSections.isLabel(b));
  const blankBlock = (b) => !/^H[1-6]$/.test(b.tagName) && b.tagName !== 'HR' && !b.textContent.replace(/\u00a0/g, ' ').trim() && !b.querySelector('img, hr');
  function songParts() {
    if (window.FretChords && window.FretChords.classify) window.FretChords.classify();
    const kids = [...editorEl.children], parts = [];
    for (let i = 0; i < kids.length; i++) {
      if (!isLbl(kids[i])) continue;
      const blocks = [kids[i]];
      for (let k = i + 1; k < kids.length && !isLbl(kids[k]) && !/^H[1-6]$/.test(kids[k].tagName) && kids[k].tagName !== 'HR'; k++) blocks.push(kids[k]);
      while (blocks.length > 1 && blankBlock(blocks[blocks.length - 1])) blocks.pop();
      if (blocks.length < 2) continue;                         // just a label: nothing written yet
      parts.push({ label: blocks[0].textContent.replace(/\u00a0/g, ' ').trim(), blocks });
    }
    const chorus = parts.find((p) => /chorus/i.test(p.label) && !/pre|post/i.test(p.label)) || null;
    const seen = new Set();
    const verses = parts.filter((p) => /verse/i.test(p.label) && !seen.has(p.label.toLowerCase()) && seen.add(p.label.toLowerCase()));
    return { chorus, verses };
  }
  function insertPart(part) {
    E.closeMenus();
    if (!part) return;
    const r = caret();
    let at = r ? r.startContainer : null;
    while (at && at.parentNode !== editorEl) at = at.parentNode;
    const clones = part.blocks.map((b) => b.cloneNode(true));
    E.asOneStep(() => {
      const blank = () => { const p = document.createElement('p'); p.appendChild(document.createElement('br')); return p; };
      let after;
      if (!at) { if (editorEl.lastElementChild && !blankBlock(editorEl.lastElementChild)) editorEl.appendChild(blank()); clones.forEach((c) => editorEl.appendChild(c)); after = clones[clones.length - 1]; }
      else if (blankBlock(at)) {
        const pv = at.previousElementSibling;
        if (pv && !blankBlock(pv) && !/^H[1-6]$/.test(pv.tagName)) at.before(blank());      // an empty line between parts
        clones.forEach((c) => at.before(c)); after = clones[clones.length - 1];
      }
      else { const b0 = blank(); at.after(b0); b0.after(...clones); after = clones[clones.length - 1]; }
      if (!after.nextElementSibling || !blankBlock(after.nextElementSibling)) after.after(blank());
      const nx = after.nextElementSibling;
      const rr = document.createRange(); rr.setStart(nx, 0); rr.collapse(true);
      const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(rr);
    });
    if (window.FretChords && window.FretChords.classify) window.FretChords.classify();
    clones[0].scrollIntoView({ block: 'nearest' });
    if (/verse/i.test(part.label)) renumberVerses({ quiet: true });     // the copy gets its own number; later verses move up
    E.toast(`${part.label} inserted (${part.blocks.length - 1} line${part.blocks.length === 2 ? '' : 's'})`);
  }

  // Space the whole song evenly: `n` empty lines between lines of lyrics (a chord line
  // stays right over its lyric), n + 1 before each section label, none right under a
  // label, and none inside a tab, a strum pattern or a row of pictures. One Undo puts it back.
  // View ▸ Lines Between Lyrics / Lines Between Sections: remembered, and used together
  let spacing = { lyrics: 1, sections: 2 };
  E.store.get('spacing').then((r) => { const v = r && r.spacing; if (v && Number.isInteger(v.lyrics) && Number.isInteger(v.sections)) spacing = v; }).catch(() => {});
  function setSpacing(patch) {
    spacing = { ...spacing, ...patch };
    E.store.set({ spacing }).catch(() => {});
    spaceLines(spacing.lyrics, spacing.sections);
  }
  function spaceLines(n, sec = n + 1) {
    E.closeMenus();
    if (window.FretChords && window.FretChords.classify) window.FretChords.classify();
    const all = [...editorEl.children];
    const isBlank = (b) => !/^H[1-6]$/.test(b.tagName) && b.tagName !== 'HR' && !b.textContent.trim() && !b.querySelector('img, hr');
    const content = all.filter((b) => !isBlank(b));
    if (!content.length) { E.toast('Nothing to space yet.'); return; }
    const kind = (b) => {
      if (/^H[1-6]$/.test(b.tagName)) return 'head';
      if (b.classList.contains('fn-details')) return 'details';
      const c = b.classList;
      if (c.contains('fn-section')) return 'section';
      if (c.contains('fn-chordline')) return 'chord';
      if (c.contains('fn-tab')) return 'tab';
      if (c.contains('fn-strum')) return 'strum';
      if (b.querySelector('img') && !b.textContent.trim()) return 'pic';
      return 'text';
    };
    const gapBefore = (prev, cur) => {
      const a = kind(prev), k = kind(cur);
      if (a === 'head') return 0;
      if (a === 'details') return 1;                                   // one empty line under the details line
      if (k === 'section') return sec;
      if (a === 'section' || a === 'chord') return 0;              // a label over its part, a chord over its words
      if (a === k && (k === 'tab' || k === 'strum' || k === 'pic')) return 0;
      return n;
    };
    let changed = 0;
    E.asOneStep(() => {
      all.filter(isBlank).forEach((b) => { b.remove(); changed++; });
      for (let i = 1; i < content.length; i++) {
        const g = gapBefore(content[i - 1], content[i]);
        for (let k = 0; k < g; k++) { const p = document.createElement('p'); p.appendChild(document.createElement('br')); content[i].before(p); changed++; }
      }
    });
    const words = ['No', 'One', 'Two', 'Three'];
    E.toast(`${words[n]} empty line${n === 1 ? '' : 's'} between lyrics; ${words[sec].toLowerCase()} before each section`);
  }
  // Edit ▸ Song ▸ Key Guesser, Tools ▸ Key Guesser: from the chords in your notes
  E.showKey = () => showKey();
  function showKey() {
    E.closeMenus();
    const g = window.FretChords.guessKey();
    if (!g) { E.toast('No chords yet: write them over your lyrics (like  G   D   Em   C), then try again.'); return; }
    let ov = document.getElementById('keyGuess');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'keyGuess'; ov.className = 'cl-overlay kg-overlay';
      ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov.hidden = true; });
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); ov.hidden = true; } });
      document.body.appendChild(ov);
    }
    const sure = g.sure > 0.5 ? 'Very likely' : g.sure > 0.2 ? 'Likely' : 'Maybe';
    // already in the notes (a Key: line, or the details line's Key …)? Then there's nothing to add.
    const hasKey = [...editorEl.children].some((b) => /(^|,)\s*key\s*:?\s+[A-G]/i.test(b.textContent.replace(/\u00a0/g, ' ')) && b.textContent.length < 160 && !b.classList.contains('fn-lyric'));
    ov.innerHTML = `
      <div class="cl-win kg-win" role="dialog" aria-modal="true" aria-label="Key Guesser" tabindex="-1">
        <div class="cl-head"><span class="cl-title">Key Guesser</span><button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="kg-body">
          <div class="kg-sure">${sure}</div>
          <div class="kg-key">${esc(g.key.name)}</div>
          ${g.capo ? `<div class="kg-capo">With the capo on fret ${g.capo}, it sounds in <b>${esc(g.sounds)}</b>.</div>` : ''}
          ${g.others.length ? `<div class="kg-also">Could also be ${g.others.map((o) => `<b>${esc(o.name)}</b>`).join(' or ')}</div>` : ''}
          <div class="kg-from">From ${g.count} chord${g.count === 1 ? '' : 's'} in your notes: ${g.chords.map(esc).join(' · ')}</div>
          <div class="kg-acts">${hasKey ? '' : '<button class="cl-btn primary kg-add" type="button" title="Put a Key: line under the title">Add To Editor</button>'}<button class="cl-btn kg-close" type="button">Close</button></div>
        </div>
      </div>`;
    ov.hidden = false;
    const close = () => { ov.hidden = true; };
    ov.querySelector('.cl-close').addEventListener('click', close);
    ov.querySelector('.kg-close').addEventListener('click', close);
    if (!hasKey) ov.querySelector('.kg-add').addEventListener('click', () => {
      close();
      const line = `Key: ${g.key.name}${g.capo ? ` (capo ${g.capo}: sounds in ${g.sounds})` : ''}`;
      const first = [...editorEl.children].find((b) => !/^H[1-3]$/.test(b.tagName));
      E.asOneStep(() => {
        const p = document.createElement('p'); p.textContent = line;
        const gap = document.createElement('p'); gap.appendChild(document.createElement('br'));
        if (first) { first.before(p); if (first.textContent.trim()) first.before(gap); } else editorEl.append(p);
      });
      E.toast(`Added “${line}” under the title`);
    });
    ov.querySelector('.kg-win').focus();
  }
  function sectionItems(m) {
    [['Intro'], ['Verse'], ['Verse #'], ['Chorus']].forEach(([label]) =>
      m.appendChild(E.item({ html: `<span class="sub-name">[${esc(label)}]</span>`, hint: label === 'Verse #' ? 'next number' : '', onPick: () => insertSection(label === 'Verse #' ? `Verse ${nextVerse()}` : label) })));
    m.appendChild(E.sep());
    ['Pre-Chorus', 'Bridge', 'Interlude', 'Solo', 'Strum', 'Outro'].forEach((label) =>
      m.appendChild(E.item({ html: `<span class="sub-name">[${esc(label)}]</span>`, onPick: () => insertSection(label) })));
    m.appendChild(E.sep());
    m.appendChild(E.item({ html: '<span class="sub-name">[Chords]</span>', hint: 'chord charts', onPick: insertChordsBar }));
  }
  // [Chords]: a picture of each chord in the song, five to a row, at the top of the notes
  // (under the title). Each is its own picture: move, copy or delete it like any other.
  const CHORDS_LINE = /^\s*\[\s*chords\s*\]\s*$/i;
  async function chordRowsHtml() {
    const pics = window.FretChords && window.FretChords.chordPictures ? await window.FretChords.chordPictures() : [];
    if (!pics.length) return '';
    const img = (p) => `<img class="fn-img fn-chordpic" alt="${esc(p.name)} chord" style="width:${p.width}px" src="${p.src}">`;
    const rows = [];
    for (let k = 0; k < pics.length; k += 5) rows.push(`<p>${pics.slice(k, k + 5).map(img).join(' ')}</p>`);
    return rows.join('');
  }
  async function insertChordsBar() {
    E.closeMenus();
    const html = await chordRowsHtml();
    if (!html) { E.toast('No chords yet: write them over your lyrics (like  G   D   Em   C), then add [Chords].'); return; }
    const first = [...editorEl.children].find((b) => !/^H[1-3]$/.test(b.tagName));
    const r = document.createRange();
    if (first) r.setStart(first, 0); else { r.selectNodeContents(editorEl); r.collapse(false); }
    r.collapse(true);
    E.insertHtml(`<p>[Chords]</p>${html}`, r);
    E.toast('Added the song’s chords under [Chords]');
  }
  // Typing [Chords] on a line and pressing Enter fills in the pictures under it.
  editorEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return;
    const node = sel.anchorNode;
    const block = node && (node.nodeType === 1 ? node : node.parentElement).closest('#editor > p, #editor > div');
    if (!block || !CHORDS_LINE.test(block.textContent)) return;
    const atEnd = document.createRange(); atEnd.selectNodeContents(block); atEnd.setStart(sel.anchorNode, sel.anchorOffset);
    if (atEnd.toString().trim()) return;                    // only with the caret at the end of the line
    e.preventDefault();
    chordRowsHtml().then((html) => {
      const r = document.createRange(); r.selectNodeContents(block); r.collapse(false);
      if (!html) { E.insertLines([''], r); E.toast('No chords yet: write them over your lyrics first.'); return; }
      const after = document.createRange(); after.setStartAfter(block); after.collapse(true);
      E.insertHtml(html, after);
    });
  });
  // The Section dropdown on the formatting toolbar (before the font).
  E.builders.sectionMenu = (menu) => {
    sectionItems(menu);
    const g = document.createElement('div'); g.className = 'menu-group'; g.textContent = 'Insert'; g.setAttribute('role', 'presentation');
    menu.append(g, ...insertEntries());
    menu.appendChild(E.sep());
    menu.appendChild(E.item({ html: '<span>Renumber Verses</span>', onPick: renumberVerses }));
  };
  const SECTION_ICON = '<svg viewBox="0 0 24 24"><path d="M8 4H5v16h3M16 4h3v16h-3"/><path d="M9.5 12h5" /></svg>';
  const CASE_ICON = '<svg viewBox="0 0 24 24"><path d="M3 18l4.5-12L12 18M4.6 14h5.8"/><path d="M15 12.5a2.5 2.5 0 1 1 0 3.5M20 10v8"/></svg>';

  // ----- Edit ▸ Insert ▸ From Another Song ▸: another song's notes, copied in at the cursor -----
  const LICK_ICON = '<svg viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v14h-4z"/><path d="M16 6l3.5-1 3 13.5-3.5 1z"/></svg>';
  const COPY_ICON = '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/><path d="M11 13h6M11 16h4"/></svg>';
  async function otherSongs() {
    const cur = E.getVideo();
    const r = await E.store.get('videos').catch(() => ({}));
    const vids = Object.entries((r && r.videos) || {}).filter(([id]) => id !== cur);
    if (!vids.length) return [];
    const got = await E.store.get(vids.map(([id]) => `notes:${id}`)).catch(() => ({}));
    return vids.map(([id, v]) => {
      const n = got[`notes:${id}`];
      const html = n && typeof n.html === 'string' ? n.html : '';
      const words = html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim();
      return { id, title: (v && v.title) || (n && n.title) || id, html, has: !!words || /<img/i.test(html) };
    }).filter((x) => x.has).sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  }
  // Another song's notes as blocks, and its sections ([Verse 1], [Chorus] … up to the next label)
  const LABEL_RE = /^[\s\u00a0]*\[[^\]]{1,40}\]/;
  function partsOf(html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    const first = t.content.querySelector('h1');
    if (first) first.remove();                       // that song's title stays with that song
    t.content.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    t.content.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
    const blocks = [...t.content.children];
    const parts = [];
    let cur = null;
    blocks.forEach((b) => {
      if (LABEL_RE.test(b.textContent)) { cur = { label: b.textContent.trim(), blocks: [b] }; parts.push(cur); }
      else if (cur) cur.blocks.push(b);
    });
    const blank = (b) => !b.textContent.replace(/\u00a0/g, ' ').trim() && !(b.querySelector && b.querySelector('img'));
    parts.forEach((p) => { while (p.blocks.length > 1 && blank(p.blocks[p.blocks.length - 1])) p.blocks.pop(); });
    return { blocks, parts, blank };
  }
  const isChorus = (p) => /^\[\s*chorus\b/i.test(p.label);
  const isVerse = (p) => /^\[\s*verse\b/i.test(p.label);
  /** What to copy from a song: 'chorus' (its first chorus), 'verses' (all its verses), 'all'. */
  function pieceOf(song, what) {
    const { blocks, parts, blank } = partsOf(song.html);
    let picked;
    if (what === 'chorus') { const c = parts.find(isChorus); picked = c ? [c.blocks] : []; }
    else if (what === 'verses') picked = parts.filter(isVerse).map((p) => p.blocks);
    else {
      const all = blocks.slice();
      while (all.length && blank(all[0])) all.shift();
      picked = all.length ? [all] : [];
    }
    if (!picked.length) return '';
    return picked.map((bs) => bs.map((b) => b.outerHTML).join('')).join('<p><br></p>');
  }
  // Edit ▸ From Another Video ▸ Chorus / Verses / Everything ▸ the songs that have one
  const WHAT = [['chorus', 'Chorus', 'its chorus'], ['verses', 'Verses', 'its verses'], ['all', 'Everything', 'all of its notes']];
  function otherVideosMenu(m) {
    WHAT.forEach(([what, label, about]) => {
      m.appendChild(E.item({
        html: `${SECTION_ICON}<span>${label}</span>`,
        sub: (sm) => {
          const wait = E.item({ html: '<span>Looking…</span>', disabled: true });
          sm.appendChild(wait);
          otherSongs().then((list) => {
            wait.remove();
            const have = list.filter((x) => pieceOf(x, what));
            if (!have.length) { sm.appendChild(E.item({ html: `<span>No other song has ${what === 'all' ? 'notes' : what === 'chorus' ? 'a [Chorus]' : 'a [Verse]'} yet</span>`, disabled: true })); return; }
            have.forEach((x) => {
              const it = E.item({ html: `<span class="sub-name">${esc(x.title)}</span>`, onPick: () => copyFrom(x, what) });
              it.title = `Copy ${about} from “${x.title}” in at your cursor`;
              sm.appendChild(it);
            });
          });
        },
      }));
    });
  }
  function copyFrom(x, what) {
    E.closeMenus();
    const html = pieceOf(x, what);
    if (!html) { E.toast(`“${x.title}” has nothing like that to copy.`); return; }
    // (an empty first line takes Chrome's merge into the line you're on, so nothing gets joined)
    E.insertHtml(`<p><br></p>${html}`, caret());
    if (window.FretChords && window.FretChords.classify) window.FretChords.classify();
    if (what !== 'chorus') renumberVerses({ quiet: true });      // verses numbered in order again
    E.toast(`Copied in ${what === 'chorus' ? 'the chorus' : what === 'verses' ? 'the verses' : 'the notes'} of “${x.title}”`);
  }

  // The things you can put in the notes: Edit ▸ Insert, and the Section dropdown (under [Chords])
  function insertEntries() {
    const ls = loops(), ts = tabs(), ss = strums();
    const parts = songParts();
    const D = window.FretSongDetails;
    const items = [
      E.item({ html: `${ICON.chordEd}<span>Chord</span>`, onPick: insertChord }),
      E.item({ html: `${LICK_ICON}<span>Lick</span>`, onPick: () => { E.closeMenus(); if (window.FretLicks) window.FretLicks.open(); } }),
      E.item({ html: `${ICON.scaleEd}<span>Scale</span>`, onPick: () => { E.closeMenus(); if (window.FretScales) window.FretScales.open(); } }),
      E.item({
        html: `${ICON.loop}<span>Loop</span>`, disabled: !ls.length,
        sub: (m) => ls.forEach((l) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(l.name)}</span>`, hint: esc(l.range), onPick: () => insertLoop(l.id) }))),
      }),
      E.item({
        html: `${ICON.tabEd}<span>Tab</span>`, disabled: !ts.length,
        sub: (m) => ts.forEach((t) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => insertTab(t.id) }))),
      }),
      E.item({
        html: `${STRUM_ICON}<span>Strum</span>`, disabled: !ss.length,
        sub: (m) => ss.forEach((t) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => insertStrum(t.id) }))),
      }),
      E.item({ html: `${SECTION_ICON}<span>Chorus</span>`, disabled: !parts.chorus, onPick: () => insertPart(parts.chorus) }),
      E.item({
        html: `${SECTION_ICON}<span>Verse</span>`, disabled: !parts.verses.length,
        sub: (m) => parts.verses.forEach((v) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(v.label.replace(/^[[(]\s*|\s*[\])]?\s*:?$/g, ''))}</span>`, onPick: () => insertPart(v) }))),
      }),
    ];
    if (D && D.insert) items.push(E.item({ html: `${D.ICON || SECTION_ICON}<span>Song Details</span>`, onPick: D.insert }));
    items.push(E.item({ html: `${COPY_ICON}<span>From Another Video</span>`, sub: otherVideosMenu }));
    items.forEach((x) => { x.dataset.insert = '1'; });
    return items;
  }
  E.builders.editMenu = (menu) => {
    // (editmenu.js puts everything in order, under its headers)
    menu.append(E.item({
      html: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2.2"/><path d="M8 9h8M8 12h8M8 15h5"/></svg><span>Select All</span>', hint: 'Ctrl+A',
      onPick: () => {
        E.closeMenus();
        const ed = document.getElementById('editor');
        if (!ed) return;
        ed.focus();
        const range = document.createRange(); range.selectNodeContents(ed);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      },
    }));
    menu.append(...insertEntries());
    menu.append(E.item({ html: `${SECTION_ICON}<span>Section</span>`, sub: sectionItems }));
    menu.lastElementChild.dataset.insert = '1';
    menu.append(transformItem(), spacingItem(), E.item({ html: `${SECTION_ICON}<span>Renumber Verses</span>`, onPick: renumberVerses }));
    const FC = window.FretChords;
    if (FC && FC.guessKey) { const none = !(FC.songChords && FC.songChords().length); menu.append(E.item({ html: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 4h3v3M14.5 9.5l2 2"/></svg><span>Key Guesser</span>', hint: none ? 'Needs chords' : '', disabled: none, onPick: showKey })); }
  };

  // Edit ▸ Transformations ▸ Lowercase / Uppercase / Capitalize (the selection, or all of it)
  function transformItem() {
    const r = caret();
    const scope = r && !r.collapsed ? 'Selection' : 'All';
    return E.item({
      html: `${CASE_ICON}<span>Transformations</span>`,
      sub: (m) => m.append(
        E.item({ html: '<span>Lowercase</span>', hint: scope, onPick: () => E.transformText('lower') }),
        E.item({ html: '<span>Uppercase</span>', hint: scope, onPick: () => E.transformText('upper') }),
        E.item({ html: '<span>Capitalize</span>', hint: scope, onPick: () => E.transformText('cap') }),
      ),
    });
  }
  // Edit ▸ Lines Between ▸ Lyrics: None / One / Two · Sections: None / One / Two / Three
  function spacingItem() {
    const words = ['None', 'One Line', 'Two Lines', 'Three Lines'];
    const group = (m, text) => { const g = document.createElement('div'); g.className = 'menu-group'; g.textContent = text; g.setAttribute('role', 'presentation'); m.appendChild(g); };
    return E.item({
      html: `${GAP_ICON}<span>Lines Between</span>`,
      sub: (m) => {
        group(m, 'Lyrics');
        [0, 1, 2].forEach((n) => m.appendChild(E.item({ html: `<span>${words[n]}</span>`, selected: spacing.lyrics === n, onPick: () => setSpacing({ lyrics: n }) })));
        group(m, 'Sections');
        [0, 1, 2, 3].forEach((n) => m.appendChild(E.item({ html: `<span>${words[n]}</span>`, selected: spacing.sections === n, onPick: () => setSpacing({ sections: n }) })));
      },
    });
  }

  // View ▸ Lyrics Only
  const GAP_ICON = '<svg viewBox="0 0 24 24"><path d="M4 5h16M4 19h16"/><path d="M12 8v8M9.5 10.5L12 8l2.5 2.5M9.5 13.5L12 16l2.5-2.5"/></svg>';
  const prevView = E.builders.viewMenu;
  E.builders.viewMenu = (menu) => {
    if (prevView) prevView(menu);
    const FC = window.FretChords;
    const items = [E.sep()];
    if (FC && FC.setLook) {
      // Lyrics Only, and Tabs Only when the song has tabs
      const look = FC.getLook();
      FC.classify();
      const ed = document.getElementById('editor');
      const hasTabs = !!ed.querySelector('.fn-tab');
      const hasLyrics = !!ed.querySelector('.fn-lyric');
      const pick = (v, msg) => { E.closeMenus(); const on = look !== v; FC.setLook(on ? v : 'all'); if (on && msg) E.toast(msg); };
      if (hasLyrics || look === 'lyrics') items.push(E.item({ html: `${FC.LYR_ICON}<span>Lyrics Only</span>`, selected: look === 'lyrics', onPick: () => pick('lyrics', 'Lyrics only: just the parts with words, and the [Chords] charts under them. The rest is hidden (not deleted); pick it again to show it.') }));
      if (hasTabs || look === 'tabs') items.push(E.item({ html: `${ICON.tabEd}<span>Tabs Only</span>`, selected: look === 'tabs', onPick: () => pick('tabs', 'Tabs only: everything but the tabs (and section labels) is hidden (not deleted). Pick it again to show it all.') }));
    }

    // after Zoom (before the show/hide toggles)
    const zo = [...menu.children].find((x) => /Zoom Out/.test(x.textContent));
    if (zo) zo.after(...items); else menu.append(...items);
  };
  E.builders.toolsMenu = (menu) => {
    menu.append(
      // (Chords, Scales, Tabs and Strums are under Library now)
    );
  };

  // ---------------------------------------------------------------------------
  // Right-click menu: keep the background's copy of the lists up to date
  // ---------------------------------------------------------------------------
  if (!E.hasChrome) return;
  let sig = '', timer = 0;
  function publish(force) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!document.hasFocus() && !force) return;
      const data = { loops: loops(), tabs: tabs() };
      const s = JSON.stringify(data);
      if (!force && s === sig) return;
      sig = s;
      chrome.runtime.sendMessage({ type: 'mygc:insertMenu', ...data }).catch(() => {});
    }, force ? 0 : 60);
  }
  window.addEventListener('mygc:lists-changed', () => publish());
  window.addEventListener('focus', () => publish(true));
  editorEl.addEventListener('mouseenter', () => publish());
  editorEl.addEventListener('contextmenu', () => publish());
  E.onVideo(() => setTimeout(() => publish(), 300));
  publish(true);

  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (!msg || sender.id !== chrome.runtime.id || sender.tab) return;
    if (msg.type === 'mygc:insertChord') insertChord();
    else if (msg.type === 'mygc:insertTab' && typeof msg.id === 'string') insertTab(msg.id);
  });
})();
