/* My YouTube Guitar Companion · Strums Editor
 *
 * Strum patterns drawn the way they're taught: arrows for the strokes over the
 * count (1 & 2 & …), ✕ for a muted strum (a chuck), nothing for a rest, > for an
 * accent; the time signature in front, from the song. Name them, keep them with
 * the song, hear them (guitar or ukulele, on the song's key chord, at a BPM, with
 * the cat strumming along) and put them in your notes.
 *
 * Stored per song under strums:<videoId>:
 *   { id, name, beats, sub, bars, cells: ['D'|'U'|'X'|'' …], acc: [bool …], bpm, updated }
 *   beats: per bar (the top number; 6 and 12 are counted in eighths) · sub: steps per beat
 * The sound comes from strumsound.js (window.FretStrums.sound).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => window.FretStrums && window.FretStrums.sound;

  // ---------------------------------------------------------------------------
  // Patterns
  // ---------------------------------------------------------------------------
  const TIMES = [[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8'], [12, '12/8']];
  const timeName = (b) => (TIMES.find(([x]) => x === b) || [4, '4/4'])[1];
  const isEighths = (beats) => beats === 6 || beats === 12;
  // What each beat is split into, by how it's counted
  const subsFor = (beats) => (isEighths(beats) ? [[1, '1 2 3'], [2, '1 & 2 &']] : [[1, '1 2 3 4'], [2, '1 & 2 &'], [4, '1 e & a']]);
  const COUNT = { 1: [''], 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'] };
  const countLabels = (p) => {
    const out = [];
    for (let b = 0; b < p.bars; b++) for (let k = 0; k < p.beats; k++) COUNT[p.sub].forEach((c) => out.push(c || String(k + 1)));
    return out;
  };
  const VALUES = ['D', 'U', 'X', ''];
  const NAMES = { D: 'Down', U: 'Up', X: 'Mute', '': 'Rest' };
  const MAX_BARS = 4;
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

  const ID_OK = /^r[\w]{1,24}$/;
  const newId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  /** Move a pattern onto another time / split / number of bars, keeping the strokes that still fit. */
  function reshape(p, beats, sub, bars) {
    const n = beats * sub * bars;
    const out = Array(n).fill(''), acc = Array(n).fill(false);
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
  /** A stored or restored pattern, checked. */
  function cleanStrum(x) {
    if (!x || typeof x !== 'object') return null;
    let beats = Math.max(1, Math.min(12, x.beats | 0 || 4));
    let sub = [1, 2, 3, 4].includes(x.sub) ? x.sub : 2;
    const bars = Math.max(1, Math.min(8, x.bars | 0 || 1));
    const n = beats * sub * bars;
    let cells = Array.from({ length: n }, (_, i) => (Array.isArray(x.cells) && VALUES.includes(x.cells[i]) ? x.cells[i] : ''));
    let acc = cells.map((v, i) => !!(v && Array.isArray(x.acc) && x.acc[i] === true));
    // (an older "end here" mark: the steps after it are dropped)
    if (Number.isInteger(x.end) && x.end > 0 && x.end < n) { cells = cells.map((v, i) => (i < x.end ? v : '')); acc = acc.map((v, i) => i < x.end && v); }
    const bpm = Number.isFinite(+x.bpm) && +x.bpm >= 30 && +x.bpm <= 260 ? Math.round(+x.bpm) : null;
    const p = { id: ID_OK.test(String(x.id || '')) ? String(x.id) : newId(), name: String(x.name || 'Strum').trim().slice(0, 40) || 'Strum', beats, sub, bars, cells, acc, bpm, updated: Number(x.updated) || Date.now() };
    const okBeats = TIMES.some(([b]) => b === p.beats) ? p.beats : 4;
    const okSub = subsFor(okBeats).some(([v]) => v === p.sub) ? p.sub : isEighths(okBeats) ? Math.min(2, p.sub) : 2;
    if (okBeats !== beats || okSub !== sub || bars > MAX_BARS) reshape(p, okBeats, okSub, Math.min(MAX_BARS, bars));
    void beats; void sub;
    return p;
  }
  const copy = (p) => JSON.parse(JSON.stringify(p));

  // ---------------------------------------------------------------------------
  // Settings (yours, for every song)
  // ---------------------------------------------------------------------------
  const prefs = { letters: false, inst: '', bpm: 90, view: 'arrows', hand: 'right' };
  E.store.get('strumPrefs2').then((r) => { const p = r && r.strumPrefs2; if (p) { prefs.letters = !!p.letters; prefs.inst = p.inst === 'ukulele' || p.inst === 'guitar' ? p.inst : ''; if (+p.bpm >= 30 && +p.bpm <= 260) prefs.bpm = +p.bpm; if (['arrows', 'score', 'tab'].includes(p.view)) prefs.view = p.view; prefs.hand = p.hand === 'left' ? 'left' : 'right'; } }).catch(() => {});
  const savePrefs = () => E.store.set({ strumPrefs2: { ...prefs } }).catch(() => {});
  // guitar or ukulele: what you picked, else the song's instrument (a ukulele song: ukulele)
  const instrument = () => prefs.inst || (C.getInstrument() === 'ukulele' ? 'ukulele' : 'guitar');

  // ---------------------------------------------------------------------------
  // The picture: arrows over the count, like a strumming lesson
  // ---------------------------------------------------------------------------
  /**
   * opt: { letters, sel, now, ink, soft, hl, hlNow, hits }  (hits: clickable steps, for the editor)
   * Returns { svg, width, height }.
   */
  function picture(p, opt = {}) {
    const ink = opt.ink || '#1d1d1b', soft = opt.soft || '#8a8a85', red = '#c0392b';
    const n = p.cells.length;
    // (the same size and weight as the arrows in Practice ▸ Strumming)
    const stepW = p.sub === 4 ? 22 : p.sub === 3 ? 25 : 28;
    const left = 38, barGap = 12, perBar = p.beats * p.sub;
    const xOf = (i) => left + i * stepW + Math.floor(i / perBar) * barGap + stepW / 2;
    const width = Math.ceil(xOf(n - 1) + stepW / 2 + 10);
    const yAcc = 13, yTop = 20, yBot = 48, yLet = 64, yCount = opt.letters ? 82 : 66;
    const height = yCount + 12;
    const o = [];
    const num = (x, y, t, size, weight, fill) => o.push(`<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(t)}</text>`);
    // the time signature, stacked
    const [top, bottom] = timeName(p.beats).split('/');
    num(17, 33, top, 17, 800, ink);
    num(17, 51, bottom, 17, 800, ink);
    // bar lines
    for (let b = 1; b < p.bars; b++) { const x = xOf(b * perBar) - stepW / 2 - barGap / 2; o.push(`<line x1="${x}" y1="${yTop - 4}" x2="${x}" y2="${yCount + 4}" stroke="${soft}" stroke-width="1.2"/>`); }
    const labels = countLabels(p);
    for (let i = 0; i < n; i++) {
      const x = xOf(i), v = p.cells[i];
      if (opt.hl && (i === opt.sel || i === opt.now)) {
        o.push(`<rect x="${x - stepW / 2 + 2}" y="4" width="${stepW - 4}" height="${height - 8}" rx="7" fill="${i === opt.now ? opt.hlNow || 'rgba(34,163,82,.18)' : opt.hl}"/>`);
      }
      if (v && p.acc[i]) num(x, yAcc + 3, '>', 13, 800, red);
      if (v === 'D' || v === 'U') {
        const down = v === 'D';
        const y1 = down ? yTop : yBot, y2 = down ? yBot : yTop, dir = down ? 1 : -1;
        o.push(`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
        o.push(`<path d="M${x - 5} ${y2 - dir * 6}L${x} ${y2}L${x + 5} ${y2 - dir * 6}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);
      } else if (v === 'X') {
        const c = (yTop + yBot) / 2, r = 6;
        o.push(`<path d="M${x - r} ${c - r}L${x + r} ${c + r}M${x + r} ${c - r}L${x - r} ${c + r}" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
      } else if (opt.hits) {
        o.push(`<circle cx="${x}" cy="${(yTop + yBot) / 2}" r="2.2" fill="${soft}" opacity=".55"/>`);   // (a rest, while editing)
      }
      if (opt.letters && v) num(x, yLet, v, 11, 700, v === 'X' ? soft : ink);
      const beat = !/^[e&a]$/.test(labels[i]);
      num(x, yCount, labels[i], beat ? 12.5 : 11, beat ? 700 : 500, beat ? ink : soft);
      if (opt.hits) o.push(`<rect class="sr-hit" data-i="${i}" x="${x - stepW / 2}" y="0" width="${stepW}" height="${height}" fill="transparent"/>`);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${o.join('')}</svg>`;
    return { svg, width, height };
  }
  /** The picture as a PNG for the notes. */
  function png(p) {
    const { svg, width, height } = drawAs(p, { letters: prefs.letters, chord: chordName || keyChord() });
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const k = 2, cv = document.createElement('canvas');
        cv.width = width * k; cv.height = height * k;
        const g = cv.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        g.scale(k, k); g.drawImage(img, 0, 0, width, height);
        resolve({ src: cv.toDataURL('image/png'), width });
      };
      img.onerror = () => reject(new Error('the picture could not be drawn'));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });
  }

  // ---------------------------------------------------------------------------
  // Other views of the same pattern: music score (rhythm slashes) and tab
  // ---------------------------------------------------------------------------
  const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  function layout(p, stepW) {
    const left = 50, barGap = 14, perBar = p.beats * p.sub, n = p.cells.length;
    const xOf = (i) => left + i * stepW + Math.floor(i / perBar) * barGap + stepW / 2;
    const barX = (b) => xOf(b * perBar) - stepW / 2 - barGap / 2;
    return { n, perBar, xOf, barX, width: Math.ceil(xOf(n - 1) + stepW / 2 + 14) };
  }
  function marks(o, p, opt, L, stepW, height) {
    for (let i = 0; i < L.n; i++) {
      const x = L.xOf(i);
      if (opt.hl && (i === opt.sel || i === opt.now)) o.unshift(`<rect x="${x - stepW / 2 + 2}" y="3" width="${stepW - 4}" height="${height - 6}" rx="7" fill="${i === opt.now ? opt.hlNow || 'rgba(34,163,82,.18)' : opt.hl}"/>`);
      if (opt.hits) o.push(`<rect class="sr-hit" data-i="${i}" x="${x - stepW / 2}" y="0" width="${stepW}" height="${height}" fill="transparent"/>`);
    }
  }
  // How long one step is: 0 quarter, 1 eighth, 2 sixteenth
  const flagsOf = (p) => (isEighths(p.beats) ? (p.sub === 1 ? 1 : 2) : (p.sub === 1 ? 0 : p.sub === 2 ? 1 : 2));
  function scorePicture(p, opt = {}) {
    const ink = opt.ink || '#1d1d1b', soft = opt.soft || '#8a8a85', red = '#c0392b';
    const stepW = p.sub === 4 ? 24 : p.sub === 3 ? 27 : 30;
    const L = layout(p, stepW);
    const mid = 58, gap = 8, top = mid - 2 * gap, bot = mid + 2 * gap, stemTop = 26;
    const height = 104, o = [];
    const txt = (x, y, t, size, weight, fill) => o.push(`<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" stroke="none">${esc(t)}</text>`);
    for (let k = -2; k <= 2; k++) o.push(`<line x1="8" y1="${mid + k * gap}" x2="${L.width - 6}" y2="${mid + k * gap}" stroke="${soft}" stroke-width="1"/>`);
    const [tt, tb] = timeName(p.beats).split('/');
    txt(28, mid - 1, tt, 19, 800, ink); txt(28, mid + 15, tb, 19, 800, ink);
    for (let b = 1; b <= p.bars; b++) { const x = b === p.bars ? L.width - 6 : L.barX(b); o.push(`<line x1="${x}" y1="${top}" x2="${x}" y2="${bot}" stroke="${ink}" stroke-width="${b === p.bars ? 2.4 : 1.3}"/>`); }
    const fl = flagsOf(p);
    const group = isEighths(p.beats) ? 3 * p.sub : p.sub;      // beamed together: one beat (a dotted quarter in 6/8)
    const sx = (i) => L.xOf(i) + 5;                            // the stem, right of the head
    for (let i = 0; i < L.n; i++) {
      const x = L.xOf(i), v = p.cells[i];
      if (!v) {
        // rests
        if (fl === 0) o.push(`<path d="M${x - 2} ${mid - 12}l5 6-5 5 5 6c-4-1-7 1-3 5" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`);
        else {
          for (let f = 0; f < fl; f++) { const y = mid - 6 + f * 7; o.push(`<circle cx="${x - 3}" cy="${y}" r="2.4" fill="${ink}"/><path d="M${x - 3} ${y + 1.5}Q${x + 1} ${y + 2} ${x + 4} ${y - 3}" fill="none" stroke="${ink}" stroke-width="1.6"/>`); }
          o.push(`<line x1="${x + 4}" y1="${mid - 9}" x2="${x - 2 - fl}" y2="${mid + 10 + (fl - 1) * 6}" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
        }
        if (opt.hits) o.push(`<circle cx="${x}" cy="${mid + 30}" r="1.8" fill="${soft}" opacity=".5"/>`);
        continue;
      }
      // the head: a slash for a strum, an x for a mute
      if (v === 'X') o.push(`<path d="M${x - 5} ${mid - 5}L${x + 5} ${mid + 5}M${x + 5} ${mid - 5}L${x - 5} ${mid + 5}" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`);
      else o.push(`<path d="M${x - 7} ${mid + 4}L${x + 1} ${mid - 6}L${x + 7} ${mid - 6}L${x - 1} ${mid + 4}z" fill="${ink}"/>`);
      o.push(`<line x1="${sx(i)}" y1="${mid - 4}" x2="${sx(i)}" y2="${stemTop}" stroke="${ink}" stroke-width="1.5"/>`);
      // down-stroke ⊓ and up-stroke V above
      if (v === 'D') o.push(`<path d="M${x - 5} 18V9H${x + 5}V18" fill="none" stroke="${ink}" stroke-width="2.2"/>`);
      else if (v === 'U') o.push(`<path d="M${x - 5} 8L${x} 19L${x + 5} 8" fill="none" stroke="${ink}" stroke-width="2"/>`);
      if (p.acc[i]) txt(x, bot + 20, '>', 16, 800, red);
    }
    // beams within a beat, else flags
    if (fl) {
      for (let g = 0; g < L.n; g += group) {
        let run = [];
        const flush = () => {
          if (run.length === 1) {
            const i = run[0];
            for (let f = 0; f < fl; f++) o.push(`<path d="M${sx(i)} ${stemTop + f * 6}q8 6 5 16" fill="none" stroke="${ink}" stroke-width="2"/>`);
          } else if (run.length > 1) {
            const a = sx(run[0]), b = sx(run[run.length - 1]);
            for (let f = 0; f < fl; f++) o.push(`<rect x="${a - 0.75}" y="${stemTop + f * 6}" width="${b - a + 1.5}" height="3.6" fill="${ink}"/>`);
          }
          run = [];
        };
        for (let i = g; i < Math.min(L.n, g + group); i++) { if (p.cells[i]) run.push(i); else flush(); }
        flush();
      }
    }
    marks(o, p, opt, L, stepW, height);
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.width} ${height}" width="${L.width}" height="${height}">${o.join('')}</svg>`, width: L.width, height };
  }
  function tabPicture(p, opt = {}) {
    const ink = opt.ink || '#1d1d1b', soft = opt.soft || '#8a8a85', red = '#c0392b';
    const stepW = p.sub === 4 ? 24 : p.sub === 3 ? 27 : 30;
    const L = layout(p, stepW);
    const tuning = C.getTuning();
    const names = C.stringNames(tuning).slice().reverse();         // thinnest on top
    const chord = opt.chord || keyChord();
    const vs = C.voicings(chord) || [];
    const v0 = vs[Math.max(0, C.defaultIdx(chord))] || vs[0];
    const frets = v0 ? v0.frets.slice().reverse() : names.map(() => -1);
    const y0 = 34, sp = 13, height = y0 + (names.length - 1) * sp + 16, o = [];
    const txt = (x, y, t, size, weight, fill, anchor = 'middle') => o.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${anchor === 'middle' ? 'ui-monospace, Menlo, Consolas, monospace' : FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" stroke="none">${esc(t)}</text>`);
    names.forEach((nm, k) => { const y = y0 + k * sp; o.push(`<line x1="34" y1="${y}" x2="${L.width - 6}" y2="${y}" stroke="${soft}" stroke-width="1"/>`); txt(20, y + 4, nm, 11, 700, soft); });
    txt(8, 14, chord, 12, 800, ink, 'start');
    const yA = y0, yB = y0 + (names.length - 1) * sp;
    o.push(`<line x1="34" y1="${yA}" x2="34" y2="${yB}" stroke="${ink}" stroke-width="1.5"/>`);
    for (let b = 1; b <= p.bars; b++) { const x = b === p.bars ? L.width - 6 : L.barX(b); o.push(`<line x1="${x}" y1="${yA}" x2="${x}" y2="${yB}" stroke="${ink}" stroke-width="${b === p.bars ? 2.2 : 1.3}"/>`); }
    for (let i = 0; i < L.n; i++) {
      const x = L.xOf(i), v = p.cells[i];
      if (!v) continue;
      if (v === 'D' || v === 'U') {
        const d = v === 'D';
        o.push(`<path d="M${x} ${d ? 10 : 22}V${d ? 20 : 12}M${x - 4} ${d ? 16 : 16}L${x} ${d ? 22 : 9}L${x + 4} 16" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      if (p.acc[i]) txt(x + 10, 18, '>', 12, 800, red, 'start');
      names.forEach((_, k) => {
        const f = v === 'X' ? 'x' : frets[k] >= 0 ? String(frets[k]) : '';
        if (!f) return;
        const y = y0 + k * sp;
        o.push(`<rect x="${x - 7}" y="${y - 6}" width="14" height="12" fill="${opt.bg || '#fff'}"/>`);
        txt(x, y + 4, f, 12, 700, v === 'X' ? soft : ink);
      });
    }
    marks(o, p, opt, L, stepW, height);
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.width} ${height}" width="${L.width}" height="${height}">${o.join('')}</svg>`, width: L.width, height };
  }
  // the view you picked: Arrows · Score · Tab
  function drawAs(p, opt) { return prefs.view === 'score' ? scorePicture(p, opt) : prefs.view === 'tab' ? tabPicture(p, opt) : picture(p, opt); }

  // ---------------------------------------------------------------------------
  // Saved patterns (this song's)
  // ---------------------------------------------------------------------------
  let strums = [];
  const key = () => `strums:${E.getVideo() || '_general'}`;
  async function load() {
    const k = key();
    try { const r = await E.store.get(k); strums = (Array.isArray(r && r[k]) ? r[k] : []).map(cleanStrum).filter(Boolean); } catch (_) { strums = []; }
    window.dispatchEvent(new Event('mygc:lists-changed'));
  }
  const persist = () => { window.dispatchEvent(new Event('mygc:lists-changed')); return E.store.set({ [key()]: strums }).then(() => window.dispatchEvent(new Event('mygc:item-saved'))).catch(() => {}); };
  function nextName() {
    let n = 1;
    while (strums.some((s) => new RegExp(`^Strum[ -]${n}$`, 'i').test(s.name))) n++;
    return `Strum ${n}`;
  }
  function blank() {
    const beats = TIMES.some(([b]) => b === C.getTimeSig()) ? C.getTimeSig() : 4;   // the song's time
    const sub = isEighths(beats) ? 1 : 2;
    const p = { id: newId(), name: nextName(), beats, sub, bars: 1, cells: [], acc: [], bpm: null, updated: Date.now() };
    const base = PRESETS.find((x) => x.beats === beats && x.sub === sub) || PRESETS[0];
    p.cells = base.cells.slice(); p.acc = base.acc.slice();
    if (base.beats !== beats || base.sub !== sub) reshape(p, beats, sub, 1);
    return p;
  }

  // ---------------------------------------------------------------------------
  // The window (like the Tabs Editor)
  // ---------------------------------------------------------------------------
  const ICON = {
    title: '<svg viewBox="0 0 24 24" class="edicon"><path d="M5 3v11M2.5 11.5L5 14l2.5-2.5" class="ln"/><path d="M12 14V3M9.5 5.5L12 3l2.5 2.5" class="ln"/><path d="M17 4l4 4M21 4l-4 4" class="ln"/><path d="M12.6 21.4l.7-3.4 6.4-6.4 2.7 2.7-6.4 6.4z" class="pen"/></svg>',
    insert: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/></svg>',
    newOne: '<svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M18.5 2.5v4h-4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 4v15M6.5 13.5L12 19l5.5-5.5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 20V5M6.5 10.5L12 5l5.5 5.5"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    rest: '<svg viewBox="0 0 24 24"><path d="M7 12h10" opacity=".7"/></svg>',
    accent: '<svg viewBox="0 0 24 24"><path d="M6 7l12 5-12 5"/></svg>',
    insed: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/></svg>',
  };
  const overlay = h('div', 'cl-overlay sr-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Strums">
      <div class="cl-head">
        <span class="cl-title">${ICON.title}Strums</span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-headctl"></div>
      <div class="cl-body">
        <div class="cl-left">
          <input class="cl-search" type="search" placeholder="Find A Strum" aria-label="Find A Strum" maxlength="40" spellcheck="false">
          <div class="cl-seg sr-seg2" role="tablist"><button type="button" data-v="all" class="on">All</button><button type="button" data-v="lib">Library</button><button type="button" data-v="mine">Mine</button></div>
          <div class="cl-results sr-list"></div>
        </div>
        <div class="cl-right sr-right"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  const list = $o('.sr-list'), right = $o('.sr-right'), search = $o('.cl-search');
  let cur = null, dirty = false, caret = null, sel = 0;
  let chordName = '';                  // the chord you hear (the song's key chord to start)
  const isSaved = (p) => !!p && strums.some((s) => s.id === p.id);

  function keyChord() {
    let g = null;
    try { g = C.guessKey ? C.guessKey() : null; } catch (_) {}
    if (g && g.key) {
      const names = C.SHARP_NAMES || ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const flats = C.FLAT_NAMES || names;
      const nm = (g.key.mode === 'major' ? flats : names)[g.key.tonic];
      return g.key.mode === 'minor' ? `${nm}m` : nm;
    }
    const songs = C.songChords ? C.songChords() : [];
    return (songs[0] && (songs[0].name || songs[0])) || 'G';
  }
  function chordChoices() {
    const k = keyChord();
    const songs = (C.songChords ? C.songChords() : []).map((x) => (typeof x === 'string' ? x : x.name)).filter(Boolean);
    const common = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F'];
    return [...new Set([k, ...songs, ...common])];
  }

  // ----- List: yours (Mine), then the library of common strums by style (like the Chords) -----
  let listSeg = 'all';
  overlay.querySelectorAll('.sr-seg2 button').forEach((b) => b.addEventListener('click', () => { listSeg = b.dataset.v; overlay.querySelectorAll('.sr-seg2 button').forEach((x) => x.classList.toggle('on', x === b)); renderList(); }));
  const library = () => (window.FretStrumPractice && window.FretStrumPractice.STRUMS) || [];
  function renderList() {
    list.textContent = '';
    const q = search.value.trim().toLowerCase();
    const shown = listSeg === 'lib' ? [] : strums.filter((t) => !q || t.name.toLowerCase().includes(q)).sort((a, b) => b.updated - a.updated);
    if (listSeg === 'all' && shown.length) list.appendChild(h('div', 'cl-group', 'Mine'));
    for (const t of shown) {
      const row = h('div', 'tb-item' + (cur && cur.id === t.id ? ' on' : ''));
      const nm = h('button', 'tb-item-name', t.name);
      nm.title = 'Edit (Double-Click To Rename)';
      const side = h('span', 'tb-item-acts');
      const act = (cls, title, icon, fn) => { const b = h('button', `tb-mini ${cls}`); b.title = title; b.setAttribute('aria-label', `${title}: ${t.name}`); b.innerHTML = icon; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); side.appendChild(b); };
      const pick = async () => { if (cur && cur.id === t.id) return; await keepChanges(); edit(strums.find((x) => x.id === t.id) || t); renderList(); renderEditor(); };
      nm.addEventListener('click', pick);
      nm.addEventListener('dblclick', (e) => { e.preventDefault(); rename(row, nm, t.id); });
      act('ins', 'Insert Into Editor', ICON.insert, async () => { await pick(); insertIntoNotes(); });
      act('edit', 'Edit', ICON.edit, pick);
      act('del', 'Delete', ICON.del, () => removeStrum(t.id));
      row.append(nm, side);
      list.appendChild(row);
    }
    if (listSeg !== 'mine') {
      let g = null;
      library().filter((p) => !q || `${p.name} ${p.genre} ${p.time}`.toLowerCase().includes(q)).forEach((p) => {
        if (p.genre !== g) { g = p.genre; list.appendChild(h('div', 'cl-group', g)); }
        const row = h('div', 'tb-item sr-libitem' + (cur && !isSaved(cur) && cur.fromLib === `${p.genre}|${p.name}` ? ' on' : ''));
        const nm = h('button', 'tb-item-name');
        nm.append(h('span', null, p.name), h('span', 'sr-libmeta', `${p.time} · ${p.cells.map((c) => c || '·').join('')}`));
        nm.title = 'Start a new strum from this one (save it to keep it in Mine)';
        nm.addEventListener('click', async () => {
          await keepChanges();
          edit({ ...blank(), name: p.name, beats: p.beats, sub: p.sub, bars: 1, cells: p.cells.slice(), acc: p.acc.slice() });
          cur.fromLib = `${p.genre}|${p.name}`;
          renderList(); renderEditor();
        });
        row.appendChild(nm);
        list.appendChild(row);
      });
    }
    if (!list.childNodes.length) list.appendChild(h('p', 'cl-none', q ? 'No strums found.' : listSeg === 'mine' ? 'No strums yet.' : 'None.'));
  }
  search.addEventListener('input', renderList);
  function rename(row, nm, id) {
    const t = strums.find((x) => x.id === id);
    if (!t) return;
    const input = h('input', 'cl-name tb-rename');
    input.value = t.name; input.maxLength = 40; input.spellcheck = false;
    nm.replaceWith(input); input.focus(); input.select();
    let done = false;
    const finish = async (keep) => {
      if (done) return; done = true;
      const v = input.value.trim().slice(0, 40);
      if (keep && v && v !== t.name) { t.name = v; t.updated = Date.now(); if (cur && cur.id === id) cur.name = v; await persist(); }
      renderList(); renderEditor();
    };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    input.addEventListener('blur', () => finish(true));
  }

  // ----- Editing -----
  function edit(p) { stop(); cur = p ? copy(p) : blank(); dirty = false; sel = 0; if (cur.bpm) prefs.bpm = cur.bpm; }
  function changed() { dirty = true; renderEditor(); renderList(); }
  async function keepChanges() { if (cur && dirty && cur.cells.some((v) => v)) await saveStrum(true); }
  async function saveStrum(quiet) {
    if (!cur) return;
    cur.name = (cur.name || '').trim().slice(0, 40) || nextName();
    cur.updated = Date.now();
    cur.bpm = prefs.bpm;
    const clean = cleanStrum(cur);
    const i = strums.findIndex((t) => t.id === clean.id);
    if (i >= 0) strums[i] = clean; else strums.push(clean);
    await persist();
    window.dispatchEvent(new Event('mygc:song-saved'));
    dirty = false;
    if (quiet === true) return;
    renderList(); renderEditor();
    E.toast(`Saved ${clean.name}`);
  }
  async function removeStrum(id) {
    const gone = strums.find((t) => t.id === id);
    strums = strums.filter((t) => t.id !== id);
    await persist();
    if (gone) E.toast(`Deleted ${gone.name}`);
    if (cur && cur.id === id) { stop(); cur = blank(); dirty = false; sel = 0; }
    renderList(); renderEditor();
  }
  function setCell(i, v) {
    if (!cur || i < 0 || i >= cur.cells.length) return;
    cur.cells[i] = v;
    if (!v) cur.acc[i] = false;
    changed();
  }
  function toggleAccent(i) {
    if (!cur || !cur.cells[i]) { E.toast('Put a strum there first, then accent it.'); return; }
    cur.acc[i] = !cur.acc[i];
    changed();
  }
  function moveSel(d) { if (!cur) return; sel = (sel + d + cur.cells.length) % cur.cells.length; renderEditor(); }

  let viewEl = null, playBtn = null, catArm = null, pawAt = '';
  // the cat with a guitar: the strumming paw sweeps over the strings (mirrored for left-handed)
  const STRUM_CAT = `<svg viewBox="0 0 36 32" class="neko strumcat" aria-hidden="true">
    <path class="nk-fur" d="M9.6 15.2C8.2 21 8.4 26.6 10.6 29h10.8c2.2-2.4 2.4-8 1-13.8z"/>
    <g class="nk-ears"><path class="nk-fur" d="M9.3 9.2 9.9 2.8l4.3 3.9z"/><path class="nk-fur" d="M22.7 9.2 22.1 2.8l-4.3 3.9z"/><path class="nk-inner" d="M10.4 7.4l.3-2.7 1.9 1.7z M21.6 7.4l-.3-2.7-1.9 1.7z"/></g>
    <ellipse class="nk-fur" cx="16" cy="11.2" rx="8.2" ry="6.4"/>
    <path class="nk-line" d="M11.9 10.6q1.2-1.3 2.4 0M17.7 10.6q1.2-1.3 2.4 0M15.3 12.6h1.4l-.7.7zM14.8 14q1.2.9 2.4 0"/>
    <path class="nk-whisk" d="M7.3 12.2l3 .5M7.5 14.2l2.9-.3M24.7 12.2l-3 .5M24.5 14.2l-2.9-.3"/>
    <path class="nk-collar" d="M10.2 16.9q5.8 2.7 11.6 0"/>
    <path class="nk-neck" d="M15.5 22.6 31.2 14.6"/>
    <path class="nk-hstock" d="M30.4 13.4l3.3-1.7 1.1 2.1-3.3 1.7z"/>
    <path class="nk-gbody" d="M6.4 22.6c-.8 2.9 1.2 5.9 4.4 6.3 2.4.3 3.6-.9 5-1.5 1.5-.6 3.4-.3 4.3-2.1.9-1.9-.4-3.8-2.3-4.3-1.6-.4-2.4-1.6-4.3-2.2-3-.9-6.3.9-7.1 3.8z"/>
    <circle class="nk-hole" cx="13.4" cy="24.3" r="1.6"/>
    <path class="nk-str" d="M8.6 26.2 32.4 14.1M8.9 26.9 32.7 14.8"/>
    <path class="nk-fur" d="M21.2 18.2c1.7.3 3.2.1 4.6-.7l.7 1.5c-1.5.9-3.2 1.1-5.1.8z"/>
    <ellipse class="nk-fur" cx="26.9" cy="17.3" rx="2" ry="1.7"/>
    <g class="nk-strum">
      <path class="nk-fur" d="M10.9 16.9c-1.5 1.4-2 3.3-1.4 5.2l2.4-.4c-.4-1.3-.1-2.6.9-3.6z"/>
      <ellipse class="nk-fur" cx="10.9" cy="23" rx="2.2" ry="1.9"/>
      <path class="nk-line" d="M10 22v.9M10.9 21.8v.9M11.8 22v.9"/>
    </g>
  </svg>`;
  function renderEditor(focusName) {
    right.textContent = '';
    if (!cur) cur = blank();
    sel = Math.min(sel, cur.cells.length - 1);

    // name · Unsaved · Save / Delete / New · + New Strum / Insert Into Editor
    const top = h('div', 'tb-top');
    const nameWrap = h('div', 'sr-namewrap');
    const name = h('input', 'cl-name tb-name');
    name.value = cur.name; name.maxLength = 40; name.title = 'Strum Name'; name.setAttribute('aria-label', 'Strum Name'); name.spellcheck = false;
    name.addEventListener('input', () => { cur.name = name.value; dirty = true; unsaved.hidden = false; renderList(); });
    const unsaved = h('span', 'sr-unsaved', 'Unsaved');
    unsaved.hidden = isSaved(cur) && !dirty;
    unsaved.title = 'Not saved yet: Save keeps it with this song';
    nameWrap.append(name, unsaved);
    const fresh = async () => { await keepChanges(); stop(); cur = blank(); dirty = false; sel = 0; renderList(); renderEditor(true); };
    const empty = !cur.cells.some((v) => v);
    const bar = window.FretLibBar({
      noun: 'Strum',
      newTitle: 'Start a new strum pattern (this one keeps its changes)',
      onNew: fresh,
      insert: { disabled: empty, title: empty ? 'Put some strums in first' : 'Put this strum pattern in your notes, where your cursor was', onClick: insertIntoNotes },
      save: { title: 'Save (Ctrl+S)', fn: () => saveStrum() },
      del: { title: isSaved(cur) ? 'Delete This Strum' : 'Delete: only your saved strums', disabled: !isSaved(cur), fn: () => removeStrum(cur.id) },
      copy: { title: 'Make A Copy Of This Strum', fn: async () => {
        await keepChanges(); stop();
        const c = JSON.parse(JSON.stringify(cur));
        c.id = newId(); c.name = nextName(); c.updated = Date.now();
        cur = c; dirty = true; sel = 0;
        renderList(); renderEditor(true);
        E.toast(`Copied as ${c.name} (not saved yet)`);
      } },
    });
    top.append(bar, nameWrap);
    right.appendChild(top);

    // the strokes: Down · Up · Mute · Rest · Accent, and how it's counted
    const tools = h('div', 'sr-tools');
    const tool = (cls, label, title, icon, fn, on) => {
      const b = h('button', `sr-tool ${cls}${on ? ' on' : ''}`);
      b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
      b.innerHTML = `${icon}<span>${label}</span>`;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { fn(); focusView(); });
      tools.appendChild(b);
      return b;
    };
    const v = cur.cells[sel];
    tool('d', 'Down', 'Down strum (D)', ICON.down, () => setCell(sel, 'D'), v === 'D');
    tool('u', 'Up', 'Up strum (U)', ICON.up, () => setCell(sel, 'U'), v === 'U');
    tool('x', 'Mute', 'Muted strum, a chuck (X)', ICON.mute, () => setCell(sel, 'X'), v === 'X');
    tool('r', 'Rest', 'Rest: no strum (- or Delete)', ICON.rest, () => setCell(sel, ''), !v);
    tool('a', 'Accent', 'Accent: play it harder (>)', ICON.accent, () => toggleAccent(sel), !!(v && cur.acc[sel]));
    tools.appendChild(h('span', 'sr-sep'));
    // the time (2/4, 3/4, 4/4, 6/8, 12/8) and how short the steps are
    const timeSel = h('select', 'cl-select sr-sel');
    timeSel.title = 'Time'; timeSel.setAttribute('aria-label', 'Time');
    TIMES.forEach(([b, label]) => { const o = h('option', null, label + (b === C.getTimeSig() ? ' (song)' : '')); o.value = String(b); o.selected = b === cur.beats; timeSel.appendChild(o); });
    timeSel.addEventListener('change', () => {
      const b = +timeSel.value;
      const sub = subsFor(b).some(([v]) => v === cur.sub) ? cur.sub : isEighths(b) ? 1 : 2;
      reshape(cur, b, sub, cur.bars); sel = 0; changed();
    });
    const NOTE = { 1: isEighths(cur.beats) ? 'Eighth Notes' : 'Quarter Notes', 2: isEighths(cur.beats) ? 'Sixteenth Notes' : 'Eighth Notes', 4: 'Sixteenth Notes' };
    const subSel = h('select', 'cl-select sr-sel');
    subSel.title = 'How short each step is'; subSel.setAttribute('aria-label', 'Steps');
    subsFor(cur.beats).forEach(([v]) => { const o = h('option', null, NOTE[v]); o.value = String(v); o.selected = v === cur.sub; subSel.appendChild(o); });
    subSel.addEventListener('change', () => { reshape(cur, cur.beats, +subSel.value, cur.bars); sel = 0; changed(); });
    const barsSel = h('select', 'cl-select sr-sel');
    barsSel.title = 'Bars';
    for (let b = 1; b <= MAX_BARS; b++) { const o = h('option', null, `${b} bar${b > 1 ? 's' : ''}`); o.value = String(b); o.selected = b === cur.bars; barsSel.appendChild(o); }
    barsSel.addEventListener('change', () => {
      const old = cur.cells.slice(), oldAcc = cur.acc.slice(), per = cur.beats * cur.sub, b = +barsSel.value;
      cur.bars = b;
      cur.cells = Array.from({ length: per * b }, (_, i) => old[i] ?? old[i % per] ?? '');
      cur.acc = cur.cells.map((x, i) => !!(x && (oldAcc[i] ?? oldAcc[i % per])));
      changed();
    });
    // start from a common pattern (in this time)
    const pre = h('select', 'cl-select sr-sel');
    pre.title = 'Start from a common pattern';
    const o0 = h('option', null, 'Common patterns…'); o0.value = ''; pre.appendChild(o0);
    PRESETS.forEach((p, i) => { if (p.beats !== cur.beats) return; const o = h('option', null, p.name); o.value = String(i); pre.appendChild(o); });
    pre.addEventListener('change', () => {
      const p = PRESETS[+pre.value];
      if (!p) return;
      Object.assign(cur, { beats: p.beats, sub: p.sub, bars: 1, cells: p.cells.slice(), acc: p.acc.slice() });
      if (!/^Strum \d+$/.test(cur.name) || !isSaved(cur)) { /* keep the name you gave it */ }
      sel = 0; changed();
    });
    const letters = h('label', 'tb-switch');
    const lcb = h('input'); lcb.type = 'checkbox'; lcb.checked = prefs.letters;
    lcb.addEventListener('change', () => { prefs.letters = lcb.checked; savePrefs(); renderEditor(); });
    letters.append(lcb, h('span', null, 'D/U Letters'));
    letters.title = 'Show D, U and X under the arrows (in your notes too)';
    // View: Arrows · Score · Tab (the same pattern, drawn another way)
    const viewSeg = h('div', 'sr-seg sr-viewseg');
    [['arrows', 'Arrows', 'Arrows over the count'], ['score', 'Score', 'Music score: slashes, ⊓ for down and V for up'], ['tab', 'Tab', 'Tab: the chord on the strings at each strum']].forEach(([id, label, title]) => {
      const b = h('button', `sr-segbtn${prefs.view === id ? ' on' : ''}`, label);
      b.type = 'button'; b.title = title;
      b.addEventListener('click', () => { prefs.view = id; savePrefs(); renderEditor(); });
      viewSeg.appendChild(b);
    });
    letters.hidden = prefs.view !== 'arrows';
    tools.append(timeSel, subSel, barsSel, pre, h('span', 'sr-sep'), viewSeg, letters);
    right.appendChild(tools);

    // the pattern itself
    viewEl = h('div', 'sr-view');
    viewEl.tabIndex = 0;
    viewEl.setAttribute('role', 'application');
    viewEl.setAttribute('aria-label', 'Strum pattern: arrows pick a step; D, U, X, - and > set it; Space plays');
    drawView();
    viewEl.addEventListener('mousedown', (e) => {
      const hit = e.target.closest('.sr-hit');
      if (!hit) return;
      e.preventDefault();
      const i = +hit.dataset.i;
      if (e.shiftKey) { sel = i; toggleAccent(i); return; }
      if (i === sel) { const k = VALUES.indexOf(cur.cells[i]); setCell(i, VALUES[(k + 1) % VALUES.length]); }   // Down → Up → Mute → Rest
      else { sel = i; renderEditor(); }
      focusView();
    });
    viewEl.addEventListener('keydown', onKey);
    const meta = h('div', 'sr-meta', `${timeName(cur.beats)}${cur.beats === C.getTimeSig() ? ' (the song’s time)' : ''} · click a step to pick it, click it again for Down → Up → Mute → Rest · Shift+click: accent`);
    right.append(viewEl, meta);

    // hear it: ▶ · the cat · chord · BPM · Guitar / Ukulele
    const play = h('div', 'sr-play');
    playBtn = h('button', `cl-btn small sr-playbtn${playing ? ' on' : ''}`);
    playBtn.type = 'button';
    playBtn.innerHTML = `${playing ? ICON.stop : ICON.play}<span>${playing ? 'Stop' : 'Play'}</span>`;
    playBtn.title = playing ? 'Stop (Space)' : 'Hear it (Space)';
    playBtn.addEventListener('click', () => { if (playing) stop(); else start(); focusView(); });
    const cat = h('span', 'sr-cat');
    cat.innerHTML = STRUM_CAT;
    cat.classList.toggle('lefty', prefs.hand === 'left');
    catArm = cat.querySelector('.nk-strum');
    pawAt = '';
    cat.title = 'The cat strums along: down strums sweep down over the strings, up strums back up';
    const handSel = h('select', 'cl-select sr-sel sr-hand');
    handSel.title = 'Which hand the cat strums with';
    [['right', 'Right-Handed'], ['left', 'Left-Handed']].forEach(([v, t]) => { const o = h('option', null, t); o.value = v; o.selected = (prefs.hand || 'right') === v; handSel.appendChild(o); });
    handSel.addEventListener('change', () => { prefs.hand = handSel.value; savePrefs(); cat.classList.toggle('lefty', prefs.hand === 'left'); });
    const chSel = h('select', 'cl-select sr-sel');
    chSel.title = 'The chord you hear (the song’s key chord to start)';
    if (!chordName) chordName = keyChord();
    chordChoices().concat(chordChoices().includes(chordName) ? [] : [chordName]).forEach((c, k) => { const o = h('option', null, k === 0 ? `${c} (the key)` : c); o.value = c; o.selected = c === chordName; chSel.appendChild(o); });
    chSel.addEventListener('change', () => { chordName = chSel.value; if (prefs.view === 'tab') drawView(); });
    const bpmBox = h('label', 'sr-bpm');
    const bpm = h('input', 'cl-name sr-bpmin'); bpm.type = 'number'; bpm.min = '40'; bpm.max = '220'; bpm.value = String(prefs.bpm); bpm.title = 'Beats per minute';
    const rng = h('input', 'sr-range'); rng.type = 'range'; rng.min = '40'; rng.max = '220'; rng.value = String(prefs.bpm); rng.title = 'Beats per minute';
    const setBpm = (x) => { const n = Math.max(40, Math.min(220, Math.round(+x || 90))); prefs.bpm = n; bpm.value = String(n); rng.value = String(n); savePrefs(); if (cur && isSaved(cur)) dirty = true; };
    bpm.addEventListener('change', () => setBpm(bpm.value));
    bpm.addEventListener('keydown', (e) => e.stopPropagation());
    rng.addEventListener('input', () => setBpm(rng.value));
    bpmBox.append(bpm, h('span', null, 'BPM'), rng);
    const inst = h('div', 'sr-seg');
    [['guitar', 'Guitar'], ['ukulele', 'Ukulele']].forEach(([id, label]) => {
      const b = h('button', `sr-segbtn${instrument() === id ? ' on' : ''}`, label);
      b.type = 'button'; b.title = `Hear it on a ${label.toLowerCase()}`;
      b.addEventListener('click', () => { prefs.inst = id; savePrefs(); inst.querySelectorAll('.sr-segbtn').forEach((x) => x.classList.toggle('on', x === b)); if (playing) S().setInstrument(id); });
      inst.appendChild(b);
    });
    play.append(playBtn, cat, handSel, chSel, bpmBox, inst, window.FretStrums.volumeControl());
    right.appendChild(play);
    if (focusName) { name.focus(); name.select(); } else focusView();
  }
  function drawView(now = -1) {
    if (!viewEl || !cur) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const { svg, width, height } = drawAs(cur, {
      letters: prefs.letters, sel, now, hits: true, chord: chordName || keyChord(), bg: dark ? '#1f1f1e' : '#ffffff',
      ink: dark ? '#ecebe7' : '#1d1d1b', soft: dark ? '#8d8c87' : '#8a8a85',
      hl: dark ? 'rgba(77,154,255,.18)' : 'rgba(47,128,237,.12)', hlNow: 'rgba(34,163,82,.28)',
    });
    viewEl.innerHTML = svg;
    const el = viewEl.firstElementChild;
    if (el) el.setAttribute('style', `width:${width}px !important;height:${height}px !important;max-width:none;fill:initial;stroke:initial`);
  }
  const focusView = () => { if (viewEl) viewEl.focus({ preventScroll: true }); };
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight') { e.preventDefault(); moveSel(1); }
    else if (k === 'ArrowLeft') { e.preventDefault(); moveSel(-1); }
    else if (/^[dux]$/i.test(k)) { e.preventDefault(); setCell(sel, k.toUpperCase()); moveSel(1); }
    else if (k === '-' || k === 'Delete' || k === 'Backspace') { e.preventDefault(); setCell(sel, ''); if (k !== 'Backspace') moveSel(1); else moveSel(-1); }
    else if (k === '>') { e.preventDefault(); toggleAccent(sel); }
    else if (k === ' ') { e.preventDefault(); if (playing) stop(); else start(); }
  }

  // ----- Playing: round and round until Stop -----
  let playing = false, timer = 0, nextAt = 0, step = 0, visTimers = [];
  function start() {
    const snd = S();
    if (!cur || !snd) return;
    if (!cur.cells.some((v) => v)) { E.toast('Put some strums in first.'); return; }
    snd.setInstrument(instrument());
    nextAt = snd.start() + 0.08;
    step = 0;
    playing = true;
    timer = setInterval(tick, 25);
    tick();
    renderEditor();
  }
  function tick() {
    const snd = S();
    if (!playing || !snd || !cur) return;
    const n = cur.cells.length;
    const stepDur = 60 / prefs.bpm / (isEighths(cur.beats) ? cur.sub : cur.sub);
    while (nextAt < snd.now() + 0.12) {
      const i = step % n, v = cur.cells[i];
      if (v) snd.chord(chordName || keyChord(), nextAt, v, cur.acc[i] ? 1.45 : 1, stepDur);
      show(i, v, nextAt, stepDur);
      nextAt += stepDur;
      step++;
    }
  }
  function show(i, v, at, stepDur) {
    const snd = S();
    const delay = Math.max(0, (at - snd.now()) * 1000);
    visTimers.push(setTimeout(() => {
      if (!playing) return;
      drawView(i);
      if (catArm) {
        // like a real strumming hand: down to below the strings, up to above them; on a rest it keeps swinging, missing the strings
        const to = v === 'U' ? 'hi' : v ? 'lo' : (pawAt === 'lo' ? 'hi' : 'lo');
        catArm.style.setProperty('--sr-swing', `${Math.round(Math.max(60, Math.min(260, stepDur * 1000 * (v ? 0.55 : 0.85))))}ms`);
        catArm.classList.toggle('miss', !v);
        catArm.classList.remove('hi', 'lo');
        catArm.classList.add(to);
        pawAt = to;
      }
    }, delay));
    if (visTimers.length > 64) visTimers = visTimers.slice(-32);
  }
  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer); timer = 0;
    visTimers.forEach(clearTimeout); visTimers = [];
    const snd = S();
    if (snd) { snd.stop(); snd.setInstrument(null); }
    if (catArm) catArm.classList.remove('hi', 'lo', 'miss');
    pawAt = '';
    if (!overlay.hidden) renderEditor();
  }

  // ---------------------------------------------------------------------------
  // Into the notes: a bold [Strum 1 · 4/4] line, then the picture
  // ---------------------------------------------------------------------------
  const labelOf = (p) => `[${p.name} · ${timeName(p.beats)}]`;
  async function put(p, range, noLabel) {
    let pic;
    try { pic = await png(p); } catch (e) { E.toast(`Couldn't make the picture: ${e.message}`, true); return range; }
    let r = noLabel ? range : E.insertLines([labelOf(p)], range);
    r = E.insertImage(pic.src, `Strum pattern: ${p.name} (${timeName(p.beats)})`, pic.width, r) || r;
    if (C.classify) C.classify();
    E.toast('Strum pattern inserted');
    return r;
  }
  async function insertIntoNotes() {
    if (!cur || !cur.cells.some((v) => v)) return;
    stop();
    if (dirty || !isSaved(cur)) await saveStrum(true);
    overlay.hidden = true;
    caret = await put(cur, caret);
  }
  async function insertSaved(id, range) {
    await load();
    const p = strums.find((s) => s.id === id);
    if (p) await put(p, range);
  }

  // ---------------------------------------------------------------------------
  // Open / close
  // ---------------------------------------------------------------------------
  async function open(id) {
    E.closeMenus();
    caret = E.caretRange();
    await load();
    overlay.hidden = false;
    chordName = keyChord();
    const want = (id && strums.find((s) => s.id === id)) || (cur && strums.find((s) => s.id === cur.id));
    if (want) edit(want);
    else if (!cur || !dirty) edit(strums[0] || null);
    renderList(); renderEditor();
  }
  async function close() { stop(); overlay.hidden = true; await keepChanges(); }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); saveStrum(); }
    e.stopPropagation();
  });
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  E.onVideo(() => { stop(); cur = null; dirty = false; load().then(() => { if (!overlay.hidden) { edit(strums[0] || null); renderList(); renderEditor(); } }); });
  window.addEventListener('mygc:data-changed', () => load());
  load();
  // Tools ▸ Strums Editor (after the Tabs Editor)
  // ---------------------------------------------------------------------------
  // Jump between the editors: Chord · Scale · Tab · Strum, from each one's title bar
  // ---------------------------------------------------------------------------
  const EDITORS = [
    ['Chords', () => window.FretChordLib && window.FretChordLib.open()],
    ['Scales', () => window.FretScales && window.FretScales.open()],
    ['Tabs', () => window.FretTabs && window.FretTabs.open()],
    ['Strums', () => open()],
  ];
  const winOf = (label) => document.querySelector(`.cl-overlay > .cl-win[aria-label="${label}"]`);
  function addEditorNav() {
    EDITORS.forEach(([label]) => {
      const win = winOf(label);
      const head = win && win.querySelector(':scope > .cl-head');
      if (!head || head.querySelector('.ed-nav') || head.querySelector('.wn-nav')) return;   // (the menu bar is there instead)
      const nav = h('span', 'ed-nav');
      nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Other editors');
      EDITORS.forEach(([other, openIt]) => {
        const src = winOf(other);
        const icon = src && src.querySelector('.cl-title svg');
        const b = h('button', `icon-btn ed-nav-btn${other === label ? ' on' : ''}`);
        b.type = 'button';
        b.title = other === label ? `${other} (this one)` : `Go to ${other}`;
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

  // Tools: Looper, Metronome, Tuner ▸ (Mic Tuner, Pitch Pipe); then Note Finder, Circle of Fifths … and Key Guesser.
  // (Chords, Scales, Tabs and Strums are under Editors on the menu bar.)
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const all = [...menu.children].filter((x) => x.classList.contains('menu-item'));
    const find = (re) => all.find((x) => re.test(x.textContent.trim()));
    const looper = find(/^Looper$/), metro = find(/^Metronome$/), pipe = find(/^Tuner$/), mic = find(/^Mic Tuner$/);
    const gone = all.filter((x) => /^(Chords?|Scales?|Tabs?|Strums?)( Editor)?$/.test(x.textContent.trim()));
    const rest = all.filter((x) => ![looper, metro, pipe, mic].includes(x) && !gone.includes(x));
    menu.textContent = '';
    if (looper) menu.append(looper);
    if (metro) menu.append(metro);
    // Tuner ▸ Mic Tuner · Pitch Pipe
    const svgOf = (it) => { const s = it && it.querySelector('svg'); return s ? s.outerHTML : ''; };
    const pipeIcon = svgOf(pipe), micIcon = svgOf(mic);
    menu.append(E.item({
      html: `${pipeIcon}<span>Tuner</span>`,
      sub: (m) => {
        m.appendChild(E.item({ html: `${micIcon}<span>Mic Tuner</span>`, onPick: () => { E.closeMenus(); if (window.FretPanels) window.FretPanels.show('mictuner'); } }));
        m.appendChild(E.item({ html: `${pipeIcon}<span>Pitch Pipe</span>`, onPick: () => { E.closeMenus(); if (window.FretPanels) window.FretPanels.show('tuner'); } }));
      },
    }));
    if (rest.length) menu.append(E.sep(), ...rest);
    // Key Guesser: from the chords in your notes (greyed out until there are some), with the tools above
    const FC = window.FretChords;
    if (FC && FC.guessKey && E.showKey) {
      let none = true;
      try { none = !(FC.songChords && FC.songChords().length); } catch (_) {}
      menu.append(E.item({ html: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 4h3v3M14.5 9.5l2 2"/></svg><span>Key Guesser</span>', hint: none ? 'Needs chords' : '', disabled: none, onPick: () => E.showKey() }));
    }
  };
  // Editors ▸ Chords, Scales, Tabs, Strums
  const icon = (id) => { const b = document.getElementById(id); const svg = b && b.querySelector('svg'); return svg ? svg.outerHTML : ''; };
  E.libraryItems = () => [
    ['chordEditorBtn', 'Chords', () => window.FretChordLib && window.FretChordLib.open()],
    ['scaleEditorBtn', 'Scales', () => window.FretScales && window.FretScales.open()],
    ['tabEditorBtn', 'Tabs', () => window.FretTabs && window.FretTabs.open()],
    ['strumEditorBtn', 'Strums', () => open()],
  ].map(([id, label, fn]) => E.item({ html: `${icon(id)}<span>${label}</span>`, onPick: () => { E.closeMenus(); fn(); } }));
  const btn = document.getElementById('strumEditorBtn');
  if (btn) btn.addEventListener('click', () => open());


  // One stroke as a small arrow (Practice ▸ Strumming's lane): D, U, X, or a rest
  const GLYPH = { D: 'M10 2v14M4.5 10.5L10 16.5l5.5-6', U: 'M10 18V4M4.5 9.5L10 3.5l5.5 6', X: 'M5 5l10 10M15 5L5 15' };
  const glyphSvg = (v) => (GLYPH[v] ? `<svg viewBox="0 0 20 20" class="sr-g sr-${v}"><path d="${GLYPH[v]}"/></svg>` : '<svg viewBox="0 0 20 20" class="sr-g sr-rest"><path d="M5.5 10h9"/></svg>');

  /** A strum pattern by name: this song's saved ones first, then the library's. */
  async function findPattern(name) {
    await load();
    const n = String(name || '').trim().toLowerCase();
    const lib = (window.FretStrumPractice && window.FretStrumPractice.STRUMS) || [];
    return strums.find((x) => x.name.toLowerCase() === n) || lib.find((x) => x.name.toLowerCase() === n) || null;
  }
  window.FretStrums = Object.assign(window.FretStrums || {}, {
    open, insertSaved, findPattern, cleanStrum, reshape, countLabels, PRESETS, TIMES, picture, glyphSvg,
    /** Put a pattern (its name, beats, sub, bars, cells, acc) in the notes as a picture, under its name. */
    insertPattern: (p, range, noLabel) => put(p, range, noLabel),
    current: () => (cur ? copy(cur) : null),
    list: () => strums.map((s) => ({ id: s.id, name: s.name })),
  });
})();
