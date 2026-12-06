/* My YouTube Guitar Companion · Edit menu, Tools menu, and the right-click menu in the notes.
 *
 * Edit ▸ Insert Chord (opens the Chord Editor: click a chord to put it in)
 *        Insert Loop ▸ <this video's loops> · Insert Tab ▸ <this song's tabs>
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

  E.builders.editMenu = (menu) => {
    const ls = loops(), ts = tabs();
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
