/* My YouTube Guitar Companion · Tuner (the section under the Metronome)
 *
 * Laid out like Loops and Metronome: the arrow shows/hides the controls, then
 * TUNER and its On/Off switch. It plays each string of the tuning picked on the
 * row below (Guitar, Guitar 7, Bass, Ukulele), with the capo, to tune by ear:
 *   String  sounds like the string being plucked (Repeat plucks it again).
 *   Tone    a steady note that keeps going until you stop it.
 *   Loop    goes through every string in turn, over and over: each one held
 *           (Tone) or plucked a few times (String), with a pause between them.
 *
 * The string sound is made with plucked-string synthesis (Karplus–Strong): a
 * short burst of noise goes round a delay line one wavelength long and fades
 * like a real string. The delay is set to a fraction of a sample (all-pass
 * filter), so the pitch is right to well under a cent: this is a tuner.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const L = window.FretChordLib;
  if (!E || !C || !L) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const noteOf = (m) => NOTE[((m % 12) + 12) % 12];
  const octOf = (m) => Math.floor(m / 12) - 1;
  const nameOf = (m) => `${noteOf(m)}${octOf(m)}`;
  // gap: seconds between strings when looping; hold: seconds each tone lasts;
  // plucks: times each string is plucked.
  let prefs = { sound: 'string', a4: 440, volume: 0.8, repeat: false, gap: 1, hold: 3, plucks: 2 };
  const LIMITS = { gap: [0, 10, 0.5], hold: [0.5, 20, 0.5], plucks: [1, 10, 1], a4: [415, 466, 1] };
  const freqOf = (m) => prefs.a4 * Math.pow(2, (m - 69) / 12);

  // ---------------------------------------------------------------------------
  // The string sound
  // ---------------------------------------------------------------------------
  // How each instrument's strings sound: how long they ring (seconds to fade
  // out), how bright the pluck is (0 dull … 1 bright), where it's plucked.
  const VOICE = {
    guitar: { ring: 6, bright: 0.85, at: 0.14 },
    guitar7: { ring: 6, bright: 0.85, at: 0.14 },
    bass: { ring: 8, bright: 0.45, at: 0.2 },
    ukulele: { ring: 3.2, bright: 0.4, at: 0.18 },   // nylon
  };
  /** A plucked string at `freq` Hz, `secs` long, as samples. */
  function pluck(sr, freq, secs, voice) {
    const P = sr / freq;                 // samples per wave
    // The loop: delay N + averaging filter (½ sample) + all-pass (frac).
    let N = Math.floor(P - 0.5), frac = P - 0.5 - N;
    if (frac < 0.1) { N -= 1; frac += 1; }
    const C1 = (1 - frac) / (1 + frac);
    // Fade: the level after one trip round the loop, for -60 dB after `ring` s
    // (low strings ring longer than high ones).
    const ring = voice.ring * Math.min(1.6, Math.max(0.55, Math.pow(196 / freq, 0.35)));
    const rho = Math.min(0.99995, Math.pow(10, -3 / (freq * ring)));
    // Excitation: noise, softened for a dull string, minus a delayed copy (where it's plucked).
    const ex = new Float64Array(N);
    let seed = 12345, lp = 0;
    const soft = 1 - 0.85 * (1 - voice.bright);
    for (let i = 0; i < N; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      lp += soft * ((seed / 0x3fffffff - 1) - lp);
      ex[i] = lp;
    }
    const k = Math.max(1, Math.round(N * voice.at));
    const line = new Float64Array(N);
    let mean = 0;
    for (let i = 0; i < N; i++) { line[i] = ex[i] - (i >= k ? ex[i - k] : 0); mean += line[i]; }
    mean /= N;
    for (let i = 0; i < N; i++) line[i] -= mean;
    const n = Math.round(secs * sr);
    const out = new Float32Array(n);
    let idx = 0, prev = 0, apX = 0, apY = 0, peak = 1e-9;
    for (let i = 0; i < n; i++) {
      const x = line[idx];
      const avg = 0.5 * (x + prev); prev = x;
      const ap = C1 * avg + apX - C1 * apY; apX = avg; apY = ap;
      line[idx] = ap * rho;
      idx = idx + 1 === N ? 0 : idx + 1;
      out[i] = x;
      const a = x < 0 ? -x : x; if (a > peak) peak = a;
    }
    const g = 0.8 / peak, fadeN = Math.round(sr * 0.05);
    for (let i = 0; i < n; i++) out[i] *= g * (i > n - fadeN ? (n - i) / fadeN : 1);
    return out;
  }

  let ctx = null, master = null;
  function audio() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = prefs.volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    armSleep();
    return ctx;
  }
  // Let the sound card rest: after 20 s with nothing playing, the audio is suspended (it wakes on the next sound).
  let sleepT = 0;
  function armSleep() {
    clearTimeout(sleepT);
    sleepT = setTimeout(() => { if (!ctx) return; if ((looping || current >= 0 || kOn || kAuto !== 'off')) armSleep(); else ctx.suspend().catch(() => {}); }, 20000);
  }
  // Plucked-string sounds, the most recent few kept (each is a few seconds of audio)
  const cache = new Map();
  function stringBuffer(m, inst) {
    const voice = VOICE[inst] || VOICE.guitar;
    const secs = Math.min(9, voice.ring * 1.2);
    const key = `${m}|${prefs.a4}|${inst}|${ctx.sampleRate}`;
    if (cache.has(key)) { const b = cache.get(key); cache.delete(key); cache.set(key, b); return b; }   // most recent last
    {
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      const data = pluck(ctx.sampleRate, freqOf(m), secs, voice);
      const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.copyToChannel(data, 0);
      cache.set(key, buf);
    }
    return cache.get(key);
  }
  // A steady tone: the note plus a few soft overtones (easier to hear on small
  // speakers, especially the bass's low notes).
  let wave = null;
  function toneWave() {
    if (!wave) wave = ctx.createPeriodicWave(new Float32Array([0, 1, 0.45, 0.22, 0.12, 0.06, 0.03]), new Float32Array(7));
    return wave;
  }

  // What's sounding now, so it can be stopped (with a short fade, no click).
  let voices = [];
  function silence(fade = 0.04) {
    if (!ctx) return;
    const t = ctx.currentTime;
    voices.forEach(({ src, gain }) => {
      try {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.setTargetAtTime(0, t, fade);
        src.stop(t + fade * 8);
      } catch (_) {}
    });
    voices = [];
  }
  /** Pluck string `m` once. */
  function pluckNow(m, delay = 0, level = 1) {
    audio();
    const t = ctx.currentTime + 0.01 + delay;
    const inst = C.getInstrument();
    const src = ctx.createBufferSource();
    src.buffer = stringBuffer(m, inst);
    const body = ctx.createBiquadFilter();   // a little body: take the harsh top off
    body.type = 'lowpass'; body.frequency.value = inst === 'ukulele' ? 3500 : inst === 'bass' ? 2500 : 6000;
    const gain = ctx.createGain();
    gain.gain.value = level;
    src.connect(body); body.connect(gain); gain.connect(master);
    src.start(t);
    voices.push({ src, gain });
  }
  /** Start a steady tone on `m`; it keeps going until silence(). */
  function toneOn(m, level = 0.6) {
    audio();
    const t = ctx.currentTime + 0.01;
    const src = ctx.createOscillator();
    src.setPeriodicWave(toneWave());
    src.frequency.value = freqOf(m);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.05);
    src.connect(gain); gain.connect(master);
    src.start(t);
    voices.push({ src, gain });
  }

  // ---------------------------------------------------------------------------
  // The section
  // ---------------------------------------------------------------------------
  const FORK = '<svg viewBox="0 0 24 24" class="tn-icon"><path d="M9 2v8a3 3 0 0 0 6 0V2"/><path d="M12 13v9"/><path d="M19 5.5c1 1 1.6 2.4 1.6 3.9M20.6 3c1.6 1.6 2.6 3.9 2.6 6.4" class="tn-waves"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg>';
  const STOP = '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
  const step = (key, label, unit, title) => `
    <span class="tn-step" data-key="${key}" title="${title}">
      <span class="tn-step-lbl">${label}</span>
      <button data-dir="-1" aria-label="Less">−</button><input type="text" inputmode="decimal" aria-label="${label}"><span class="tn-unit">${unit}</span><button data-dir="1" aria-label="More">+</button>
    </span>`;
  const section = h('section', 'metro tuner collapsed');
  section.id = 'tuner';
  section.setAttribute('aria-label', 'Tuner');
  section.innerHTML = `
    <div class="mt-head">
      <button class="lp-collapse" id="tnCollapse" title="Show/Hide Tuner Controls" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
      <span class="lp-title mt-title" id="tnTitle">Tuner</span>
      <button class="lp-mini-switch lp-loop-toggle mt-switch" id="tnOn" role="switch" aria-checked="false" title="Tuner On/Off (plays the string you picked last)">
        <span class="lp-switch" aria-hidden="true"></span><span id="tnOnLabel">Off</span>
      </button>
      <span class="tn-now" aria-live="polite"></span>
    </div>
    <div class="mt-row tn-rows">
      <div class="tn-strings" role="group" aria-label="Strings"></div>
      <div class="tn-capo-note" hidden></div>
      <div class="tn-bar">
        <div class="tn-seg" role="radiogroup" aria-label="Sound">
          <button data-sound="string" role="radio" title="Sounds like the string, plucked (T)">String</button>
          <button data-sound="tone" role="radio" title="A steady note that keeps going until you stop it (T)">Tone</button>
        </div>
        <button class="tn-btn tn-ic tn-repeat" aria-pressed="false" title="Repeat: pluck the string again every few seconds until you stop it (R)"><svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg></button>
        <span class="tn-div" aria-hidden="true"></span>
        <button class="tn-btn tn-loopbtn" title="Loop strings: every string in turn, low to high, over and over (L)">${PLAY}<span>Loop</span></button>
        ${step('gap', 'Pause', 's', 'Loop: silence between one string and the next (seconds)')}
        ${step('hold', 'Hold', 's', 'Loop: how long each tone sounds (seconds)')}
        ${step('plucks', 'Plucks', '×', 'Loop: how many times each string is plucked')}
        <span class="tn-div" aria-hidden="true"></span>
        <span class="tn-a4" title="Concert pitch: the A above middle C (Hz)">
          <span class="tn-lbl">A4</span>
          <button data-a4="-1" aria-label="Lower">−</button><input class="tn-a4in" type="text" inputmode="numeric" aria-label="A4 in hertz"><span class="tn-hz">Hz</span><button data-a4="1" aria-label="Higher">+</button>
        </span>
        <label class="tn-vol" title="Volume (Tuner and Key Finder)"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg><input type="range" min="0" max="100" aria-label="Volume"></label>
      </div>
    </div>`;
  const metroEl = document.getElementById('metro');
  if (metroEl) metroEl.after(section); else document.body.prepend(section);
  const $o = (sel) => section.querySelector(sel);
  const stringsEl = $o('.tn-strings');

  // The notes the strings sound, with the capo on (lowest string first).
  const notes = () => C.getTuning().map((m) => m + C.getCapo());
  const stringNo = (i, n) => n - i;   // string 1 is the highest
  const isTone = () => prefs.sound === 'tone';

  let current = -1;        // string sounding now (lowest = 0), or -1
  let looping = false;     // Loop strings is running
  let last = 0;            // the string picked last (the switch plays it)
  let timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function renderStrings() {
    const t = C.getTuning(), capo = C.getCapo(), n = t.length;
    if (last >= n) last = 0;
    stringsEl.textContent = '';
    stringsEl.style.setProperty('--n', n);
    t.forEach((open, i) => {
      const m = open + capo;
      const b = h('button', 'tn-string');
      b.dataset.i = String(i);
      const f = freqOf(m);
      b.title = `String ${stringNo(i, n)}: ${nameOf(m)}, ${f.toFixed(2)} Hz` + (capo ? ` (open ${nameOf(open)}, capo ${capo})` : '') + ` · key ${stringNo(i, n)}`;
      const note = h('span', 'tn-note', noteOf(m));
      note.appendChild(h('sub', 'tn-oct', String(octOf(m))));
      b.append(h('span', 'tn-no', String(stringNo(i, n))), note, h('span', 'tn-hzv', `${f < 100 ? f.toFixed(2) : f.toFixed(1)} Hz`), h('span', 'tn-wire'));
      b.style.setProperty('--thick', `${(1 + (n - 1 - i) * 0.5).toFixed(1)}px`);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => (current === i && !looping ? stop() : playOne(i)));
      stringsEl.appendChild(b);
    });
    const note = $o('.tn-capo-note');
    note.hidden = !capo;
    note.textContent = capo ? `Capo ${capo}: each string sounds ${capo} fret${capo === 1 ? '' : 's'} higher than open.` : '';
    mark();
  }
  function mark() {
    stringsEl.classList.toggle('sustain', isTone());
    stringsEl.querySelectorAll('.tn-string').forEach((b) => {
      const on = +b.dataset.i === current;
      if (b.classList.contains('on') && on) {     // re-pluck: shake the wire again
        const w = b.querySelector('.tn-wire'); w.style.animation = 'none'; void w.offsetWidth; w.style.animation = '';
      }
      b.classList.toggle('on', on);
      b.classList.toggle('last', +b.dataset.i === last && current < 0 && !looping);
    });
    const n = notes();
    const live = current >= 0 || looping;
    $o('.tn-now').textContent = current >= 0 ? `${looping ? 'Loop · ' : ''}String ${stringNo(current, n.length)} · ${nameOf(n[current])}` : (looping ? 'Loop · …' : '');
    section.classList.toggle('on', live);
    $o('#tnOn').setAttribute('aria-checked', String(live));
    $o('#tnOnLabel').textContent = live ? 'On' : 'Off';
    const lb = $o('.tn-loopbtn');
    lb.classList.toggle('on', looping);
    lb.innerHTML = `${looping ? STOP : PLAY}<span>Loop</span>`;
    lb.setAttribute('aria-pressed', String(looping));
  }
  function fmtNum(v) { return Number.isInteger(v) ? String(v) : v.toFixed(1); }
  function renderControls() {
    section.querySelectorAll('[data-sound]').forEach((b) => {
      const on = b.dataset.sound === prefs.sound;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
    });
    // Tone keeps going by itself, so Repeat is only for String.
    const rep = $o('.tn-repeat');
    rep.setAttribute('aria-pressed', String(prefs.repeat && !isTone()));
    rep.disabled = isTone();
    rep.title = isTone() ? 'Repeat is for String (a tone keeps going by itself)' : 'Repeat: pluck the string again every few seconds until you stop it (R)';
    const a4 = $o('.tn-a4in');
    if (document.activeElement !== a4) a4.value = String(prefs.a4);
    $o('.tn-vol input').value = String(Math.round(prefs.volume * 100));
    section.querySelectorAll('.tn-step').forEach((s) => {
      const k = s.dataset.key, input = s.querySelector('input');
      if (document.activeElement !== input) input.value = fmtNum(prefs[k]);
    });
    // Hold is for Tone, Plucks for String.
    section.querySelector('.tn-step[data-key="hold"]').hidden = !isTone();
    section.querySelector('.tn-step[data-key="plucks"]').hidden = isTone();
  }

  // ---------------------------------------------------------------------------
  // Playing
  // ---------------------------------------------------------------------------
  const pluckEvery = () => (C.getInstrument() === 'bass' ? 2.4 : C.getInstrument() === 'ukulele' ? 1.4 : 1.8);
  function stop() {
    clearTimers();
    silence();
    looping = false;
    current = -1;
    mark();
  }
  // The Key Finder (below) and the Tuner share the speakers: one at a time.
  let otherStop = () => {};
  function quietTuner() { clearTimers(); looping = false; current = -1; mark(); }
  /** Play one string: a tone that keeps going, or a pluck (again and again with Repeat). */
  function playOne(i) {
    const n = notes();
    if (i < 0 || i >= n.length) return;
    otherStop();
    clearTimers();
    silence(0.01);
    looping = false;
    current = i;
    last = i;
    const m = n[i];
    if (isTone()) { toneOn(m); mark(); return; }
    pluckNow(m);
    mark();
    const every = (pluckEvery() + 0.9) * 1000;
    const again = () => {
      if (current !== i || looping) return;
      if (!prefs.repeat) { current = -1; mark(); return; }
      silence(0.06);
      pluckNow(m);
      mark();
      later(again, every);
    };
    later(again, prefs.repeat ? every : pluckEvery() * 1400);
  }
  /** Loop strings: each string in turn (low to high), held or plucked, a pause between, round and round. */
  function startLoop() {
    otherStop();
    clearTimers();
    silence(0.01);
    looping = true;
    let i = 0;
    const next = () => {
      if (!looping) return;
      const n = notes();
      if (i >= n.length) i = 0;
      current = i;
      const m = n[i];
      let dur;
      if (isTone()) {
        toneOn(m);
        dur = prefs.hold;
        mark();
      } else {
        const every = pluckEvery();
        for (let k = 0; k < prefs.plucks; k++) later(() => { if (looping && current === i) { silence(0.06); pluckNow(m); mark(); } }, k * every * 1000);
        dur = prefs.plucks * every;
      }
      later(() => {
        if (!looping) return;
        silence(isTone() ? 0.05 : 0.15);
        if (prefs.gap > 0) { current = -1; mark(); }
        i++;
        later(next, prefs.gap * 1000);
      }, dur * 1000);
    };
    next();
  }

  // ---------------------------------------------------------------------------
  // Controls
  // ---------------------------------------------------------------------------
  section.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => {
    if (prefs.sound === b.dataset.sound) return;
    prefs.sound = b.dataset.sound; savePrefs(); renderControls();
    if (looping) startLoop();
    else if (current >= 0) playOne(current);
    else mark();
  }));
  $o('.tn-repeat').addEventListener('click', () => {
    if (isTone()) return;
    prefs.repeat = !prefs.repeat; savePrefs(); renderControls();
    if (current >= 0 && !looping) playOne(current);
  });
  $o('.tn-loopbtn').addEventListener('click', () => (looping ? stop() : startLoop()));

  function setPref(key, v) {
    const [lo, hi, stp] = LIMITS[key];
    if (!Number.isFinite(v)) { renderControls(); return; }
    prefs[key] = Math.max(lo, Math.min(hi, Math.round(v / stp) * stp));
    savePrefs(); renderControls();
    if (key === 'a4') { renderStrings(); if (looping) startLoop(); else if (current >= 0) playOne(current); if (typeof kChange === 'function') kChange(); }
  }
  function wireNumber(input, key, onStep) {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); input.value = fmtNum(prefs[key]); input.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); onStep(e.key === 'ArrowUp' ? 1 : -1); input.select(); }
    });
    input.addEventListener('blur', () => setPref(key, parseFloat(input.value)));
  }
  section.querySelectorAll('.tn-step').forEach((s) => {
    const key = s.dataset.key;
    const bump = (d) => setPref(key, prefs[key] + d * LIMITS[key][2]);
    s.querySelectorAll('button[data-dir]').forEach((b) => b.addEventListener('click', () => bump(+b.dataset.dir)));
    wireNumber(s.querySelector('input'), key, bump);
  });
  section.querySelectorAll('[data-a4]').forEach((b) => b.addEventListener('click', () => setPref('a4', prefs.a4 + +b.dataset.a4)));
  wireNumber($o('.tn-a4in'), 'a4', (d) => setPref('a4', prefs.a4 + d));
  const vol = $o('.tn-vol input');
  vol.addEventListener('input', () => {
    prefs.volume = +vol.value / 100;
    if (master) master.gain.setTargetAtTime(prefs.volume, ctx.currentTime, 0.02);
  });
  vol.addEventListener('change', savePrefs);

  // The switch: On plays the string you picked last; Off stops everything.
  $o('#tnOn').addEventListener('click', () => { if (current >= 0 || looping) stop(); else playOne(last); });

  // Show / hide the controls (like Loops and Metronome): the arrow, or the title. Remembered.
  function setOpen(v, save = true) {
    section.classList.toggle('collapsed', !v);
    $o('#tnCollapse').setAttribute('aria-expanded', String(v));
    if (save) E.store.set({ tunerOpen: v }).catch(() => {});
  }
  const isOpen = () => !section.classList.contains('collapsed');
  $o('#tnCollapse').addEventListener('click', () => setOpen(!isOpen()));
  $o('#tnTitle').addEventListener('click', () => setOpen(!isOpen()));

  // Keys, while you're in the Tuner: 1–7 play that string (1 = the highest),
  // ← → the next string, Space on/off, R repeat, T string/tone, L loop strings.
  section.tabIndex = -1;
  section.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = notes().length;
    if (/^[1-9]$/.test(e.key) && +e.key <= n) { e.preventDefault(); playOne(n - +e.key); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const from = current >= 0 ? current : last;
      playOne(Math.max(0, Math.min(n - 1, from + (e.key === 'ArrowRight' ? 1 : -1))));
    }
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $o('#tnOn').click(); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); if (!isTone()) $o('.tn-repeat').click(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); section.querySelector(`[data-sound="${isTone() ? 'string' : 'tone'}"]`).click(); }
    else if (e.key === 'l' || e.key === 'L') { e.preventDefault(); $o('.tn-loopbtn').click(); }
  });
  // Clicking in the Tuner (not on a field) puts the keys there.
  section.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) setTimeout(() => section.focus({ preventScroll: true }), 0); });

  /** Show the Tuner (Tools ▸ Tuner, the tuning-fork button). */
  function open() {
    E.closeMenus();
    if (window.FretPanels) window.FretPanels.show('tuner');   // shown (if hidden) and open
    setOpen(true);
    section.scrollIntoView({ block: 'nearest' });
    section.focus({ preventScroll: true });
  }
  // Another instrument, tuning or capo: new strings.
  window.addEventListener('mygc:tuning-changed', () => {
    const wasLooping = looping, was = current;
    clearTimers();
    if (wasLooping || was >= 0) silence(0.02);       // (the Key Finder keeps playing)
    looping = false; current = -1;
    renderStrings();
    if (wasLooping) startLoop(); else if (was >= 0) playOne(Math.min(was, notes().length - 1));
  });


  // ===========================================================================
  // Key Finder (its own small window: Tools ▸ Key Finder)
  // Twelve notes. Click one to hear it, and keep it going while the song
  // plays; when it sits right with the music, that's the song's root (its key).
  // Or let it play every note in turn.
  // ===========================================================================
  const PCS = [['C', 0], ['C♯', 1], ['D', 0], ['E♭', 1], ['E', 0], ['F', 0], ['F♯', 1], ['G', 0], ['A♭', 1], ['A', 0], ['B♭', 1], ['B', 0]];
  // hold: seconds on each note when playing them in turn; gap: seconds of silence between
  let kp = { pc: 9, oct: 3, sound: 'tone', hold: 4, gap: 1 };   // A3, a steady note
  let kOn = false, kTimers = [];
  // Playing every note in turn: 'off' · 'run' · 'paused'
  let kAuto = 'off', kAutoTimer = 0;
  const kLater = (fn, ms) => { kTimers.push(setTimeout(fn, ms)); };
  const kfSection = h('section', 'metro tuner keyfinder');
  kfSection.id = 'keyfinder';
  kfSection.hidden = true;
  kfSection.setAttribute('aria-label', 'Key Finder');
  const stepBox = (cls, lbl, unit, title, label) => `<span class="tn-step ${cls}" title="${title}">${lbl ? `<span class="tn-step-lbl">${lbl}</span>` : ''}<button data-d="-1" aria-label="Less">−</button><input type="text" inputmode="numeric" aria-label="${label}" readonly>${unit ? `<span class="tn-unit">${unit}</span>` : ''}<button data-d="1" aria-label="More">+</button></span>`;
  kfSection.innerHTML = `
    <div class="mt-head kf-top">
      <span class="kf-grip" aria-hidden="true" title="Drag to move"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/></svg></span>
      <div class="kf-keys" role="group" aria-label="Notes: click one to hear it, again to stop">
        ${PCS.map(([name, black], pc) => `<button class="kf-key${black ? ' black' : ''}" data-pc="${pc}" title="${name}: click to hear it, again to stop">${name}</button>`).join('')}
      </div>
    </div>
    <div class="mt-row kf-row">
      ${stepBox('kf-oct', 'Octave', '', 'Octave (↑ ↓)', 'Octave')}
      <div class="tn-seg" role="radiogroup" aria-label="Sound">
        <button data-ksound="tone" role="radio" title="A steady sound (T)">Tone</button>
        <button data-ksound="string" role="radio" title="A plucked string, again every couple of seconds (T)">String</button>
      </div>
      <span class="kf-now" aria-live="polite"></span>
    </div>
    <div class="mt-row kf-auto">
      <button class="tn-btn kf-autobtn" title="Play every note in turn, one after another (A)"></button>
      <span class="kf-say">each for</span>
      ${stepBox('kf-hold', '', 's', 'How long each note plays', 'Seconds each note plays')}
      <span class="kf-say">then</span>
      ${stepBox('kf-gap', '', 's', 'Silence before the next note', 'Seconds of silence between notes')}
      <span class="kf-say">quiet</span>
      <button class="tn-btn kf-autostop" title="Stop playing the notes in turn"><svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop</span></button>
    </div>`;
  section.after(kfSection);
  const $k = (sel) => kfSection.querySelector(sel);
  const kMidi = () => 12 * (kp.oct + 1) + kp.pc;
  function kStopSound() { kTimers.forEach(clearTimeout); kTimers = []; }
  function kRender() {
    kfSection.classList.toggle('on', kOn);
    kfSection.querySelectorAll('.kf-key').forEach((b) => { b.classList.toggle('sel', +b.dataset.pc === kp.pc); b.classList.toggle('on', kOn && +b.dataset.pc === kp.pc); });
    kfSection.querySelectorAll('[data-ksound]').forEach((b) => { const on = b.dataset.ksound === kp.sound; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $k('.kf-oct input').value = String(kp.oct);
    const name = PCS[kp.pc][0];
    const now = $k('.kf-now');
    now.textContent = kOn ? `Playing ${name}${kp.oct}` : kAuto === 'run' ? `Next: ${PCS[(kp.pc + 1) % 12][0]}${kp.oct}` : kAuto === 'paused' ? `Paused on ${name}${kp.oct}` : 'Click a note';
    now.classList.toggle('idle', !kOn);
    const ab = $k('.kf-autobtn');
    ab.innerHTML = kAuto === 'run' ? '<svg viewBox="0 0 24 24"><path class="fill" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><span>Pause</span>'
      : `<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>${kAuto === 'paused' ? 'Resume' : 'Play every note'}</span>`;
    ab.classList.toggle('on', kAuto === 'run');
    $k('.kf-autostop').disabled = kAuto === 'off';
    $k('.kf-hold input').value = String(kp.hold);
    $k('.kf-gap input').value = String(kp.gap);
  }
  function kPlay() {
    // the Tuner goes quiet
    quietTuner();
    kStopSound();
    silence(0.02);
    kOn = true;
    const m = kMidi();
    if (kp.sound === 'tone') toneOn(m, 0.6);
    else {
      const strum = () => { if (!kOn) return; silence(0.08); pluckNow(m, 0, 1); kLater(strum, 2200); };
      strum();
    }
    kRender();
  }
  function kStop() { autoClear(); kAuto = 'off'; kOn = false; kStopSound(); silence(); kRender(); }
  otherStop = () => { if (kOn || kAuto !== 'off') { autoClear(); kAuto = 'off'; kOn = false; kStopSound(); kRender(); } };

  // ----- Every note in turn: each for "hold" seconds, "gap" seconds of quiet, then the next one up -----
  function autoClear() { clearTimeout(kAutoTimer); kAutoTimer = 0; }
  function autoNote() {
    autoClear();
    if (kAuto !== 'run') return;
    kPlay();
    kAutoTimer = setTimeout(() => {
      if (kAuto !== 'run') return;
      const next = () => { if (kAuto !== 'run') return; kp.pc = (kp.pc + 1) % 12; saveKp(); autoNote(); };
      if (kp.gap > 0) { kOn = false; kStopSound(); silence(0.05); kRender(); kAutoTimer = setTimeout(next, kp.gap * 1000); }
      else next();
    }, kp.hold * 1000);
  }
  function autoToggle() {
    if (kAuto === 'run') { kAuto = 'paused'; autoClear(); kOn = false; kStopSound(); silence(0.05); kRender(); return; }
    kAuto = 'run'; autoNote();
  }
  $k('.kf-autobtn').addEventListener('click', autoToggle);
  $k('.kf-autostop').addEventListener('click', kStop);
  const onStep = (cls, fn) => kfSection.querySelectorAll(`.${cls} [data-d]`).forEach((b) => b.addEventListener('click', () => fn(+b.dataset.d)));
  onStep('kf-hold', (d) => { kp.hold = Math.max(1, Math.min(30, kp.hold + d)); saveKp(); kRender(); });
  onStep('kf-gap', (d) => { kp.gap = Math.max(0, Math.min(10, kp.gap + d)); saveKp(); kRender(); });
  const kChange = () => { saveKp(); if (kOn) kPlay(); else kRender(); };

  kfSection.querySelectorAll('.kf-key').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const pc = +b.dataset.pc;
      if (kAuto === 'run') { kp.pc = pc; saveKp(); autoNote(); return; }   // jump there and carry on
      if (kOn && pc === kp.pc) { kStop(); return; }
      if (kAuto === 'paused') { autoClear(); kAuto = 'off'; }
      kp.pc = pc; saveKp(); kPlay();
    });
  });
  const semi = (d) => {
    let m = kMidi() + d;
    m = Math.max(12 * 2 + 0, Math.min(12 * 7 - 1, m));   // C1 … B5
    kp.pc = m % 12; kp.oct = Math.floor(m / 12) - 1;
    kChange();
  };
  const octave = (d) => { kp.oct = Math.max(1, Math.min(5, kp.oct + d)); kChange(); };
  onStep('kf-oct', octave);
  kfSection.querySelectorAll('[data-ksound]').forEach((b) => b.addEventListener('click', () => { kp.sound = b.dataset.ksound; kChange(); }));

  // In a window now: nothing to fold
  function kSetOpen() {}
  // × (added by panels.js) or Esc closes the window and stops the sound.
  const kClose = () => { if (window.FretPanels) window.FretPanels.hide('keyfinder'); else { kStop(); kfSection.hidden = true; } };
  // Keys, after clicking in the Key Finder: ← → a semitone, ↑ ↓ an octave,
  // Space plays / stops the note, T tone/string, A every note in turn / pause, Esc closes.
  kfSection.tabIndex = -1;
  kfSection.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); semi(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); octave(e.key === 'ArrowUp' ? 1 : -1); }
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (kOn || kAuto !== 'off') kStop(); else kPlay(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); kp.sound = kp.sound === 'tone' ? 'string' : 'tone'; kChange(); }
    else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); autoToggle(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kClose(); }
  });
  kfSection.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) setTimeout(() => kfSection.focus({ preventScroll: true }), 0); });
  function saveKp() { E.store.set({ keyFinderPrefs: kp }).catch(() => {}); }
  E.store.get('keyFinderPrefs').then((r) => {
    const p = r && r.keyFinderPrefs;
    if (p && typeof p === 'object') {
      if (Number.isInteger(p.pc) && p.pc >= 0 && p.pc < 12) kp.pc = p.pc;
      if (Number.isInteger(p.oct) && p.oct >= 1 && p.oct <= 5) kp.oct = p.oct;
      if (p.sound === 'tone' || p.sound === 'string') kp.sound = p.sound;
      if (Number.isInteger(p.hold) && p.hold >= 1 && p.hold <= 30) kp.hold = p.hold;
      if (Number.isInteger(p.gap) && p.gap >= 0 && p.gap <= 10) kp.gap = p.gap;
    }
    kRender();
  }).catch(() => {});
  kRender();
  function openKeyFinder() { E.closeMenus(); if (window.FretPanels) window.FretPanels.show('keyfinder'); else kfSection.hidden = false; kfSection.focus({ preventScroll: true }); }

  function savePrefs() { E.store.set({ tunerPrefs: prefs }).catch(() => {}); }
  E.store.get('tunerPrefs').then((r) => {
    const p = r && r.tunerPrefs;
    if (!p || typeof p !== 'object') return;
    if (p.sound === 'tone' || p.sound === 'string') prefs.sound = p.sound;
    if (Number.isFinite(p.volume)) prefs.volume = Math.max(0, Math.min(1, p.volume));
    prefs.repeat = p.repeat === true;
    for (const k of Object.keys(LIMITS)) {
      const [lo, hi] = LIMITS[k];
      if (Number.isFinite(p[k]) && p[k] >= lo && p[k] <= hi) prefs[k] = p[k];
    }
  }).catch(() => {}).then(() => { renderStrings(); renderControls(); });
  E.store.get('tunerOpen').then((r) => setOpen(!!(r && r.tunerOpen), false)).catch(() => {});
  renderStrings();
  renderControls();

  // Tools ▸ Tuner, and the tuning-fork button on the row under Loops: show the Tuner
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const tab = [...menu.children].findIndex((x) => /Tab Editor/.test(x.textContent));
    const it = E.item({ html: `${FORK}<span>Tuner</span>`, onPick: open });
    const kf = E.item({ html: '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 5v8M12 5v8M16 5v8" /><path d="M8 13v6M12 13v6M16 13v6" stroke-width="1.2"/></svg><span>Key Finder</span>', onPick: openKeyFinder });
    if (tab >= 0 && menu.children[tab + 1]) { menu.insertBefore(kf, menu.children[tab + 1]); menu.insertBefore(it, kf); } else menu.append(it, kf);
  };
  const btn = document.getElementById('tunerBtn');
  if (btn) btn.addEventListener('click', open);

  window.FretTuner = { open, play: playOne, stop, startLoop, pluck, setOpen, keyFinder: { open: openKeyFinder, play: kPlay, stop: kStop, setOpen: (v) => kSetOpen(!!v), set: (o) => { Object.assign(kp, o); kChange(); } } };
})();
