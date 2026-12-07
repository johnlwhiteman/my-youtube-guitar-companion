/* My YouTube Guitar Companion · Edit menu, Tools menu, and the right-click menu in the notes.
 *
 * Edit ▸ Insert Chord (opens the Chord Editor: click a chord to put it in)
 *        Insert Loop ▸ <this video's loops> · Insert Tab ▸ <this song's tabs>
 *        Insert Section ▸ Intro · Verse · Verse # · Chorus · Pre-Chorus · Bridge · Solo · Outro
 *        (also the Section dropdown on the formatting toolbar) · Renumber Verses
 *        Lowercase · Uppercase · Capitalize · Remove Trailing Spaces (selection, or everything)
 * Right-click in the notes: My YouTube Guitar Companion ▸ the same three (background.js builds it).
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
  const insertChord = () => { E.placeCaret(caret()); window.FretChordLib.open({ once: true }); };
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
      const m = /^\s*\[\s*verse\s*(\d+)\s*\]\s*$/i.exec(b.textContent);
      if (m) max = Math.max(max, +m[1]);
    });
    if (!max && [...editorEl.querySelectorAll('p, div')].some((b) => /^\s*\[\s*verse\s*\]\s*$/i.test(b.textContent))) max = 1;
    return max + 1;
  }
  const insertSection = (label) => { E.insertLines([`[${label}]`, ''], caret()); };
  const VERSE_RE = /^\s*\[\s*verse\s*(?:#|no\.?|\d+)?\s*\]\s*$/i;
  /** Number every verse label in order: [Verse 1], [Verse 2] … (unnumbered or wrong ones too). One undo step. */
  function renumberVerses() {
    E.closeMenus();
    const labels = [...editorEl.querySelectorAll('p, div, h1, h2, h3, h4')].filter((b) => !b.querySelector('p, div') && VERSE_RE.test(b.textContent));
    if (!labels.length) { E.toast('No verse labels in your notes: add one with Insert Section ▸ [Verse #].'); return; }
    let changed = 0;
    E.asOneStep(() => {
      labels.forEach((b, k) => {
        const want = `[Verse ${k + 1}]`;
        if (b.textContent.trim() === want) return;
        // Keep the label's own formatting: rewrite its text, not the block.
        const texts = []; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) texts.push(n);
        if (texts.length) { texts[0].data = want; texts.slice(1).forEach((x) => { x.data = ''; }); } else b.textContent = want;
        changed++;
      });
    });
    E.toast(changed ? `Renumbered ${changed} verse${changed === 1 ? '' : 's'} (${labels.length} in all)` : `Your ${labels.length} verse${labels.length === 1 ? ' is' : 's are'} already numbered 1–${labels.length}`);
  }
  function sectionItems(m) {
    [['Intro'], ['Verse'], ['Verse #'], ['Chorus']].forEach(([label]) =>
      m.appendChild(E.item({ html: `<span class="sub-name">[${esc(label)}]</span>`, hint: label === 'Verse #' ? 'next number' : '', onPick: () => insertSection(label === 'Verse #' ? `Verse ${nextVerse()}` : label) })));
    m.appendChild(E.sep());
    ['Pre-Chorus', 'Bridge', 'Solo', 'Outro'].forEach((label) =>
      m.appendChild(E.item({ html: `<span class="sub-name">[${esc(label)}]</span>`, onPick: () => insertSection(label) })));
  }
  // The Section dropdown on the formatting toolbar (before the font).
  E.builders.sectionMenu = (menu) => {
    sectionItems(menu);
    menu.appendChild(E.sep());
    menu.appendChild(E.item({ html: '<span>Renumber Verses</span>', onPick: renumberVerses }));
  };
  const SECTION_ICON = '<svg viewBox="0 0 24 24"><path d="M8 4H5v16h3M16 4h3v16h-3"/><path d="M9.5 12h5" /></svg>';
  const CASE_ICON = '<svg viewBox="0 0 24 24"><path d="M3 18l4.5-12L12 18M4.6 14h5.8"/><path d="M15 12.5a2.5 2.5 0 1 1 0 3.5M20 10v8"/></svg>';
  const TRIM_ICON = '<svg viewBox="0 0 24 24"><path d="M3 7h11M3 12h8M3 17h11"/><path d="M17 9l4 4M21 9l-4 4" /></svg>';

  E.builders.editMenu = (menu) => {
    const ls = loops(), ts = tabs();
    const r = caret();
    const scope = r && !r.collapsed ? 'Selection' : 'All';
    menu.append(
      E.item({ html: `${ICON.chordEd}<span>Insert Chord</span>`, onPick: insertChord }),
      E.item({
        html: `${ICON.loop}<span>Insert Loop</span>`, disabled: !ls.length,
        sub: (m) => ls.forEach((l) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(l.name)}</span>`, hint: esc(l.range), onPick: () => insertLoop(l.id) }))),
      }),
      E.item({
        html: `${ICON.tabEd}<span>Insert Tab</span>`, disabled: !ts.length,
        sub: (m) => ts.forEach((t) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => insertTab(t.id) }))),
      }),
      E.item({
        html: `${STRUM_ICON}<span>Insert Strum</span>`, disabled: !strums().length,
        sub: (m) => strums().forEach((t) => m.appendChild(E.item({ html: `<span class="sub-name">${esc(t.name)}</span>`, onPick: () => insertStrum(t.id) }))),
      }),
      E.item({ html: `${SECTION_ICON}<span>Insert Section</span>`, sub: sectionItems }),
      E.item({ html: `${SECTION_ICON}<span>Renumber Verses</span>`, onPick: renumberVerses }),
      E.sep(),
      E.item({ html: `${CASE_ICON}<span>Lowercase</span>`, hint: scope, onPick: () => E.transformText('lower') }),
      E.item({ html: `${CASE_ICON}<span>Uppercase</span>`, hint: scope, onPick: () => E.transformText('upper') }),
      E.item({ html: `${CASE_ICON}<span>Capitalize</span>`, hint: scope, onPick: () => E.transformText('cap') }),
      E.item({ html: `${TRIM_ICON}<span>Remove Trailing Spaces</span>`, hint: scope, onPick: () => E.transformText('trim') }),
    );
  };
  E.builders.toolsMenu = (menu) => {
    menu.append(
      E.item({ html: `${ICON.chordEd}<span>Chord Editor</span>`, onPick: () => window.FretChordLib.open() }),
      E.item({ html: `${ICON.scaleEd}<span>Scale Editor</span>`, onPick: () => window.FretScales.open() }),
      E.item({ html: `${ICON.tabEd}<span>Tab Editor</span>`, onPick: () => window.FretTabs.open() }),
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
