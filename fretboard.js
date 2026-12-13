/* My YouTube Guitar Companion · a small fretboard picture for the Tuner and the Mic Tuner
 *
 *   const fb = window.FretBoard.create({ frets: 12 });
 *   fb.set({ notes: [40, 45, 50, 55, 59, 64], capo: 0, instrument: 'guitar' });   // open strings, lowest first
 *   fb.ring(i, { sustain })    string i vibrates: a pluck dies away, sustain keeps going
 *   fb.still()                 every string stops
 *   fb.dots([{ s, f, main, state }])   markers at string s, fret f (main: the best guess)
 *   fb.onPick = (i) => …       a string was clicked
 *
 * Drawn the way tab is written: the highest string on top, the nut on the left.
 * The frets are spaced like a real neck (each one 1/17.8 closer than the last).
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const nameOf = (m) => NAMES[((m % 12) + 12) % 12];
  const W = 600, LEFT = 26, NUT = 30, RIGHT = 10, GAP = 15, PAD = 11, NUMS = 13;
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };

  function create({ frets = 12 } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'fb';
    const svg = el('svg', { class: 'fb-svg', role: 'img', 'aria-label': 'Fretboard' }, wrap);
    const L = (W - RIGHT - NUT) / (1 - Math.pow(2, -frets / 12));          // scale length that puts the last fret at the end
    const fx = (k) => NUT + L * (1 - Math.pow(2, -k / 12));                // x of fret k (0 = the nut)
    const mid = (f) => (f <= 0 ? NUT - 13 : (fx(f - 1) + fx(f)) / 2);       // where a finger goes for fret f
    let notes = [40, 45, 50, 55, 59, 64], capo = 0, inst = 'guitar';
    let strs = [], letters = [], dotLayer = null, H = 0;
    const api = { el: wrap, onPick: null };

    // a dot for fret f: between its frets; an open string at the nut, or on the capo
    const at = (f) => (f <= 0 ? NUT - 13 : f === capo ? fx(f) - 5.5 : mid(f));
    const yOf = (i) => PAD + (notes.length - 1 - i) * GAP;                  // string i (0 = lowest) → y
    function draw() {
      svg.textContent = '';
      const n = notes.length;
      H = PAD * 2 + (n - 1) * GAP + NUMS;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const top = PAD - 7, bot = PAD + (n - 1) * GAP + 7;
      el('rect', { class: 'fb-wood', x: NUT, y: top, width: W - RIGHT - NUT, height: bot - top, rx: 2 }, svg);
      // inlays
      const one = [3, 5, 7, 9, 15, 17, 19, 21].filter((f) => f <= frets), two = [12, 24].filter((f) => f <= frets);
      const cy = (top + bot) / 2;
      one.forEach((f) => el('circle', { class: 'fb-inlay', cx: mid(f), cy, r: 4 }, svg));
      two.forEach((f) => { el('circle', { class: 'fb-inlay', cx: mid(f), cy: cy - GAP, r: 4 }, svg); el('circle', { class: 'fb-inlay', cx: mid(f), cy: cy + GAP, r: 4 }, svg); });
      for (let k = 1; k <= frets; k++) el('line', { class: 'fb-fret', x1: fx(k), y1: top, x2: fx(k), y2: bot }, svg);
      el('rect', { class: 'fb-nut', x: NUT - 4, y: top - 1, width: 5, height: bot - top + 2, rx: 1 }, svg);
      [3, 5, 7, 9, 12, 15].filter((f) => f <= frets).forEach((f) => { const t = el('text', { class: 'fb-num', x: mid(f), y: H - 2 }, svg); t.textContent = String(f); });
      // capo: a bar just behind its fret; the strings under it are dimmed
      if (capo > 0 && capo <= frets) {
        el('rect', { class: 'fb-shade', x: NUT, y: top, width: fx(capo) - 7 - NUT, height: bot - top }, svg);
        el('rect', { class: 'fb-capo', x: fx(capo) - 9, y: top - 4, width: 7, height: bot - top + 8, rx: 3 }, svg);
      }
      strs = []; letters = [];
      notes.forEach((m, i) => {
        const y = yOf(i);
        const thick = inst === 'ukulele' ? 1.3 + (i === 0 ? 0.4 : 0) : inst === 'bass' ? 2.6 - i * 0.3 : 0.8 + (n - 1 - i) * 0.32 * (6 / Math.max(n, 4));
        const g = el('g', { class: `fb-str${inst === 'ukulele' ? ' nylon' : ''}`, 'data-i': i }, svg);
        el('rect', { class: 'fb-hit', x: 0, y: y - GAP / 2, width: W, height: GAP }, g);   // easy to click
        const p = el('path', { class: 'fb-wire', d: `M${NUT} ${y} L${W - RIGHT} ${y}`, 'stroke-width': thick.toFixed(2) }, g);
        const t = el('text', { class: 'fb-letter', x: LEFT / 2 + 2, y: y + 4 }, g);
        t.textContent = nameOf(m + capo);
        const title = el('title', {}, g);
        title.textContent = `String ${n - i}: ${nameOf(m)}${capo ? ` (${nameOf(m + capo)} with the capo)` : ''}`;
        g.addEventListener('mousedown', (e) => e.preventDefault());
        g.addEventListener('click', () => { if (api.onPick) api.onPick(i); });
        strs.push({ p, y, amp: 0, t0: 0, sustain: false, decay: 1.5 });
        letters.push(t);
      });
      dotLayer = el('g', { class: 'fb-dots' }, svg);
      wrap.style.setProperty('--fb-ratio', `${W} / ${H}`);
    }

    // ----- Vibration: each ringing string is a half sine between the nut (or capo) and the end -----
    let raf = 0;
    function frame(now) {
      raf = 0;
      let any = false;
      const x0 = capo > 0 ? fx(capo) : NUT, x1 = W - RIGHT, steps = 28;
      strs.forEach((s) => {
        if (!s.amp) return;
        const t = (now - s.t0) / 1000;
        let a = s.amp * (s.sustain ? 1 : Math.exp(-t / s.decay));
        if (!s.sustain && a < 0.12) { s.amp = 0; a = 0; }
        if (a) any = true;
        const w = Math.sin(t * 2 * Math.PI * 21) * a;                       // a visible wobble, not the real pitch
        let d = `M${NUT} ${s.y} L${x0.toFixed(1)} ${s.y}`;
        for (let k = 1; k <= steps; k++) {
          const u = k / steps, x = x0 + (x1 - x0) * u;
          d += ` L${x.toFixed(1)} ${(s.y + w * Math.sin(Math.PI * u)).toFixed(2)}`;
        }
        s.p.setAttribute('d', a ? d : `M${NUT} ${s.y} L${x1} ${s.y}`);
        s.p.parentNode.classList.toggle('ring', !!a);
      });
      if (any) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    api.set = (o = {}) => {
      if (Array.isArray(o.notes) && o.notes.length) notes = o.notes.slice();
      if (Number.isInteger(o.capo)) capo = o.capo;
      if (o.instrument) inst = /bass/.test(o.instrument) ? 'bass' : /uke|ukulele/.test(o.instrument) ? 'ukulele' : 'guitar';
      draw();
    };
    /** String i vibrates (a pluck dies away over `decay` seconds; sustain keeps going). */
    api.ring = (i, { sustain = false, decay = 1.6, strength = 1 } = {}) => {
      const s = strs[i];
      if (!s) return;
      s.amp = (GAP * 0.36) * strength; s.t0 = performance.now(); s.sustain = sustain; s.decay = decay;
      kick();
    };
    /** Stop string i, or all of them. */
    api.still = (i) => {
      strs.forEach((s, k) => { if (i == null || k === i) { s.amp = 0; s.p.setAttribute('d', `M${NUT} ${s.y} L${W - RIGHT} ${s.y}`); s.p.parentNode.classList.remove('ring'); } });
    };
    api.ringing = (i) => !!(strs[i] && strs[i].amp);
    /** Markers: [{ s, f, main, state: 'ok' | 'off' }] */
    api.dots = (list = []) => {
      if (!dotLayer) return;
      dotLayer.textContent = '';
      list.forEach((d) => {
        if (d.s < 0 || d.s >= notes.length || d.f < 0 || d.f > frets) return;
        const g = el('g', { class: `fb-dot${d.main ? ' main' : ''}${d.state ? ` ${d.state}` : ''}` }, dotLayer);
        el('circle', { cx: at(d.f).toFixed(1), cy: yOf(d.s), r: d.main ? 6.6 : 5 }, g);
        if (d.main) { const t = el('text', { x: at(d.f).toFixed(1), y: yOf(d.s) + 3 }, g); t.textContent = nameOf(notes[d.s] + d.f); }
      });
    };
    api.frets = frets;
    draw();
    return api;
  }

  /**
   * Where a note can be played: every string and fret (from the capo up to `frets`) that
   * sounds the semitone `m`. The likeliest first: the open string (or the capo), then the
   * lowest fret, then the thicker string.
   */
  function positions(m, notes, capo = 0, frets = 12) {
    const out = [];
    notes.forEach((o, s) => { const f = m - o; if (f >= capo && f <= frets) out.push({ s, f }); });
    out.sort((a, b) => (a.f - b.f) || (a.s - b.s));
    return out;
  }

  window.FretBoard = { create, positions };
})();
