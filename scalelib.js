/* My YouTube Guitar Companion · Practice ▸ Scales
 *
 * Scales to practice in the same window as the Licks (your instrument, tuning and capo,
 * the bars as cards you can change, the looper, I Learned It, Insert, Save As Tab …).
 * Each scale comes as three exercises (Up And Down, In Thirds, Groups Of Four), two octaves
 * from the root on the low E string, three notes a string (two for pentatonics) so the hand
 * moves up the neck the usual way. Licks In This Scale adds a lick whose notes all belong to it.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const L = window.FretPracticeLib;
  if (!E || !L) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // [group, name, intervals from the root]
  const SCALES = [
    ['Major & Minor', 'Major', [0, 2, 4, 5, 7, 9, 11]],
    ['Major & Minor', 'Natural Minor', [0, 2, 3, 5, 7, 8, 10]],
    ['Major & Minor', 'Harmonic Minor', [0, 2, 3, 5, 7, 8, 11]],
    ['Major & Minor', 'Melodic Minor', [0, 2, 3, 5, 7, 9, 11]],
    ['Pentatonic & Blues', 'Minor Pentatonic', [0, 3, 5, 7, 10]],
    ['Pentatonic & Blues', 'Major Pentatonic', [0, 2, 4, 7, 9]],
    ['Pentatonic & Blues', 'Blues', [0, 3, 5, 6, 7, 10]],
    ['Pentatonic & Blues', 'Major Blues', [0, 2, 3, 4, 7, 9]],
    ['Modes', 'Dorian', [0, 2, 3, 5, 7, 9, 10]],
    ['Modes', 'Phrygian', [0, 1, 3, 5, 7, 8, 10]],
    ['Modes', 'Lydian', [0, 2, 4, 6, 7, 9, 11]],
    ['Modes', 'Mixolydian', [0, 2, 4, 5, 7, 9, 10]],
    ['Modes', 'Locrian', [0, 1, 3, 5, 6, 8, 10]],
    ['Jazz', 'Bebop Dominant', [0, 2, 4, 5, 7, 9, 10, 11]],
    ['Jazz', 'Bebop Major', [0, 2, 4, 5, 7, 8, 9, 11]],
    ['Jazz', 'Lydian Dominant', [0, 2, 4, 6, 7, 9, 10]],
    ['Jazz', 'Altered', [0, 1, 3, 4, 6, 8, 10]],
    ['Jazz', 'Whole Tone', [0, 2, 4, 6, 8, 10]],
    ['Jazz', 'Half-Whole Diminished', [0, 1, 3, 4, 6, 7, 9, 10]],
    ['Jazz', 'Whole-Half Diminished', [0, 2, 3, 5, 6, 8, 9, 11]],
    ['World', 'Phrygian Dominant', [0, 1, 4, 5, 7, 8, 10]],
    ['World', 'Hungarian Minor', [0, 2, 3, 6, 7, 8, 11]],
    ['World', 'Double Harmonic', [0, 1, 4, 5, 7, 8, 11]],
    ['World', 'Neapolitan Minor', [0, 1, 3, 5, 7, 8, 11]],
    ['World', 'Hirajoshi', [0, 2, 3, 7, 8]],
    ['World', 'In Sen', [0, 1, 5, 7, 10]],
    ['World', 'Egyptian', [0, 2, 5, 7, 10]],
  ];
  const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const STD = [64, 59, 55, 50, 45, 40];          // high e first
  const ROOT = 45;                                  // A, on the low E string's 5th fret

  // Where each note goes: up from the root on the low E string, at most three notes a
  // string (two for five-note scales) within a stretch of four frets, then the next string.
  function placeUp(iv) {
    const up = [];
    for (let o = 0; o <= 24; o++) if (iv.includes(o % 12)) up.push(ROOT + o);
    const per = iv.length <= 5 ? 2 : 3;
    const at = new Map();
    let s = 5, first = null, count = 0;
    up.forEach((p) => {
      let f = p - STD[s];
      if (first != null && (count >= per || f - first > 4) && s > 0 && p - STD[s - 1] >= 0) { s--; f = p - STD[s]; first = null; count = 0; }
      if (first == null) first = f;
      count++;
      at.set(p, `${s + 1}:${f}`);
    });
    return { up, at };
  }
  function stepsOf(order, at, sub) {
    const toks = order.map((p) => at.get(p));
    const per = 4 * sub;
    while (toks.length % per) toks.push('-');
    const bars = [];
    for (let i = 0; i < toks.length; i += per) bars.push(toks.slice(i, i + per).join(' '));
    return bars.join(' | ');
  }
  const EXERCISES = [
    ['Up And Down', 2, (u) => [...u, ...u.slice(0, -1).reverse()]],
    ['In Thirds', 2, (u) => { const o = []; for (let i = 0; i + 2 < u.length; i++) o.push(u[i], u[i + 2]); for (let i = u.length - 1; i - 2 >= 0; i--) o.push(u[i], u[i - 2]); o.push(u[0]); return o; }],
    ['Groups Of Four', 4, (u) => { const o = []; for (let i = 0; i + 3 < u.length; i++) o.push(u[i], u[i + 1], u[i + 2], u[i + 3]); for (let i = u.length - 1; i - 3 >= 0; i--) o.push(u[i], u[i - 1], u[i - 2], u[i - 3]); o.push(u[0]); return o; }],
  ];
  const ITEMS = [];
  SCALES.forEach(([group, name, iv]) => {
    const { up, at } = placeUp(iv);
    EXERCISES.forEach(([ex, sub, make]) => {
      ITEMS.push({ genre: group, name: `${name} · ${ex}`, key: 'A', scale: iv.map((x) => DEG[x]).join(' '), time: '4/4', sub, steps: stepsOf(make(up), at, sub), iv, scaleName: name, about: '' });
    });
  });
  const GROUPS = [...new Set(ITEMS.map((x) => x.genre))];

  // Licks whose notes all belong to a scale (counted from the lick's own key)
  const fitCache = new Map();
  function licksIn(iv) {
    const k = iv.join(',');
    if (fitCache.has(k)) return fitCache.get(k);
    const FL = window.FretLicks;
    const set = new Set(iv);
    const out = !FL ? [] : FL.LICKS.filter((lk) => {
      try {
        const r = FL.read(lk);
        const pcs = new Set(r.events.flatMap((e) => (e.notes || []).concat(e.glide ? [e.glide] : [])).map((m) => (((m - L.PC[lk.key]) % 12) + 12) % 12));
        return pcs.size >= 3 && [...pcs].every((x) => set.has(x));
      } catch (_) { return false; }
    });
    fitCache.set(k, out);
    return out;
  }

  const ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M3 20h4v-4h4v-4h4V8h4V4h2" class="ln"/></svg>';
  const win = L.makeWindow({
    id: 'scaleprac', title: 'Scales', aria: 'Scales Practice', icon: ICON, items: ITEMS, groups: GROUPS, noun: 'scale', nounPl: 'scales', find: 'Find A Scale',
    prefsKey: 'scaleLibPrefs', learnedKey: 'scaleLibLearned', factLabel: 'Notes', keyFromSong: true, fingers: false,
    setupExtra: (ctx) => {
      const first = ctx.seq()[0];
      if (!first || !first.iv) return null;
      const fits = licksIn(first.iv);
      const sel = h('select', 'cl-select lkf-sel');
      sel.title = `Add a lick whose notes are all in the ${first.scaleName} scale, after it (in the same key)`;
      const o0 = h('option', null, fits.length ? `Add One After… (${fits.length})` : 'None fit this scale'); o0.value = ''; sel.appendChild(o0);
      let grp = null, gName = null;
      fits.forEach((lk, i) => {
        if (lk.genre !== gName) { grp = h('optgroup'); grp.label = lk.genre; gName = lk.genre; sel.appendChild(grp); }
        const o = h('option', null, lk.name); o.value = String(i); grp.appendChild(o);
      });
      sel.disabled = !fits.length;
      sel.addEventListener('change', () => { const lk = fits[+sel.value]; sel.value = ''; if (lk) ctx.add(lk); });
      return L.field('Licks In This Scale', sel, 'lkf-wide');
    },
  });
  window.FretScaleLib = { open: win.open, ITEMS, SCALES, licksIn, ICON };
})();
