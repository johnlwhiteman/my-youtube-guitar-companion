/* My YouTube Guitar Companion · Practice ▸ Ear Training
 *
 * It plays a note from anywhere on the instrument (without showing which). Answer with
 * the note buttons (or by typing the letter), or turn on Use Microphone and play or sing
 * it. A wrong answer can be tried again (as many tries as you choose); Show Me gives up.
 * Repeat plays the note once, a few times, or over and over until you get it.
 * Instrument (guitar, 7-string, ukulele, bass) and Notes (the 7 natural notes, or all 12).
 * It keeps score.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ALT = ['', 'D♭', '', 'D♯', '', '', 'G♭', '', 'G♯', '', 'A♯', ''];
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const octName = (m) => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
  const midiOf = (f) => 69 + 12 * Math.log2(f / 440);
  const sound = () => (window.FretStrums && window.FretStrums.sound) || null;
  const MT = () => window.FretMicTuner;

  const prefs = { inst: 'guitar', notes: 'natural', tries: 0, repeat: 1 };   // tries 0 = until you get it; repeat 0 = until you answer
  const savePrefs = () => E.store.set({ earPrefs2: { ...prefs } }).catch(() => {});
  E.store.get('earPrefs2').then((r) => { if (r && r.earPrefs2) Object.assign(prefs, r.earPrefs2); }).catch(() => {});
  // every note each instrument plays (MIDI), open strings to the 15th fret
  const RANGE = { guitar: [40, 79], guitar7: [35, 79], ukulele: [60, 84], bass: [28, 58] };
  const STD = { guitar: [40, 45, 50, 55, 59, 64], guitar7: [35, 40, 45, 50, 55, 59, 64], ukulele: [67, 60, 64, 69], bass: [28, 33, 38, 43] };

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 10.5 4c-1.3 1.4-2.5 2.2-2.5 4a3 3 0 0 1-5.5 1.6"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay et-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win et-win" role="dialog" aria-modal="true" aria-label="Ear Training">
    <div class="cl-head"><span class="cl-title">${ICON}Practice · Ear Training</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <div class="fd-row et-setup"></div>
      <div class="et-stage">
        <div class="et-big">?</div>
        <div class="et-result" aria-live="polite">Press <b>New Note</b>, listen, then answer.</div>
        <div class="fd-row et-play">
          <button class="tn-btn primary et-new" type="button"><svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>New Note</span></button>
          <button class="tn-btn et-again" type="button" disabled title="Hear it again (R)">↻ <span>Play Again</span></button>
          <button class="tn-btn et-reveal" type="button" disabled title="Give up and show the answer">Show Me</button>
          <label class="tn-opt et-micopt" title="Play or sing the note into the microphone (the note buttons still work too)"><input type="checkbox" class="et-mic"><span>Use Microphone</span></label>
          <button class="nf-setmic et-setmic" type="button" title="Open Settings to choose the microphone" hidden>Choose your microphone in Settings</button>
          <span class="et-heard"></span>
        </div>
      </div>
      <div class="et-answers" role="group" aria-label="Your answer"></div>
      <div class="fd-micpick et-micpick" hidden></div>
      <div class="nf-boardbox et-board"></div>
      <div class="et-score"></div>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);
  const board = window.FretBoard ? window.FretBoard.create({ frets: 15 }) : null;
  if (board) $('.et-board').appendChild(board.el);

  // ----- Settings: Instrument, Notes, Tries, Repeat -----
  const sel = (label, options, value, onChange, title) => {
    const w = h('label', 'fd-field'); if (title) w.title = title;
    const s = h('select', 'cl-select');
    options.forEach(([v, t]) => { const o = h('option', null, t); o.value = v; s.appendChild(o); });
    s.value = String(value);
    s.addEventListener('change', () => onChange(s.value));
    w.append(h('span', 'fd-lbl', label), s);
    return w;
  };
  function renderSetup() {
    const box = $('.et-setup');
    box.textContent = '';
    box.append(
      sel('Instrument', [['guitar', 'Guitar'], ['guitar7', 'Guitar (7 String)'], ['ukulele', 'Ukulele'], ['bass', 'Bass']], prefs.inst, (v) => { prefs.inst = v; savePrefs(); showBoard(answered ? target : null); }, 'The sound, and the notes it can play: anywhere on the instrument'),
      sel('Notes', [['natural', 'Natural Notes (C D E F G A B)'], ['all', 'All 12 Notes']], prefs.notes, (v) => { prefs.notes = v; savePrefs(); renderAnswers(); }),
      sel('Tries', [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [0, 'Until I Get It']], prefs.tries, (v) => { prefs.tries = +v; savePrefs(); }, 'How many answers you get for each note before it shows you'),
      sel('Repeat', [[1, 'Play Once'], [2, '2 Times'], [3, '3 Times'], [5, '5 Times'], [0, 'Until I Get It']], prefs.repeat, (v) => { prefs.repeat = +v; savePrefs(); }, 'How many times the note plays (it stops as soon as you get it)'),
    );
  }
  function renderAnswers() {
    const box = $('.et-answers');
    box.textContent = '';
    box.classList.toggle('twelve', prefs.notes === 'all');
    (prefs.notes === 'all' ? [...Array(12).keys()] : NATURAL).forEach((pc) => {
      const b = h('button', `et-ans${NATURAL.includes(pc) ? '' : ' sharp'}`, ALT[pc] ? `${NAMES[pc]} / ${ALT[pc]}` : NAMES[pc]);
      b.type = 'button'; b.dataset.pc = String(pc);
      b.disabled = target == null || answered || wrongs.has(pc);
      if (wrongs.has(pc)) b.classList.add('was');
      b.addEventListener('click', () => answer(pc));
      box.appendChild(b);
    });
  }
  function showBoard(m) {
    if (!board) return;
    const t = STD[prefs.inst] || STD.guitar;
    board.set({ notes: t, capo: 0, instrument: prefs.inst });
    board.dots(m == null ? [] : window.FretBoard.positions(m, t, 0, board.frets).map((d) => ({ ...d, main: true, state: 'ok' })));
  }

  // ----- A round -----
  let target = null, answered = false, last = null, wrongs = new Set(), tried = 0;
  let repeatT = 0, plays = 0, quietUntil = 0;
  const score = { right: 0, notes: 0, firstTry: 0, streak: 0, best: 0, gaveUp: 0 };
  function pickNote() {
    const [lo, hi] = RANGE[prefs.inst] || RANGE.guitar;
    const ok = [];
    for (let m = lo; m <= hi; m++) if (prefs.notes === 'all' || NATURAL.includes(m % 12)) ok.push(m);
    let m;
    do m = ok[Math.floor(Math.random() * ok.length)]; while (ok.length > 1 && m === last);
    return m;
  }
  const GAP = 2.6;                                   // seconds between repeats
  function playOnce() {
    const s = sound(); if (!s || target == null) return;
    s.setInstrument(prefs.inst);
    s.stop();
    s.note(target, s.start() + 0.05, 0.6, 1.8);
    plays++;
    quietUntil = performance.now() + 1900;           // the microphone doesn't count its own note
  }
  function startRepeats() {
    clearTimeout(repeatT);
    plays = 0;
    const go = () => {
      if (target == null || answered || ov.hidden) return;
      playOnce();
      if (prefs.repeat === 0 || plays < prefs.repeat) repeatT = setTimeout(go, GAP * 1000);
    };
    go();
  }
  function newNote() {
    target = pickNote(); last = target; answered = false; wrongs = new Set(); tried = 0;
    $('.et-big').textContent = '?';
    $('.et-big').className = 'et-big';
    $('.et-result').innerHTML = 'Which note is it?';
    $('.et-again').disabled = false; $('.et-reveal').disabled = false;
    showBoard(null);
    renderAnswers();
    startRepeats();
  }
  // All-time counts (Practice ▸ Practice Stats)
  let kept = { notes: 0, right: 0, firstTry: 0, best: 0, since: Date.now() };
  E.store.get('earStats').then((r) => { const k = r && r.earStats; if (k && typeof k === 'object') kept = { ...kept, ...k }; }).catch(() => {});
  function finish(right) {
    kept.notes++; if (right) { kept.right++; if (tried === 1) kept.firstTry++; }
    kept.best = Math.max(kept.best || 0, score.best);
    E.store.set({ earStats: kept }).catch(() => {});
    answered = true;
    clearTimeout(repeatT);
    $('.et-big').textContent = octName(target);
    $('.et-reveal').disabled = true;
    ov.querySelectorAll('.et-ans').forEach((b) => { b.disabled = true; b.classList.toggle('is', +b.dataset.pc === target % 12); });
    showBoard(target);
    renderScore();
  }
  function answer(pc, how) {
    if (target == null || answered || wrongs.has(pc)) return;
    tried++;
    const right = pc === target % 12;
    if (right) {
      score.notes++; score.right++; if (tried === 1) score.firstTry++; score.streak++; score.best = Math.max(score.best, score.streak);
      $('.et-big').className = 'et-big right';
      $('.et-result').innerHTML = `<b class="et-ok">Correct ✓</b> It was ${octName(target)}${tried > 1 ? ` (try ${tried})` : ''}${how ? ` · heard ${how}` : ''}.`;
      finish(true);
      return;
    }
    wrongs.add(pc);
    score.streak = 0;
    const left = prefs.tries === 0 ? Infinity : prefs.tries - tried;
    if (left <= 0) {
      score.notes++;
      $('.et-big').className = 'et-big wrong';
      $('.et-result').innerHTML = `<b class="et-no">Not quite.</b> You said ${NAMES[pc]}${how ? ` (heard ${how})` : ''}; it was <b>${octName(target)}</b>.`;
      finish(false);
      ov.querySelectorAll('.et-ans').forEach((b) => b.classList.toggle('was', +b.dataset.pc === pc));
      return;
    }
    $('.et-result').innerHTML = `<b class="et-no">Not ${NAMES[pc]}</b>${how ? ` (heard ${how})` : ''}. Try again${left === Infinity ? '' : ` (${left} ${left === 1 ? 'try' : 'tries'} left)`}.`;
    renderAnswers();
    if (prefs.repeat !== 0) { clearTimeout(repeatT); setTimeout(() => { if (!answered) playOnce(); }, 500); }   // hear it again
  }
  function reveal() {
    if (target == null || answered) return;
    score.notes++; score.gaveUp++; score.streak = 0;
    $('.et-big').className = 'et-big shown';
    $('.et-result').innerHTML = `It was <b>${octName(target)}</b>.`;
    finish(false);
  }
  function renderScore() {
    const s = score;
    $('.et-score').textContent = s.notes ? `${s.right} of ${s.notes} right (${Math.round((s.right / s.notes) * 100)}%) · ${s.firstTry} first try${s.gaveUp ? ` · ${s.gaveUp} shown` : ''} · streak ${s.streak} · best ${s.best}` : '';
  }
  $('.et-new').addEventListener('click', newNote);
  $('.et-again').addEventListener('click', () => { if (target != null) playOnce(); });
  $('.et-reveal').addEventListener('click', reveal);

  // ----- Use Microphone: play or sing the note (the buttons still work) -----
  let mic = null;
  async function micOn() {
    if (mic) return true;
    let stream;
    try {
      const id = MT() && MT().deviceId ? await MT().deviceId() : '';
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { ideal: id } : undefined, echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    } catch (_) {
      syncMic(true);
      heard('Couldn’t open the microphone: check it in Settings.', true);
      return false;
    }
    const ctx = new AudioContext();
    const an = ctx.createAnalyser(); an.fftSize = 8192;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize), half = new Float32Array(an.fftSize >> 1);
    let same = 0, lastPc = -1, waitQuiet = false;
    const tick = () => {
      if (target == null || answered || performance.now() < quietUntil) { same = 0; return; }
      an.getFloatTimeDomainData(buf);
      for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) * 0.5;
      const f = MT() && MT().detect(half, ctx.sampleRate / 2);
      if (!f) { same = 0; waitQuiet = false; return; }
      if (waitQuiet) return;                          // the same note still ringing after a wrong answer
      const m = Math.round(midiOf(f)), pc = ((m % 12) + 12) % 12;
      heard(`Hearing ${octName(m)} (${f.toFixed(0)} Hz)`);
      same = pc === lastPc ? same + 1 : 1; lastPc = pc;
      if (same >= 4 && !wrongs.has(pc)) { same = 0; waitQuiet = true; answer(pc, octName(m)); }
    };
    mic = { ctx, stream, timer: setInterval(tick, 90) };
    heard('Listening: play or sing the note.');
    return true;
  }
  function micOff() {
    if (!mic) return;
    clearInterval(mic.timer); mic.stream.getTracks().forEach((t) => t.stop()); mic.ctx.close().catch(() => {});
    mic = null; heard('');
  }
  // The microphone is chosen in Settings: until it is, a link there (it listens to the default one meanwhile)
  function syncMic(missing) { $('.et-setmic').hidden = !(missing || (MT() && MT().chosen && !MT().chosen())); }
  $('.et-setmic').addEventListener('click', () => { if (window.FretSettings) window.FretSettings.open(); });
  $('.et-mic').addEventListener('change', async () => { if ($('.et-mic').checked) { if (!(await micOn())) $('.et-mic').checked = false; } else micOff(); });
  const heard = (t, bad) => { const el = $('.et-heard'); el.textContent = t || ''; el.classList.toggle('bad', !!bad); };

  // ----- Open / close, keys -----
  function open() {
    E.closeMenus();
    ov.hidden = false;
    renderSetup(); renderAnswers(); showBoard(target != null && answered ? target : null); renderScore(); syncMic(false);
    $('.et-new').focus();
  }
  function close() {
    clearTimeout(repeatT); micOff(); $('.et-mic').checked = false;
    if (MT()) MT().closePicker($('.et-micpick'));
    const s = sound(); if (s) { s.stop(); s.setInstrument(null); }
    ov.hidden = true;
  }
  $('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (k === 'n' || e.key === ' ') { e.preventDefault(); newNote(); }
    else if (k === 'r') { e.preventDefault(); if (target != null) playOnce(); }
    else if (/^[a-g]$/.test(k) && target != null && !answered) { e.preventDefault(); const pc = LETTER[k]; answer(e.shiftKey ? (pc + 1) % 12 : pc); }
  });
  window.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  // Practice ▸ Ear Training (after Strumming)
  const prev = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    if (prev) prev(menu);
    menu.appendChild(E.item({ html: `${ICON}<span>Ear Training</span>`, onPick: open }));
  };
  window.FretEarTraining = { open, close, answer };
})();
