/* My YouTube Guitar Companion · hear your notes: double-click to play
 *
 * In your notes, double-click:
 *   a chord name         → that chord, strummed once
 *   a tab line           → the whole tab (every row of it, to the next label)
 *   a label ([Intro], [Solo], [Verse 2], [Strum 1 · 4/4], Strum: D DU UDU …)
 *                        → the whole part: its tabs note by note, its chord lines strummed
 *                          (with the part's strum pattern if it has one), a strum on its own
 *   a strum pattern picture → that pattern, on the song's key chord
 * on the instrument, tuning and capo picked for the song. Double-click again, Esc, or click
 * anywhere in the notes to stop.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  const editor = document.getElementById('editor');
  if (!E || !C || !editor) return;
  const LIB = () => window.FretPracticeLib;
  const SND = () => window.FretStrums && window.FretStrums.sound;

  const blocks = () => [...editor.children];
  const isLabel = (b) => b.classList.contains('fn-section');
  const isTab = (b) => b.classList.contains('fn-tab') && /\|/.test(b.textContent) && !/^[\s\u00a0|]*$/.test(b.textContent);
  const isChordLine = (b) => b.classList.contains('fn-chordline');
  const strumPic = (b) => { const img = b.tagName === 'IMG' ? b : b.querySelector && b.querySelector('img'); return img && /^Strum pattern: /.test(img.alt || '') ? img : null; };
  const instNow = () => { const i = C.getInstrument ? C.getInstrument() : 'guitar'; return i === 'guitar' && C.getTuning().length === 7 ? 'guitar7' : i; };
  const bpmNow = () => { const m = window.FretMetronome; const b = m && m.getBpm ? +m.getBpm() : 0; return b >= 40 && b <= 240 ? b : 90; };
  const keyChord = () => {
    try { const g = C.guessKey(); if (g) { const [root, mode] = g.key.name.replace(/♭/g, 'b').replace(/♯/g, '#').split(' '); return root + (mode === 'minor' ? 'm' : ''); } } catch (_) {}
    try { const s = C.songChords(); if (s.length) return s[0].name; } catch (_) {}
    return 'G';
  };

  // ----- Tab text → steps (each character a sixteenth, so the spacing is the rhythm) -----
  function tabRows(lines) {
    // lines: the text of one tab row (top string first); returns columns for eventsOf
    const pre = lines.map((t) => { const k = t.indexOf('|'); return k >= 0 ? k + 1 : 0; });
    const body = lines.map((t, r) => t.replace(/\u00a0/g, ' ').slice(pre[r]));
    const len = Math.max(...body.map((x) => x.length));
    const cols = [];
    for (let p = 0; p < len; p++) {
      const ch = body.map((x) => x[p] || '');
      if (ch.some((c) => c === '|')) { cols.push({ bar: true }); continue; }
      const c = body.map((x, r) => {
        if (/\d/.test(ch[r])) { if (p > 0 && /\d/.test(x[p - 1] || '')) return ''; return /\d/.test(x[p + 1] || '') ? x.slice(p, p + 2) : ch[r]; }
        return /^[hpbrstx\/\\~^*]$/i.test(ch[r]) ? ch[r].toLowerCase() : '';
      });
      // the second digit of a 10–24 (and nothing new starting there): no step of its own
      const second = body.some((x) => /\d/.test(x[p] || '') && /\d/.test(x[p - 1] || ''));
      if (second && c.every((v) => !v)) continue;
      cols.push({ c, u: 0.25, at: pre.map((x) => x + p) });
    }
    return cols;
  }
  // a tab's rows: runs of tab lines in the blocks given
  function tabGroups(list) {
    const rows = [];
    let cur = [];
    list.forEach((b) => { if (isTab(b)) cur.push(b.textContent); else if (cur.length) { rows.push(cur); cur = []; } });
    if (cur.length) rows.push(cur);
    return rows;
  }

  // ----- Strum patterns -----
  function patternFromText(t) {
    // "D DU UDU", "D - D U - U D U", "D DU UDU" → cells of eighths
    const s = t.replace(/^[^:]*:/, '').trim().toUpperCase();
    if (!/^[DUX\-\s.·]+$/.test(s) || !/[DU]/.test(s)) return null;
    let cells;
    if (/[\-.·]/.test(s) || /\s\S\s/.test(` ${s} `) && s.split(/\s+/).every((x) => x.length === 1)) cells = s.split(/\s+/).map((x) => (/^[DUX]$/.test(x) ? x : ''));
    else cells = [...s].map((c) => (c === ' ' ? '' : c));
    if (!cells.length) return null;
    const beats = Math.max(1, Math.round(cells.length / 2));
    while (cells.length < beats * 2) cells.push('');
    return { cells, acc: cells.map(() => false), beats, sub: 2 };
  }
  const DEFAULT = () => patternFromText('D - D U - U D U');
  async function patternOf(b) {
    const img = strumPic(b);
    if (img) { const m = /^Strum pattern: (.+?) \(/.exec(img.alt); if (m && window.FretStrums) return window.FretStrums.findPattern(m[1]); }
    const t = b.textContent.trim();
    const lab = /^\[\s*([^\]·]+?)\s*(?:·[^\]]*)?\]/.exec(t);
    if (lab && /strum/i.test(lab[1]) && window.FretStrums) { const p = await window.FretStrums.findPattern(lab[1]); if (p) return p; }
    if (/^strum/i.test(t)) return patternFromText(t);
    return null;
  }
  // a strum pattern as events, on a chord, `bars` times
  function strumEvents(p, chord, at, out) {
    const per = p.cells.length / (p.bars || 1);
    const bars = p.bars || 1;
    for (let b = 0; b < bars; b++) {
      for (let i = 0; i < per; i++) {
        const v = p.cells[b * per + i];
        if (v) out.push({ beat: at + i / p.sub, len: 1 / p.sub, chord, kind: v, acc: !!(p.acc && p.acc[b * per + i]), sub: p.sub });
      }
      at += p.beats;
    }
    return at;
  }
  // the chords of a chord line, with where each is in the line
  const chordsAt = (b) => {
    const t = b.textContent.replace(/\u00a0/g, ' ');
    const out = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(t))) { const w = m[0].replace(/[()|]/g, ''); if (w && C.isChordName(w)) { const k = m[0].indexOf(w); out.push({ name: w, s: m.index + k, e: m.index + k + w.length }); } }
    return out;
  };
  const chordsIn = (b) => b.textContent.replace(/\u00a0/g, ' ').split(/\s+/).filter((w) => w && C.isChordName(w.replace(/[()|]/g, ''))).map((w) => w.replace(/[()|]/g, ''));

  // ----- Build what a part plays -----
  async function partEvents(list, opts = {}) {
    const L = LIB();
    const open = C.getTuning().slice().reverse(), capo = C.getCapo ? C.getCapo() : 0;
    // the part's strum pattern (a [Strum …] label, a strum picture, or a Strum: line)
    let pat = null;
    for (const b of list) { if (strumPic(b) || (isLabel(b) && /strum/i.test(b.textContent))) { pat = await patternOf(b); if (pat) break; } }
    const events = [];
    let at = 0;
    let i = 0;
    while (i < list.length) {
      const b = list[i];
      if (isTab(b)) {
        const rows = [];
        while (i < list.length && (isTab(list[i]) || (!list[i].textContent.trim() && list[i + 1] && isTab(list[i + 1])) || (/^[\s|]*$/.test(list[i].textContent) && list[i].textContent.includes('|')))) { if (isTab(list[i])) rows.push(list[i]); i++; }
        // split into rows of the string count
        const n = open.length;
        for (let k = 0; k < rows.length; k += n) {
          const rowEls = rows.slice(k, k + n);
          const cols = tabRows(rowEls.map((b) => b.textContent));
          const line = L.eventsOf(cols, rowEls.length === n ? open : open.slice(-rowEls.length), capo);
          line.events.forEach((e) => {
            // what to light up: the fret numbers of the step(s), in their lines
            const hl = [];
            e.cols.forEach((ci) => { const c = cols[ci]; if (c && c.c) c.c.forEach((v, r) => { if (v) hl.push({ b: rowEls[r], s: c.at[r], e: c.at[r] + v.length }); }); });
            events.push({ ...e, beat: e.beat + at, hl });
          });
          at += line.beats;
        }
        continue;
      }
      if (isChordLine(b)) {
        const p = pat || DEFAULT();
        chordsAt(b).forEach(({ name, s: cs, e: ce }) => { const from = events.length; at = strumEvents(p, name, at, events); for (let q = from; q < events.length; q++) events[q].hl = [{ b, s: cs, e: ce }]; });
        i++; continue;
      }
      if (strumPic(b) || (!opts.inPart && isLabel(b) && /strum/i.test(b.textContent)) || (/^strum/i.test(b.textContent.trim()) && !isLabel(b))) {
        // a strum on its own (no chord lines in the part): the pattern twice, on the key chord
        if (!list.some(isChordLine)) { const p = await patternOf(b); if (p) { at = strumEvents(p, keyChord(), at, events); at = strumEvents(p, keyChord(), at, events); } }
        i++; continue;
      }
      i++;
    }
    return { events, beats: Math.max(at, 0.5) };
  }
  // a label's part: the label and everything to the next label
  function partOf(label) {
    const all = blocks();
    const k = all.indexOf(label);
    const out = [label];
    // a Strum or Tab label inside a part ([Verse] … Strum: D DU UDU …, [Solo] … [Tab-1]) belongs to it
    const inner = (b) => /^[\s\u00a0]*\[?\s*(strum|tabs?)\b/i.test(b.textContent);
    const own = inner(label);
    for (let j = k + 1; j < all.length && !(isLabel(all[j]) && (own || !inner(all[j]))); j++) out.push(all[j]);
    return out;
  }
  // a tab's part: from its first row to the last (to a label or a line of words)
  function tabOf(b) {
    const all = blocks();
    let a = all.indexOf(b), z = a;
    const inTab = (x) => x && (isTab(x) || !x.textContent.trim() || /^[\s|]*$/.test(x.textContent) || isChordLine(x));
    while (a > 0 && inTab(all[a - 1]) && !isLabel(all[a - 1])) a--;
    while (z < all.length - 1 && inTab(all[z + 1]) && !isLabel(all[z + 1])) z++;
    return all.slice(a, z + 1).filter((x) => !isChordLine(x));
  }

  // ----- Light up what's playing (the fret numbers, the chord) -----
  const HL = typeof Highlight === 'function' && window.CSS && CSS.highlights;
  function rangeIn(b, s0, e0) {
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    let n, pos = 0, r = null;
    while ((n = w.nextNode())) {
      const len = n.data.length;
      if (!r && s0 < pos + len) { r = document.createRange(); r.setStart(n, s0 - pos); }
      if (r && e0 <= pos + len) { r.setEnd(n, e0 - pos); return r; }
      pos += len;
    }
    return null;
  }
  function light(e) {
    if (!HL) return;
    if (!e || !e.hl || !e.hl.length) { CSS.highlights.delete('fn-play'); return; }
    const rs = e.hl.map((x) => { try { return rangeIn(x.b, x.s, x.e); } catch (_) { return null; } }).filter(Boolean);
    if (rs.length) CSS.highlights.set('fn-play', new Highlight(...rs)); else CSS.highlights.delete('fn-play');
  }

  // ----- Play / stop -----
  let on = null;
  function stop() {
    if (!on) return;
    const L = LIB(); if (L) L.stopPlay();
    on.classList.remove('fn-playing');
    on = null;
    light(null);
  }
  async function playBlocks(list, mark, what) {
    const L = LIB();
    if (!L || !SND()) return;
    stop();
    const line = await partEvents(list, { inPart: list.length > 1 });
    if (!line.events.length) { E.toast(`Nothing to play in ${what}: it needs tab, chords or a strum pattern.`); return; }
    on = mark; mark.classList.add('fn-playing');
    L.playLine(() => line, { reps: 1, bpm: bpmNow(), pause: 0, rampOn: false, sound: instNow(), onNote: light }, null, () => { light(null); if (on === mark) { mark.classList.remove('fn-playing'); on = null; } });
    E.toast(`Playing ${what} at ${bpmNow()} BPM (double-click again or Esc to stop)`);
  }
  function playChord(name) {
    const s = SND(); if (!s) return;
    stop();
    s.setInstrument(instNow());
    const t = s.start() + 0.05;
    s.chord(name, t, 'D', 1.1, 0.5);
  }

  editor.addEventListener('dblclick', (e) => {
    const b = e.target.closest('#editor > *');
    if (!b) return;
    if (on && (on === b || on.contains(e.target))) { stop(); return; }
    // a strum picture
    const img = e.target.tagName === 'IMG' ? e.target : null;
    if (img && strumPic(img)) { e.preventDefault(); playBlocks([b], b, img.alt.replace(/^Strum pattern: /, '')); return; }
    if (isLabel(b)) { e.preventDefault(); const part = partOf(b); playBlocks(part, b, b.textContent.trim()); return; }
    if (/^\s*strum/i.test(b.textContent) && patternFromText(b.textContent)) { e.preventDefault(); playBlocks([b], b, 'the strum'); return; }
    if (isTab(b)) { e.preventDefault(); playBlocks(tabOf(b), b, 'the tab'); return; }
    if (isChordLine(b)) {
      const w = (getSelection().toString() || '').trim().replace(/[()|]/g, '');
      const name = C.canonName ? C.canonName(w) || w : w;
      if (name && C.isChordName(name)) {
        playChord(name);
        // light it up for a moment
        const sel = getSelection();
        if (HL && sel.rangeCount) { const r = sel.getRangeAt(0).cloneRange(); CSS.highlights.set('fn-play', new Highlight(r)); setTimeout(() => { if (!on) CSS.highlights.delete('fn-play'); }, 900); }
      }
    }
  });
  editor.addEventListener('mousedown', (e) => { if (on && e.detail === 1 && !on.contains(e.target)) stop(); });
  document.addEventListener('keydown', (e) => { if (on && e.key === 'Escape') { e.preventDefault(); stop(); } }, true);
  E.onVideo(() => stop());

  window.FretNotesPlay = { stop, partEvents, tabRows };
})();
