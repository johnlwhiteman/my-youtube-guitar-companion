/* My YouTube Guitar Companion · Tools ▸ Scales Editor — a library of scales on the fretboard.
 *
 * Left: Find A Scale, All · Library · Mine, every scale grouped.
 * Right: Root, Instrument, Tuning, Position (whole neck or one box), Labels;
 * the scale's notes and formula; the fretboard; the box as tab.
 * Insert As Image / Insert As Tab put it in the notes at the cursor.
 * Customize makes your own copy (Mine): pick its notes on the chips or by
 * clicking the fretboard. The library scale is never changed.
 * Stored (global): customScales = [{ id, name, iv: [semitones above the root] }]
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const L = window.FretChordLib;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const SCALES = [
    { id: 'major', name: 'Major', group: 'Major & Minor', iv: [0, 2, 4, 5, 7, 9, 11] },
    { id: 'minor', name: 'Natural Minor', group: 'Major & Minor', iv: [0, 2, 3, 5, 7, 8, 10] },
    { id: 'harmmin', name: 'Harmonic Minor', group: 'Major & Minor', iv: [0, 2, 3, 5, 7, 8, 11] },
    { id: 'melmin', name: 'Melodic Minor', group: 'Major & Minor', iv: [0, 2, 3, 5, 7, 9, 11] },
    { id: 'minpent', name: 'Minor Pentatonic', group: 'Pentatonic & Blues', iv: [0, 3, 5, 7, 10] },
    { id: 'majpent', name: 'Major Pentatonic', group: 'Pentatonic & Blues', iv: [0, 2, 4, 7, 9] },
    { id: 'blues', name: 'Blues', group: 'Pentatonic & Blues', iv: [0, 3, 5, 6, 7, 10] },
    { id: 'majblues', name: 'Major Blues', group: 'Pentatonic & Blues', iv: [0, 2, 3, 4, 7, 9] },
    { id: 'suspent', name: 'Suspended Pentatonic', group: 'Pentatonic & Blues', iv: [0, 2, 5, 7, 10] },
    { id: 'ionian', name: 'Ionian', group: 'Modes', iv: [0, 2, 4, 5, 7, 9, 11] },
    { id: 'dorian', name: 'Dorian', group: 'Modes', iv: [0, 2, 3, 5, 7, 9, 10] },
    { id: 'phrygian', name: 'Phrygian', group: 'Modes', iv: [0, 1, 3, 5, 7, 8, 10] },
    { id: 'lydian', name: 'Lydian', group: 'Modes', iv: [0, 2, 4, 6, 7, 9, 11] },
    { id: 'mixolydian', name: 'Mixolydian', group: 'Modes', iv: [0, 2, 4, 5, 7, 9, 10] },
    { id: 'aeolian', name: 'Aeolian', group: 'Modes', iv: [0, 2, 3, 5, 7, 8, 10] },
    { id: 'locrian', name: 'Locrian', group: 'Modes', iv: [0, 1, 3, 5, 6, 8, 10] },
    { id: 'phrygdom', name: 'Phrygian Dominant', group: 'More Scales', iv: [0, 1, 4, 5, 7, 8, 10] },
    { id: 'lyddom', name: 'Lydian Dominant', group: 'More Scales', iv: [0, 2, 4, 6, 7, 9, 10] },
    { id: 'altered', name: 'Altered', group: 'More Scales', iv: [0, 1, 3, 4, 6, 8, 10] },
    { id: 'hungmin', name: 'Hungarian Minor', group: 'More Scales', iv: [0, 2, 3, 6, 7, 8, 11] },
    { id: 'dblharm', name: 'Double Harmonic', group: 'More Scales', iv: [0, 1, 4, 5, 7, 8, 11] },
    { id: 'bebopdom', name: 'Bebop Dominant', group: 'More Scales', iv: [0, 2, 4, 5, 7, 9, 10, 11] },
    { id: 'wholetone', name: 'Whole Tone', group: 'More Scales', iv: [0, 2, 4, 6, 8, 10] },
    { id: 'dimwh', name: 'Diminished (Whole-Half)', group: 'More Scales', iv: [0, 2, 3, 5, 6, 8, 9, 11] },
    { id: 'dimhw', name: 'Diminished (Half-Whole)', group: 'More Scales', iv: [0, 1, 3, 4, 6, 7, 9, 10] },
    { id: 'hirajoshi', name: 'Hirajoshi', group: 'More Scales', iv: [0, 2, 3, 7, 8] },
    { id: 'insen', name: 'In Sen', group: 'More Scales', iv: [0, 1, 5, 7, 10] },
    { id: 'chromatic', name: 'Chromatic', group: 'More Scales', iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  ];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  // What each mode sounds like (shown with the mode)
  const MODE_INFO = {
    ionian: 'The major scale: bright and settled.',
    dorian: 'Minor with a raised 6th: minor but hopeful, jazzy and funky (“Oye Como Va”, “Scarborough Fair”).',
    phrygian: 'Minor with a ♭2: dark, Spanish and flamenco-like, heavy metal riffs.',
    lydian: 'Major with a ♯4: dreamy, floating, film-music magic.',
    mixolydian: 'Major with a ♭7: bluesy, rock and roll, folk (“Norwegian Wood”).',
    aeolian: 'The natural minor scale: sad, serious.',
    locrian: 'A ♭2 and a ♭5: tense and unstable, rarely the home of a song.',
  };
  const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const pretty = (n) => String(n).replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
  const pcOf = (r) => ROOTS.indexOf(r);

  // Note names of the scale, each pitch class → its name (7-note scales use every letter once)
  function spell(root, iv) {
    const rpc = pcOf(root);
    const out = {};
    if (iv.length === 7) {
      const rl = LETTERS.indexOf(root[0]);
      let ok = true;
      iv.forEach((x, i) => {
        const pc = (rpc + x) % 12;
        const letter = (rl + i) % 7;
        let acc = (((pc - LETTER_PC[letter]) % 12) + 12) % 12;
        if (acc > 6) acc -= 12;
        if (Math.abs(acc) > 1) ok = false;
        out[pc] = LETTERS[letter] + (acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc));
      });
      if (ok) return out;
    }
    const names = /b/.test(root) || root === 'F' ? FLATS : SHARPS;
    iv.forEach((x) => { out[(rpc + x) % 12] = names[(rpc + x) % 12]; });
    return out;
  }
  // Degrees: 1 2 ♭3 … (7-note scales count every step: Lydian has ♯4)
  function degrees(iv) {
    if (iv.length === 7 && iv[0] === 0) {
      const d = iv.map((x, i) => { const diff = x - MAJOR[i]; return Math.abs(diff) <= 1 ? (diff < 0 ? '♭'.repeat(-diff) : '♯'.repeat(diff)) + (i + 1) : null; });
      if (d.every(Boolean)) return d;
    }
    return iv.map((x) => DEG[x]);
  }

  // ---------------------------------------------------------------------------
  // Your scales
  // ---------------------------------------------------------------------------
  let customs = [];
  const newId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  function cleanScale(s) {
    if (!s || typeof s !== 'object') return null;
    const name = String(s.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30);
    const iv = [...new Set((Array.isArray(s.iv) ? s.iv : []).filter((x) => Number.isInteger(x) && x >= 0 && x <= 11))].sort((a, b) => a - b);
    if (!name || iv[0] !== 0 || iv.length < 2) return null;
    const id = /^s\w{1,24}$/.test(String(s.id || '')) ? String(s.id) : newId();
    return { id, name, iv };
  }
  async function loadCustoms() {
    try { const r = await E.store.get('customScales'); customs = (Array.isArray(r && r.customScales) ? r.customScales : []).map(cleanScale).filter(Boolean).slice(0, 300); } catch (_) { customs = []; }
  }
  const persist = () => E.store.set({ customScales: customs }).then(() => window.dispatchEvent(new Event('mygc:item-saved'))).catch(() => {});
  loadCustoms();
  window.addEventListener('mygc:data-changed', () => loadCustoms().then(() => { if (!overlay.hidden) { renderResults(); show(); } }));

  // ---------------------------------------------------------------------------
  // Fretboard: thinnest string on top (like tab). Root red, other notes blue.
  // ---------------------------------------------------------------------------
  const SVGNS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, parent) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const PAL = {
    light: { bg: '#ffffff', line: '#a3a39e', nut: '#2b2b2b', inlay: '#e6e6e2', text: '#5b5b57', title: '#1b1b1b', blue: '#1f6fe0', red: '#e0393f', capo: '#c98a2e', off: '#d7d7d2' },
    dark: { bg: 'none', line: '#6c6c72', nut: '#e8e8e8', inlay: '#3a3a40', text: '#a9a9ae', title: '#f0f0f0', blue: '#3b82f6', red: '#ef4444', capo: '#e0a650', off: '#4a4a50' },
  };
  const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  /**
   * o: { tuning, rootPc, iv, from, to, labels: 'notes'|'degrees'|'none', names, degs,
   *      capo, pal, title, editable (adds a click target per spot, data-s/data-f) }
   */
  function board(o) {
    const t = o.tuning, n = t.length, pal = o.pal;
    const vert = !!o.vertical, flip = !!o.flip;          // flip: the low string on top (or on the right, upright)
    const box = o.from > 0 || o.to <= 6;
    const fw = box ? 46 : (vert ? 34 : 38), sg = box ? 22 : (vert ? 22 : 19), r = box ? 9.5 : 8.3;
    const openW = o.from === 0 ? 26 : 0, titleH = o.title ? 24 : 0;
    const start = o.from === 0 ? 1 : o.from;
    const cols = o.to - start + 1;
    // "along" runs down the neck (nut → body), "across" over the strings
    const names0 = o.lead != null ? Math.max(18, o.lead) : 26, nutA = names0 + openW, endA = nutA + cols * fw;
    const a0 = vert ? titleH + 4 : 0;                     // along starts here
    const c0 = vert ? 30 : titleH + 12;                   // the first string's across
    const cEnd = c0 + (n - 1) * sg;
    const W = vert ? cEnd + 18 : endA + 12, H = vert ? a0 + endA + 10 : cEnd + 26;
    const pt = (a, c) => (vert ? [c, a0 + a] : [a, c]);
    const svg = sv('svg', { xmlns: SVGNS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'sc-board', style: `width:${W}px;height:${H}px` });
    if (pal.bg !== 'none') sv('rect', { x: 0, y: 0, width: W, height: H, fill: pal.bg }, svg);
    if (o.title) { const tx = sv('text', { x: 6, y: 16, fill: pal.title, 'font-family': FONT, 'font-size': 13, 'font-weight': 700 }, svg); tx.textContent = o.title; }
    // across of string i: horizontal puts the low string at the bottom, upright on the left (flip swaps)
    const rank = (i) => (vert ? (flip ? n - 1 - i : i) : (flip ? i : n - 1 - i));
    const cOf = (i) => c0 + rank(i) * sg;
    const aOf = (f) => (f === 0 ? names0 + openW / 2 : nutA + (f - start + 0.5) * fw);
    const midC = c0 + ((n - 1) * sg) / 2;
    const dot = (a, c, rr, fill) => { const [x, y] = pt(a, c); return sv('circle', { cx: x, cy: y, r: rr, fill }, svg); };
    const line = (a1, c1, a2, c2, attrs) => { const [x1, y1] = pt(a1, c1), [x2, y2] = pt(a2, c2); return sv('line', { x1, y1, x2, y2, ...attrs }, svg); };
    const text = (a, c, str, attrs) => { const [x, y] = pt(a, c); const tx = sv('text', { x, y, 'font-family': FONT, 'text-anchor': 'middle', ...attrs }, svg); tx.textContent = str; return tx; };
    // inlays
    for (let f = start; f <= o.to; f++) {
      if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) dot(aOf(f), midC, 5, pal.inlay);
      if (f === 12 || f === 24) { dot(aOf(f), midC - sg, 5, pal.inlay); dot(aOf(f), midC + sg, 5, pal.inlay); }
    }
    // strings and frets
    for (let i = 0; i < n; i++) line(o.from === 0 ? names0 + 4 : nutA, cOf(i), endA, cOf(i), { stroke: pal.line, 'stroke-width': 1 + (i < n / 2 ? 0.6 : 0) });
    for (let k = 0; k <= cols; k++) {
      const a = nutA + k * fw;
      const nut = k === 0 && o.from === 0;
      line(a, c0 - (nut ? 1 : 0), a, cEnd + (nut ? 1 : 0), { stroke: nut ? (o.capo ? pal.capo : pal.nut) : pal.line, 'stroke-width': nut ? 4.5 : 1.2, 'stroke-linecap': nut && o.capo ? 'round' : 'butt' });
    }
    // string names (before the nut), fret numbers (under the neck, or to its left upright)
    const names = o.stringNames || C.stringNames(t);
    for (let i = 0; i < n; i++) text(vert ? 12 : 11, cOf(i) + (vert ? 0 : 3.5), names[i] || '', { fill: pal.text, 'font-size': 9.5, 'font-weight': 600 });
    const numAt = (a, str, attrs) => (vert ? text(a + 3.5, 13, str, attrs) : text(a, H - 6, str, attrs));
    for (let f = start; f <= o.to; f++) {
      if (!box && ![3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(f)) continue;
      numAt(aOf(f), String(f + (o.capo || 0)), { fill: pal.text, 'font-size': 10 });
    }
    if (o.capo && o.from === 0) numAt(nutA, vert ? `C${o.capo}` : `Capo ${o.capo}`, { fill: pal.capo, 'font-size': 9.5, 'font-weight': 700 });
    // notes
    const set = new Set(o.iv);
    const only = o.only ? new Set(o.only.map(([i, f]) => `${i}:${f}`)) : null;
    for (let i = 0; i < n; i++) {
      for (let f = o.from; f <= o.to; f++) {
        if (f > 0 && f < start) continue;
        if (only && !only.has(`${i}:${f}`)) continue;
        const pc = ((t[i] + f) % 12 + 12) % 12;
        const d = (pc - o.rootPc + 12) % 12;
        const [x, y] = pt(aOf(f), cOf(i));
        if (set.has(d)) {
          sv('circle', { cx: x, cy: y, r, fill: d === 0 ? pal.red : pal.blue, 'data-sf': `${i}:${f}`, class: 'sc-note' }, svg);
          const label = o.labels === 'notes' ? pretty(o.names[pc] || '') : o.labels === 'degrees' ? o.degs[d] : '';
          if (label) {
            const tx = sv('text', { x, y: y + 3.3, fill: '#ffffff', 'font-family': FONT, 'font-size': label.length > 2 ? 7.2 : 8.6, 'font-weight': 700, 'text-anchor': 'middle' }, svg);
            tx.textContent = label;
          }
        } else if (o.editable) sv('circle', { cx: x, cy: y, r: 3, fill: pal.off }, svg);
        if (o.editable) {
          const wa = (f === 0 ? openW : fw) - 2;
          sv('rect', vert ? { x: x - sg / 2, y: y - fw / 2 + 1, width: sg, height: wa } : { x: x - fw / 2 + 1, y: y - sg / 2, width: wa, height: sg }, svg).setAttribute('class', 'sc-hit');
          svg.lastChild.setAttribute('fill', 'transparent'); svg.lastChild.setAttribute('data-pc', pc);
        }
      }
    }
    return svg;
  }
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  // PNG of a board (always light, on white), for the notes
  async function toPng(svg) {
    const W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    await img.decode();
    const k = 2;
    const cv = document.createElement('canvas');
    cv.width = W * k; cv.height = H * k;
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return { src: cv.toDataURL('image/png'), width: Math.round(W * (W < 420 ? 1.3 : 1)) };
  }

  // Positions: start on each scale note of the lowest string and climb the
  // scale, a few notes per string (2 for pentatonic, 3 for 6–8 notes: the usual
  // boxes and 3-notes-per-string shapes). notes: [[string, fret], …] in order.
  function positions(t, rootPc, iv) {
    const set = new Set(iv), n = t.length;
    const inScale = (p) => set.has(((p % 12) - rootPc + 24) % 12);
    const next = (p) => { do p++; while (!inScale(p)); return p; };
    const k = iv.length <= 5 ? 2 : iv.length <= 8 ? 3 : 4;
    const out = [];
    for (let s = 0; s <= 11; s++) {
      if (!inScale(t[0] + s)) continue;
      const notes = [];
      let p = t[0] + s, str = 0, cnt = 0, guard = 0;
      while (str < n && guard++ < 200) {
        if (cnt === k) { str++; cnt = 0; continue; }
        const f = p - t[str];
        if (f < 0) { p = next(p); continue; }           // below this string (re-entrant tunings)
        if (f > 20) break;
        notes.push([str, f]); cnt++; p = next(p);
      }
      const frets = notes.map((x) => x[1]);
      const lo = Math.min(...frets), hi = Math.max(...frets);
      const from = lo <= 1 ? 0 : lo;
      out.push({ s, notes, from, to: Math.max(hi, from === 0 ? 4 : from + 3) });
    }
    return out;
  }
  // A position as tab: its notes in order, bars every 8 notes
  // o.noBars: one run, no bar lines (Scales' own tab); o.lowTop: the low string on top (flipped)
  function scaleTab(t, p, name, o = {}) {
    const n = t.length;
    const strings = C.stringNames(t).slice().reverse();
    const cols = [];
    p.notes.forEach(([i, f], k) => {
      const c = strings.map(() => '');
      c[n - 1 - i] = String(f);
      cols.push({ c, sf: [i, f] });
      if (!o.noBars && (k + 1) % 8 === 0) cols.push({ bar: true });
    });
    if (!o.noBars && (!cols.length || !cols[cols.length - 1].bar)) cols.push({ bar: true });
    if (o.lowTop) { strings.reverse(); cols.forEach((c) => { if (c.c) c.c.reverse(); }); }
    return { name, strings, cols };
  }

  // ---------------------------------------------------------------------------
  // Window
  // ---------------------------------------------------------------------------
  const ICON = {
    image: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>',
    tab: '<svg viewBox="0 0 24 24"><path d="M3 6h18M3 10h18M3 14h18M3 18h18"/><path d="M8 4v16" stroke-width="1.5"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  };
  const overlay = h('div', 'cl-overlay sc-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Scales">
      <div class="cl-head">
        <span class="cl-title"><svg viewBox="0 0 24 24" class="edicon"><path d="M1.5 3.5h17M1.5 9h17M1.5 14.5h10M7 2v14M13 2v9" class="ln"/><circle cx="4" cy="14.5" r="1.9" class="dot root"/><circle cx="4" cy="9" r="1.9" class="dot"/><circle cx="10" cy="9" r="1.9" class="dot"/><circle cx="10" cy="3.5" r="1.9" class="dot"/><circle cx="16" cy="3.5" r="1.9" class="dot"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>Scales</span>
        <button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-headctl"></div>
      <div class="cl-body">
        <div class="cl-left">
          <input class="cl-search" type="search" placeholder="Find A Scale" aria-label="Find A Scale" maxlength="30" spellcheck="false">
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
  const $o = (s) => overlay.querySelector(s);
  const search = $o('.cl-search'), results = $o('.cl-results'), setup = $o('.cl-setup'), detail = $o('.cl-detail');

  let filter = 'all', root = 'A', selId = 'minpent', pos = 'all', labels = 'notes', ed = null;
  // How the fretboard is drawn (remembered): vertical = upright, flip = the low string on top (or right)
  const look = { vertical: false, flip: false };
  E.store.get('scalesLook').then((r) => { if (r && r.scalesLook) Object.assign(look, r.scalesLook); }).catch(() => {});
  const saveLook = () => E.store.set({ scalesLook: { vertical: look.vertical, flip: look.flip } }).catch(() => {});
  const editorEl = document.getElementById('editor');
  let caret = null;

  const findScale = (id) => SCALES.find((s) => s.id === id) || customs.find((s) => s.id === id) || null;
  const isMine = (id) => customs.some((s) => s.id === id);
  const fullName = (s) => `${pretty(root)} ${s.name}`;

  async function open() {
    E.closeMenus();
    const sel = getSelection();
    caret = sel.rangeCount && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.getRangeAt(0).cloneRange() : E.caretRange();
    await loadCustoms();
    ed = null;
    overlay.hidden = false;
    L.fillHead(overlay);
    renderSetup(); renderResults(); show();
    search.focus();
  }
  function close() { if (tabPlayer && tabPlayer.isPlaying()) tabPlayer.stop(); overlay.hidden = true; ed = null; }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden || e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    if (ed) { ed = null; renderSetup(); show(); } else close();
  }, true);

  // Left: the scales
  function item(s, mine) {
    const b = h('button', 'cl-item' + (mine ? ' custom' : '') + (s.id === selId ? ' on' : ''));
    b.dataset.id = s.id;
    b.append(h('span', 'cl-item-name', s.name), h('span', 'cl-item-desc', degrees(s.iv).join(' ')));
    b.addEventListener('click', () => { selId = s.id; ed = null; pos = 'all'; renderSetup(); show(); });
    return b;
  }
  function renderResults() {
    let q = search.value.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
    const m = /^([a-gA-G])(#|b)?(\s+|$)(.*)$/.exec(q);
    if (m) { const r = m[1].toUpperCase() + (m[2] || ''); const k = ROOTS.indexOf(r) >= 0 ? r : SHARPS.indexOf(r) >= 0 ? ROOTS[SHARPS.indexOf(r)] : null; if (k && k !== root) { root = k; renderSetup(); show(); } q = m[4]; }
    const ql = q.toLowerCase();
    results.textContent = '';
    let any = false, last = '';
    if (filter !== 'mine') {
      for (const s of SCALES) {
        if (ql && !s.name.toLowerCase().includes(ql)) continue;
        if (s.group !== last) { results.appendChild(h('div', 'cl-group', s.group)); last = s.group; }
        results.appendChild(item(s, false)); any = true;
      }
    }
    if (filter !== 'lib') {
      const mine = customs.filter((s) => !ql || s.name.toLowerCase().includes(ql));
      if (mine.length) { results.appendChild(h('div', 'cl-group', 'Mine')); mine.forEach((s) => results.appendChild(item(s, true))); any = true; }
    }
    if (!any) results.appendChild(h('p', 'cl-none', filter === 'mine' ? 'You have no scales of your own yet.' : 'No scales found.'));
  }
  search.addEventListener('input', renderResults);
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const b = results.querySelector('.cl-item');
    if (b) b.click();
  });
  $o('.cl-filters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    filter = b.dataset.f;
    $o('.cl-filters').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    renderResults();
  });

  // Right: Root · Instrument · Tuning · Position · Labels
  function renderSetup() {
    setup.textContent = '';
    const row = h('div', 'cl-setrow');
    const s = findScale(selId) || SCALES[0];
    const rootSel = L.select('Root', ROOTS.map((r) => [r, pretty(r)]), root, (v) => { root = v; show(); });
    const ps = positions(C.getTuning(), pcOf(root), ed ? [...ed.iv] : s.iv);
    if (pos !== 'all' && !ps[pos]) pos = 'all';
    const posSel = L.select('Position', [['all', 'Whole Neck'], ...ps.map((p, k) => [String(k), `Position ${k + 1} (Frets ${p.from}–${p.to})`])], String(pos), (v) => { pos = v === 'all' ? 'all' : +v; show(); });
    posSel.disabled = !!ed;
    const labSel = L.select('Labels', [['notes', 'Note Names'], ['degrees', 'Intervals'], ['none', 'No Labels']], labels, (v) => { labels = v; show(); });
    // The fretboard: across (Horizontal) or upright (Vertical), and which side the low string is on
    const orient = L.select('Fretboard', [['h', 'Horizontal'], ['v', 'Vertical']], look.vertical ? 'v' : 'h', (v) => { look.vertical = v === 'v'; saveLook(); show(); });
    const flipBtn = h('button', 'cl-btn small sc-flip');
    flipBtn.type = 'button';
    const low = C.stringNames()[0] || 'E';
    const where = look.vertical ? (look.flip ? 'Right' : 'Left') : (look.flip ? 'Top' : 'Bottom');
    flipBtn.innerHTML = `<svg viewBox="0 0 24 24"><path d="${look.vertical ? 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4' : 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4'}"/></svg><span>Low ${pretty(low)}: ${where}</span>`;
    flipBtn.title = `Flip the fretboard: the low ${pretty(low)} string on the ${look.vertical ? (look.flip ? 'left' : 'right') : (look.flip ? 'bottom' : 'top')} instead`;
    flipBtn.addEventListener('click', () => { look.flip = !look.flip; saveLook(); show(); });
    const cur = findScale(selId);
    const mine = !!cur && isMine(cur.id);
    const edSave = () => { const b = detail.querySelector('.cl-actions .cl-btn.primary'); if (b) b.click(); };
    const bar = window.FretLibBar({
      noun: 'Scale',
      newTitle: 'Make a scale of your own: pick its notes, and it tells you which scale (or mode) they make',
      newDisabled: !!ed,
      onNew: () => { ed = { id: null, from: null, fromName: '', name: '', iv: new Set([0]), isNew: true, named: false }; show(); },
      insert: { disabled: !!ed || !cur, title: cur && !ed ? `Put ${fullName(cur)} in your notes: as a picture of the fretboard, or as tab` : 'Pick a scale first',
        choices: [['As A Picture', () => { const sc = findScale(selId); if (sc) insertImage(sc); }], ['As Tab', () => { const sc = findScale(selId); if (sc) insertTab(sc); }]] },
      save: ed ? { title: 'Save This Scale (Mine)', fn: edSave } : { title: mine ? 'Saved (it is one of yours)' : 'Save: make a copy first, then change it and save', disabled: true, fn: () => {} },
      del: { title: mine ? 'Delete This Custom Scale' : 'Delete: only your own scales', disabled: !!ed || !mine, fn: async () => {
        customs = customs.filter((x) => x.id !== cur.id);
        await persist();
        E.toast(`Deleted ${cur.name}`);
        selId = 'minpent';
        renderResults(); show();
      } },
      copy: { title: mine ? 'Edit This Custom Scale' : 'Make A Custom Copy (to change its notes)', disabled: !!ed || !cur, fn: () => openEditor(cur) },
    });
    setup.appendChild(bar);
    row.append(h('span', 'cl-lbl', 'Root'), rootSel, posSel, labSel, orient, flipBtn);
    setup.appendChild(row);
  }
  window.addEventListener('mygc:tuning-changed', () => { if (!overlay.hidden) { renderSetup(); show(); } });

  // What is drawn: the scale (or the one being edited) at the chosen position
  function view(s, iv, pal, withTitle) {
    const t = C.getTuning(), rpc = pcOf(root), capo = C.getCapo();
    const ps = positions(t, rpc, iv);
    const p = !ed && pos !== 'all' && ps[pos] ? ps[pos] : null;
    const title = withTitle ? `${fullName(s)}${p ? ` · Position ${pos + 1}` : ''}${capo ? ` · Capo ${capo}` : ''}` : '';
    return board({
      tuning: t, rootPc: rpc, iv, from: p ? p.from : 0, to: p ? p.to : 15, only: p ? p.notes : null, labels, capo, pal, title,
      names: spell(root, iv), degs: Object.fromEntries(iv.map((x, i) => [x, degrees(iv)[i]])), editable: !!ed,
      vertical: look.vertical, flip: look.flip,
    });
  }

  // ----- The tab: up the scale (or down), its chord above; loop it like the Licks -----
  let tabDown = false;
  const tabPrac = (() => { const L = window.FretPracticeLib; return L ? { ...L.PRAC_DEFAULTS } : { reps: 0, bpm: 50, pause: 0, rampOn: false, rampStart: 40, rampStep: 5 }; })();
  E.store.get(['scaleTabDown', 'scaleTabPrac']).then((r) => {
    if (r && r.scaleTabDown === true) tabDown = true;
    const L = window.FretPracticeLib;
    if (L && r && r.scaleTabPrac) L.cleanPrac(r.scaleTabPrac, tabPrac);
  }).catch(() => {});
  let tabLine = null, tabView = null, tabPlayer = null, tabCols = [];
  const chordOfScale = (iv) => `${root}${iv.includes(3) && !iv.includes(4) ? (iv.includes(6) && !iv.includes(7) ? 'dim' : 'm') : ''}`;
  // light up the note playing on the fretboard too
  function lightBoard(sf) {
    detail.querySelectorAll('.sc-board circle.sc-on').forEach((c) => c.classList.remove('sc-on'));
    if (!sf) return;
    const c = detail.querySelector(`.sc-board circle[data-sf="${sf[0]}:${sf[1]}"]`);
    if (c) c.classList.add('sc-on');
  }
  function tabCard(sc, t, p, k) {
    const L = window.FretPracticeLib, T = window.FretTabs;
    const box = h('div', 'sc-tabcard tb-overlay');
    const top = h('div', 'sc-tabtop');
    const dl = h('label', 'tb-switch');
    dl.title = 'Down the scale (off: up the scale)';
    const cb = h('input'); cb.type = 'checkbox'; cb.checked = tabDown;
    cb.addEventListener('change', () => { tabDown = cb.checked; E.store.set({ scaleTabDown: tabDown }).catch(() => {}); show(); });
    dl.append(cb, h('span', null, 'Down The Scale'));
    top.appendChild(dl);
    box.appendChild(top);
    // up, or down; flipped like the fretboard (the low string on top)
    const lowTop = look.flip && !look.vertical;
    const notes = tabDown ? p.notes.slice().reverse() : p.notes.slice();
    const tab = scaleTab(t, { ...p, notes }, '', { noBars: true, lowTop });
    const ch = chordOfScale(sc.iv);
    const c0 = tab.cols.find((x) => !x.bar); if (c0) c0.ch = pretty(ch);
    tabCols = tab.cols;
    if (T && T.view) {
      tabView = T.view(tab, { ticks: true, noEnd: true });
      box.appendChild(tabView);
      // double-click the chord name to hear it
      tabView.addEventListener('dblclick', (e) => {
        const nm = e.target.closest('.tb-chname');
        if (!nm) return;
        const snd = window.FretStrums && window.FretStrums.sound;
        if (!snd) return;
        snd.stop();
        snd.setInstrument(C.getInstrument ? C.getInstrument() : 'guitar');
        snd.chord(ch, snd.start() + 0.05, 'D', 1.1, 0.5);
      });
    } else box.appendChild(h('pre', 'tb-preview', T.toRows(tab, 64).join('\n')));
    // what plays: each step an eighth
    const all = tab.cols.map((c) => (c.bar ? c : { ...c, u: 0.5 }));
    const open = tab.strings.map((_, r) => (lowTop ? t[r] : t[t.length - 1 - r]));
    tabLine = () => L.eventsOf(all, open, C.getCapo ? C.getCapo() : 0);
    if (L && L.makePlayer) {
      if (!tabPlayer) {
        tabPlayer = L.makePlayer({
          prac: tabPrac, save: () => E.store.set({ scaleTabPrac: { ...tabPrac } }).catch(() => {}),
          sound: () => { const i = C.getInstrument ? C.getInstrument() : 'guitar'; return i === 'guitar' && C.getTuning().length === 7 ? 'guitar7' : i; },
          getLine: () => (tabLine ? tabLine() : { events: [], beats: 1 }),
          onNote: (e) => {
            if (tabView) tabView.light(e ? e.cols : []);
            lightBoard(e && tabCols[e.col] ? tabCols[e.col].sf : null);
          },
        });
      }
      box.appendChild(tabPlayer.render());
    }
    return box;
  }

  function show() {
    renderSetup();
    detail.textContent = '';
    results.querySelectorAll('.cl-item').forEach((b) => b.classList.toggle('on', b.dataset.id === selId));
    if (ed) return drawEditor();
    const s = findScale(selId);
    if (!s) { selId = 'minpent'; return show(); }
    const head = h('div', 'cl-chordhead sc-head');
    head.appendChild(h('span', 'cl-chordname' + (isMine(s.id) ? ' custom' : ''), fullName(s)));
    detail.appendChild(head);
    const nm = spell(root, s.iv), rpc = pcOf(root);
    detail.appendChild(h('div', 'cl-sub', `Notes: ${s.iv.map((x) => pretty(nm[(rpc + x) % 12])).join(' ')}    Formula: ${degrees(s.iv).join(' ')}`));
    detail.appendChild(modesRow(s));
    const wrap = h('div', 'sc-boardwrap');
    wrap.appendChild(view(s, s.iv, isDark() ? PAL.dark : { ...PAL.light, bg: 'none' }, false));
    detail.appendChild(wrap);
    const t = C.getTuning(), ps = positions(t, rpc, s.iv);
    const p = pos !== 'all' && ps[pos] ? ps[pos] : ps[0];
    if (p) {
      const k = pos !== 'all' && ps[pos] ? pos : 0;
      detail.appendChild(tabCard(s, t, p, k));
    }
  }

  // The scale's modes: the same notes, starting on each one in turn (C major → D Dorian,
  // E Phrygian …). The row stays the one you started from (so you can go back to it), and
  // a mode keeps the same part of the neck (the position nearest the one you were on).
  let modeBase = null;           // { id, root }: the scale the modes row belongs to
  const rot = (iv, d) => iv.map((x) => (x - d + 12) % 12).sort((a, b) => a - b);
  function modesOf(base) {
    const b = findScale(base.id);
    if (!b || b.iv.length < 5 || b.iv.length > 8) return [];
    const rpc = pcOf(base.root), nm = spell(base.root, b.iv);
    const out = [];
    b.iv.forEach((d, k) => {
      const r2 = rot(b.iv, d);
      const match = k === 0 ? b : (SCALES.find((x) => x.group === 'Modes' && x.iv.join() === r2.join()) || SCALES.find((x) => x.iv.join() === r2.join()));
      if (!match) return;
      const pc = (rpc + d) % 12;
      out.push({ id: match.id, name: match.name, root: ROOTS[pc], label: `${pretty(nm[pc] || SHARPS[pc])} ${match.name}` });
    });
    return out;
  }
  function modesRow(s) {
    const row = h('div', 'sc-modes');
    // Keep the row of the scale you started from while you move between its modes
    let list = modeBase ? modesOf(modeBase) : [];
    if (!list.some((m) => m.id === s.id && m.root === root)) { modeBase = { id: s.id, root }; list = modesOf(modeBase); }
    if (list.length < 2) return row;
    row.appendChild(h('span', 'sc-modes-lbl', 'Modes'));
    list.forEach((m, k) => {
      const on = m.id === s.id && m.root === root;
      const b = h('button', `sc-mode${on ? ' on' : ''}${k === 0 ? ' home' : ''}`, m.label);
      b.type = 'button';
      if (MODE_INFO[m.id]) b.title = MODE_INFO[m.id];
      if (k === 0) b.title = `Back to ${m.label}, where you started`;
      if (!on) b.addEventListener('click', () => goMode(m));
      row.appendChild(b);
    });
    return row;
  }
  function goMode(m) {
    // the same part of the neck: the new position whose frets are nearest the current one
    let keep = 'all';
    if (pos !== 'all') {
      const t = C.getTuning();
      const cur = positions(t, pcOf(root), (findScale(selId) || SCALES[0]).iv)[pos];
      const next = positions(t, pcOf(m.root), findScale(m.id).iv);
      if (cur && next.length) {
        let best = 0, bd = Infinity;
        next.forEach((p, k) => { const d = Math.abs(p.from - cur.from) + Math.abs(p.to - cur.to) * 0.5; if (d < bd) { bd = d; best = k; } });
        keep = best;
      }
    }
    root = m.root; selId = m.id; pos = keep;
    renderSetup(); renderResults(); show();
  }

  // ---------------------------------------------------------------------------
  // Into the notes
  // ---------------------------------------------------------------------------
  async function insertImage(s) {
    try {
      const svg = view(s, s.iv, PAL.light, true);
      const png = await toPng(svg);
      close();
      caret = E.insertImage(png.src, svg.querySelector('text').textContent, png.width, caret);
      E.toast('Scale Inserted');
    } catch (e) { E.toast(`Couldn't make the picture: ${e.message}`, true); }
  }
  function insertTab(s) {
    const t = C.getTuning(), rpc = pcOf(root), capo = C.getCapo();
    const ps = positions(t, rpc, s.iv);
    const k = pos !== 'all' && ps[pos] ? pos : 0;
    if (!ps[k]) return;
    const tab = scaleTab(t, ps[k], '');
    close();
    caret = E.insertLines([`[${fullName(s)} · Position ${k + 1}${capo ? ` · Capo ${capo}` : ''}]`, ...window.FretTabs.toRows(tab, window.FretTabs.notesFit()), ''], caret);
    E.toast('Scale Inserted');
  }

  // ---------------------------------------------------------------------------
  // Scale editor: pick the notes on the chips or on the fretboard
  // ---------------------------------------------------------------------------
  function openEditor(s) {
    const mine = isMine(s.id);
    ed = { id: mine ? s.id : null, from: s.id, fromName: s.name, name: mine ? s.name : `${s.name} Custom`.slice(0, 30), iv: new Set(s.iv) };
    show();
  }
  function drawEditor() {
    const head = h('div', 'cl-chordhead');
    head.appendChild(h('span', 'cl-chordname', ed.isNew ? 'Create A New Scale' : ed.id ? 'Edit Custom Scale' : `Customize ${ed.fromName}`));
    detail.appendChild(head);
    detail.appendChild(h('div', 'cl-sub', ed.isNew ? 'Pick the notes (on the buttons or the fretboard), from the Root above: it says which scale they make as you go.' : ed.id ? 'Note: Changes are saved to this custom scale.' : 'Note: The original scale will not be overwritten.'));
    const nameRow = h('div', 'cl-namerow');
    const input = h('input', 'cl-name sc-name');
    input.maxLength = 30; input.spellcheck = false; input.value = ed.name;
    input.title = 'Scale Name'; input.setAttribute('aria-label', 'Scale Name');
    input.placeholder = 'Name';
    input.addEventListener('input', () => { ed.name = input.value; ed.named = !!input.value.trim(); });
    nameRow.appendChild(input);
    detail.appendChild(nameRow);
    const chips = h('div', 'sc-chips');
    const wrap = h('div', 'sc-boardwrap');
    const info = h('div', 'cl-sub');
    const guess = h('div', 'sc-guess');
    const toggle = (d) => { if (d === 0) return; if (ed.iv.has(d)) ed.iv.delete(d); else ed.iv.add(d); refresh(); };
    function refresh() {
      const iv = [...ed.iv].sort((a, b) => a - b);
      chips.textContent = '';
      DEG.forEach((label, d) => {
        const b = h('button', 'sc-chip' + (ed.iv.has(d) ? ' on' : '') + (d === 0 ? ' root' : ''), label);
        b.type = 'button';
        b.title = d === 0 ? 'Root (Always In The Scale)' : `${ed.iv.has(d) ? 'Remove' : 'Add'} ${label}`;
        b.disabled = d === 0;
        b.addEventListener('click', () => toggle(d));
        chips.appendChild(b);
      });
      wrap.textContent = '';
      const svg = view({ name: ed.name }, iv, isDark() ? PAL.dark : { ...PAL.light, bg: 'none' }, false);
      svg.addEventListener('click', (e) => {
        const hit = e.target.closest && e.target.closest('.sc-hit');
        if (hit) toggle((+hit.getAttribute('data-pc') - pcOf(root) + 12) % 12);
      });
      wrap.appendChild(svg);
      const nm = spell(root, iv), rpc = pcOf(root);
      info.textContent = `Notes: ${iv.map((x) => pretty(nm[(rpc + x) % 12])).join(' ')}    Formula: ${degrees(iv).join(' ')}`;
      // Which scale is it?
      const g = guessScale(rpc, iv);
      guess.textContent = '';
      if (iv.length < 2) guess.appendChild(h('span', 'sc-guess-none', 'Add some notes: it names the scale as you go.'));
      else {
        guess.appendChild(h('span', 'cl-ident-lbl', 'Scale'));
        guess.appendChild(h('b', null, g.exact ? `${pretty(root)} ${g.exact.name}` : 'Not one in the library'));
        guess.appendChild(h('span', `cl-ident-badge ${g.exact ? 'have' : 'new'}`, g.exact ? '(already in library)' : 'New'));
        if (g.same.length) guess.appendChild(h('div', 'sc-guess-also', `Same notes as: ${g.same.slice(0, 4).join(', ')}`));
        if (!g.exact && g.near.length) guess.appendChild(h('div', 'sc-guess-also', `Close to: ${g.near.slice(0, 3).join(', ')}`));
        if (ed.isNew && !ed.named) { ed.name = (g.exact ? `My-${g.exact.name}` : 'My-Scale').replace(/\s+/g, '-').slice(0, 30); input.value = ed.name; }
      }
    }
    detail.append(chips, info, guess, wrap, h('div', 'cl-hint', 'Click the interval buttons or a spot on the fretboard to add or remove that note.'));
    const msg = h('div', 'cl-warn');
    const acts = h('div', 'cl-actions');
    const save = h('button', 'cl-btn primary', 'Save');
    save.addEventListener('click', async () => {
      const c = cleanScale({ id: ed.id, name: ed.name, iv: [...ed.iv] });
      if (!c) { msg.textContent = ed.name.trim() ? 'A scale needs at least two notes.' : 'Give the scale a name.'; return; }
      if (customs.some((x) => x.id !== c.id && x.name.toLowerCase() === c.name.toLowerCase())) { msg.textContent = 'You already have a scale with that name.'; return; }
      const i = customs.findIndex((x) => x.id === c.id);
      if (i >= 0) customs[i] = c; else { if (customs.length >= 300) { msg.textContent = 'You have too many scales (300).'; return; } customs.push(c); }
      await persist();
      ed = null; selId = c.id;
      renderResults(); show();
      E.toast(`Saved ${c.name}`);
    });
    const cancel = h('button', 'cl-btn', 'Cancel');
    cancel.addEventListener('click', () => { ed = null; show(); });
    acts.append(cancel, save);
    detail.append(acts, msg);
    refresh();
    input.focus();
  }

  // The notes you picked: the library scale they are (on this root), the scales with the same
  // notes on another root (modes and relatives), and the nearest ones (one note different)
  function guessScale(rpc, iv) {
    const set = iv.join();
    const exact = SCALES.find((x) => x.iv.join() === set) || null;
    const same = [], near = [];
    for (let d = 1; d < 12; d++) {
      if (!iv.includes(d)) continue;
      const r2 = rot(iv, d).join();
      const m = SCALES.find((x) => x.iv.join() === r2);
      if (m) same.push(`${pretty(ROOTS[(rpc + d) % 12])} ${m.name}`);
    }
    if (!exact) {
      const have = new Set(iv);
      SCALES.forEach((x) => {
        const diff = x.iv.filter((v) => !have.has(v)).length + iv.filter((v) => !x.iv.includes(v)).length;
        if (diff === 1) near.push(`${pretty(ROOTS[rpc])} ${x.name}`);
      });
    }
    return { exact, same, near };
  }

  const sbtn = document.getElementById('scaleEditorBtn');
  if (sbtn) sbtn.addEventListener('click', () => open());
  /** Open with a scale (by id) on a root. */
  async function openWith(id, r) {
    await open();
    if (findScale(id)) selId = id;
    if (r && ROOTS.includes(r)) root = r;
    ed = null; pos = 'all';
    renderSetup(); renderResults(); show();
  }
  /** The Scales fretboard for any notes (Tabs uses it): spots [[string (low = 0), fret]], the root red.
   *  o: { spots, rootPc, vertical, flip } → an <svg> (circles carry data-sf="string:fret") */
  function spotsBoard(o) {
    const t = C.getTuning(), capo = C.getCapo ? C.getCapo() : 0;
    const fr = o.spots.map(([, f]) => f);
    const hi = fr.length ? Math.max(...fr) : 5, lo = fr.filter((f) => f > 0).length ? Math.min(...fr.filter((f) => f > 0)) : 1;
    const whole = hi > 7 || o.whole;
    const from = 0, to = o.to != null ? o.to : whole ? Math.max(12, Math.min(22, hi + 2)) : Math.max(5, hi + 1);
    void lo;
    const rootPc = o.rootPc == null ? 0 : o.rootPc;
    const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    return board({
      tuning: t.map((x) => x + (capo || 0)), rootPc, iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], from, to, only: o.spots, labels: 'notes', capo, stringNames: C.stringNames(t),   // frets count from the capo; the note names are what sounds
      pal: isDark() ? PAL.dark : { ...PAL.light, bg: 'none' }, title: '', names: NAMES, degs: {}, editable: false,
      vertical: !!o.vertical, flip: !!o.flip, lead: o.lead,
    });
  }
  window.FretScales = { open, openWith, close, cleanScale, SCALES, MODE_INFO, spell, ROOTS, spotsBoard };
})();
