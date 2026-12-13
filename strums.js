/* My YouTube Guitar Companion · Tools ▸ Strums Editor
 *
 * Strum patterns for this song (guitar, ukulele, any instrument): write them on
 * a grid, save them by name, hear them, and put them in your notes.
 *
 *  · Time 2/4, 3/4, 4/4, 6/8 or 12/8; quarter, 8th or 16th notes; 1–4 bars.
 *    Each step is a Down stroke, an Up stroke, a Mute (chuck) or a rest, and any
 *    stroke can be accented (>): it plays harder.
 *  · Two views of the same pattern, one or both on screen: the counts with
 *    arrows (1 + 2 + with ↓ ↑), and music notation (a staff with ⊓ V above the
 *    notes). Edit either one; the other follows.
 *  · Play: a strummed chord (downstrokes low to high, upstrokes high to low),
 *    looped, with an optional click. BPM per pattern; it starts at the song's
 *    BPM if the metronome has one, else at a gentle 80.
 *  · Insert into the notes as a picture (exactly as drawn; prints and saves to
 *    PDF) or as text (counts and D U X letters, lined up in a fixed-width font).
 * Stored per song: strums:<videoId> = [{ id, name, beats, sub, bars, cells[], acc[], bpm, updated }]
 *   cells: 'D' down, 'U' up, 'X' mute, '' rest · acc: true where the stroke is accented (>)
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------------------------------------------------------------------
  // Patterns
  // ---------------------------------------------------------------------------
  // Time: beats per bar (the top number). 6 and 12 are counted in eighth notes (6/8, 12/8).
  const TIMES = [[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8'], [12, '12/8']];
  const isEighths = (beats) => beats === 6 || beats === 12;
  // What each beat is split into
  const subsFor = (beats) => (isEighths(beats) ? [[1, '8th notes'], [2, '16th notes']] : [[1, 'Quarter notes'], [2, '8th notes'], [4, '16th notes']]);
  const subName = (p) => subsFor(p.beats).find(([v]) => v === p.sub)[1];
  const COUNT = { 1: [''], 2: ['', '+'], 3: ['', '+', 'a'], 4: ['', 'e', '+', 'a'] };
  const countLabels = (p) => {
    const out = [];
    for (let b = 0; b < p.bars; b++) for (let k = 0; k < p.beats; k++) COUNT[p.sub].forEach((c) => out.push(c || String(k + 1)));
    return out;
  };
  const steps = (p) => p.beats * p.sub * p.bars;
  // ----- The typed form: one group per beat, e.g. "D DU -U DU" (> accents, | between bars) -----
  function compact(p) {
    const perBar = p.beats * p.sub, out = [];
    for (let b = 0; b < p.bars; b++) {
      const beats = [];
      for (let k = 0; k < p.beats; k++) {
        let g = '';
        for (let j = 0; j < p.sub; j++) {
          const i = b * perBar + k * p.sub + j, v = p.cells[i];
          g += v ? `${p.acc && p.acc[i] ? '>' : ''}${v}` : '-';
        }
        g = g.replace(/-+$/, '') || '-';
        beats.push(g);
      }
      out.push(beats.join(' '));
    }
    return out.join(' | ');
  }
  function parseCompact(text, p) {
    const toks = String(text).toUpperCase().replace(/\|/g, ' ').replace(/[.·_]/g, '-').trim().split(/\s+/).filter(Boolean);
    if (!toks.length) return { error: 'Type at least one beat, like  D DU -U DU' };
    const beats = [];
    for (const t of toks) {
      const steps2 = [];
      for (let i = 0; i < t.length; i++) {
        let c = t[i], acc = false;
        if (c === '>') { acc = true; c = t[++i]; }
        if (!c || !'DUX-'.includes(c)) return { error: `“${t}”: use D, U, X, - and >` };
        steps2.push({ v: c === '-' ? '' : c, acc: acc && c !== '-' });
      }
      beats.push(steps2);
    }
    const longest = Math.max(...beats.map((b) => b.length));
    const allowed = subsFor(p.beats).map(([v]) => v);
    const sub = allowed.find((v) => v >= longest);   // the plainest notes that hold the busiest beat
    if (!sub) return { error: `A beat can hold at most ${allowed[allowed.length - 1]} strokes here` };
    const bars = Math.min(MAX_BARS, Math.max(1, Math.ceil(beats.length / p.beats)));
    if (beats.length > MAX_BARS * p.beats) return { error: `That's more than ${MAX_BARS} bars` };
    const n = bars * p.beats * sub;
    const cells = Array(n).fill(''), acc = Array(n).fill(false);
    beats.forEach((b, k) => b.forEach((st, j) => { cells[k * sub + j] = st.v; acc[k * sub + j] = st.acc; }));
    return { sub, bars, cells, acc };
  }
  // ----- The counted form: two lines, a count and the strokes under it -----
  //     1 + 2 + 3 + 4 +
  //     D - D U - U D U
  // Each stroke goes with the count above it (by position in the line, so spacing doesn't
  // matter): 1 2 3 … the beats, + (or &) the "and", e and a the 16ths. A beat number that
  // goes back down starts the next bar. Rests are - (or leave the strokes short).
  function counted(p) {
    const labels = countLabels(p), perBar = p.beats * p.sub;
    const cnt = [], str = [];
    p.cells.forEach((v, i) => {
      if (i && i % perBar === 0) { cnt.push('|'); str.push('|'); }
      const c = labels[i], st = v ? `${p.acc && p.acc[i] ? '>' : ''}${v}` : '-';
      const w = Math.max(c.length, st.length);
      cnt.push(c.padEnd(w)); str.push(st.padEnd(w));
    });
    return { count: cnt.join(' ').trimEnd(), strokes: str.join(' ').trimEnd() };
  }
  function parseCounted(countText, strokeText, p) {
    const ct = String(countText).toLowerCase().replace(/\band\b/g, '+').replace(/&/g, '+').replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean);
    const st = String(strokeText).toUpperCase().replace(/\|/g, ' ').replace(/[.·_]/g, '-').trim().split(/\s+/).filter(Boolean);
    if (!ct.length) return { error: 'Type the count, like  1 + 2 + 3 + 4 +' };
    for (const t of ct) if (!/^(\d+|\+|e|a)$/.test(t)) return { error: `“${t}” in the count: use beat numbers, + (and), e and a` };
    for (const t of st) if (!/^>?[DUX]$|^-$/.test(t)) return { error: `“${t}”: one stroke per count: D, U, X or - (> in front accents it)` };
    if (st.length > ct.length) return { error: `${st.length} strokes but only ${ct.length} counts: one stroke under each count` };
    const sub = ct.includes('e') || (ct.includes('a') && ct.includes('+')) ? 4 : ct.includes('a') ? 4 : ct.includes('+') ? 2 : 1;
    const allowed = subsFor(p.beats).map(([v]) => v);
    const useSub = allowed.find((v) => v >= sub);
    if (!useSub) return { error: `${timeSig(p).join('/')} can't count that finely` };
    const posIn = { '+': useSub === 4 ? 2 : 1, e: 1, a: 3 };
    // walk the count: each token → a step
    let bar = 0, beat = -1, lastStep = -1;
    const steps2 = [];
    for (const t of ct) {
      if (/^\d+$/.test(t)) {
        const b = +t - 1;
        if (b < 0 || b >= p.beats) return { error: `This song is in ${timeSig(p).join('/')}: the count goes 1 to ${p.beats}` };
        if (b <= beat) bar++;
        beat = b;
        steps2.push(bar * p.beats * useSub + b * useSub);
      } else {
        if (beat < 0) beat = 0;
        const j = useSub === 1 ? 0 : (useSub === 2 && t !== '+') ? 1 : posIn[t];
        let at = bar * p.beats * useSub + beat * useSub + j;
        if (at <= lastStep) { beat++; if (beat >= p.beats) { beat = 0; bar++; } at = bar * p.beats * useSub + beat * useSub + j; }
        steps2.push(at);
      }
      lastStep = steps2[steps2.length - 1];
    }
    const bars = Math.max(1, Math.ceil((lastStep + 1) / (p.beats * useSub)));
    if (bars > MAX_BARS) return { error: `That's more than ${MAX_BARS} bars` };
    const n = bars * p.beats * useSub;
    const cells = Array(n).fill(''), acc = Array(n).fill(false);
    st.forEach((t, k) => { const at = steps2[k]; if (t !== '-') { cells[at] = t.replace('>', ''); acc[at] = t.startsWith('>'); } });
    return { sub: useSub, bars, cells, acc };
  }
  const VALUES = ['D', 'U', 'X', ''];
  const NAMES = { D: 'Down', U: 'Up', X: 'Mute', '': 'Rest' };
  // '>' in front of a stroke accents it
  const P = (name, beats, sub, cells) => {
    const toks = cells.split(' ');
    return { name, beats, sub, bars: 1, cells: toks.map((c) => { c = c.replace('>', ''); return c === '-' ? '' : c; }), acc: toks.map((c) => c.startsWith('>')) };
  };
  const PRESETS = [
    // 4/4, 8th notes
    P('Folk / Pop / Island (old faithful)', 4, 2, 'D - D U - U D U'),
    P('Down-up eighths', 4, 2, 'D U D U D U D U'),
    P('All downstrokes', 4, 2, 'D - D - D - D -'),
    P('All upstrokes', 4, 2, '- U - U - U - U'),
    P('Up-down eighths', 4, 2, 'U D U D U D U D'),
    P('Rock eighths', 4, 2, 'D D D D D D D D'),
    P('Rock with accents', 4, 2, '>D - D U - U >D U'),
    P('Punk / power eighths', 4, 2, '>D D D D >D D D D'),
    P('Down, down-up', 4, 2, 'D - D U D - D U'),
    P('Pop ballad', 4, 2, 'D - D - D U D U'),
    P('Push (anticipation)', 4, 2, 'D - D U - U - U'),
    P('Campfire', 4, 2, 'D - D U D U D U'),
    P('Chuck strum (mute on 2 and 4)', 4, 2, 'D U >X U D U >X U'),
    P('Strum and chuck', 4, 2, 'D - >X U - U >X U'),
    P('Country (boom-chuck)', 4, 2, '>D - X - >D - X -'),
    P('Reggae (off-beat chops)', 4, 2, '- D - D - D - D'),
    P('Ska (up-beat chops)', 4, 2, '- >U - >U - >U - >U'),
    P('Bo Diddley', 4, 2, '>D - D U - >U D -'),
    // 4/4, quarter notes and 16th notes
    P('Quarter notes', 4, 1, 'D D D D'),
    P('Half-time', 4, 2, '>D - - - >X - - U'),
    P('Funk sixteenths', 4, 4, 'D U D U >X U D U D U D U >X U D U'),
    P('Sixteenth down-ups', 4, 4, 'D U D U D U D U D U D U D U D U'),
    P('Sixteenth up-downs', 4, 4, 'U D U D U D U D U D U D U D U D'),
    P('Gallop', 4, 4, 'D - D U D - D U D - D U D - D U'),
    P('Reverse gallop', 4, 4, 'D U D - D U D - D U D - D U D -'),
    P('Disco sixteenths', 4, 4, '>D - U - >X - U - >D - U - >X - U -'),
    // other times
    P('Polka (2/4)', 2, 2, '>D U D U'),
    P('March (2/4)', 2, 2, '>D - D -'),
    P('Waltz (3/4)', 3, 2, 'D - D U D U'),
    P('Waltz boom-chuck-chuck (3/4)', 3, 1, '>D D D'),
    P('Ballad (6/8)', 6, 1, 'D D U D D U'),
    P('6/8 down-ups', 6, 2, 'D - D U D U D - D U D U'),
    P('Blues shuffle feel (12/8)', 12, 1, '>D D U >D D U >D D U >D D U'),
  ];
  const MAX_BARS = 8;
  const ID_OK = /^r[\w]{1,24}$/;
  const newId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  /** A stored or restored pattern, checked (an older time or triplets are moved onto the nearest one). */
  function cleanStrum(x) {
    const p = readStrum(x);
    if (!p) return null;
    const beats = TIMES.some(([b]) => b === p.beats) ? p.beats : 4;
    const sub = subsFor(beats).some(([v]) => v === p.sub) ? p.sub : isEighths(beats) ? Math.min(2, p.sub) : 2;
    if (beats !== p.beats || sub !== p.sub) reshape(p, beats, sub, p.bars);
    return p;
  }
  function readStrum(x) {
    if (!x || typeof x !== 'object') return null;
    const beats = Math.max(1, Math.min(12, x.beats | 0 || 4));
    const sub = [1, 2, 3, 4].includes(x.sub) ? x.sub : 2;
    const bars = Math.max(1, Math.min(MAX_BARS, x.bars | 0 || 1));
    const n = beats * sub * bars;
    const cells = Array.from({ length: n }, (_, i) => (Array.isArray(x.cells) && VALUES.includes(x.cells[i]) ? x.cells[i] : ''));
    const acc = cells.map((v, i) => !!(v && Array.isArray(x.acc) && x.acc[i] === true));
    const bpm = Number.isFinite(+x.bpm) && +x.bpm >= 30 && +x.bpm <= 260 ? Math.round(+x.bpm) : null;
    return { id: ID_OK.test(String(x.id || '')) ? String(x.id) : newId(), name: String(x.name || 'Strum').trim().slice(0, 40) || 'Strum', beats, sub, bars, cells, acc, bpm, updated: Number(x.updated) || Date.now() };
  }
  /** Change beats / split / bars, keeping every stroke that still has a place. */
  function reshape(p, beats, sub, bars) {
    const out = Array(beats * sub * bars).fill('');
    const acc = Array(beats * sub * bars).fill(false);
    p.cells.forEach((v, i) => {
      if (!v) return;
      const perBar = p.beats * p.sub;
      const bar = Math.floor(i / perBar), inBar = i % perBar, beat = Math.floor(inBar / p.sub), frac = (inBar % p.sub) / p.sub;
      const k = frac * sub;
      if (bar >= bars || beat >= beats || Math.abs(k - Math.round(k)) > 1e-6) return;
      const j = bar * beats * sub + beat * sub + Math.round(k);
      out[j] = v; acc[j] = !!(p.acc && p.acc[i]);
    });
    Object.assign(p, { beats, sub, bars, cells: out, acc });
  }

  // ---------------------------------------------------------------------------
  // Settings (yours, for every song)
  // ---------------------------------------------------------------------------
  // view: both, always: the counts with ↓ ↑ above the music (the staff with ⊓ V)
  const prefs = { system: 'arrows', show: 'arrows', marks: 'bow', view: 'both', click: true, volume: 0.8 };
  const savePrefs = () => E.store.set({ strumPrefs: { click: prefs.click, volume: prefs.volume } }).catch(() => {});
  E.store.get('strumPrefs').then((r) => {
    const p = r && r.strumPrefs;
    if (!p || typeof p !== 'object') return;
    prefs.click = p.click !== false;
    if (Number.isFinite(p.volume)) prefs.volume = Math.max(0, Math.min(1, p.volume));
  }).catch(() => {});

  // ---------------------------------------------------------------------------
  // Symbols (drawn, so they look the same everywhere)
  // ---------------------------------------------------------------------------
  // Paths in a 20×20 box.
  const GLYPH = {
    arrows: { D: 'M10 2v14M4.5 10.5L10 16.5l5.5-6', U: 'M10 18V4M4.5 9.5L10 3.5l5.5 6', X: 'M5 5l10 10M15 5L5 15' },
    bow: { D: 'M4 17V4h12v13', U: 'M4 3.5l6 13 6-13', X: 'M5 5l10 10M15 5L5 15' },
  };
  // A rest: "-" with arrows; the music rest sign (an eighth rest) with ⊓ V and the staff.
  const REST = { arrows: 'M5.5 10h9', music: 'M9 6.2a1.7 1.7 0 1 1-.1 0zM9.6 7.6c1.6.4 3-.2 4-1.6L9.6 16.5' };
  const ACCENT = 'M4 6.5l12 3.5-12 3.5';
  // Which signs a notation uses: arrows with counts; ⊓ V on their own; on the staff, either.
  const sysGlyphs = (system) => (system === 'arrows' || (system === 'staff' && prefs.marks === 'arrows') ? 'arrows' : 'bow');
  function glyphSvg(v, system) {
    if (!v) return `<svg viewBox="0 0 20 20" class="sr-g sr-rest"><path d="${system === 'arrows' ? REST.arrows : REST.music}"/></svg>`;
    return `<svg viewBox="0 0 20 20" class="sr-g sr-${v}"><path d="${GLYPH[sysGlyphs(system)][v]}"/></svg>`;
  }

  // ---------------------------------------------------------------------------
  // Standard notation: a staff with the time signature, slash noteheads (X for a
  // mute), stems and beams by the beat, rests, ⊓ / V above each stroke and > for
  // accents, bar lines, and the counts underneath. Returns SVG markup (numbers
  // and fixed shapes only; the title is escaped).
  // ---------------------------------------------------------------------------
  function timeSig(p) { return [p.beats, isEighths(p.beats) ? 8 : 4]; }
  function staffSvg(p, opt = {}) {
    const ink = opt.ink || '#1b1b1b', soft = opt.soft || '#8a8a86', mark = opt.mark || '#1f6fe0', muteInk = opt.mute || '#b4473f';
    const [num, den] = timeSig(p);
    const sub = p.sub, perBar = p.beats * sub;
    // how steps group under one beam: per beat, or by threes in 6/8 and 12/8
    const group = den === 8 ? 3 * sub : sub;
    const flags = den === 8 ? sub : { 1: 0, 2: 1, 4: 2 }[sub];                 // beams/flags per note
    const sw = sub === 4 || (den === 8 && sub === 2) ? 26 : 32;                            // space per step
    const titleH = opt.title ? 22 : 0;
    const yMark = titleH + 12, yAcc = titleH + 29;                              // ⊓ V (or arrows), then >
    const y0 = titleH + 43, gap = 8, mid = y0 + 2 * gap, yBot = y0 + 4 * gap;   // staff lines
    const stemTop = y0 - 6;
    const x0 = 46, barGap = 16;
    const xOf = (i) => x0 + i * sw + Math.floor(i / perBar) * barGap + sw / 2;
    const width = Math.ceil(xOf(p.cells.length - 1) + sw / 2 + 14);
    const height = yBot + (opt.counts === false ? 14 : 30);
    const o = [];
    const line = (x1, y1, x2, y2, w = 1, c = ink) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`);
    const path = (d, fill, stroke, w = 1.6) => o.push(`<path d="${d}" fill="${fill || 'none'}" stroke="${stroke || 'none'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
    const text = (x, y, t, size, weight, color, anchor = 'middle', family = 'system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif') =>
      o.push(`<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}" stroke="none" text-anchor="${anchor}">${t}</text>`);
    if (opt.title) text(6, 15, esc(opt.title), 12.5, 700, ink, 'start');
    // staff, opening line, time signature
    const right = width - 8;
    for (let k = 0; k < 5; k++) line(6, y0 + k * gap, right, y0 + k * gap, 1, '#9a9a96');
    line(6, y0, 6, yBot, 1.2);
    text(24, y0 + 2 * gap - 1, String(num), 19, 800, ink, 'middle', 'Georgia, Times New Roman, serif');
    text(24, y0 + 4 * gap - 1, String(den), 19, 800, ink, 'middle', 'Georgia, Times New Roman, serif');
    // bar lines (a double one at the end)
    for (let b = 1; b < p.bars; b++) { const x = xOf(b * perBar) - sw / 2 - barGap / 2; line(x, y0, x, yBot, 1.2); }
    line(right - 4, y0, right - 4, yBot, 1.2); line(right, y0, right, yBot, 3);
    // notes and rests
    const labels = countLabels(p);
    const stemX = (i) => xOf(i) + 4.6;
    p.cells.forEach((v, i) => {
      const x = xOf(i);
      if (!v) {
        // rest: quarter rest for whole beats, else eighth / sixteenth rest
        if (flags === 0) path(`M${x - 2} ${y0 + 5}l5 6-4 5 5 6M${x + 2} ${y0 + 22}c-4-2-7 1-4 5`, null, ink, 2);
        else {
          for (let f = 0; f < flags; f++) { const yy = mid - 3 + f * 6; o.push(`<circle cx="${x - 2.5 - f * 1.2}" cy="${yy}" r="2.1" fill="${ink}" stroke="none"/>`); path(`M${x - 2.6 - f * 1.2} ${yy + 1.4}c2 1 4.2.4 5.4-1.6`, null, ink, 1.4); }
          line(x + 3, mid - 4, x - 1.5 - (flags - 1) * 1.5, mid + 10 + (flags - 1) * 4, 1.5);
        }
      } else if (v === 'X') {
        line(x - 4, mid - 4, x + 4, mid + 4, 2, muteInk); line(x + 4, mid - 4, x - 4, mid + 4, 2, muteInk);
      } else {
        path(`M${x - 5.5} ${mid + 3.5}L${x + 1.5} ${mid - 5.5}L${x + 5.5} ${mid - 3.5}L${x - 1.5} ${mid + 5.5}Z`, ink, null);
      }
      if (v) line(stemX(i), mid - (v === 'X' ? 4 : 3.5), stemX(i), stemTop, 1.3);
      // direction (⊓ down, V up) and accent above
      if (opt.marks === 'arrows') {
        if (v === 'D') path(`M${x} ${yMark - 6}V${yMark + 6}M${x - 4} ${yMark + 2}L${x} ${yMark + 6.5}L${x + 4} ${yMark + 2}`, null, mark, 2);
        if (v === 'U') path(`M${x} ${yMark + 6}V${yMark - 6}M${x - 4} ${yMark - 2}L${x} ${yMark - 6.5}L${x + 4} ${yMark - 2}`, null, mark, 2);
      } else {
        if (v === 'D') path(`M${x - 5} ${yMark + 5}V${yMark - 2}H${x + 5}V${yMark + 5}`, null, mark, 2);
        if (v === 'U') path(`M${x - 4.5} ${yMark - 3}L${x} ${yMark + 6}L${x + 4.5} ${yMark - 3}`, null, mark, 2);
      }
      if (v && p.acc && p.acc[i]) path(`M${x - 5} ${yAcc - 3.5}L${x + 5} ${yAcc}L${x - 5} ${yAcc + 3.5}`, null, ink, 1.8);
      if (opt.counts !== false) text(x, yBot + 20, labels[i], 11.5, i % sub === 0 ? 700 : 500, i % sub === 0 ? ink : soft);
    });
    // beams (notes next to each other within a group) or flags (a note on its own)
    if (flags) {
      for (let g0 = 0; g0 < p.cells.length; g0 += group) {
        const idx = []; for (let i = g0; i < g0 + group && i < p.cells.length; i++) idx.push(i);
        let run = [];
        const flush = () => {
          if (run.length >= 2) {
            for (let f = 0; f < flags; f++) { const yb = stemTop + f * 5; o.push(`<path d="M${stemX(run[0]) - .6} ${yb}H${stemX(run[run.length - 1]) + .6}V${yb + 3.2}H${stemX(run[0]) - .6}Z" fill="${ink}" stroke="none"/>`); }
          } else if (run.length === 1) {
            for (let f = 0; f < flags; f++) path(`M${stemX(run[0])} ${stemTop + f * 5}c1 4 7 5 6.5 11`, null, ink, 1.6);
          }
          run = [];
        };
        idx.forEach((i) => { if (p.cells[i]) run.push(i); else flush(); });
        flush();
      }
    }
    // Click targets for editing on the staff (one per step)
    if (opt.hits) p.cells.forEach((_, i) => o.push(`<rect class="sr-hit${i === opt.sel ? ' sel' : ''}" data-i="${i}" x="${xOf(i) - sw / 2 + 1}" y="1" width="${sw - 2}" height="${height - 2}" rx="7"/>`));
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${opt.bg ? `<rect width="100%" height="100%" fill="${opt.bg}" stroke="none"/>` : ''}${o.join('')}</svg>`, width, height };
  }

  // ---------------------------------------------------------------------------
  // Sound: strummed chords from plucked strings (the Tuner's string sound)
  // ---------------------------------------------------------------------------
  let ctx = null, master = null, noise = null, body = null, bodyKind = '';
  // master (volume) → the instrument's body (EQ) → dry + a small room (reverb) → speakers
  function audio() {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      if (window.FretAudioOut) window.FretAudioOut.use(ctx);          // File ▸ Settings ▸ Speakers
      master = ctx.createGain(); master.gain.value = prefs.volume;
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.2), ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // the room: a short stereo reverb made from decaying noise
      const len = Math.round(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 80 ? i / 80 : 1); }
      const room = ctx.createConvolver(); room.buffer = ir;
      const wet = ctx.createGain(); wet.gain.value = 0.16;
      const out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 3; out.attack.value = 0.004; out.release.value = 0.2;
      body = { lo: ctx.createBiquadFilter(), mid: ctx.createBiquadFilter(), hi: ctx.createBiquadFilter(), top: ctx.createBiquadFilter() };
      body.lo.type = 'peaking'; body.mid.type = 'peaking'; body.hi.type = 'peaking'; body.top.type = 'lowpass';
      master.connect(body.lo); body.lo.connect(body.mid); body.mid.connect(body.hi); body.hi.connect(body.top);
      body.top.connect(out); body.top.connect(room); room.connect(wet); wet.connect(out); out.connect(ctx.destination);
    }
    setBody(soundInst());
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    armSleep();
    return ctx;
  }
  // Let the sound card rest: after 20 s with nothing playing, the audio is suspended (it wakes on the next sound).
  let sleepT = 0;
  function armSleep() {
    clearTimeout(sleepT);
    sleepT = setTimeout(() => { if (!ctx) return; if ((playing || pv)) armSleep(); else ctx.suspend().catch(() => {}); }, 20000);
  }

  // The instrument it sounds like: the song's, unless something (Practice Strumming) picks another
  let instOverride = null;
  const soundInst = () => instOverride || C.getInstrument();
  // The body of the instrument: a guitar's low "box" resonance and presence, a ukulele's smaller, softer body
  function setBody(inst) {
    if (!body || bodyKind === inst) return;
    bodyKind = inst;
    const B = { guitar: [105, 1.5, 230, 1, 3000, 1.5, 11000], guitar7: [95, 1.5, 220, 1, 3000, 1.5, 11000], bass: [70, 1.5, 180, 0.5, 1200, 0.5, 5000], ukulele: [190, 1, 420, 1, 2600, 1, 8000] }[inst] || [105, 1.5, 230, 1, 3000, 1.5, 11000];
    body.lo.frequency.value = B[0]; body.lo.gain.value = B[1]; body.lo.Q.value = 1.4;
    body.mid.frequency.value = B[2]; body.mid.gain.value = B[3]; body.mid.Q.value = 1.1;
    body.hi.frequency.value = B[4]; body.hi.gain.value = B[5]; body.hi.Q.value = 0.8;
    body.top.frequency.value = B[6]; body.top.Q.value = 0.5;
  }
  // ---------------------------------------------------------------------------
  // A plucked string, made to sound like the instrument: two slightly different
  // vibrations of the string (so it shimmers as real strings do), a pick (or finger)
  // that excites it at a point along the string, a loss that dulls the high
  // overtones as the note rings, the wooden body's resonances, and the pick's click.
  // ---------------------------------------------------------------------------
  const VOICES = {
    //          seconds, ring (s at 110 Hz), brightness, where it's plucked, pick click, body modes [Hz, gain, Q]
    guitar:  { dur: 3.8, ring: 8.0, bright: 0.62, at: 0.13, click: 0.05, body: [[98, 0.9, 9], [196, 0.7, 11], [390, 0.35, 12], [1100, 0.12, 6], [2700, 0.1, 5]], top: 7500 },
    guitar7: { dur: 4.0, ring: 8.5, bright: 0.6, at: 0.13, click: 0.05, body: [[92, 0.9, 9], [190, 0.7, 11], [385, 0.35, 12], [1100, 0.12, 6], [2700, 0.1, 5]], top: 7500 },
    ukulele: { dur: 2.6, ring: 4.2, bright: 0.38, at: 0.22, click: 0.025, body: [[240, 0.9, 10], [460, 0.6, 12], [880, 0.3, 10], [2000, 0.1, 6]], top: 5200 },
    bass:    { dur: 4.4, ring: 10.0, bright: 0.3, at: 0.16, click: 0.02, body: [[55, 0.6, 7], [110, 0.4, 8]], top: 2800 },
  };
  function synth(sr, freq, inst, seed) {
    const V = VOICES[inst] || VOICES.guitar;
    const n = Math.round(V.dur * sr);
    const out = new Float32Array(n);
    let rnd = seed >>> 0 || 1;
    const rand = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296 * 2 - 1; };
    // the excitation: soft noise, shaped like the string under the pick, then the
    // comb of where it was plucked (overtones with a node there are weaker)
    const exciteLen = Math.max(4, Math.round(sr / freq));
    const ex = new Float32Array(exciteLen);
    let lp = 0;
    const soft = 0.2 + 0.75 * V.bright;
    for (let i = 0; i < exciteLen; i++) { lp += soft * (rand() - lp); ex[i] = lp * Math.sin(Math.PI * (i + 0.5) / exciteLen) ** 0.6; }
    const k = Math.max(1, Math.round(exciteLen * V.at));
    const pluck = new Float32Array(exciteLen);
    for (let i = 0; i < exciteLen; i++) pluck[i] = ex[i] - (i >= k ? ex[i - k] : 0) * 0.92;
    // two vibrations of the string, a hair apart in pitch and decay
    const ring = V.ring * Math.min(1.8, Math.max(0.45, Math.pow(110 / freq, 0.45)));
    const loss = Math.min(0.48, 0.5 * (1 - V.bright) + 0.04 + Math.min(0.2, freq / 9000));
    const one = (f, decayMul, gain) => {
      const P = sr / f;
      let N = Math.floor(P - loss), frac = P - loss - N;
      if (frac < 0.1) { N -= 1; frac += 1; }
      const c = (1 - frac) / (1 + frac);
      const rho = Math.min(0.99998, Math.pow(10, -3 / (f * ring * decayMul)));
      const line = new Float32Array(N);
      for (let i = 0; i < N; i++) line[i] = pluck[Math.min(exciteLen - 1, Math.floor(i * exciteLen / N))];
      let idx = 0, prev = 0, apX = 0, apY = 0;
      for (let i = 0; i < n; i++) {
        const x = line[idx];
        const y = (1 - loss) * x + loss * prev; prev = x;                       // the string's loss: highs fade first
        const ap = c * y + apX - c * apY; apX = y; apY = ap;                     // fine tuning
        line[idx] = ap * rho;
        idx = idx + 1 === N ? 0 : idx + 1;
        out[i] += x * gain;
      }
    };
    one(freq, 1, 0.62);
    one(freq * (1 + 0.0009 + rand() * 0.0004), 0.82, 0.38);
    // the pick (or finger) on the string: a tiny bright click at the start
    const clickN = Math.round(sr * 0.012);
    let hp = 0, hpx = 0;
    for (let i = 0; i < clickN; i++) { const x = rand(); hp = 0.75 * (hp + x - hpx); hpx = x; out[i] += hp * V.click * (1 - i / clickN) ** 2; }
    // the body: resonant modes added to the string (two-pole band-pass filters), then a soft top end
    const res = new Float32Array(n);
    for (const [bf, bg, q] of V.body) {
      const w = 2 * Math.PI * bf / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
      const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) {
        const x = out[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        res[i] += y * bg;
      }
    }
    const tw = Math.exp(-2 * Math.PI * V.top / sr);
    let tl = 0, peak = 1e-9;
    for (let i = 0; i < n; i++) {
      const x = out[i] * 0.7 + res[i] * 1.6;
      tl = (1 - tw) * x + tw * tl;
      out[i] = tl;
      const a = tl < 0 ? -tl : tl; if (a > peak) peak = a;
    }
    const g = 0.8 / peak, fadeN = Math.round(sr * 0.08);
    for (let i = 0; i < n; i++) out[i] *= g * (i > n - fadeN ? (n - i) / fadeN : 1);
    return out;
  }

  const bufs = new Map();
  function stringBuf(midi) {
    const inst = soundInst();
    const variant = Math.floor(Math.random() * 3);              // three slightly different plucks per note
    const key = `${midi}|${inst}|${variant}|${ctx.sampleRate}`;
    if (bufs.has(key)) { const b = bufs.get(key); bufs.delete(key); bufs.set(key, b); return b; }   // most recent last
    {
      if (bufs.size >= 72) bufs.delete(bufs.keys().next().value);
      const voice = inst === 'ukulele' ? { ring: 2.4, bright: 0.5, at: 0.2 } : inst === 'bass' ? { ring: 3.5, bright: 0.4, at: 0.2 } : { ring: 3.4, bright: 0.8, at: 0.12 };
      voice.seed = 12345 + variant * 7919 + midi * 31;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const data = synth(ctx.sampleRate, freq, inst, voice.seed);
      const b = ctx.createBuffer(1, data ? data.length : 1, ctx.sampleRate);
      if (data) b.copyToChannel(data, 0);
      bufs.set(key, b);
    }
    return bufs.get(key);
  }
  let ringing = [];   // the strings still sounding from the last stroke
  function damp(t, len = 0.03) {
    ringing.forEach((g) => { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, len); } catch (_) {} });
    ringing = [];
  }
  /** Notes of the chord used for the sound (lowest string first, MIDI). */
  function chordNotes(name) {
    if (instOverride && instOverride !== C.getInstrument()) return chordOn(name, instOverride);
    const tuning = C.getTuning(), capo = C.getCapo();
    const list = C.voicings ? C.voicings(name) : [];
    const shape = list && list[0];
    if (!shape) return tuning.map((m) => m + capo);
    return shape.frets.map((f, i) => (f < 0 ? null : tuning[i] + capo + f)).filter((m) => m != null);
  }
  // A chord on another instrument (its standard tuning): each string the nearest chord note in
  // the first frets, the lowest strings left out until the root.
  const STD = { guitar: [40, 45, 50, 55, 59, 64], guitar7: [35, 40, 45, 50, 55, 59, 64], bass: [28, 33, 38, 43], ukulele: [67, 60, 64, 69] };
  function chordOn(name, inst) {
    const c = C.parseChord(name);
    const t = STD[inst] || STD.guitar;
    if (!c) return t.slice();
    const tones = new Set(c.iv.map((x) => (c.root + x) % 12));
    const bass = c.bass != null ? c.bass : c.root;
    const out = [];
    let started = inst === 'ukulele';                     // a ukulele strums every string
    t.forEach((open) => {
      let f = -1;
      for (let k = 0; k <= 4; k++) if (tones.has((open + k) % 12)) { f = k; break; }
      if (!started) { const fr = [0, 1, 2, 3, 4, 5].find((k) => (open + k) % 12 === bass); if (fr == null) return; f = fr; started = true; }
      if (f >= 0) out.push(open + f);
    });
    if (inst === 'bass') return out.slice(0, 2);
    return out.length >= 2 ? out : t.slice();
  }
  function stroke(kind, t, notes, accent, stepDur) {
    const spread = Math.min(soundInst() === 'ukulele' ? 0.01 : 0.016, stepDur / 9);
    damp(t);
    if (kind === 'X') {
      // a chuck: muted strings, a short percussive burst
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.9;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * accent, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.1);
      notes.forEach((m, k) => {
        const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
        const gg = ctx.createGain(); gg.gain.setValueAtTime(0.18, t + k * 0.004); gg.gain.setTargetAtTime(0, t + k * 0.004 + 0.015, 0.012);
        src.connect(gg); gg.connect(master); src.start(t + k * 0.004); src.stop(t + 0.2);
      });
      return;
    }
    const order = kind === 'D' ? notes : notes.slice().reverse().slice(0, Math.max(3, notes.length - 2));
    const level = (kind === 'D' ? 0.4 : 0.3) * accent;
    const n = notes.length;
    // the pick across the strings: a soft scrape
    const sc = ctx.createBufferSource(); sc.buffer = noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
    const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.05 * accent, t + 0.003); sg.gain.exponentialRampToValueAtTime(0.0001, t + spread * order.length + 0.02);
    sc.connect(hp); hp.connect(sg); sg.connect(master); sc.start(t); sc.stop(t + 0.12);
    order.forEach((m, k) => {
      const at = t + k * spread * (0.8 + Math.random() * 0.4);       // a hand, not a machine
      const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
      src.detune.value = (Math.random() - 0.5) * 6;                   // strings are never quite in tune
      const g = ctx.createGain(); g.gain.value = level * (0.85 + Math.random() * 0.3) * (kind === 'D' ? 1 - 0.25 * (k / n) : 1);
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const idx = notes.indexOf(m);
      if (pan) { pan.pan.value = n > 1 ? (idx / (n - 1) - 0.5) * 0.5 : 0; src.connect(g); g.connect(pan); pan.connect(master); } else { src.connect(g); g.connect(master); }
      src.start(at); src.stop(at + src.buffer.duration);
      ringing.push(g);
    });
  }
  function click(t, first) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = first ? 1760 : 1175;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(first ? 0.35 : 0.22, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.06);
  }

  // ---------------------------------------------------------------------------
  // The window
  // ---------------------------------------------------------------------------
  const ICON = {
    title: '<svg viewBox="0 0 24 24" class="edicon"><path d="M5 3v11M2.5 11.5L5 14l2.5-2.5" class="ln"/><path d="M12 14V3M9.5 5.5L12 3l2.5 2.5" class="ln"/><path d="M17 4l4 4M21 4l-4 4" class="ln"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>',
    insert: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    // the same icons as the Tabs Editor and the Loops row (Save · Delete · New)
    save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/></svg>',
    // measures, as in the Tabs Editor
    mBefore: '<svg viewBox="0 0 24 24"><path d="M10 7h12M10 11h12M10 15h12M10 19h12" stroke-width="1.3"/><path d="M10 6v14" stroke-width="2"/><path d="M5 9v8M1 13h8"/></svg>',
    mAfter: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M19 9v8M15 13h8"/></svg>',
    mDel: '<svg viewBox="0 0 24 24"><path d="M2 7h12M2 11h12M2 15h12M2 19h12" stroke-width="1.3"/><path d="M14 6v14" stroke-width="2"/><path d="M16.5 10.5l5 5M21.5 10.5l-5 5"/></svg>',
    newOne: '<svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M18.5 2.5v4h-4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  };
  const overlay = h('div', 'cl-overlay sr-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Strums Editor">
      <div class="cl-head">
        <span class="cl-title">${ICON.title}Strums Editor</span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-body">
        <div class="cl-left">
          <input class="cl-search" type="search" placeholder="Find A Pattern" aria-label="Find A Pattern" maxlength="40" spellcheck="false">
          <div class="cl-results tb-list sr-list"></div>
        </div>
        <div class="cl-right sr-right"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  const list = $o('.sr-list'), right = $o('.sr-right'), search = $o('.cl-search');

  let strums = [];           // saved patterns
  let cur = null;            // the pattern being edited (a copy until saved)
  let dirty = false;
  let sel = 0;               // selected step
  let caret = null;          // where to insert in the notes
  const key = () => `strums:${E.getVideo() || '_general'}`;
  const copy = (p) => JSON.parse(JSON.stringify(p));
  const isSaved = (p) => !!p && strums.some((x) => x.id === p.id);
  async function load() {
    const k = key();
    try { const r = await E.store.get(k); strums = (Array.isArray(r && r[k]) ? r[k] : []).map(cleanStrum).filter(Boolean); } catch (_) { strums = []; }
    window.dispatchEvent(new Event('mygc:lists-changed'));
  }
  async function persist() {
    try { await E.store.set({ [key()]: strums }); } catch (_) {}
    window.dispatchEvent(new Event('mygc:lists-changed'));
  }
  function changed() {
    if (cur) cur.updated = Date.now(); dirty = true; if (saveBtn) saveBtn.disabled = false;
    const ib = right && right.querySelector('.cl-insed');
    if (ib && cur) ib.disabled = !cur.cells.some((v) => v);
  }

  // The song's BPM if the metronome has a real one (not just its starting 120), else 80.
  const songBpm = () => { const m = window.FretLoops && window.FretLoops.metro ? window.FretLoops.metro.get().bpm : null; return m && m !== 120 ? m : null; };
  const bpmOf = (p) => (p && p.bpm) || songBpm() || 80;

  function nextName(base = 'Strum') {
    let n = strums.length + 1;
    while (strums.some((s) => s.name === `${base} ${n}`)) n++;
    return `${base} ${n}`;
  }
  // A new pattern (not in the list until it is saved)
  const songBeats = () => (C.getTimeSig ? C.getTimeSig() : 4);
  function blank() {
    // the first preset in the song's time signature (Instrument · Tuning · Capo · Time row)
    const src = PRESETS.find((p) => p.beats === songBeats()) || PRESETS[0];
    return cleanStrum({ name: nextName(), beats: src.beats, sub: src.sub, bars: 1, cells: src.cells, acc: src.acc, bpm: null });
  }
  function edit(p) { cur = p ? copy(p) : blank(); dirty = false; sel = 0; }
  async function saveCur(quiet) {
    if (!cur) return;
    cur.name = (cur.name || '').trim().slice(0, 40) || 'Strum';
    const clean = cleanStrum(cur);
    const i = strums.findIndex((x) => x.id === clean.id);
    if (i >= 0) strums[i] = clean; else strums.unshift(clean);
    dirty = false;
    await persist();
    window.dispatchEvent(new Event('mygc:song-saved'));
    if (quiet === true) return;
    renderList(); renderEditor();
    E.toast(`Saved ${clean.name}`);
  }
  // Changes are kept (saved) when you close or move to another pattern, like the Tabs Editor.
  async function keepChanges() { if (cur && dirty) await saveCur(true); }
  async function removePattern(id) {
    const p = strums.find((s) => s.id === id);
    if (!p) return;
    strums = strums.filter((s) => s.id !== id);
    await persist();
    if (cur && cur.id === id) { stop(); edit(null); }
    renderList(); renderEditor();
    E.toast(`Deleted ${p.name}`);
  }

  // ----- List -----
  function renderList() {
    list.textContent = '';
    search.disabled = !strums.length;
    const q = search.value.trim().toLowerCase();
    strums.filter((s) => !q || s.name.toLowerCase().includes(q)).forEach((s) => {
      const row = h('div', `tb-item${cur && cur.id === s.id ? ' on' : ''}`);
      const nm = h('button', 'tb-item-name', cur && cur.id === s.id ? cur.name : s.name);
      nm.title = 'Edit (double-click to rename)';
      nm.addEventListener('click', async () => { if (!cur || cur.id !== s.id) { stop(); await keepChanges(); edit(strums.find((x) => x.id === s.id)); renderList(); renderEditor(); } });
      nm.addEventListener('dblclick', (e) => { e.preventDefault(); rename(row, nm, s); });
      const side = h('span', 'tb-item-acts');
      const act = (cls, title, icon, fn) => { const b = h('button', `tb-mini ${cls}`); b.title = title; b.innerHTML = icon; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); side.appendChild(b); };
      act('ins', 'Insert Into Editor (picture)', ICON.insert, () => insertPicture(cur && cur.id === s.id ? cur : s));
      act('edit', 'Edit', ICON.edit, () => nm.click());
      act('del', 'Delete', ICON.del, () => removePattern(s.id));
      row.append(nm, side);
      list.appendChild(row);
    });
    if (!list.childNodes.length) list.appendChild(h('p', 'cl-none', q ? 'No patterns found.' : 'No saved patterns yet.'));
  }
  function rename(row, nm, s) {
    const input = h('input', 'cl-name tb-rename');
    input.value = s.name; input.maxLength = 40; input.spellcheck = false;
    nm.replaceWith(input); row.classList.add('renaming');
    input.focus(); input.select();
    let done = false;
    const finish = async (keep) => {
      if (done) return; done = true;
      const v = input.value.trim().slice(0, 40);
      if (keep && v) { s.name = v; if (cur && cur.id === s.id) cur.name = v; await persist(); }
      renderList(); if (cur && cur.id === s.id) renderEditor();
    };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
    input.addEventListener('blur', () => finish(true));
  }
  search.addEventListener('input', renderList);

  // ----- Editor -----
  const seg = (name, items, value, onPick, title) => {
    const box = h('div', 'tn-seg sr-seg');
    box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', name); if (title) box.title = title;
    items.forEach(([v, label, tip]) => {
      const b = h('button', v === value ? 'on' : '', label);
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(v === value)); if (tip) b.title = tip;
      b.addEventListener('click', () => onPick(v));
      box.appendChild(b);
    });
    return box;
  };
  const select = (label, options, value, onChange, title) => {
    const w = h('label', 'sr-field');
    if (title) w.title = title;
    w.appendChild(h('span', 'sr-lbl', label));
    const s = h('select', 'cl-select sr-select');
    options.forEach(([v, t]) => { const o = h('option', null, t); o.value = String(v); if (String(v) === String(value)) o.selected = true; s.appendChild(o); });
    s.addEventListener('change', () => onChange(s.value));
    w.appendChild(s);
    return w;
  };
  const stepper = (label, value, min, max, onSet, unit = '') => {
    const w = h('span', 'tn-step sr-step');
    w.innerHTML = `<span class="tn-step-lbl">${esc(label)}</span><button type="button" data-d="-1" aria-label="Less">−</button><input type="text" inputmode="numeric" aria-label="${esc(label)}"><span class="tn-unit">${esc(unit)}</span><button type="button" data-d="1" aria-label="More">+</button>`;
    const input = w.querySelector('input');
    input.value = String(value);
    const set = (v) => { v = Math.max(min, Math.min(max, Math.round(v))); if (Number.isFinite(v)) onSet(v); };
    w.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => set(+input.value + +b.dataset.d)));
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); set(+input.value + (e.key === 'ArrowUp' ? 1 : -1)); } });
    input.addEventListener('blur', () => set(parseFloat(input.value)));
    return w;
  };

  let grid = null, staffBox = null, saveBtn = null, lastView = 'grid';
  const focusView = () => { const el = lastView === 'staff' && staffBox ? staffBox : grid || staffBox; if (el) el.focus({ preventScroll: true }); };
  function renderEditor() {
    if (closePicker) closePicker();
    right.textContent = '';
    grid = null; staffBox = null;
    if (!cur) edit(null);
    // Name · Save · Delete · New (like the Tabs Editor)
    const top = h('div', 'tb-top');
    const name = h('input', 'cl-name tb-name sr-name');
    name.value = cur.name; name.maxLength = 40; name.spellcheck = false; name.title = 'Pattern Name'; name.setAttribute('aria-label', 'Pattern Name');
    name.addEventListener('input', () => { cur.name = name.value; changed(); renderList(); });
    name.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') saveCur(); });
    const acts = h('div', 'tb-acts');
    const act = (cls, title, icon, fn) => { const b = h('button', `cl-act ${cls}`); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = icon; b.addEventListener('click', fn); acts.appendChild(b); return b; };
    saveBtn = act('save', 'Save', ICON.save, () => saveCur());
    saveBtn.disabled = !dirty && isSaved(cur);
    const delBtn = act('del', 'Delete', ICON.del, () => removePattern(cur.id));
    delBtn.disabled = !isSaved(cur);
    act('new', 'New Pattern', ICON.newOne, async () => { stop(); await keepChanges(); edit(null); renderList(); renderEditor(); const n = right.querySelector('.sr-name'); if (n) n.select(); });
    // + New Strum, and under it Insert Into Editor (this pattern, as a picture, at your cursor)
    const nb = h('button', 'cl-btn small primary', '+ New Strum');
    nb.type = 'button'; nb.title = 'Start a new strum pattern (this one keeps its changes)';
    nb.addEventListener('click', async () => { stop(); await keepChanges(); edit(null); renderList(); renderEditor(); const n = right.querySelector('.sr-name'); if (n) n.select(); });
    const ib = h('button', 'cl-btn small cl-insed');
    ib.type = 'button';
    ib.innerHTML = `${'<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/></svg>'}<span>Insert Into Editor</span>`;
    ib.disabled = !cur || !cur.cells.some((v) => v);
    ib.title = ib.disabled ? 'Put some strokes in the pattern first' : 'Put this pattern in your notes (a picture), where your cursor was';
    ib.addEventListener('click', () => insertPicture(cur));
    const grp = h('div', 'cl-newgroup'); grp.append(nb, ib);
    top.append(name, acts, grp);
    right.appendChild(top);

    // Preset · time · notes · bars · what to show
    const shape = h('div', 'sr-row');
    const preset = presetPicker((p) => {
      Object.assign(cur, { beats: p.beats, sub: p.sub, bars: 1, cells: p.cells.slice(), acc: p.acc.slice() });
      // A pattern still called "Strum 3" or after another preset takes this preset's name.
      if (/^Strum \d+$/.test(cur.name) || PRESETS.some((x) => x.name === cur.name)) cur.name = p.name;
      sel = 0; changed(); renderList(); renderEditor();
    });
    shape.append(
      preset,
      select('Time', TIMES.map(([b, n]) => [b, b === songBeats() ? `${n} (song)` : n]), cur.beats, (v) => {
        const beats = +v;
        const sub = subsFor(beats).some(([x]) => x === cur.sub) ? cur.sub : isEighths(beats) ? 1 : 2;
        reshape(cur, beats, sub, cur.bars); changed(); renderEditor();
      }, 'Time signature: beats in a bar (top) and the note that gets a beat (bottom)'),
      select('Notes', subsFor(cur.beats), cur.sub, (v) => { reshape(cur, cur.beats, +v, cur.bars); changed(); renderEditor(); }, 'The shortest strum: each step is one of these'),
      measureTools(),
    );
    right.appendChild(shape);
    // The pattern: the counts with arrows, the music under it, and the stroke buttons, in one card
    const card = h('div', 'sr-card');
    right.appendChild(card);


    const labels = countLabels(cur);
    const perBar = cur.beats * cur.sub;
    // The numbers: counts with arrows
    if (prefs.view !== 'music') {
      grid = h('div', 'sr-grid');
      grid.tabIndex = 0;
      grid.setAttribute('role', 'grid');
      grid.setAttribute('aria-label', 'Strum pattern: click a step, then click it again or type D, U, X; - for a rest; > to accent');
      cur.cells.forEach((v, i) => {
        const cell = h('button', `sr-cell${i % cur.sub === 0 ? ' beat' : ''}${i % perBar === 0 && i ? ' bar' : ''}${i === sel ? ' sel' : ''}`);
        cell.type = 'button'; cell.dataset.i = String(i); cell.tabIndex = -1;
        cell.title = `${labels[i]}: ${NAMES[v]}${v && cur.acc[i] ? ', accented' : ''}`;
        const accent = h('span', 'sr-acc');
        if (v && cur.acc[i]) accent.innerHTML = `<svg viewBox="0 0 20 20" class="sr-g sr-accent"><path d="${ACCENT}"/></svg>`;
        const sym = h('span', 'sr-sym');
        sym.innerHTML = glyphSvg(v, 'arrows');
        const letter = h('span', `sr-letter${v ? ` sr-l${v}` : ''}`, v === 'D' || v === 'U' ? v : '');
        cell.append(accent, letter, sym, h('span', 'sr-count', labels[i]));
        cell.addEventListener('mousedown', (e) => e.preventDefault());
        cell.addEventListener('click', () => { lastView = 'grid'; pick(i); });
        grid.appendChild(cell);
      });
      grid.addEventListener('keydown', gridKeys);
      grid.addEventListener('focus', () => { lastView = 'grid'; });
      card.appendChild(grid);
    }
    // The music: a staff you can click on
    if (prefs.view !== 'numbers') {
      staffBox = h('div', 'sr-staff');
      staffBox.tabIndex = 0;
      staffBox.setAttribute('aria-label', 'Music notation: click a note, then click it again or type D, U, X; - for a rest; > to accent');
      staffBox.innerHTML = staffSvg(cur, { ...theme(), marks: 'bow', hits: true, sel }).svg;
      staffBox.addEventListener('mousedown', (e) => { if (e.target.closest('.sr-hit')) e.preventDefault(); });
      staffBox.addEventListener('click', (e) => { const r = e.target.closest('.sr-hit'); if (!r) return; lastView = 'staff'; pick(+r.dataset.i); });
      staffBox.addEventListener('keydown', gridKeys);
      staffBox.addEventListener('focus', () => { lastView = 'staff'; });
      card.appendChild(staffBox);
    }

    // Change the selected step
    const paint = h('div', 'sr-paint');
    paint.appendChild(h('span', 'sr-paint-lbl', 'Selected step'));
    const gl = prefs.view === 'music' ? 'bow' : 'arrows';
    [['D', 'Down (D)'], ['U', 'Up (U)'], ['X', 'Mute (X)'], ['', 'Rest (-)']].forEach(([v, t]) => {
      const b = h('button', 'cl-btn small sr-pbtn');
      b.type = 'button'; b.title = t;
      b.innerHTML = `${glyphSvg(v, gl)}<span>${esc(NAMES[v])}</span>`;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => setCell(sel, v, true));
      paint.appendChild(b);
    });
    const ac = h('button', `cl-btn small sr-pbtn sr-accbtn${cur.cells[sel] && cur.acc[sel] ? ' on' : ''}`);
    ac.type = 'button'; ac.title = 'Accent the selected stroke: play it harder (>)';
    ac.innerHTML = `<svg viewBox="0 0 20 20" class="sr-g sr-accent"><path d="${ACCENT}"/></svg><span>Accent</span>`;
    ac.addEventListener('mousedown', (e) => e.preventDefault());
    ac.addEventListener('click', () => toggleAccent(sel));
    paint.appendChild(ac);
    card.appendChild(paint);

    // Hear it
    const play = h('div', 'sr-row sr-play');
    const pb = h('button', `tn-btn sr-playbtn${playing ? ' on' : ''}`);
    pb.type = 'button'; pb.title = 'Play the pattern, round and round (Space)';
    pb.innerHTML = `${playing ? ICON.stop : ICON.play}<span>${playing ? 'Stop' : 'Play'}</span>`;
    pb.addEventListener('click', () => (playing ? stop() : start()));
    const bpm = stepper('BPM', bpmOf(cur), 30, 260, (v) => { cur.bpm = v; changed(); bpmIn.value = String(v); syncSong(); });
    const bpmIn = bpm.querySelector('input');
    // Back to the song's tempo (only when the metronome has one and it differs)
    const sb = songBpm();
    const song = h('button', 'cl-btn small sr-songbpm', sb ? `Song: ${sb}` : '');
    song.type = 'button';
    song.title = `Use the song's tempo from the metronome (${sb} BPM)`;
    song.addEventListener('click', () => { cur.bpm = null; changed(); bpmIn.value = String(bpmOf(cur)); syncSong(); });
    const syncSong = () => { song.hidden = !sb || bpmOf(cur) === sb; };
    syncSong();
    const clk = h('label', 'tn-opt sr-click');
    clk.title = 'A metronome click on every beat while it plays';
    const cb = h('input'); cb.type = 'checkbox'; cb.checked = prefs.click;
    cb.addEventListener('change', () => { prefs.click = cb.checked; savePrefs(); });
    clk.append(cb, h('span', null, 'Click'));
    // The chord it strums: the song's chords first, then common ones
    const songChords = [...new Set(C.songChords().map((c) => c.name))];
    const common = ['G', 'C', 'D', 'Em', 'Am', 'E', 'A', 'F', 'Dm'].filter((c) => !songChords.includes(c));
    if (!chordName || ![...songChords, ...common].includes(chordName)) chordName = songChords[0] || 'G';
    const ch = select('Chord', [...songChords, ...common].map((c) => [c, c]), chordName, (v) => { chordName = v; }, 'The chord it strums');
    const prac = h('button', 'cl-btn small sr-practice');
    prac.type = 'button'; prac.title = 'Practice this pattern: strum along over chord changes, with a count-in, speed-up, and a timing check through your microphone';
    prac.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18 12h3M16.3 7.7l2.1-2.1"/><circle cx="12" cy="14" r="6"/><path d="M12 14l2.5-2.5"/></svg><span>Practice</span>';
    prac.addEventListener('click', () => { stop(); if (window.FretPractice) window.FretPractice.open({ pattern: copy(cur), chord: chordName }); });
    play.append(pb, bpm, song, ch, clk, prac, h('span', 'sr-grow'), volume());
    right.appendChild(play);

    // Into the notes
    const ins = h('div', 'sr-row sr-ins');
    ins.appendChild(h('span', 'sr-grow'));
    const ip = h('button', 'cl-btn primary', 'Insert As Picture');
    ip.title = 'As shown here: the numbers, the music, or both (prints and saves to PDF)';
    ip.addEventListener('click', () => insertPicture(cur));
    const it = h('button', 'cl-btn', 'Insert As Text');
    it.title = 'Counts with D U X letters, lined up in a fixed-width font';
    it.addEventListener('click', insertText);
    ins.append(ip, it);
    right.appendChild(ins);
  }
  let chordName = '';
  // The preset list: each name with its pattern to the right (↓ ↑ ✕, · for a rest, accents bold).
  const patText = (p) => p.cells.map((v, i) => {
    const ch = { D: '↓', U: '↑', X: '✕', '': '·' }[v];
    return `${i && i % p.sub === 0 ? '<i class="sr-pbeat"></i>' : ''}<b class="${v ? `sr-p${v}` : 'sr-prest'}${p.acc[i] ? ' acc' : ''}">${ch}</b>`;
  }).join('');
  let closePicker = null;      // the open preset list's hide(), so a redraw never leaves its listeners behind
  function presetPicker(onPick) {
    const wrap = h('span', 'sr-pwrap');
    const btn = h('button', 'cl-select sr-select sr-preset');
    btn.innerHTML = '<span>Preset</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
    btn.type = 'button'; btn.title = 'Start from a common pattern'; btn.setAttribute('aria-haspopup', 'listbox');
    const menu = h('div', 'sr-pmenu');
    menu.hidden = true; menu.setAttribute('role', 'listbox');
    let lastTime = '';
    PRESETS.forEach((p) => {
      const t = timeSig(p).join('/');
      if (t !== lastTime) { menu.appendChild(h('div', 'sr-pgroup', `${t}`)); lastTime = t; }
      const it = h('div', 'sr-pitem');
      it.setAttribute('role', 'option');
      const name = h('button', 'sr-pname', p.name);
      name.type = 'button'; name.title = 'Use this pattern';
      const hear = h('button', 'sr-phear');
      hear.type = 'button'; hear.title = 'Hear it (click again to stop)';
      hear.innerHTML = `<svg viewBox="0 0 24 24" class="sr-pplay"><path d="M8 5v14l11-7z"/></svg><svg viewBox="0 0 24 24" class="sr-pstop"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg><span class="sr-ppat">${patText(p)}</span>`;
      name.addEventListener('click', () => { hide(); onPick(p); });
      hear.addEventListener('click', () => preview(p, it));
      it.append(name, hear);
      menu.appendChild(it);
    });
    const outside = (e) => { if (!wrap.contains(e.target)) hide(); };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); btn.focus(); } };
    function hide() { stopPreview(); menu.hidden = true; document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', key, true); if (closePicker === hide) closePicker = null; }
    btn.addEventListener('click', () => {
      if (!menu.hidden) { hide(); return; }
      menu.hidden = false;
      closePicker = hide;
      document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', key, true);
      const r = btn.getBoundingClientRect();
      menu.style.maxHeight = `${Math.max(160, window.innerHeight - r.bottom - 16)}px`;
    });
    wrap.append(btn, menu);
    return wrap;
  }
  // ----- Hearing a preset in the list: twice through, at this pattern's BPM -----
  let pv = null;    // { p, el, timer, step, at }
  function preview(p, el) {
    const again = pv && pv.p === p;
    stopPreview();
    if (again) return;
    stop();
    audio();
    pv = { p, el, step: 0, at: ctx.currentTime + 0.06, timer: 0 };
    el.classList.add('playing');
    pv.timer = setInterval(previewTick, 25);
    previewTick();
  }
  function previewTick() {
    if (!pv) return;
    const { p } = pv;
    const total = p.cells.length * 2;
    const stepDur = 60 / bpmOf(cur) / p.sub;
    const notes = chordNotes(chordName || 'G');
    while (pv.step < total && pv.at < ctx.currentTime + 0.12) {
      const i = pv.step % p.cells.length, v = p.cells[i], onBeat = i % p.sub === 0;
      if (prefs.click && onBeat) click(pv.at, i % (p.beats * p.sub) === 0);
      if (v) stroke(v, pv.at, notes, p.acc[i] ? 1.45 : onBeat ? 1 : 0.8, stepDur);
      pv.at += stepDur; pv.step++;
    }
    if (pv.step >= total && ctx.currentTime > pv.at + 0.3) stopPreview(true);
  }
  function stopPreview(letRing) {
    if (!pv) return;
    clearInterval(pv.timer);
    pv.el.classList.remove('playing');
    if (!letRing && ctx) damp(ctx.currentTime, 0.05);
    pv = null;
  }
  function volume() {
    const vol = h('label', 'tn-vol sr-vol');
    vol.title = 'Volume';
    vol.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>';
    const vr = h('input'); vr.type = 'range'; vr.min = '0'; vr.max = '100'; vr.value = String(Math.round(prefs.volume * 100));
    vr.setAttribute('aria-label', 'Volume');
    vr.addEventListener('input', () => { prefs.volume = +vr.value / 100; if (master) master.gain.setTargetAtTime(prefs.volume, ctx.currentTime, 0.02); });
    vr.addEventListener('change', savePrefs);
    vol.appendChild(vr);
    return vol;
  }
  // Measures, like the Tabs Editor: insert one before / after the bar you're in, or delete it.
  function measureTools() {
    const box = h('span', 'tb-tools sr-mtools');
    const icon = (cls, title, svg, fn, off) => {
      const b = h('button', `cl-act ${cls}`); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = svg; b.disabled = !!off;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { fn(); focusView(); });
      box.appendChild(b);
    };
    const full = cur.bars >= MAX_BARS;
    icon('tb-mbefore', 'Insert Measure Before', ICON.mBefore, () => addMeasure(false), full);
    icon('tb-mafter', 'Insert Measure After', ICON.mAfter, () => addMeasure(true), full);
    icon('tb-mdel del', 'Delete Measure (the one with the selected step)', ICON.mDel, delMeasure);
    return box;
  }
  const perBarOf = (p) => p.beats * p.sub;
  function addMeasure(after) {
    if (cur.bars >= MAX_BARS) return;
    const n = perBarOf(cur), bar = Math.floor(sel / n), at = (after ? bar + 1 : bar) * n;
    cur.cells.splice(at, 0, ...Array(n).fill(''));
    cur.acc.splice(at, 0, ...Array(n).fill(false));
    cur.bars++; sel = at;
    changed(); renderEditor(); focusView();
  }
  function delMeasure() {
    const n = perBarOf(cur), bar = Math.floor(sel / n);
    if (cur.bars <= 1) { cur.cells = cur.cells.map(() => ''); cur.acc = cur.acc.map(() => false); sel = 0; }
    else { cur.cells.splice(bar * n, n); cur.acc.splice(bar * n, n); cur.bars--; sel = Math.min(bar * n, cur.cells.length - 1); }
    changed(); renderEditor(); focusView();
  }
  // Click a step: the first click picks it, the next one changes it (Down → Up → Mute → Rest).
  function pick(i) {
    if (sel === i) setCell(i, VALUES[(VALUES.indexOf(cur.cells[i]) + 1) % VALUES.length], false);
    else { sel = i; markSel(); focusView(); }
  }
  function markSel() {
    if (grid) grid.querySelectorAll('.sr-cell').forEach((c) => c.classList.toggle('sel', +c.dataset.i === sel));
    if (staffBox) staffBox.querySelectorAll('.sr-hit').forEach((c) => c.classList.toggle('sel', +c.dataset.i === sel));
    const ac = right.querySelector('.sr-accbtn'); if (ac) ac.classList.toggle('on', !!(cur.cells[sel] && cur.acc[sel]));
  }
  function setCell(i, v, advance) {
    if (!cur || i < 0 || i >= cur.cells.length) return;
    cur.cells[i] = v;
    if (!v) cur.acc[i] = false;
    if (advance) sel = Math.min(cur.cells.length - 1, i + 1);
    changed();
    renderEditor(); focusView();
  }
  function toggleAccent(i) {
    if (!cur || !cur.cells[i]) { E.toast('Pick a stroke to accent (a rest can’t be accented).'); return; }
    cur.acc[i] = !cur.acc[i];
    changed(); renderEditor(); focusView();
  }
  // The colours of the current theme, for the staff on screen.
  function theme() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
    return { ink: v('--text', '#1b1b1b'), soft: v('--muted', '#8a8a86'), mark: document.documentElement.dataset.theme === 'dark' ? '#6ea8ff' : '#1f6fe0', mute: '#c2410c' };
  }
  function gridKeys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = cur.cells.length, k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); sel = Math.max(0, Math.min(n - 1, sel + (k === 'ArrowRight' ? 1 : -1))); markSel(); }
    else if (k === 'Home' || k === 'End') { e.preventDefault(); sel = k === 'Home' ? 0 : n - 1; markSel(); }
    else if (/^[dux]$/i.test(k)) { e.preventDefault(); setCell(sel, k.toUpperCase(), true); }
    else if (k === '>' || k === 'a' || k === 'A') { e.preventDefault(); toggleAccent(sel); }
    else if (k === 'Backspace' || k === 'Delete' || k === '-' || k === '.') { e.preventDefault(); setCell(sel, '', k !== 'Backspace'); if (k === 'Backspace') { sel = Math.max(0, sel - 1); markSel(); } }
    else if (k === ' ') { e.preventDefault(); playing ? stop() : start(); }
  }

  // ----- Playing -----
  let playing = false, timer = 0, nextAt = 0, step = 0;
  function start() {
    if (!cur) return;
    stopPreview();
    audio();
    playing = true;
    nextAt = ctx.currentTime + 0.08; step = 0;
    clearInterval(timer);
    timer = setInterval(tick, 25);
    tick();
    renderEditor(); focusView();
  }
  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    if (ctx) damp(ctx.currentTime, 0.05);
    right.querySelectorAll('.now').forEach((c) => c.classList.remove('now'));
    if (!overlay.hidden) renderEditor();
  }
  function tick() {
    if (!playing || !cur) return;
    const stepDur = 60 / bpmOf(cur) / cur.sub;
    const notes = chordNotes(chordName || 'G');
    while (nextAt < ctx.currentTime + 0.12) {
      const i = step % cur.cells.length;
      const v = cur.cells[i];
      const onBeat = i % cur.sub === 0;
      const first = i % (cur.beats * cur.sub) === 0;
      if (prefs.click && onBeat) click(nextAt, first);
      if (v) stroke(v, nextAt, notes, cur.acc[i] ? 1.45 : onBeat ? 1 : 0.8, stepDur);
      const at = nextAt;
      setTimeout(() => {
        if (!playing) return;
        right.querySelectorAll('.sr-cell, .sr-hit').forEach((c) => c.classList.toggle('now', +c.dataset.i === i));
      }, Math.max(0, (at - ctx.currentTime) * 1000));
      nextAt += stepDur;
      step++;
    }
  }

  // ---------------------------------------------------------------------------
  // Into the notes
  // ---------------------------------------------------------------------------
  /** Text: accents (>, if any), counts, and D U X with - for rests, one column per step ("|" between bars). */
  function textLines(p) {
    const labels = countLabels(p), perBar = p.beats * p.sub;
    let accents = '', count = '', strokes = '';
    p.cells.forEach((v, i) => {
      if (i && i % perBar === 0) { accents += '  '; count += '| '; strokes += '| '; }
      accents += `${v && p.acc && p.acc[i] ? '>' : ' '} `; count += `${labels[i]} `; strokes += `${v || '-'} `;
    });
    const out = [count.trimEnd(), strokes.trimEnd()];
    if (accents.trim()) out.unshift(accents.trimEnd());
    return out;
  }
  function titleOf(p) {
    const parts = [p.name];
    parts.push(timeSig(p).join('/'));
    parts.push(subName(p));
    parts.push(`${bpmOf(p)} BPM`);
    return parts.join(' · ');
  }
  async function insertText() {
    if (!cur) return;
    // A section label (at most 40 characters inside the brackets), then the two lines
    const label = `[${`Strum: ${cur.name} · ${timeSig(cur).join('/')}`.slice(0, 40)}]`;
    const lines = textLines(cur);
    const html = [`<p>${esc(label)}</p>`, ...lines.map((l) => `<p class="fn-strum">${esc(l)}</p>`)].join('');
    await close();
    caret = E.insertHtml(html, caret);
    E.toast('Strum pattern inserted');
  }
  /** Picture: the pattern drawn exactly as in the editor (light paper, prints well). */
  function picture(p) {
    const k = 2;                                      // drawn at 2× for sharpness
    const labels = countLabels(p), perBar = p.beats * p.sub;
    const cw = p.sub === 4 ? 26 : 30, pad = 12, barGap = 10;
    const nBars = p.bars;
    const width = pad * 2 + p.cells.length * cw + (nBars - 1) * barGap;
    const showSym = prefs.system !== 'arrows' || prefs.show !== 'letters';
    const showLet = prefs.system === 'arrows' && prefs.show !== 'arrows';
    const accH = p.acc && p.acc.some(Boolean) ? 14 : 0;
    const titleH = 22, symH = showSym ? 30 : 0, cntH = 20, letH = showLet ? 20 : 0;
    const height = pad + titleH + accH + symH + cntH + letH + pad - 4;
    const cv = document.createElement('canvas');
    cv.width = width * k; cv.height = height * k;
    const g = cv.getContext('2d');
    g.scale(k, k);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, width, height);
    g.fillStyle = '#1b1b1b'; g.font = '700 12px system-ui, sans-serif'; g.textBaseline = 'middle';
    g.fillText(titleOf(p), pad, pad + 7);
    const x0 = (i) => pad + i * cw + Math.floor(i / perBar) * barGap;
    const yA = pad + titleH, yS = yA + accH, yC = yS + symH, yL = yC + cntH;
    // bar lines
    g.strokeStyle = '#c9c9c4'; g.lineWidth = 1;
    for (let b = 1; b < nBars; b++) { const x = x0(b * perBar) - barGap / 2; g.beginPath(); g.moveTo(x, yS + 2); g.lineTo(x, yC + cntH + letH - 2); g.stroke(); }
    p.cells.forEach((v, i) => {
      const cx = x0(i) + cw / 2;
      if (v && p.acc && p.acc[i]) {
        g.save(); g.translate(cx - 7, yA - 1); g.scale(0.7, 0.7);
        g.strokeStyle = '#1b1b1b'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(ACCENT)); g.restore();
      }
      if (showSym && !v) {
        g.save(); g.translate(cx - 10, yS + 3);
        g.strokeStyle = '#8a8a86'; g.fillStyle = '#8a8a86'; g.lineWidth = 2; g.lineCap = 'round';
        g.stroke(new Path2D(prefs.system === 'arrows' ? REST.arrows : REST.music));
        g.restore();
      }
      if (showSym && v) {
        const path = new Path2D(GLYPH[sysGlyphs(prefs.system)][v]);
        g.save();
        g.translate(cx - 10, yS + 3);
        g.strokeStyle = v === 'X' ? '#b4473f' : '#1f6fe0'; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
        g.stroke(path);
        g.restore();
      }
      const beat = i % p.sub === 0;
      g.fillStyle = beat ? '#1b1b1b' : '#8a8a86';
      g.font = `${beat ? 700 : 500} 13px 'Roboto Mono', ui-monospace, monospace`;
      g.textAlign = 'center';
      g.fillText(labels[i], cx, yC + cntH / 2);
      if (showLet) { g.fillStyle = !v ? '#8a8a86' : v === 'X' ? '#b4473f' : '#1b1b1b'; g.font = '700 13px "Roboto Mono", ui-monospace, monospace'; g.fillText(v || '-', cx, yL + letH / 2); }
      g.textAlign = 'left';
    });
    return { src: cv.toDataURL('image/png'), width };
  }
  /** The staff as a picture (SVG drawn onto a canvas at 2×, on white). */
  function staffPicture(p, withTitle = true) {
    const { svg, width, height } = staffSvg(p, { title: withTitle ? titleOf(p) : '', bg: '#ffffff', marks: 'bow' });
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = width * 2; cv.height = height * 2;
        const g = cv.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0);
        resolve({ src: cv.toDataURL('image/png'), width, canvas: cv });
      };
      img.onerror = () => reject(new Error('could not draw the staff'));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });
  }
  // What "Show" has on screen: the numbers, the music, or both (numbers on top).
  async function pictureOf(p) {
    if (prefs.view === 'numbers') return picture(p);
    if (prefs.view === 'music') return staffPicture(p);
    const a = picture(p), b = await staffPicture(p, false);
    const top = await new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('could not draw the counts')); im.src = a.src; });
    const width = Math.max(a.width, b.width);
    const cv = document.createElement('canvas');
    cv.width = width * 2; cv.height = top.height + b.canvas.height;
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(top, 0, 0); g.drawImage(b.canvas, 0, top.height);
    return { src: cv.toDataURL('image/png'), width };
  }
  async function insertPicture(p) {
    p = p || cur;
    if (!p) return;
    let pic;
    try { pic = await pictureOf(p); } catch (e) { E.toast(`Couldn't make the picture: ${e.message}`, true); return; }
    await close();
    caret = E.insertImage(pic.src, `Strum pattern: ${titleOf(p)}`, pic.width, caret);
    E.toast('Strum pattern inserted');
  }

  // ---------------------------------------------------------------------------
  // Open / close, menus
  // ---------------------------------------------------------------------------
  async function open(id) {
    E.closeMenus();
    caret = E.caretRange();
    await load();
    overlay.hidden = false;
    const want = (id && strums.find((s) => s.id === id)) || (cur && strums.find((s) => s.id === cur.id));
    if (want) edit(want);
    else if (!cur || isSaved(cur) || !dirty) edit(strums[0] || null);
    renderList(); renderEditor(); focusView();
  }
  async function close() { if (closePicker) closePicker(); stop(); stopPreview(); overlay.hidden = true; await keepChanges(); }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape' && !overlay.querySelector('.sr-pmenu:not([hidden])')) { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  window.addEventListener('mygc:tuning-changed', () => bufs.clear());
  E.onVideo(() => { stop(); cur = null; dirty = false; load().then(() => { if (!overlay.hidden) { edit(strums[0] || null); renderList(); renderEditor(); } }); });
  window.addEventListener('mygc:data-changed', () => load());
  load();

  async function insertSaved(id, range) {
    await load();
    const p = strums.find((s) => s.id === id);
    if (!p) return;
    caret = range;
    let pic;
    try { pic = await pictureOf(p); } catch (e) { E.toast(`Couldn't make the picture: ${e.message}`, true); return; }
    caret = E.insertImage(pic.src, `Strum pattern: ${titleOf(p)}`, pic.width, caret);
    E.toast('Strum pattern inserted');
  }

  // Tools ▸ Strums Editor (after the Tabs Editor)
  // ---------------------------------------------------------------------------
  // Jump between the editors: Chord · Scale · Tab · Strum, from each one's title bar
  // ---------------------------------------------------------------------------
  const EDITORS = [
    ['Chords Editor', () => window.FretChordLib && window.FretChordLib.open()],
    ['Scales Editor', () => window.FretScales && window.FretScales.open()],
    ['Tabs Editor', () => window.FretTabs && window.FretTabs.open()],
    ['Strums Editor', () => open()],
  ];
  const winOf = (label) => document.querySelector(`.cl-overlay > .cl-win[aria-label="${label}"]`);
  function addEditorNav() {
    EDITORS.forEach(([label]) => {
      const win = winOf(label);
      const head = win && win.querySelector(':scope > .cl-head');
      if (!head || head.querySelector('.ed-nav')) return;
      const nav = h('span', 'ed-nav');
      nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Other editors');
      EDITORS.forEach(([other, openIt]) => {
        const src = winOf(other);
        const icon = src && src.querySelector('.cl-title svg');
        const b = h('button', `icon-btn ed-nav-btn${other === label ? ' on' : ''}`);
        b.type = 'button';
        b.title = other === label ? `${other} (this one)` : `Go to the ${other}`;
        b.setAttribute('aria-label', b.title);
        if (icon) b.appendChild(icon.cloneNode(true));
        b.appendChild(h('span', 'ed-nav-lbl', other.replace(' Editor', '')));
        if (other === label) b.disabled = true;
        else b.addEventListener('click', async () => {
          const close = win.querySelector('.cl-close');
          if (close) close.click();                 // each editor keeps its changes when it closes
          await new Promise((r) => setTimeout(r, 40));
          openIt();
        });
        nav.appendChild(b);
      });
      head.querySelector('.cl-close').before(nav);
    });
  }
  addEditorNav();
  setTimeout(addEditorNav, 0);

  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON.title}<span>Strums Editor</span>`, onPick: () => open() });
    menu.appendChild(it);
    // Tools: Loops, Metronome, Tuner, Mic Tuner, then EDITORS: Chords, Scales, Tabs,
    // Strums, Intros/Outros (each its own window)
    const all = [...menu.children].filter((x) => x.classList.contains('menu-item'));
    const find = (re) => all.find((x) => re.test(x.textContent.trim()));
    const old = [/Chords? Editor$/, /Scales? Editor$/, /Tabs? Editor$/, /Strums? Editor$/].map(find).filter(Boolean);
    const tools = [/^Loops$/, /^Metronome$/, /^Tuner$/, /^Mic Tuner$/].map(find).filter(Boolean);
    const rest = all.filter((x) => !old.includes(x) && !tools.includes(x));
    const icon = (id) => { const b = document.getElementById(id); const svg = b && b.querySelector('svg'); return svg ? svg.outerHTML : ''; };
    const IO = window.FretIntroOutro;
    const ioReady = IO && IO.ready ? IO.ready() : false;
    const g = h('div', 'menu-group', 'Editors'); g.setAttribute('role', 'presentation');
    const eds = [
      ['chordEditorBtn', 'Chords Editor', () => window.FretChordLib && window.FretChordLib.open()],
      ['scaleEditorBtn', 'Scales Editor', () => window.FretScales && window.FretScales.open()],
      ['tabEditorBtn', 'Tabs Editor', () => window.FretTabs && window.FretTabs.open()],
      ['strumEditorBtn', 'Strums Editor', () => open()],
    ].map(([id, label, fn]) => E.item({ html: `${icon(id)}<span>${label}</span>`, onPick: () => { E.closeMenus(); fn(); } }));
    if (IO) eds.push(E.item({ html: `${IO.ICON || ''}<span>Intros/Outros Editor</span>`, disabled: !ioReady, onPick: () => IO.open() }));
    menu.textContent = '';
    menu.append(...tools, g, ...eds);
    if (rest.length) menu.append(E.sep(), ...rest);
  };
  const btn = document.getElementById('strumEditorBtn');
  if (btn) btn.addEventListener('click', () => open());

  // The strummed sound, for other windows (Edit ▸ Intro & Outro): times are ctx seconds.
  const sound = {
    start: () => { audio(); return ctx.currentTime; },
    now: () => (ctx ? ctx.currentTime : 0),
    /** Strum a chord: kind 'D' (down), 'U' (up) or 'X' (chuck). */
    chord: (name, t, kind = 'D', accent = 1, stepDur = 0.25) => { audio(); stroke(kind, t, chordNotes(name), accent, stepDur); },
    /** Pluck one note (MIDI, as it sounds) for `len` seconds. */
    note: (m, t, level = 0.5, len = 1.2) => {
      audio();
      const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
      const g = ctx.createGain(); g.gain.setValueAtTime(level, t); g.gain.setTargetAtTime(0, t + len, 0.06);
      src.connect(g); g.connect(master); src.start(t); src.stop(t + len + 0.5);
      ringing.push(g);
    },
    stop: () => { if (ctx) damp(ctx.currentTime, 0.02); },
    /** Choke what's ringing at time t (a short, chopped strum). */
    mute: (t) => { if (ctx) damp(t, 0.015); },
    /** A metronome click at time t (first: the first beat of a bar). */
    click: (t, first) => { audio(); click(t, first); },
    /** The AudioContext these sounds use (for timing against a microphone). */
    ctx: () => audio(),
    /** Sound like another instrument ('guitar', 'guitar7', 'ukulele', 'bass'), or null for the song's. */
    setInstrument: (inst) => { instOverride = inst || null; if (body) setBody(soundInst()); },
    chordNotes,
  };

  window.FretStrums = {
    sound,
    open, insertSaved, cleanStrum, textLines, reshape, staffSvg, compact, parseCompact, counted, parseCounted, PRESETS,
    countLabels, glyphSvg: (v) => glyphSvg(v, 'arrows'), TIMES,
    /** A plucked string as samples: synth(sampleRate, Hz, 'guitar' | 'guitar7' | 'ukulele' | 'bass', seed). */
    synth,
    /** The pattern being edited (a copy), if the Strums Editor has one. */
    current: () => (cur ? copy(cur) : null),
    list: () => strums.map((s) => ({ id: s.id, name: s.name })),
  };
})();
