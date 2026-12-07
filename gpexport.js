/* My YouTube Guitar Companion · File ▸ Export ▸ Guitar Pro (.gp3)
 *
 * Writes this song's tabs (Tab Editor) as a Guitar Pro 3 file, which opens in
 * Guitar Pro 3–8, TuxGuitar, MuseScore, Songsterr and Power Tab Editor 2.
 *
 *  · Each tab section follows the last, with a marker named after it (Intro, Solo …).
 *  · Every column of the grid is an eighth note: a bar of 8 columns is a 4/4
 *    measure. Columns after a note that hold no note (empty, or a symbol like h)
 *    lengthen that note; a bar that starts with them starts with a rest.
 *  · Symbols: h p → hammer-on / pull-off, / \ s → slide, b ^ → bend (r after it:
 *    bend and release), ~ → vibrato, x → muted (dead) note, ( ) → ghost note,
 *    * → natural harmonic, t → tap. (. staccato has no place in this format.)
 *  · Tuning and capo from the song, tempo from the metronome.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Tabs → measures of beats
  // ---------------------------------------------------------------------------
  const DEFAULT_TUNINGS = {          // lowest string first (MIDI)
    4: [28, 33, 38, 43], 5: [23, 28, 33, 38, 43], 6: [40, 45, 50, 55, 59, 64], 7: [35, 40, 45, 50, 55, 59, 64],
  };
  // Lengths in eighths that one Guitar Pro duration can hold: [eighths, code, dotted]
  const DURS = [[8, -2, false], [6, -1, true], [4, -1, false], [3, 0, true], [2, 0, false], [1, 1, false]];
  function splitLen(n) {
    const out = [];
    while (n > 0) { const d = DURS.find(([e]) => e <= n); out.push(d); n -= d[0]; }
    return out;
  }

  /** One tab (strings thinnest first) → measures: { slots, marker?, beats: [{ len, notes, fx }] } */
  function tabMeasures(tab) {
    const n = tab.strings.length;
    const bars = [];
    let cur = [];
    for (const c of tab.cols) { if (c.bar) { bars.push(cur); cur = []; } else cur.push(c); }
    if (cur.length) bars.push(cur);
    const measures = [];
    for (const cols of bars) {
      if (!cols.length) continue;
      const beats = [];
      let beat = null;                       // the beat that's sounding
      const lastNote = new Array(n).fill(null);
      const pending = Array.from({ length: n }, () => ({}));
      cols.forEach((col, k) => {
        const cells = col.c || [];
        const notes = [];
        cells.forEach((v, i) => {
          if (/^\d{1,2}$/.test(v)) notes.push({ string: i + 1, fret: Math.min(24, +v), i });
          else if (v === 'x') notes.push({ string: i + 1, fret: 0, dead: true, i });
        });
        if (notes.length) {
          beat = { len: 1, notes, fx: {}, col: k };
          notes.forEach((nt) => {
            const p = pending[nt.i];
            if (p.ghost) nt.ghost = true;
            if (p.harmonic) beat.fx.harmonic = true;
            if (p.tap) beat.fx.tap = true;
            pending[nt.i] = {};
            nt.beat = beat;
            lastNote[nt.i] = nt;
          });
          beats.push(beat);
        } else if (beat) beat.len++;
        else beats.push(beat = { len: 1, notes: [], fx: {}, rest: true, col: k });
        // Symbols on this column act on the note before them (or the one after).
        cells.forEach((v, i) => {
          if (!v || /^\d{1,2}$/.test(v) || v === 'x') return;
          const prev = lastNote[i];
          const prevNext = prev && prev.beat.col === k - 1;   // right after the note
          switch (v) {
            case 'h': case 'p': if (prev) prev.hammer = true; break;
            case '/': case '\\': case 's': if (prev) prev.slide = true; break;
            case 'b': case '^': if (prev) prev.bend = prev.bend || 'bend'; break;
            case 'r': if (prev) prev.bend = 'release'; break;
            case '~': if (prev) prev.beat.fx.vibrato = true; break;
            case '*': if (prevNext) prev.beat.fx.harmonic = true; else pending[i].harmonic = true; break;
            case 't': pending[i].tap = true; break;
            case '(': pending[i].ghost = true; break;
            default: break;                    // ) and . : nothing to write
          }
        });
      });
      // Lengths Guitar Pro can write: split a long beat into a note and rests.
      const out = [];
      for (const b of beats) {
        splitLen(b.len).forEach(([, code, dotted], j) => {
          if (j === 0) out.push({ ...b, code, dotted });
          else out.push({ notes: [], fx: {}, rest: true, code, dotted });
        });
      }
      measures.push({ slots: cols.length, beats: out });
    }
    if (measures.length) measures[0].marker = tab.name;
    return measures;
  }

  // ---------------------------------------------------------------------------
  // Guitar Pro 3 bytes
  // ---------------------------------------------------------------------------
  function writer() {
    const b = [];
    const latin = (s) => [...String(s || '').replace(/♯/g, '#').replace(/♭/g, 'b')].map((ch) => { const c = ch.charCodeAt(0); return c < 256 ? c : 63; });
    const w = {
      u8: (v) => b.push(v & 255),
      i8: (v) => b.push((v < 0 ? v + 256 : v) & 255),
      i32: (v) => { for (let k = 0; k < 4; k++) b.push((v >>> (8 * k)) & 255); },
      bool: (v) => b.push(v ? 1 : 0),
      // byte length, then exactly `size` bytes
      fixed: (s, size) => { const by = latin(s).slice(0, size); w.u8(by.length); for (let k = 0; k < size; k++) w.u8(by[k] || 0); },
      // int (length + 1), byte length, the text
      text: (s) => { const by = latin(s).slice(0, 255); w.i32(by.length + 1); w.u8(by.length); by.forEach(w.u8); },
      color: (r, g, bl) => { w.u8(r); w.u8(g); w.u8(bl); w.u8(0); },
      bytes: () => new Uint8Array(b),
    };
    return w;
  }
  const BEND = {   // [type, value, points [position 0–60, value (100 = a whole tone)]]
    bend: [1, 100, [[0, 0], [15, 100], [60, 100]]],
    release: [2, 100, [[0, 0], [15, 100], [30, 100], [45, 0], [60, 0]]],
  };
  function timeSig(slots) { return slots % 2 === 0 ? [slots / 2, 4] : [slots, 8]; }

  /**
   * song: { title, artist, tempo, capo, instrument ('guitar'|'guitar7'|'bass'|'ukulele'),
   *         tuning (MIDI, lowest string first), tabs: [{ name, strings, cols }] }
   * → { bytes, measures, notes }
   */
  function build(song) {
    const tabs = (song.tabs || []).filter((t) => t && t.strings && t.strings.length && t.cols && t.cols.length);
    const n = Math.max(1, Math.min(7, ...tabs.map((t) => t.strings.length)));
    const use = tabs.filter((t) => t.strings.length === n);   // one track: the tabs for this many strings
    const measures = use.flatMap(tabMeasures);
    if (!measures.length) return null;
    const lowFirst = Array.isArray(song.tuning) && song.tuning.length === n ? song.tuning : (DEFAULT_TUNINGS[n] || DEFAULT_TUNINGS[6]);
    const highFirst = lowFirst.slice().reverse();
    const program = song.instrument === 'bass' ? 33 : song.instrument === 'ukulele' ? 24 : 25;   // GM: finger bass, nylon, steel
    const trackName = { guitar: 'Guitar', guitar7: 'Guitar 7', bass: 'Bass', ukulele: 'Ukulele' }[song.instrument] || 'Guitar';
    const w = writer();
    w.fixed('FICHIER GUITAR PRO v3.00', 30);
    // title, subtitle, artist, album, words, copyright, tab by, instructions; then notice lines
    [song.title || 'Untitled', '', song.artist || '', '', '', '', 'My YouTube Guitar Companion', ''].forEach(w.text);
    w.i32(0);
    w.bool(false);                                            // triplet feel
    w.i32(Math.max(30, Math.min(300, Math.round(song.tempo || 120))));
    w.i32(0);                                                 // key
    for (let port = 0; port < 4; port++) {
      for (let ch = 0; ch < 16; ch++) {
        w.i32(ch === 9 ? 0 : program);
        w.i8(13); w.i8(8); w.i8(0); w.i8(0); w.i8(0); w.i8(0); // volume, balance, chorus, reverb, phaser, tremolo
        w.u8(0); w.u8(0);
      }
    }
    w.i32(measures.length);
    w.i32(1);                                                 // one track
    let prevSig = null;
    for (const m of measures) {
      const sig = timeSig(m.slots);
      let flags = 0;
      if (!prevSig || prevSig[0] !== sig[0]) flags |= 0x01;
      if (!prevSig || prevSig[1] !== sig[1]) flags |= 0x02;
      if (m.marker) flags |= 0x20;
      w.u8(flags);
      if (flags & 0x01) w.i8(sig[0]);
      if (flags & 0x02) w.i8(sig[1]);
      if (flags & 0x20) { w.text(m.marker); w.color(224, 57, 63); }
      prevSig = sig;
    }
    // the track
    w.u8(0);
    w.fixed(trackName, 40);
    w.i32(n);
    for (let k = 0; k < 7; k++) w.i32(highFirst[k] || 0);
    w.i32(1);                                                 // port
    w.i32(1); w.i32(2);                                       // channel, effects channel
    w.i32(24);                                                // frets
    w.i32(Math.max(0, Math.min(12, song.capo | 0)));          // capo
    w.color(224, 57, 63);
    // the measures
    let noteCount = 0;
    for (const m of measures) {
      w.i32(m.beats.length);
      for (const bt of m.beats) {
        const fx = bt.fx || {};
        const hasFx = fx.vibrato || fx.harmonic || fx.tap;
        let flags = 0;
        if (bt.dotted) flags |= 0x01;
        if (hasFx) flags |= 0x08;
        if (bt.rest || !bt.notes.length) flags |= 0x40;
        w.u8(flags);
        if (flags & 0x40) w.u8(2);                            // rest
        w.i8(bt.code);
        if (hasFx) {
          let f1 = 0;
          if (fx.vibrato) f1 |= 0x01;
          if (fx.harmonic) f1 |= 0x04;
          if (fx.tap) f1 |= 0x20;
          w.u8(f1);
          if (f1 & 0x20) { w.u8(1); w.i32(0); }               // tapping
        }
        const notes = (bt.notes || []).slice().sort((a, b) => a.string - b.string);
        let mask = 0;
        notes.forEach((nt) => { mask |= 1 << (7 - nt.string); });
        w.u8(mask);
        for (const nt of notes) {
          const nfx = nt.hammer || nt.slide || nt.bend;
          let f = 0x20;
          if (nt.ghost) f |= 0x04;
          if (nfx) f |= 0x08;
          w.u8(f);
          w.u8(nt.dead ? 3 : 1);                              // normal / dead
          w.i8(nt.fret);
          if (nfx) {
            let e = 0;
            if (nt.bend) e |= 0x01;
            if (nt.hammer) e |= 0x02;
            if (nt.slide) e |= 0x04;
            w.u8(e);
            if (nt.bend) {
              const [type, value, pts] = BEND[nt.bend];
              w.i8(type); w.i32(value); w.i32(pts.length);
              pts.forEach(([pos, val]) => { w.i32(pos); w.i32(val); w.bool(false); });
            }
          }
          noteCount++;
        }
      }
    }
    return { bytes: w.bytes(), measures: measures.length, notes: noteCount, skipped: tabs.length - use.length, strings: n };
  }

  window.FretGP = { build, tabMeasures };

  // ---------------------------------------------------------------------------
  // File ▸ Export ▸ Guitar Pro
  // ---------------------------------------------------------------------------
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C || !window.FretTabs) return;
  const safeName = (s) => (String(s || 'Song').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'Song');
  async function exportGp() {
    E.closeMenus();
    const tabs = window.FretTabs.all();
    const metro = window.FretLoops && window.FretLoops.metro ? window.FretLoops.metro.get() : { bpm: 120 };
    const title = E.getTitle() || 'Untitled';
    const res = build({ title, tempo: metro.bpm, capo: C.getCapo(), instrument: C.getInstrument(), tuning: C.getTuning(), tabs });
    if (!res) { E.toast('No tabs for this song yet: write one in the Tab Editor, then export it.', true); return; }
    const name = `${safeName(title)}.gp3`;
    const blob = new Blob([res.bytes], { type: 'application/octet-stream' });
    try {
      let handle = null;
      if (window.showSaveFilePicker) {
        try {
          handle = await window.showSaveFilePicker({ id: 'mygc-gp', suggestedName: name, types: [{ description: 'Guitar Pro 3 (.gp3)', accept: { 'application/octet-stream': ['.gp3'] } }] });
        } catch (e) { if (e.name === 'AbortError') return; handle = null; }
      }
      if (handle) { const wr = await handle.createWritable(); await wr.write(blob); await wr.close(); }
      else {
        const url = URL.createObjectURL(blob);
        await chrome.downloads.download({ url, filename: name, saveAs: true, conflictAction: 'uniquify' });
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      E.toast(`Exported ${res.measures} measure${res.measures === 1 ? '' : 's'} to ${name}` + (res.skipped ? ` (${res.skipped} tab${res.skipped === 1 ? '' : 's'} for a different number of strings left out)` : ''));
    } catch (e) {
      E.toast(`Export failed: ${e.message}`, true);
    }
  }
  const prev = E.builders.fileMenu;
  E.builders.fileMenu = (menu) => {
    if (prev) prev(menu);
    const ICON = '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M7.5 13h9M7.5 15.5h9M7.5 18h9" stroke-width="1.2"/></svg>';
    const it = E.item({
      html: `${ICON}<span>Export</span>`,
      sub: (m) => m.appendChild(E.item({ html: '<span>Guitar Pro</span>', hint: '.gp3', onPick: exportGp })),
    });
    // after Back Up
    const after = [...menu.children].find((x) => /Back Up/.test(x.textContent));
    if (after && after.nextSibling) menu.insertBefore(it, after.nextSibling); else menu.appendChild(it);
  };
})();
