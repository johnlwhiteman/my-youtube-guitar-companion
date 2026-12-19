/* My YouTube Guitar Companion · Practice ▸ Scales
 *
 * Pick a scale (root and scale), the strings to play it on (click them on the fretboard,
 * or the string buttons: one string, three, all …) and the frets, then how to play it:
 *   Free: any note of the scale, in any order
 *   Up / Down: every note of the scale on those strings, from the lowest to the highest
 *     (or back down), one after another
 *   Random: it shows a note of the scale on those strings; play it
 * It listens through the microphone (your Instrument, Tuning and Capo have to match what
 * you play). Each note you play: in the scale and on your strings (green), or a message
 * saying what was wrong (not in the scale, not on the strings you chose, not the note it
 * wanted), with an optional buzz. It keeps score.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const pretty = (n) => String(n).replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
  const pcName = (pc) => NAMES[((pc % 12) + 12) % 12];
  const octName = (m) => `${pcName(m)}${Math.floor(m / 12) - 1}`;
  const midiOf = (f) => 69 + 12 * Math.log2(f / 440);
  const MT = () => window.FretMicTuner;
  const sound = () => (window.FretStrums && window.FretStrums.sound) || null;
  const S = () => window.FretScales;

  const prefs = { root: 'A', scale: 'minpent', strings: null, from: 0, to: 12, mode: 'free', buzz: true, board: true };
  const savePrefs = () => E.store.set({ scalePractice: { ...prefs } }).catch(() => {});
  E.store.get('scalePractice').then((r) => { if (r && r.scalePractice) Object.assign(prefs, r.scalePractice); }).catch(() => {});

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><path d="M3 20h4v-4h4v-4h4V8h4V4h2"/><circle cx="5" cy="18" r="1.3" class="fill"/><circle cx="13" cy="10" r="1.3" class="fill"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay sp-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win sp-win" role="dialog" aria-modal="true" aria-label="Scale Check">
    <div class="cl-head"><span class="cl-title">${ICON}Practice · Scale Check</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <div class="fd-row sp-setup"></div>
      <div class="fd-row sp-strings"></div>
      <div class="nf-boardbox sp-boardbox"></div>
      <div class="sp-under"><span class="sp-tip">Click strings on the fretboard to use them or not.</span> <span class="sp-inst"></span></div>
      <div class="sp-stage">
        <div class="sp-status"><div class="sp-big">–</div><div class="sp-msg" aria-live="polite">Press <b>Start</b>, then play.</div></div>
        <div class="sp-progress"></div>
      </div>
      <div class="fd-row sp-controls">
        <button class="tn-btn primary sp-go" type="button"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg><span>Start</span></button>
        <button class="tn-btn sp-hear" type="button" title="Hear the note it wants (Up, Down, Random)">▶ <span>Hear It</span></button>
        <button class="nf-setmic sp-setmic" type="button" title="Open Settings to choose the microphone" hidden>Choose your microphone in Settings</button>
        <label class="tn-opt" title="A short buzz when a note doesn't fit"><input type="checkbox" class="sp-buzz"><span>Buzz When Wrong</span></label>
        <label class="tn-opt" title="Show or hide the fretboard"><input type="checkbox" class="sp-showboard"><span>Show Fretboard</span></label>
        <span class="sp-level"><i></i></span>
      </div>
      <div class="fd-micpick sp-micpick" hidden></div>
      <div class="sp-stats"><div class="sp-score"></div><button class="cl-btn small sp-reset" type="button" title="Start the counts again from zero">Reset Stats</button></div>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);
  const board = window.FretBoard ? window.FretBoard.create({ frets: 15 }) : null;
  if (board) {
    board.el.classList.add('sp-board');
    $('.sp-boardbox').appendChild(board.el);
    board.onPick = (i) => toggleString(i);          // click a string to use it or not
  }

  // ----- What to play: the scale's notes on the chosen strings and frets -----
  const tuning = () => C.getTuning();
  const scaleOf = () => (S() && S().SCALES.find((x) => x.id === prefs.scale)) || { id: 'minpent', name: 'Minor Pentatonic', iv: [0, 3, 5, 7, 10] };
  const rootPc = () => ROOTS.indexOf(prefs.root) >= 0 ? ROOTS.indexOf(prefs.root) : 9;
  const inScale = (m) => scaleOf().iv.includes(((m - rootPc()) % 12 + 12) % 12);
  function chosenStrings() {
    const n = tuning().length;
    let s = Array.isArray(prefs.strings) ? prefs.strings.filter((i) => i >= 0 && i < n) : [];
    if (!s.length) s = [...Array(n).keys()];
    return s;
  }
  function frets() { const capo = C.getCapo(); return [Math.max(capo, Math.min(prefs.from, prefs.to) + capo), Math.min(15, Math.max(prefs.from, prefs.to) + capo)]; }
  /** Every place to play: [{ s, f, m }] on the chosen strings and frets, in the scale. */
  function places() {
    const t = tuning(), [lo, hi] = frets(), out = [];
    for (const s of chosenStrings()) for (let f = lo; f <= hi; f++) { const m = t[s] + f; if (inScale(m)) out.push({ s, f, m }); }
    return out;
  }
  /** The notes (pitches) to play, low to high, each once. */
  const pitches = () => [...new Set(places().map((p) => p.m))].sort((a, b) => a - b);
  const onStrings = (m) => { const t = tuning(), [lo, hi] = frets(); return chosenStrings().some((s) => m - t[s] >= lo && m - t[s] <= hi); };

  // ----- Settings -----
  const sel = (label, options, value, onChange, title) => {
    const w = h('label', 'fd-field'); if (title) w.title = title;
    const s = h('select', 'cl-select');
    options.forEach((o) => {
      if (o.group) { const g = h('optgroup'); g.label = o.group; o.items.forEach(([v, t]) => { const x = h('option', null, t); x.value = v; g.appendChild(x); }); s.appendChild(g); return; }
      const x = h('option', null, o[1]); x.value = o[0]; s.appendChild(x);
    });
    s.value = String(value);
    s.addEventListener('change', () => onChange(s.value));
    w.append(h('span', 'fd-lbl', label), s);
    return w;
  };
  function renderSetup() {
    const box = $('.sp-setup');
    box.textContent = '';
    const groups = {};
    ((S() && S().SCALES) || []).forEach((x) => { if (x.id !== 'chromatic') (groups[x.group] = groups[x.group] || []).push([x.id, x.name]); });
    const fretOpts = Array.from({ length: 16 }, (_, k) => [k, k === 0 ? 'Open' : String(k)]);
    box.append(
      sel('Root', ROOTS.map((r) => [r, pretty(r)]), prefs.root, (v) => { prefs.root = v; changed(); }),
      sel('Scale', Object.entries(groups).map(([g, items]) => ({ group: g, items })), prefs.scale, (v) => { prefs.scale = v; changed(); }),
      sel('Frets', fretOpts, prefs.from, (v) => { prefs.from = +v; changed(); }, 'From this fret …'),
      sel('to', fretOpts, prefs.to, (v) => { prefs.to = +v; changed(); }, '… to this fret'),
      sel('Play', [['free', 'Free (Any Order)'], ['up', 'Low To High'], ['down', 'High To Low'], ['random', 'Random Order']], prefs.mode, (v) => { prefs.mode = v; changed(); }, 'Free: any note of the scale. Low To High / High To Low: every note in order. Random: the note it shows.'),
    );
  }
  function renderStrings() {
    const box = $('.sp-strings');
    box.textContent = '';
    const t = tuning(), n = t.length, on = new Set(chosenStrings());
    box.appendChild(h('span', 'fd-lbl', 'Use Strings'));
    for (let i = n - 1; i >= 0; i--) {                 // string 1 (the highest) first
      const b = h('button', `sp-str${on.has(i) ? ' on' : ''}`, `${n - i}`);
      b.type = 'button'; b.title = `String ${n - i} (${pcName(t[i] + C.getCapo())}): click to use it or not`;
      b.appendChild(h('small', null, pcName(t[i])));
      b.addEventListener('click', () => toggleString(i));
      box.appendChild(b);
    }
    const q = (label, list, title) => { const b = h('button', 'cl-btn small sp-quick', label); b.type = 'button'; b.title = title; b.addEventListener('click', () => { prefs.strings = list; changed(); }); box.appendChild(b); };
    q('All', null, 'Every string');
    q('Low 3', [0, 1, 2].filter((i) => i < n), 'The three lowest (thickest) strings');
    q('High 3', [n - 3, n - 2, n - 1].filter((i) => i >= 0), 'The three highest (thinnest) strings');
  }
  function toggleString(i) {
    const n = tuning().length;
    const cur = new Set(Array.isArray(prefs.strings) && prefs.strings.length ? prefs.strings : [...Array(n).keys()]);
    if (cur.has(i)) { if (cur.size > 1) cur.delete(i); } else cur.add(i);
    prefs.strings = cur.size === n ? null : [...cur].sort((a, b) => a - b);
    changed();
  }
  function changed() { savePrefs(); resetRun(); render(); }

  // ----- The fretboard: the scale on your strings, the note it wants, what you played -----
  let target = null, lastPlayed = null, lastOk = true;
  function render() {
    renderSetup(); renderStrings();
    const t = tuning(), capo = C.getCapo(), inst = C.getInstrument();
    $('.sp-under .sp-tip').hidden = !prefs.board;
    $('.sp-boardbox').hidden = !prefs.board;
    $('.sp-inst').textContent = `Listening for: ${C.INSTRUMENTS ? (C.INSTRUMENTS.find((x) => x.id === inst) || {}).name || inst : inst} · ${t.map((m) => pcName(m)).join(' ')}${capo ? ` · Capo ${capo}` : ''} (the song’s Instrument, Tuning and Capo: change them on the row above the notes if yours differ)`;
    drawBoard();
    renderProgress();
  }
  function drawBoard() {
    if (!board) return;
    const t = tuning(), capo = C.getCapo();
    board.set({ notes: t, capo, instrument: C.getInstrument() });
    const on = new Set(chosenStrings());
    board.el.querySelectorAll('.fb-str').forEach((g) => g.classList.toggle('sp-off', !on.has(+g.getAttribute('data-i'))));
    const ps = places();
    const dots = ps.map((p) => ({ s: p.s, f: p.f, state: ((p.m - rootPc()) % 12 + 12) % 12 === 0 ? 'sp-root' : 'sp-note' }));
    if (target != null) ps.filter((p) => p.m === target).forEach((p) => dots.push({ s: p.s, f: p.f, main: true, state: 'sp-target' }));
    if (lastPlayed != null) {
      const where = window.FretBoard.positions(lastPlayed, t, capo, board.frets).filter((p) => on.has(p.s));
      (where.length ? where : window.FretBoard.positions(lastPlayed, t, capo, board.frets)).forEach((p) => dots.push({ s: p.s, f: p.f, main: true, state: lastOk ? 'ok' : 'sp-bad' }));
    }
    board.dots(dots);
  }

  // ----- A run: what's wanted next, and the score -----
  let seq = [], at = 0;
  // the counts: this time (since you opened it) and kept (all the time, and for each scale), until Reset
  const blank = () => ({ notes: 0, good: 0, outScale: 0, offStrings: 0, wrongNote: 0, streak: 0, best: 0, runs: 0 });
  let score = blank();
  let kept = { all: blank(), scales: {}, since: Date.now() };
  E.store.get('scaleStats').then((r) => { if (r && r.scaleStats && r.scaleStats.all) kept = r.scaleStats; }).catch(() => {});
  const saveKept = () => E.store.set({ scaleStats: kept }).catch(() => {});
  const scaleKey = () => `${prefs.root} ${prefs.scale}`;
  function count(field, ok) {
    const ks = kept.scales[scaleKey()] = kept.scales[scaleKey()] || blank();
    for (const c of [score, kept.all, ks]) {
      c[field]++;
      if (field === 'notes') continue;
      if (ok === true) { c.streak++; c.best = Math.max(c.best, c.streak); } else if (ok === false) c.streak = 0;
    }
  }
  function resetRun() {
    const p = pitches();
    seq = prefs.mode === 'up' ? p : prefs.mode === 'down' ? p.slice().reverse() : [];
    at = 0;
    target = prefs.mode === 'up' || prefs.mode === 'down' ? seq[0] ?? null : prefs.mode === 'random' ? randomTarget() : null;
    lastPlayed = null;
  }
  function randomTarget() { const p = pitches(); if (!p.length) return null; let m; do m = p[Math.floor(Math.random() * p.length)]; while (p.length > 1 && m === target); return m; }
  function renderProgress() {
    const box = $('.sp-progress');
    box.textContent = '';
    const sc = scaleOf();
    const label = `${pretty(prefs.root)} ${sc.name}`;
    if (!pitches().length) { box.textContent = `No notes of ${label} on those strings and frets: choose more strings or frets.`; box.classList.add('bad'); return; }
    box.classList.remove('bad');
    if (prefs.mode === 'up' || prefs.mode === 'down') {
      seq.forEach((m, k) => box.appendChild(h('span', `sp-chip${k < at ? ' done' : k === at ? ' next' : ''}`, octName(m))));
    } else if (prefs.mode === 'random') {
      box.append(h('span', 'sp-want', 'Play: '), h('b', 'sp-wantnote', target != null ? octName(target) : '–'));
    } else {
      box.textContent = `Play any note of ${label}: ${sc.iv.map((x) => pcName(rootPc() + x)).join(' ')}`;
    }
  }
  function line(c) {
    if (!c.notes) return 'nothing yet';
    return `${c.good} of ${c.notes} good (${Math.round((c.good / c.notes) * 100)}%)${c.outScale ? ` · ${c.outScale} not in the scale` : ''}${c.offStrings ? ` · ${c.offStrings} off your strings` : ''}${c.wrongNote ? ` · ${c.wrongNote} not the note it wanted` : ''} · best streak ${c.best}${c.runs ? ` · ${c.runs} run${c.runs === 1 ? '' : 's'} done` : ''}`;
  }
  function renderScore() {
    const box = $('.sp-score');
    box.textContent = '';
    const row = (label, text) => { const d = h('div', 'sp-statrow'); d.append(h('b', null, label), document.createTextNode(text)); box.appendChild(d); };
    row('This time: ', score.notes ? `${line(score)} · streak ${score.streak}` : 'nothing yet');
    row(`${pretty(prefs.root)} ${scaleOf().name}: `, line(kept.scales[scaleKey()] || blank()));
    row('All scales: ', `${line(kept.all)}${kept.since ? ` (since ${new Date(kept.since).toLocaleDateString()})` : ''}`);
  }
  function say(big, msg, kind) {
    $('.sp-big').textContent = big;
    $('.sp-big').className = `sp-big ${kind || ''}`;
    $('.sp-msg').innerHTML = msg;
  }
  // A note you played
  function heard(m) {
    lastPlayed = m;
    count('notes');
    const label = `${pretty(prefs.root)} ${scaleOf().name}`;
    let ok = true, why = '';
    if (!inScale(m)) { ok = false; count('outScale', false); why = `${pcName(m)} isn’t in ${label}.`; }
    else if (!onStrings(m)) { ok = false; count('offStrings', false); why = `${octName(m)} isn’t on the strings and frets you chose.`; }
    else if (target != null && m !== target) {
      ok = false; count('wrongNote', false);
      why = prefs.mode === 'random' ? `That was ${octName(m)}: it wanted ${octName(target)}.` : `That was ${octName(m)}: next is ${octName(target)}.`;
    }
    lastOk = ok;
    if (ok) {
      count('good', true);
      if (prefs.mode === 'up' || prefs.mode === 'down') {
        at++;
        if (at >= seq.length) { count('runs'); say(octName(m), `<b class="sp-yes">Done ✓</b> The whole scale, ${prefs.mode === 'up' ? 'low to high' : 'high to low'}! Go again.`, 'good'); at = 0; }
        else say(octName(m), `<b class="sp-yes">Good ✓</b> Next: ${octName(seq[at])}`, 'good');
        target = seq[at];
      } else if (prefs.mode === 'random') {
        target = randomTarget();
        say(octName(m), `<b class="sp-yes">Good ✓</b> Now play ${octName(target)}.`, 'good');
      } else say(octName(m), `<b class="sp-yes">In the scale ✓</b>`, 'good');
    } else {
      say(octName(m), `<b class="sp-no">✗</b> ${why}`, 'bad');
      if (prefs.buzz) buzz();
    }
    drawBoard(); renderProgress(); renderScore(); saveKept();
  }
  function buzz() {
    const s = sound(); if (!s) return;
    const ctx = s.ctx(), t = ctx.currentTime + 0.02;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 110;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    o.connect(lp); lp.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.25);
  }

  // ----- Listening: a new note each time the pitch settles on a different note, or after a fresh pluck -----
  let L = null;
  async function start() {
    if (L) return stop();
    const s0 = sound(); if (s0) s0.start();         // wake the sound now (a click), so the buzz can play later
    if (!pitches().length) { renderProgress(); return; }
    let stream;
    try {
      const id = MT() && MT().deviceId ? await MT().deviceId() : '';
      const opts = (d) => ({ audio: { deviceId: d ? { exact: d } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      try { stream = await navigator.mediaDevices.getUserMedia(opts(id)); } catch (e) { if (e && e.name === 'OverconstrainedError') stream = await navigator.mediaDevices.getUserMedia(opts('')); else throw e; }
    } catch (e) { syncMic(true); say('–', e && e.name === 'NotAllowedError' ? 'Chrome isn’t allowed to use the microphone: allow it in Settings (Microphone).' : 'Couldn’t open the microphone: check it in Settings.', 'bad'); return; }
    const ctx = new AudioContext();
    const an = ctx.createAnalyser(); an.fftSize = 8192;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize), half = new Float32Array(an.fftSize >> 1);
    let cand = null, count = 0, held = null, prevRms = 0, quiet = true;
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      let rms = 0; for (let i = 0; i < buf.length; i += 2) rms += buf[i] * buf[i];
      rms = Math.sqrt(rms / (buf.length / 2));
      $('.sp-level i').style.width = `${Math.min(100, Math.round(Math.sqrt(rms) * 220))}%`;
      const attack = rms > prevRms * 1.8 && rms > 0.02;           // a fresh pluck (the same note again counts)
      prevRms = rms * 0.6 + prevRms * 0.4;
      if (rms < 0.008) { quiet = true; cand = null; count = 0; return; }
      for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) * 0.5;
      const f = MT() && MT().detect(half, ctx.sampleRate / 2);
      if (!f) return;
      const m = Math.round(midiOf(f));
      if (attack) { held = null; count = 0; }
      if (m === cand) count++; else { cand = m; count = 1; }
      if (count >= 3 && (m !== held || quiet)) { held = m; quiet = false; heard(m); }
    };
    L = { ctx, stream, timer: setInterval(tick, 50) };
    $('.sp-go').classList.add('on'); $('.sp-go span').textContent = 'Stop';
    ov.classList.add('listening');
    const label = stream.getAudioTracks()[0] && stream.getAudioTracks()[0].label;
    say('–', `Listening${label ? ` to ${esc(label)}` : ''}: play ${prefs.mode === 'free' ? 'notes of the scale' : target != null ? octName(target) : 'the scale'}.`);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function stop() {
    if (!L) return;
    clearInterval(L.timer); L.stream.getTracks().forEach((t) => t.stop()); L.ctx.close().catch(() => {});
    L = null;
    $('.sp-go').classList.remove('on'); $('.sp-go span').textContent = 'Start';
    ov.classList.remove('listening');
    $('.sp-level i').style.width = '0';
  }
  function chooseMic(thenStart) {
    if (!MT() || !MT().pick) return;
    MT().pick($('.sp-micpick'), { visible: () => !ov.hidden, onUse: () => { if (thenStart || !L) start(); }, doneLabel: 'Use This One', onDone: () => { MT().closePicker($('.sp-micpick')); if (thenStart) start(); } });
  }
  $('.sp-go').addEventListener('click', start);
  // The microphone is chosen in Settings: until it is, a link there (it listens to the default one meanwhile)
  const syncMic = (missing) => { $('.sp-setmic').hidden = !(missing || (MT() && MT().chosen && !MT().chosen())); };
  $('.sp-setmic').addEventListener('click', () => { if (window.FretSettings) window.FretSettings.open(); });
  $('.sp-hear').addEventListener('click', () => {
    const s = sound(); if (!s) return;
    const t0 = s.start() + 0.03;
    if (target != null) { s.note(target, t0, 0.6, 1.6); return; }
    // Free: the scale on your strings, low to high
    pitches().slice(0, 16).forEach((m, k) => s.note(m, t0 + k * 0.33, 0.55, 0.6));
  });
  $('.sp-buzz').addEventListener('change', () => { prefs.buzz = $('.sp-buzz').checked; savePrefs(); if (prefs.buzz) { const s = sound(); if (s) s.start(); buzz(); } });
  $('.sp-showboard').addEventListener('change', () => { prefs.board = $('.sp-showboard').checked; savePrefs(); render(); });
  $('.sp-reset').addEventListener('click', () => {
    if (!confirmReset) { confirmReset = true; $('.sp-reset').textContent = 'Reset All Stats?'; setTimeout(() => { confirmReset = false; $('.sp-reset').textContent = 'Reset Stats'; }, 3000); return; }
    confirmReset = false; $('.sp-reset').textContent = 'Reset Stats';
    score = blank(); kept = { all: blank(), scales: {}, since: Date.now() }; saveKept(); renderScore();
    E.toast('Stats reset');
  });
  let confirmReset = false;

  // ----- Open / close -----
  function open() {
    E.closeMenus();
    ov.hidden = false;
    $('.sp-buzz').checked = prefs.buzz;
    $('.sp-showboard').checked = prefs.board !== false;
    resetRun(); render(); renderScore();
    say('–', 'Press <b>Start</b>, then play.');
    syncMic(false);
  }
  function close() { stop(); if (MT()) MT().closePicker($('.sp-micpick')); ov.hidden = true; }
  $('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  window.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  window.addEventListener('mygc:tuning-changed', () => { if (!ov.hidden) { resetRun(); render(); } });

  // Practice ▸ Scales (after Ear Training)
  const prev = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    if (prev) prev(menu);
    menu.appendChild(E.item({ html: `${ICON}<span>Scales</span>`, onPick: open }));
  };
  window.FretScalePractice = { open, close, heard, places, pitches };
})();
