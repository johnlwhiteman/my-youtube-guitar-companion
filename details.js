/* My YouTube Guitar Companion · the song details line (Edit ▸ Insert Song Details)
 *
 *   Guitar, Standard (E A D G B E), Capo None, 4/4, Key G
 *
 * The key is Guess the Key's (from the chords), once there are chords. View ▸ Song Details
 * shows or hides the line (hidden, not deleted: printing and PDF / Word follow).
 *
 * Edit ▸ Insert Song Details puts it under the song's title. It follows the
 * Instrument, Tuning and Capo picked for the song (on the row above the editor
 * buttons) for as long as it still reads like this; change the words yourself
 * and it's left alone.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const editor = document.getElementById('editor');
  if (!E || !C || !editor) return;

  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  // ours, as it is now or as it used to be written (Instrument: … · Tuning: … · Capo: …)
  const AUTO_RE = /^\s*(?:Instrument: .+ · Tuning: .+ · Capo: .+|(?:Guitar|Guitar 7|Bass|Ukulele), .+ \([^)]*\), Capo (?:None|\d+)(?:, \d+\/\d+)?(?:, Key [A-G][#b]?m?(?: \(sounds [A-G][#b]?m?\))?)?)\s*$/;
  // the key, the way chords are written: G, Em, Bb (with a capo, what it sounds as)
  const keyName = (n) => { const [root, mode] = String(n).replace(/♭/g, 'b').replace(/♯/g, '#').split(' '); return `${root}${mode === 'minor' ? 'm' : ''}`; };
  function keyText() {
    let g = null;
    try { g = C.guessKey ? C.guessKey() : null; } catch (_) {}
    if (!g) return '';
    return `, Key ${keyName(g.key.name)}${g.sounds ? ` (sounds ${keyName(g.sounds)})` : ''}`;
  }

  /** The details line for the song's instrument, tuning and capo. */
  function text() {
    const inst = (C.INSTRUMENTS.find((x) => x.id === C.getInstrument()) || { name: 'Guitar' }).name;
    const t = C.getTuning();
    const p = C.tuningPreset();
    const name = p ? p.name.replace(/\s*\([^)]*\)\s*$/, '') : 'Custom';
    const names = p && /#/.test(p.name) ? SHARP : FLAT;
    const letters = t.map((m) => names[((m % 12) + 12) % 12]).join(' ');
    const capo = C.getCapo();
    return `${inst}, ${name} (${letters}), Capo ${capo || 'None'}, ${C.timeName ? C.timeName() : '4/4'}${keyText()}`;
  }
  // The line: right under the title, marked as ours
  function line() {
    const h1 = editor.firstElementChild;
    if (!h1 || h1.tagName !== 'H1') return null;
    const p = h1.nextElementSibling;
    return p && p.classList.contains('fn-details') ? p : null;
  }
  function update() {
    const p = line();
    if (!p) return;
    const now = p.textContent.replace(/\u00a0/g, ' ');
    const sel = getSelection();
    if (sel.rangeCount && p.contains(sel.anchorNode)) return;   // you're typing in it: leave it be
    if (now.trim() && !AUTO_RE.test(now)) return;    // you've written your own: leave it
    const want = text();
    if (now === want) return;
    E.asOneStep(() => { p.textContent = want; });
  }
  let t = 0;
  const soon = () => { clearTimeout(t); t = setTimeout(update, 60); };
  window.addEventListener('mygc:tuning-changed', soon);
  window.addEventListener('mygc:time-changed', soon);
  // the key follows the chords: look again a moment after you stop typing
  let kt = 0;
  editor.addEventListener('input', () => { clearTimeout(kt); kt = setTimeout(update, 1500); });

  // View ▸ Song Details: show or hide the line (all songs)
  let show = true;
  const apply = () => document.documentElement.classList.toggle('hide-details', !show);
  E.store.get('showDetails').then((r) => { show = !(r && r.showDetails === false); apply(); }).catch(() => {});
  // Edit ▸ Insert Song Details: the line under the title (there once a song is open, and only once)
  function insert() {
    E.closeMenus();
    if (!E.getVideo()) { E.toast('Open a video first: the details belong to a song.', true); return; }
    if (line()) { line().scrollIntoView({ block: 'nearest' }); E.toast('The song details are already there, under the title.'); return; }
    const p = document.createElement('p');
    p.className = 'fn-details';
    p.textContent = text();
    E.asOneStep(() => {
      const h1 = editor.firstElementChild;
      if (h1 && h1.tagName === 'H1') h1.after(p); else editor.prepend(p);
    });
    if (C.classify) C.classify();
    if (!show) { show = true; apply(); E.store.set({ showDetails: true }).catch(() => {}); }
    p.scrollIntoView({ block: 'nearest' });
  }
  const ICON = '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10"/><circle cx="18" cy="15" r="3"/><path d="M4 14h8M4 18h8"/></svg>';
  const prevEdit = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prevEdit) prevEdit(menu);
    const song = !!E.getVideo(), there = !!line();
    const it = E.item({ html: `${ICON}<span>Insert Song Details</span>`, disabled: !song || there, hint: !song ? 'Open a video first' : there ? 'Already there' : '', onPick: insert });
    const after = [...menu.children].find((x) => /Insert Verse/.test(x.textContent)) || [...menu.children].find((x) => /Insert Section/.test(x.textContent));
    if (after) after.after(it); else menu.appendChild(it);
  };
  if (E.addViewToggle) E.addViewToggle({
    label: 'Song Details', order: 4,
    enabled: () => !!E.getVideo(), offHint: 'No song open',
    icon: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10"/><circle cx="18" cy="15" r="3"/><path d="M4 14h8M4 18h8"/></svg>',
    get: () => show,
    set: (v) => { show = !!v; apply(); E.store.set({ showDetails: show }).catch(() => {}); E.closeMenus(); },
  });
  E.onVideo(soon);

  window.FretSongDetails = { text, update, insert };
})();
