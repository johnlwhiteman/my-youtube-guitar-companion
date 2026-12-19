/* My YouTube Guitar Companion · Tools ▸ Chords — the chord library (laid out like Guitar Playa
 * Companion's Chords).
 *
 * Left: Find a Chord, All · Library · Mine, and every chord type for the
 * root, grouped (Major & Minor, Suspended & Added, Sevenths, Extended); the song's chords on top.
 * Right: Root, guitar type, tuning, Diagrams · Text; the chord's name,
 * notes and formula; then a card for every shape (the usual one first).
 * Clicking a card chooses it (your songs show it); Insert into Chords adds it
 * to the song's Chords panel.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;

  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // Chord types, grouped. iv: semitones above the root (9th = 14 …) for notes and formula.
  const TYPES = [
    { s: '', name: 'Major', group: 'Major & Minor', iv: [0, 4, 7] },
    { s: 'm', name: 'Minor', group: 'Major & Minor', iv: [0, 3, 7] },
    { s: 'dim', name: 'Diminished', group: 'Major & Minor', iv: [0, 3, 6] },
    { s: 'aug', name: 'Augmented', group: 'Major & Minor', iv: [0, 4, 8] },
    { s: '5', name: 'Power chord (5)', group: 'Major & Minor', iv: [0, 7] },
    { s: 'sus2', name: 'Suspended 2nd', group: 'Suspended & Added', iv: [0, 2, 7] },
    { s: 'sus4', name: 'Suspended 4th', group: 'Suspended & Added', iv: [0, 5, 7] },
    { s: 'add9', name: 'Added 9th', group: 'Suspended & Added', iv: [0, 4, 7, 14] },
    { s: 'madd9', name: 'Minor added 9th', group: 'Suspended & Added', iv: [0, 3, 7, 14] },
    { s: '6', name: 'Major 6th', group: 'Suspended & Added', iv: [0, 4, 7, 9] },
    { s: 'm6', name: 'Minor 6th', group: 'Suspended & Added', iv: [0, 3, 7, 9] },
    { s: '69', name: '6/9', group: 'Suspended & Added', iv: [0, 4, 7, 9, 14] },
    { s: '7', name: 'Dominant 7th', group: 'Sevenths', iv: [0, 4, 7, 10] },
    { s: 'maj7', name: 'Major 7th', group: 'Sevenths', iv: [0, 4, 7, 11] },
    { s: 'm7', name: 'Minor 7th', group: 'Sevenths', iv: [0, 3, 7, 10] },
    { s: 'mmaj7', name: 'Minor major 7th', group: 'Sevenths', iv: [0, 3, 7, 11] },
    { s: '7sus4', name: '7th suspended 4th', group: 'Sevenths', iv: [0, 5, 7, 10] },
    { s: 'dim7', name: 'Diminished 7th', group: 'Sevenths', iv: [0, 3, 6, 9] },
    { s: 'm7b5', name: 'Half-diminished (m7♭5)', group: 'Sevenths', iv: [0, 3, 6, 10] },
    { s: '7b5', name: '7th flat 5', group: 'Sevenths', iv: [0, 4, 6, 10] },
    { s: '7#5', name: '7th sharp 5 (augmented 7th)', group: 'Sevenths', iv: [0, 4, 8, 10] },
    { s: '9', name: 'Dominant 9th', group: 'Extended', iv: [0, 4, 7, 10, 14] },
    { s: 'maj9', name: 'Major 9th', group: 'Extended', iv: [0, 4, 7, 11, 14] },
    { s: 'm9', name: 'Minor 9th', group: 'Extended', iv: [0, 3, 7, 10, 14] },
    { s: '9sus4', name: '9th suspended 4th', group: 'Extended', iv: [0, 5, 7, 10, 14] },
    { s: '7b9', name: '7th flat 9', group: 'Extended', iv: [0, 4, 7, 10, 13] },
    { s: '7#9', name: '7th sharp 9 (Hendrix)', group: 'Extended', iv: [0, 4, 7, 10, 15] },
    { s: '11', name: 'Dominant 11th', group: 'Extended', iv: [0, 7, 10, 14, 17] },
    { s: 'm11', name: 'Minor 11th', group: 'Extended', iv: [0, 3, 7, 10, 14, 17] },
    { s: 'add11', name: 'Added 11th', group: 'Extended', iv: [0, 4, 7, 17] },
    { s: '7#11', name: '7th sharp 11', group: 'Extended', iv: [0, 4, 7, 10, 18] },
    { s: '13', name: 'Dominant 13th', group: 'Extended', iv: [0, 4, 7, 10, 14, 21] },
    { s: 'maj13', name: 'Major 13th', group: 'Extended', iv: [0, 4, 7, 11, 14, 21] },
    { s: 'm13', name: 'Minor 13th', group: 'Extended', iv: [0, 3, 7, 10, 14, 21] },
  ];
  const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const pretty = (n) => String(n).replace(/#/g, '♯').replace(/b(?=\d|$|\/|m|M|s|a|d)/g, '♭');

  // ---------------------------------------------------------------------------
  // Window
  // ---------------------------------------------------------------------------
  const overlay = h('div', 'cl-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Chords">
      <div class="cl-head">
        <span class="cl-title"><svg viewBox="0 0 24 24" class="edicon"><path d="M3 3h11M3 3v13M6.7 3v13M10.3 3v13M14 3v7M3 7.5h11M3 12h7" class="ln"/><circle cx="6.7" cy="9.7" r="2.1" class="dot root"/><circle cx="10.3" cy="5.2" r="2.1" class="dot"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>Chords</span>
        <button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-headctl"></div>
      <div class="cl-body">
        <div class="cl-left">
          <input class="cl-search" type="search" placeholder="Find A Chord" aria-label="Find A Chord" maxlength="20" spellcheck="false">
          <div class="cl-filters" role="radiogroup">
            <button data-f="all" class="on">All</button><button data-f="lib">Library</button><button data-f="mine">Mine</button>
          </div>
          <div class="cl-results"></div>
        </div>
        <div class="cl-right">
          <div class="cl-setup"></div>
          <div class="cl-detail"></div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (sel) => overlay.querySelector(sel);
  const search = $o('.cl-search'), results = $o('.cl-results'), setup = $o('.cl-setup'), detail = $o('.cl-detail');

  let filter = 'all', root = 'A', selected = 'Am7', triadView = false;
  // Triads: three-note chords (the Triads group, plus sus2 and sus4)
  const isTriadType = (t) => !!t && t.iv.length === 3;

  // Where the cursor was in the notes when the window opened (chord names go there).
  const editorEl = document.getElementById('editor');
  let caret = null, inserted = new Set(), once = false;
  let insertAfter = null;   // { name, fn(name, i) }: insert right after that chord in the notes
  // open({ replace: { name, v, onPick(name, voicingIndex) } }): a chord in the notes (from its
  // pop-up) is being changed: picking a chord or fingering, or saving your own variation, puts it there
  let replacing = null;
  // open({ once: true }): Edit ▸ Insert ▸ Chord — the window closes after you pick a chord
  function open(opts) {
    once = !!(opts && opts.once === true);
    replacing = opts && opts.replace ? opts.replace : null;
    insertAfter = opts && opts.insertAfter ? opts.insertAfter : null;
    E.closeMenus();
    const sel = getSelection();
    caret = sel.rangeCount && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.getRangeAt(0).cloneRange() : null;
    inserted = new Set();
    overlay.hidden = false;
    fillHead(overlay);
    if (replacing) { selected = replacing.name; ed = null; }
    renderSetup();
    renderResults();
    showChord(selected);
    replaceBar();
    search.focus();
  }
  function close() { const r = replacing; overlay.hidden = true; replacing = null; insertAfter = null; replaceBar(); if (r && r.after) r.after(); }
  // The bar at the top while changing a chord in the notes
  function replaceBar() {
    let bar = overlay.querySelector('.cl-replacebar');
    if (!replacing) { if (bar) bar.remove(); return; }
    if (!bar) { bar = h('div', 'cl-replacebar'); overlay.querySelector('.cl-head').after(bar); }
    bar.textContent = '';
    bar.append(h('span', null, replacing.label || `Changing ${pretty(replacing.name)} in your notes: click a chord's fingering to use it there, or Customize one and Save to use your own variation.`));
    (replacing.extra || []).forEach(({ label, fn }) => {
      const b = h('button', 'cl-btn small', label);
      b.type = 'button';
      b.addEventListener('click', () => { const r = replacing; replacing = null; fn(); close(); if (r && r.after) r.after(); });
      bar.appendChild(b);
    });
    const x = h('button', 'cl-btn small', 'Cancel');
    x.type = 'button'; x.addEventListener('click', close);
    bar.appendChild(x);
  }
  function useHere(name, i) {
    if (!replacing) return false;
    const r = replacing;
    replacing = null;
    r.onPick(name, i);
    close();
    if (r.after) r.after();
    if (!r.quiet) E.toast(`${pretty(r.name)} → ${pretty(name)}`);
    return true;
  }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());     // keep editor shortcuts out of here
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden || e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    close();
  }, true);

  // ---------------------------------------------------------------------------
  // Left: chord types for the root (or what you typed), and your own chords
  // ---------------------------------------------------------------------------
  function item(name, desc) {
    const b = h('button', 'cl-item');
    b.dataset.name = name;
    b.append(h('span', 'cl-item-name', pretty(name)), h('span', 'cl-item-desc', desc));
    if (name === selected) b.classList.add('on');
    b.addEventListener('click', () => showChord(name));
    return b;
  }
  function renderResults() {
    const q = search.value.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
    results.textContent = '';
    let any = false;
    const group = (label) => results.appendChild(h('div', 'cl-group', label));
    // This Song: the chords in your notes, in the order they first come, at the top
    if (filter !== 'mine') {
      let song = [];
      try { song = C.songChords ? [...new Set(C.songChords().map((x) => x.name))] : []; } catch (_) {}
      const ql = q.toLowerCase();
      song = song.filter((n) => !q || n.toLowerCase().startsWith(ql) || pretty(n).toLowerCase().startsWith(ql));
      if (song.length) { group('This Song'); song.forEach((n) => { const b = item(n, 'In your notes'); b.classList.add('song'); results.appendChild(b); }); any = true; }
    }
    // Library: every type for the root, or the types matching what you typed
    if (filter !== 'mine') {
      let r = root, rest = null;
      const m = /^([a-gA-G])(#|b)?(.*)$/.exec(q);
      if (q && m) { r = m[1].toUpperCase() + (m[2] || ''); rest = m[3].toLowerCase(); }
      if (!q || m) {
        let last = '';
        for (const t of TYPES) {
          if (rest != null && rest && !t.s.toLowerCase().includes(rest) && !t.name.toLowerCase().startsWith(rest)) continue;
          const g = t.group;
          if (g !== last) { group(g); last = g; }
          results.appendChild(item(r + t.s, t.name));
          any = true;
        }
      }
    }
    // Mine: your custom chords
    if (filter === 'all' || filter === 'mine') {
      const ql = q.toLowerCase();
      const mine = [...new Set(C.customs().map((c) => c.name))].filter((n) => !q || n.toLowerCase().includes(ql));
      if (mine.length) { group('Mine'); mine.forEach((n) => { const b = item(n, 'Custom chord'); b.classList.add('custom'); results.appendChild(b); }); any = true; }
    }
    if (!any) results.appendChild(h('p', 'cl-none', filter === 'mine' ? 'You have no chords of your own yet.' : 'No chords found.'));
  }
  search.addEventListener('input', () => {
    renderResults();
    const raw = search.value.trim();
    const q = C.canonName(raw) || raw;                       // AM7 → Am7
    if (q && C.isChordName(q)) showChord(q);                // typed a whole chord: show it
  });
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const b = results.querySelector('.cl-item');
    if (b) showChord(b.dataset.name);
  });
  $o('.cl-filters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    filter = b.dataset.f;
    $o('.cl-filters').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    renderResults();
  });

  // ---------------------------------------------------------------------------
  // Right: Root · guitar type · tuning · Diagrams/Text
  // ---------------------------------------------------------------------------
  function select(label, options, value, onChange, cls) {
    const sel = h('select', 'cl-select' + (cls ? ' ' + cls : ''));
    sel.setAttribute('aria-label', label);
    sel.title = label;
    for (const [v, text] of options) { const o = h('option', null, text); o.value = v; if (v === value) o.selected = true; sel.appendChild(o); }
    sel.addEventListener('change', () => onChange(sel.value));
    return sel;
  }
  function renderSetup() {
    setup.textContent = '';
    const row = h('div', 'cl-setrow');
    const lbl = h('span', 'cl-lbl', 'Root');
    const rootSel = select('Root', ROOTS.map((r) => [r, pretty(r)]), root, (v) => {
      root = v;
      // keep the same chord type in the new root
      const ch = C.parseChord(selected);
      const suffix = ch ? selected.slice(/^[A-G](#|b)?/.exec(selected)[0].length) : '';
      search.value = '';
      renderResults();
      showChord(v + (ch ? suffix : ''));
    });
    const seg = h('div', 'cl-seg');
    [['diagrams', 'Diagrams'], ['tab', 'Tabs']].forEach(([v, label]) => {
      const b = h('button', !triadView && C.getView() === v ? 'on' : '', label);
      b.disabled = !!ed;                             // not while editing a chord
      b.addEventListener('click', () => { const was = triadView; triadView = false; C.setView(v); if (was) { renderSetup(); showChord(selected); } });
      seg.appendChild(b);
    });
    const can = !ed && !!selected && (C.voicings(selected) || []).length > 0;
    const insTitle = !can ? 'Pick a chord first' : insertAfter ? `Put ${pretty(selected)} in your notes right after the ${pretty(insertAfter.name)} you pointed at` : `Put ${pretty(selected)} in your notes, where your cursor was`;
    // the shape picked (its card is highlighted): Save / Delete / Copy work on it
    const list = selected && !triadView ? C.voicings(selected) || [] : [];
    const vi = list.length ? C.defaultIdx(selected) : -1;
    const v = vi >= 0 ? list[vi] : null;
    const edSave = () => { const b = detail.querySelector('.cl-actions .cl-btn.primary'); if (b) b.click(); };
    const bar = window.FretLibBar({
      noun: 'Chord',
      newTitle: 'Create A New Chord: place the notes and it names the chord for you (handy to find out what you are playing)',
      newDisabled: false,
      onNew: () => openEditor('', null, true),
      insert: { label: insertAfter ? `Insert After ${pretty(insertAfter.name)}` : 'Insert Into Editor', disabled: !can, title: insTitle, onClick: () => {
          if (insertAfter) {
            insertAfter.fn(selected, 0);                // (its usual fingering)
            replacing = null; insertAfter = null; close();
            return;
          }
          editorEl.focus({ preventScroll: true });
          const r = caret && editorEl.contains(caret.commonAncestorContainer) ? caret : E.caretRange();
          const sel = getSelection(); sel.removeAllRanges(); if (r) sel.addRange(r);
          document.execCommand('insertText', false, `${selected} `);
          caret = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
          E.toast(`${pretty(selected)} inserted`);
          if (once) close();
      } },
      save: ed ? { title: 'Save This Chord (Mine)', fn: edSave } : { title: v && v.custom ? 'Saved (it is one of yours)' : 'Save: make a copy first, then change it and save', disabled: true, fn: () => {} },
      del: { title: v && v.custom ? 'Delete This Custom Chord' : 'Delete: only your own chords', disabled: !!ed || !(v && v.custom), fn: async () => {
        await C.deleteCustom(v.custom);
        E.toast(`Deleted custom ${pretty(selected)}`);
        renderResults();
        showChord(C.voicings(selected).length ? selected : (C.parseChord(selected) ? selected : null));
      } },
      copy: { title: v && v.custom ? 'Edit This Custom Chord' : 'Make A Custom Copy (to change the shape)', disabled: !!ed || !v, fn: () => openEditor(selected, v) },
    });
    setup.appendChild(bar);
    row.append(lbl, rootSel, seg);
    setup.appendChild(row);
  }
  // Tuning list for the current instrument (also used by the Scales Editor)
  function tuningSelect() {
    const kind = (C.INSTRUMENTS.find((x) => x.id === C.getInstrument()) || C.INSTRUMENTS[0]).kind;
    const tsel = h('select', 'cl-select cl-tuning');
    tsel.setAttribute('aria-label', 'Tuning');
    tsel.title = 'Tuning';
    const cur = C.getTuning().join(',');
    let grp = null, matched = false;
    for (const t of C.TUNINGS) {
      if (t.kind !== kind) continue;
      if (t.group) { grp = h('optgroup'); grp.label = t.group; tsel.appendChild(grp); continue; }
      const o = h('option', null, t.name.replace(/ \(.*\)$/, ''));   // short name; the notes are in the tooltip
      o.title = t.name;
      o.value = t.notes.join(',');
      if (o.value === cur) { o.selected = true; matched = true; tsel.title = `Tuning: ${t.name}`; }
      (grp || tsel).appendChild(o);
    }
    if (!matched) { const own = h('option', null, C.stringNames().join(' ')); own.value = 'own'; own.selected = true; tsel.prepend(own); }
    tsel.addEventListener('change', () => { if (tsel.value !== 'own') C.setTuning(tsel.value.split(',').map(Number)); });
    return tsel;
  }
  // Instrument · Tuning · Capo in the title bar of the Chords, Scales and Tabs Editors
  function fillHead(ov) {
    const box = ov && ov.querySelector('.cl-headctl');
    if (!box) return;
    box.textContent = '';
    const inst = select('Instrument', C.INSTRUMENTS.map((x) => [x.id, x.name]), C.getInstrument(), (v) => C.setInstrument(v));
    const capo = select('Capo', [['0', 'No Capo'], ...Array.from({ length: 12 }, (_, k) => [String(k + 1), `Capo ${k + 1}`])], String(C.getCapo()), (v) => C.setCapo(+v), 'cl-capo-sel');
    box.append(inst, tuningSelect(), capo);
  }
  window.addEventListener('mygc:tuning-changed', () => {
    document.querySelectorAll('.cl-overlay').forEach((ov) => { if (!ov.hidden) fillHead(ov); });
  });
  window.addEventListener('mygc:tuning-changed', () => {
    if (overlay.hidden) return;
    renderSetup();
    showChord(selected);
  });

  // ---------------------------------------------------------------------------
  // A shape as tab: the thinnest string on top, the thickest at the bottom, the
  // chord's frets stacked in one column (played together), X = don't play.
  // ---------------------------------------------------------------------------
  const SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  const chordTab = (v, name) => C.tabSvg(v, name);

  // What kind of shape it is (the first one is the usual one)
  function kindOf(v, i) {
    if (v.custom) return 'Yours';
    if (i === 0) return 'Usual';
    const fr = v.frets.filter((f) => f >= 0);
    const sounded = fr.length;
    const fretted = v.frets.filter((f) => f > 0);
    const opens = v.frets.some((f) => f === 0);
    const low = v.frets.findIndex((f) => f >= 0);
    const n = v.frets.length;
    if (sounded === 3) return '3 notes';
    if (opens && fretted.length && Math.max(...fretted) <= 4) return 'Open';
    if (n === 6 && low === 0) return 'Barre, 6th string';
    if (n === 6 && low === 1) return 'Barre, 5th string';
    return '';
  }

  // ---------------------------------------------------------------------------
  // A chord: name, notes and formula, then every shape
  // ---------------------------------------------------------------------------
  function showChord(name) {
    detail.textContent = '';
    if (!name) return;
    selected = name;
    results.querySelectorAll('.cl-item').forEach((b) => b.classList.toggle('on', b.dataset.name === name));
    const ch = C.parseChord(name);
    const m = /^([A-G])(#|b)?/.exec(name);
    const suffix = m ? name.slice(m[0].length).replace(/\/.*$/, '') : '';
    const type = TYPES.find((t) => t.s === suffix) || (ch ? TYPES.find((t) => t.s === ch.type) : null);
    if (m && ROOTS.includes(m[0]) && m[0] !== root) { root = m[0]; renderSetup(); renderResults(); }
    else if (!ed) renderSetup();                     // (Insert Into Editor follows the chord shown)
    const head = h('div', 'cl-chordhead');
    const isMine = !ch && C.customs().some((c) => c.name === name);
    head.append(h('span', 'cl-chordname' + (isMine ? ' custom' : ''), pretty(name) + (type && m ? ` · ${pretty(m[0])} ${type.name.charAt(0).toLowerCase() + type.name.slice(1)}` : isMine ? ' · custom chord' : '')));
    detail.appendChild(head);
    if (triadView) { showTriads(name, type, m, ch); return; }
    const list = C.voicings(name);
    if (!list.length) { detail.appendChild(h('p', 'cl-none', 'No playable shapes in this tuning.')); return; }
    const chosen = C.defaultIdx(name);
    const view = C.getView();
    const grid = h('div', 'cl-cards' + (view === 'tab' ? ' tab' : ''));
    list.forEach((v, i) => {
      const card = h('div', 'cl-card' + (i === chosen ? ' on' : '') + (v.custom ? ' custom' : ''));
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.title = v.custom ? 'Custom Chord' : '';
      card.appendChild(h('span', 'cl-card-name', pretty(name)));
      if (view === 'tab') card.appendChild(chordTab(v, name));
      else card.appendChild(C.diagram(v, name));
      card.appendChild(h('span', 'cl-card-sig', C.signature(v)));
      card.appendChild(h('span', 'cl-card-kind', kindOf(v, i)));
      if (i === chosen) card.appendChild(cardActions(name, v, i));
      const pick = () => {
        if (useHere(name, i)) return;                // changing a chord in the notes: this one goes there
        insertAtCaret(name, i);
        if (i !== chosen) C.setDefault(name, i);
        if (once) { close(); return; }
        if (i !== chosen) showChord(name);
      };
      // click: use it; double-click: hear it (on your instrument, tuning and capo)
      card.addEventListener('click', (e) => {
        if (e.target.closest('.cl-act')) return;
        if (e.detail > 1) return;
        clearTimeout(card._t);
        card._t = setTimeout(pick, 260);
      });
      card.addEventListener('dblclick', (e) => { if (e.target.closest('.cl-act')) return; clearTimeout(card._t); hearShape(v); });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      grid.appendChild(card);
    });
    detail.appendChild(grid);
  }
  // a shape, strummed down (low to high) on the song's instrument
  function hearShape(v) {
    const snd = window.FretStrums && window.FretStrums.sound;
    if (!snd || !v) return;
    const t = C.getTuning(), capo = C.getCapo ? C.getCapo() : 0;
    snd.stop();
    const inst = C.getInstrument ? C.getInstrument() : 'guitar';
    snd.setInstrument(inst === 'guitar' && t.length === 7 ? 'guitar7' : inst);
    let at = snd.start() + 0.05;
    v.frets.forEach((f, i) => { if (f >= 0 && t[i] != null) { snd.note(t[i] + capo + f, at, 0.5, 2.2); at += 0.035; } });
  }
  const typeOf = (name) => {
    const m = /^([A-G])(#|b)?/.exec(name || '');
    if (!m) return null;
    const suffix = name.slice(m[0].length).replace(/\/.*$/, '');
    return TYPES.find((t) => t.s === suffix) || null;
  };

  // ---------------------------------------------------------------------------
  // Triads view: the chord's three notes on each set of three strings next to
  // each other, in root position and both inversions, from low on the neck up.
  // ---------------------------------------------------------------------------
  const INV = ['Root Position', '1st Inversion', '2nd Inversion'];
  const ROLE = ['R', '3', '5'];
  function triadShapes(rootPc, iv) {
    const T = C.getTuning(), n = T.length, out = [];
    const pcs = iv.map((x) => (rootPc + x) % 12);
    for (let lo = 0; lo + 2 < n; lo++) {
      for (let inv = 0; inv < 3; inv++) {
        const order = [0, 1, 2].map((k) => pcs[(k + inv) % 3]);          // low → high string
        const found = [];
        const cands = (k) => { const b = ((order[k] - T[lo + k]) % 12 + 12) % 12; return [b, b + 12].filter((x) => x <= 15); };
        for (const a of cands(0)) for (const b of cands(1)) for (const c of cands(2)) {
          const fr = [a, b, c];
          if (a > 12) continue;
          const pressed = fr.filter((x) => x > 0);
          if (pressed.length && Math.max(...pressed) - Math.min(...pressed) > 4) continue;    // one hand position
          if (fr.includes(0) && pressed.length && Math.max(...pressed) > 4) continue;       // open strings only near the nut
          if (found.some((g) => g.join() === fr.join())) continue;
          found.push(fr);
        }
        for (const fr of found) {
          const frets = new Array(n).fill(-1);
          fr.forEach((x, k) => { frets[lo + k] = x; });
          const lowF = Math.min(...fr.filter((x) => x > 0).concat([99]));
          const fingers = frets.map((x) => (x > 0 ? Math.min(4, x - lowF + 1) : 0));
          out.push({ frets, fingers, root: rootPc, inv, set: lo, at: Math.min(...fr) });
        }
      }
    }
    return out;
  }
  const stringSetName = (lo, n) => `Strings ${n - lo}–${n - lo - 2}`;   // 6 = the thickest
  function showTriads(name, type, m, ch) {
    if (!m || !type || type.iv.length !== 3) {
      detail.appendChild(h('p', 'cl-none', 'Triads are three-note chords (major, minor, diminished, augmented, sus2, sus4). Pick one on the left, or use the Triads filter.'));
      return;
    }
    const rootPc = ch ? ch.root : ROOTS.indexOf(m[0]);
    const all = triadShapes(rootPc, type.iv);
    if (!all.length) { detail.appendChild(h('p', 'cl-none', 'No triad shapes in this tuning.')); return; }
    const n = C.getTuning().length;
    const roles = type.iv[1] === 2 ? ['R', '2', '5'] : type.iv[1] === 5 ? ['R', '4', '5'] : ROLE;
    detail.appendChild(h('div', 'cl-sub', `Notes low to high · Root Position ${roles.join(' ')} · 1st Inversion ${[roles[1], roles[2], roles[0]].join(' ')} · 2nd Inversion ${[roles[2], roles[0], roles[1]].join(' ')}`));
    const sets = [...new Set(all.map((v) => v.set))].sort((a, b) => a - b);
    for (const lo of sets) {
      detail.appendChild(h('div', 'cl-group cl-triadset', stringSetName(lo, n)));
      const grid = h('div', 'cl-cards cl-triads' + (C.getView() === 'tab' ? ' tab' : ''));
      all.filter((v) => v.set === lo).sort((a, b) => a.at - b.at || a.inv - b.inv).forEach((v) => {
        const card = h('div', 'cl-card');
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.title = `${pretty(name)} · ${INV[v.inv]} · click to put ${pretty(name)} in your notes`;
        card.appendChild(h('span', 'cl-card-name', pretty(name)));
        card.appendChild(C.diagram(v, name));
        card.appendChild(h('span', 'cl-card-sig', C.signature(v)));
        card.appendChild(h('span', 'cl-card-kind', INV[v.inv]));
        const pick = () => { insertAtCaret(name); if (once) close(); };
        card.addEventListener('click', pick);
        card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        grid.appendChild(card);
      });
      detail.appendChild(grid);
    }
  }

  // Clicking a chord puts its name at the cursor in the notes (once per chord
  // each time the window is open), as chord text, followed by a space.
  function insertAtCaret(name, i = 0) {
    if (insertAfter && !inserted.has(name)) {          // right after the chord you pointed at
      inserted.add(name);
      const a = insertAfter; insertAfter = null;
      a.fn(name, i);
      return;
    }
    if (!caret || inserted.has(name) || !editorEl.contains(caret.commonAncestorContainer)) return;
    inserted.add(name);
    editorEl.focus({ preventScroll: true });
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(caret);
    document.execCommand('insertText', false, `${name} `);
    caret = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    E.toast('Chord Inserted');
  }

  // Buttons on the chosen card: Insert (into this song's Chords), Edit, Delete (custom only)
  const ICONS = {
    insert: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  };
  function cardActions(name, v, i) {
    const row = h('div', 'cl-acts');
    const btn = (kind, title, fn) => {
      const b = h('button', `cl-act ${kind}`);
      b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = ICONS[kind];
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      row.appendChild(b);
    };
    btn('insert', 'Insert Into The Chords Panel', () => { C.addToToolbox(name, i); E.toast(`${pretty(name)} added to Chords`); });
    return row;
  }

  // ---------------------------------------------------------------------------
  // Chord editor: change the chosen shape or build your own. The library chord
  // is never changed; Save keeps it as a custom chord (Mine).
  //   click a fret: add a finger · again: next finger number · after 4: remove
  //   above the nut: open ○ / don't play ×
  // ---------------------------------------------------------------------------
  let ed = null;
  function openEditor(name, v, isNew = false) {
    const ch = C.parseChord(name);
    const custom = v && v.custom ? C.customs().find((c) => c.id === v.custom) : null;
    const n = C.getTuning().length;
    const fretted = v ? v.frets.filter((f) => f > 0) : [];
    ed = {
      id: custom ? custom.id : null,
      from: name,
      name: custom ? custom.name : `${name}__Custom`,
      frets: v ? v.frets.slice() : new Array(n).fill(-1),
      fingers: v ? v.fingers.slice() : new Array(n).fill(0),
      root: custom && custom.root != null ? custom.root : ch ? ch.root : (v && v.root != null ? v.root : null),
      base: Math.min(MAX_FRET - 4, fretted.length && Math.max(...fretted) > 5 ? Math.min(...fretted) : 1),
      isNew,
      named: !isNew,                // a name you typed (a new chord takes the name it finds until you do)
    };
    if (isNew) Object.assign(ed, { from: '', name: '', root: null, base: 1 });
    drawEditor();
  }
  const MAX_FRET = 12;
  function drawEditor() {
    renderSetup();                                   // Diagrams/Tabs are off while editing
    detail.textContent = '';
    const head = h('div', 'cl-chordhead');
    head.append(h('span', 'cl-chordname', ed.isNew ? 'Create A New Chord' : ed.id ? 'Edit custom chord' : `Customize ${pretty(ed.from)}`));
    detail.appendChild(head);
    detail.appendChild(h('div', 'cl-sub', ed.isNew ? 'Place the notes you play: it names the chord as you go. Save it to keep it as your own.' : ed.id ? 'Note: Changes are saved to this custom chord.' : 'Note: The original chord will not be overwritten.'));
    const nameRow = h('div', 'cl-namerow');
    const input = h('input', 'cl-name');
    input.maxLength = 20; input.spellcheck = false; input.value = ed.name;
    input.setAttribute('aria-label', 'Chord Name (One Word)');
    input.title = 'Chord Name (One Word)';
    input.placeholder = 'Name';
    input.addEventListener('input', () => { ed.name = input.value.replace(/\s+/g, ''); ed.named = !!ed.name; if (input.value !== ed.name) input.value = ed.name; });
    const fretSel = select('Fret', Array.from({ length: MAX_FRET - 4 }, (_, k) => [String(k + 1), String(k + 1)]), String(ed.base), (val) => { ed.base = +val; refresh(); });
    nameRow.append(input, h('span', 'cl-lbl', 'Fret'), fretSel);
    detail.appendChild(nameRow);

    // Diagram and tab side by side; change either one and the other follows.
    const row = h('div', 'cl-edrow');
    const gridBox = h('div');
    const side = h('div', 'cl-edside');
    const tabBox = tabEditor(() => refresh(true));
    const sig = h('span', 'cl-card-sig');
    const hint = h('span', 'cl-hint');
    const ident = h('div', 'cl-ident');
    side.append(tabBox, sig, hint, ident);
    row.append(gridBox, side);
    detail.appendChild(row);
    const help = h('div', 'cl-hint cl-help');
    help.append(h('div', null, 'Diagram: click a fret for finger 1, again for 2, 3, 4, then off. Above the nut: ○ / ×.'), h('div', null, 'Tab: type a fret, or x for a string not played.'));
    detail.appendChild(help);
    const msg = h('div', 'cl-warn');
    const acts = h('div', 'cl-actions');
    const save = h('button', 'cl-btn primary', 'Save');
    save.addEventListener('click', async () => {
      try {
        const c = await C.addCustom({ id: ed.id, name: ed.name, frets: ed.frets, fingers: ed.fingers, tuning: C.getTuning(), root: ed.root });
        ed = null;
        renderSetup();
        renderResults();
        const list = C.voicings(c.name);
        const at = Math.max(0, list.findIndex((x) => x.custom === c.id));
        if (useHere(c.name, at)) return;             // your variation goes into the notes
        C.setDefault(c.name, at);
        showChord(c.name);
        E.toast(`Saved custom ${pretty(c.name)}`);
      } catch (e) { msg.textContent = e.message; }
    });
    const cancel = h('button', 'cl-btn', 'Cancel');
    cancel.addEventListener('click', () => { const back = ed.from || selected; ed = null; renderSetup(); showChord(back); });
    acts.append(cancel, save);
    detail.append(acts, msg);

    function refresh(fromTab) {
      // keep the shown frets around the notes you placed
      const fr = ed.frets.filter((f) => f > 0);
      if (fr.length && (Math.min(...fr) < ed.base || Math.max(...fr) > ed.base + 4)) {
        ed.base = Math.max(1, Math.min(MAX_FRET - 4, Math.max(...fr) > 5 ? Math.min(...fr) : 1));
        fretSel.value = String(ed.base);
      }
      gridBox.textContent = '';
      gridBox.appendChild(editGrid(() => refresh()));
      if (!fromTab) tabBox.update();
      const v = { frets: ed.frets, fingers: ed.fingers, root: ed.root };
      sig.textContent = C.signature(v);
      // What chord is it? The likeliest name, other names it goes by, and its notes.
      const names = C.namesFor ? C.namesFor(ed.frets) : [];
      hint.textContent = '';
      ident.textContent = '';
      const played = ed.frets.map((f, i) => (f >= 0 ? (C.getTuning()[i] + f) % 12 : null)).filter((x) => x != null);
      if (!played.length) ident.appendChild(h('div', 'cl-ident-none', 'No notes yet'));
      else {
        const top = h('div', 'cl-ident-main');
        top.append(h('span', 'cl-ident-lbl', 'Chord'), h('b', 'cl-ident-name', names.length ? pretty(names[0]) : '?'));
        // This exact shape: in the library already, or new?
        if (names.length) {
          const sig = ed.frets.join();
          const inLib = names.some((nm) => C.voicings(nm).some((v) => !v.custom && v.frets.join() === sig));
          const mine = C.customs().some((c) => c.frets && c.frets.join() === sig && c.id !== ed.id);
          top.appendChild(h('span', `cl-ident-badge ${inLib || mine ? 'have' : 'new'}`, inLib ? '(already in library)' : mine ? '(already in Mine)' : 'New'));
        }
        ident.appendChild(top);
        if (names.length > 1) {
          const also = h('div', 'cl-ident-also');
          also.appendChild(h('span', 'cl-ident-lbl', 'Also'));
          names.slice(1).forEach((nm) => {
            const b = h('button', 'cl-ident-chip', pretty(nm));
            b.type = 'button'; b.title = `Call it ${pretty(nm)}`;
            b.addEventListener('click', () => { ed.name = nm; ed.named = true; input.value = nm; const c = C.parseChord(nm); if (c) ed.root = c.root; refresh(); });
            also.appendChild(b);
          });
          ident.appendChild(also);
        }
        const notes = h('div', 'cl-ident-notes');
        notes.append(h('span', 'cl-ident-lbl', 'Notes'), document.createTextNode([...new Set(played)].map((pc) => pretty(C.SHARP_NAMES[pc])).join(' ')));
        ident.appendChild(notes);
      }
      // a new chord takes the name it finds (until you type one)
      if (ed.isNew && !ed.named) {
        ed.name = names[0] || '';
        input.value = ed.name;
        const c = names[0] ? C.parseChord(names[0]) : null;
        const r = c ? c.root : null;
        if (r !== ed.root) { ed.root = r; gridBox.textContent = ''; gridBox.appendChild(editGrid(() => refresh())); }   // root in red
      }
    }
    refresh();
    input.focus();
  }

  // Tab you can type in: thinnest string on top; a fret number, or x / blank = not played.
  function tabEditor(onChange) {
    const t = C.getTuning(), names = C.stringNames(t), n = ed.frets.length;
    const box = h('div', 'cl-tabedit');
    const inputs = [];
    for (let r = 0; r < n; r++) {
      const i = n - 1 - r;
      const line = h('div', 'cl-tabline');
      line.append(h('span', 'cl-tabname', names[i] || ''));
      const lane = h('span', 'cl-tablane');
      const inp = h('input', 'cl-tabin');
      inp.maxLength = 2;
      inp.title = `${names[i]} String: Fret, Or X`;
      inp.setAttribute('aria-label', `${names[i]} string fret`);
      inp.addEventListener('input', () => {
        const val = inp.value.trim().toLowerCase();
        if (val === '' || val === 'x') { ed.frets[i] = -1; ed.fingers[i] = 0; }
        else if (/^\d{1,2}$/.test(val) && +val <= MAX_FRET) {
          if (ed.frets[i] !== +val) { ed.frets[i] = +val; ed.fingers[i] = +val > 0 ? (ed.fingers[i] || 1) : 0; }
        } else { inp.classList.add('bad'); return; }
        inp.classList.remove('bad');
        onChange();
      });
      inp.addEventListener('blur', () => box.update());
      lane.appendChild(inp);
      line.appendChild(lane);
      box.appendChild(line);
      inputs[i] = inp;
    }
    box.update = () => inputs.forEach((inp, i) => { if (document.activeElement !== inp) { inp.value = ed.frets[i] < 0 ? 'x' : String(ed.frets[i]); inp.classList.remove('bad'); } });
    box.update();
    return box;
  }

  // The clickable chord diagram for the editor.
  function editGrid(onChange) {
    const n = ed.frets.length, rows = 5, gap = 26, fh = 30, left = 34, top = 30;
    const W = left * 2 + gap * (n - 1), H = top + rows * fh + 14;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cl-edgrid', style: `width:${W}px` });
    const t = C.getTuning(), names = C.stringNames(t);
    for (let i = 0; i < n; i++) sv('line', { x1: left + i * gap, y1: top, x2: left + i * gap, y2: top + rows * fh, class: 'cl-ed-line' }, svg);
    for (let r = 0; r <= rows; r++) sv('line', { x1: left, y1: top + r * fh, x2: left + gap * (n - 1), y2: top + r * fh, class: r === 0 && ed.base === 1 ? 'cl-ed-nut' : 'cl-ed-line' }, svg);
    if (ed.base > 1) { const tx = sv('text', { x: left - 10, y: top + fh / 2 + 4, 'text-anchor': 'end', class: 'cl-ed-base' }, svg); tx.textContent = String(ed.base); }
    for (let i = 0; i < n; i++) {
      const x = left + i * gap;
      const nm = sv('text', { x, y: H - 1, 'text-anchor': 'middle', class: 'cl-ed-str' }, svg); nm.textContent = names[i] || '';
      const f = ed.frets[i];
      const isRoot = (ff) => ed.root != null && (t[i] + ff) % 12 === ed.root;
      if (f < 0) { const tx = sv('text', { x, y: top - 9, 'text-anchor': 'middle', class: 'cl-ed-x' }, svg); tx.textContent = '×'; }
      else if (f === 0) sv('circle', { cx: x, cy: top - 13, r: 6, class: isRoot(0) ? 'cl-ed-open root' : 'cl-ed-open' }, svg);
      else if (f >= ed.base && f < ed.base + rows) {
        const y = top + (f - ed.base + 0.5) * fh;
        sv('circle', { cx: x, cy: y, r: 11, class: isRoot(f) ? 'cl-ed-dot root' : 'cl-ed-dot' }, svg);
        if (ed.fingers[i]) { const tx = sv('text', { x, y: y + 4.5, 'text-anchor': 'middle', class: 'cl-ed-fing' }, svg); tx.textContent = String(ed.fingers[i]); }
      }
    }
    svg.addEventListener('click', (e) => {
      const box = svg.getBoundingClientRect();
      const px = (e.clientX - box.left) * (W / box.width), py = (e.clientY - box.top) * (H / box.height);
      const i = Math.round((px - left) / gap);
      if (i < 0 || i >= n) return;
      if (py < top) { ed.frets[i] = ed.frets[i] === 0 ? -1 : 0; ed.fingers[i] = 0; onChange(); return; }
      const r = Math.floor((py - top) / fh);
      if (r < 0 || r >= rows) return;
      const fret = ed.base + r;
      if (fret > MAX_FRET) return;
      if (ed.frets[i] !== fret) { ed.frets[i] = fret; ed.fingers[i] = 1; }
      else if (ed.fingers[i] < 4) ed.fingers[i] += 1;
      else { ed.frets[i] = -1; ed.fingers[i] = 0; }
      onChange();
    });
    return svg;
  }

  window.addEventListener('mygc:chords-changed', () => { if (!overlay.hidden) renderResults(); });
  window.addEventListener('mygc:chordview', () => { if (!overlay.hidden) { renderSetup(); if (!ed) showChord(selected); } });

  document.getElementById('chordEditorBtn').addEventListener('click', open);
  window.FretChordLib = { open, close, showChord, select, tuningSelect, fillHead };
})();
