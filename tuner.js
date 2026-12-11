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
  function pluckNow(m, delay = 0, level = 1, instrument) {
    audio();
    const t = ctx.currentTime + 0.01 + delay;
    const inst = instrument || C.getInstrument();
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
  /** A fuller plucked note (the Note Finder's String): the string, a second one a hair sharp (a real
   *  string never vibrates one way only), the pick, and the wooden body's resonances. */
  let pickNoise = null;
  const BODY = { guitar: [[105, 5], [210, 3], [2800, -3]], bass: [[80, 4], [160, 3], [1800, -4]], ukulele: [[300, 4], [560, 3], [3200, -4]] };
  function pluckRich(m, inst, level = 1) {
    audio();
    const t = ctx.currentTime + 0.012;
    if (!pickNoise) {
      pickNoise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.03), ctx.sampleRate);
      const d = pickNoise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    const buf = stringBuffer(m, inst);
    const out = ctx.createGain(); out.gain.value = level;
    // body: a couple of resonances, the harsh top taken off
    let node = out;
    const chain = [];
    (BODY[inst] || BODY.guitar).forEach(([f, g]) => { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.1; b.gain.value = g; chain.push(b); });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = inst === 'bass' ? 2600 : inst === 'ukulele' ? 4200 : 6500; chain.push(lp);
    const first = chain[0];
    chain.reduce((a, b) => { a.connect(b); return b; }).connect(out);
    out.connect(master);
    const a = ctx.createBufferSource(); a.buffer = buf;
    const b = ctx.createBufferSource(); b.buffer = buf; b.playbackRate.value = 1.0011;
    const bg = ctx.createGain(); bg.gain.value = 0.32;
    a.connect(first); b.connect(bg); bg.connect(first);
    const pk = ctx.createBufferSource(); pk.buffer = pickNoise;
    const pf = ctx.createBiquadFilter(); pf.type = 'bandpass'; pf.frequency.value = inst === 'bass' ? 1200 : 2600; pf.Q.value = 0.8;
    const pg = ctx.createGain(); pg.gain.value = inst === 'ukulele' ? 0.05 : 0.09;
    pk.connect(pf); pf.connect(pg); pg.connect(out);
    a.start(t); b.start(t + 0.002); pk.start(t);
    voices.push({ src: a, gain: out }, { src: b, gain: bg }, { src: pk, gain: pg });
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
        <label class="tn-vol" title="Volume (Tuner and Note Finder)"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg><input type="range" min="0" max="100" aria-label="Volume"></label>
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
  // The Note Finder (below) and the Tuner share the speakers: one at a time.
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
    if (wasLooping || was >= 0) silence(0.02);       // (the Note Finder keeps playing)
    looping = false; current = -1;
    renderStrings();
    if (wasLooping) startLoop(); else if (was >= 0) playOne(Math.min(was, notes().length - 1));
  });


  // ===========================================================================
  // Note Finder (its own small window: Tools ▸ Note Finder)
  // Twelve notes, from A. Click one to hear it, and keep it going while the
  // song plays; when it sits right with the music, that's the song's root (its
  // key). Or let it play every note in turn.
  // ===========================================================================
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ORDER = [9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8];          // the keys, A first
  // Octave: which A the twelve notes start on (A2 = the A below middle C on a guitar's 5th string)
  const RANGE = { guitar: [2, 4], bass: [1, 2], ukulele: [3, 4] };
  const START = { guitar: 2, bass: 1, ukulele: 4 };
  const INSTS = [['guitar', 'Guitar'], ['bass', 'Bass'], ['ukulele', 'Ukulele']];
  // hold: seconds each note plays in turn; gap: seconds of pause between; rise: next octave up each round
  let kp = { pc: 9, oct: 2, sound: 'string', inst: 'guitar', hold: 4, gap: 1, rise: false };   // A2 on a guitar
  let kOn = false, kTimers = [];
  // Playing every note in turn: 'off' · 'run' · 'paused'
  let kAuto = 'off', kAutoTimer = 0;
  const kLater = (fn, ms) => { kTimers.push(setTimeout(fn, ms)); };
  const kfSection = h('section', 'metro tuner keyfinder');
  kfSection.id = 'keyfinder';
  kfSection.hidden = true;
  kfSection.setAttribute('aria-label', 'Note Finder');
  const stepBox = (cls, lbl, unit, title, label) => `<span class="tn-step ${cls}" title="${title}">${lbl ? `<span class="tn-step-lbl">${lbl}</span>` : ''}<button data-d="-1" aria-label="Less">−</button><input type="text" inputmode="numeric" aria-label="${label}" readonly>${unit ? `<span class="tn-unit">${unit}</span>` : ''}<button data-d="1" aria-label="More">+</button></span>`;
  const seg = (attr, items, label) => `<div class="tn-seg kf-seg" role="radiogroup" aria-label="${label}">${items.map(([v, t, tip]) => `<button data-${attr}="${v}" role="radio"${tip ? ` title="${tip}"` : ''}>${t}</button>`).join('')}</div>`;
  kfSection.innerHTML = `
    <div class="mt-head"><span class="lp-title mt-title">Note Finder</span></div>
    <div class="kf-top">
      <div class="kf-keys" role="group" aria-label="Notes: click one to hear it, again to stop">
        ${ORDER.map((pc) => `<button class="kf-key" data-pc="${pc}" title="${NAMES[pc]}: click to hear it, again to stop">${NAMES[pc]}</button>`).join('')}
      </div>
    </div>
    <div class="mt-row kf-row">
      ${seg('kinst', INSTS, 'Instrument')}
      ${seg('ksound', [['string', 'String', 'A plucked string, again every few seconds (T)'], ['tone', 'Tone', 'A steady sound (T)']], 'Sound')}
      ${stepBox('kf-oct', 'Pitch', '', 'How high the notes are (↑ ↓)', 'Pitch')}
      <span class="kf-now" aria-live="polite"></span>
    </div>
    <div class="kf-auto">
      <div class="kf-auto-row">
        <button class="tn-btn kf-autobtn" title="Play every note in turn, one after another (A)"></button>
        <button class="tn-btn kf-autostop" title="Stop playing the notes in turn"><svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop</span></button>
        <span class="kf-progress" aria-hidden="true"><span></span></span>
      </div>
      <div class="kf-auto-row kf-auto-set">
        <span class="kf-say">Each note</span>
        ${stepBox('kf-hold', '', 's', 'How long each note plays', 'Seconds each note plays')}
        <span class="kf-say">Pause</span>
        ${stepBox('kf-gap', '', 's', 'Pause before the next note', 'Seconds of pause between notes')}
        <label class="kf-rise" title="After G♯, go on from the next A up; after the highest octave, start again from the lowest"><input type="checkbox"><span>Go up an octave each round</span></label>
      </div>
    </div>`;
  section.after(kfSection);
  const $k = (sel) => kfSection.querySelector(sel);
  const kIdx = () => (kp.pc + 3) % 12;                          // 0 = A … 11 = G♯/A♭
  const kMidi = () => 12 * (kp.oct + 1) + 9 + kIdx();
  const kName = (m) => NAMES[m % 12];   // just the letter (no octave number)
  const range = () => RANGE[kp.inst] || RANGE.guitar;
  function kStopSound() { kTimers.forEach(clearTimeout); kTimers = []; }
  function kRender() {
    kfSection.classList.toggle('on', kOn);
    kfSection.querySelectorAll('.kf-key').forEach((b) => { b.classList.toggle('sel', +b.dataset.pc === kp.pc); b.classList.toggle('on', kOn && +b.dataset.pc === kp.pc); });
    kfSection.querySelectorAll('[data-ksound]').forEach((b) => { const on = b.dataset.ksound === kp.sound; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    kfSection.querySelectorAll('[data-kinst]').forEach((b) => { const on = b.dataset.kinst === kp.inst; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    { const [lo, hi] = range(); const names = hi - lo >= 2 ? ['Low', 'Mid', 'High'] : ['Low', 'High']; $k('.kf-oct input').value = names[Math.max(0, Math.min(names.length - 1, kp.oct - lo))]; }
    const [lo, hi] = range();
    kfSection.querySelectorAll('.kf-oct [data-d]').forEach((b) => { b.disabled = +b.dataset.d < 0 ? kp.oct <= lo : kp.oct >= hi; });
    const now = $k('.kf-now');
    const nm = kName(kMidi());
    now.innerHTML = kOn ? `<b>${nm}</b> playing` : kAuto === 'run' ? `pause · next <b>${nextName()}</b>` : kAuto === 'paused' ? `paused on <b>${nm}</b>` : 'Click a note to hear it';
    now.classList.toggle('idle', !kOn && kAuto === 'off');
    const ab = $k('.kf-autobtn');
    ab.innerHTML = kAuto === 'run' ? '<svg viewBox="0 0 24 24"><path class="fill" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><span>Pause</span>'
      : `<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>${kAuto === 'paused' ? 'Resume' : 'Play every note'}</span>`;
    ab.classList.toggle('on', kAuto === 'run');
    $k('.kf-autostop').disabled = kAuto === 'off';
    $k('.kf-hold input').value = String(kp.hold);
    $k('.kf-gap input').value = String(kp.gap);
    $k('.kf-rise input').checked = kp.rise;
    // how far through the twelve
    $k('.kf-progress span').style.width = kAuto === 'off' ? '0%' : `${((kIdx() + 1) / 12) * 100}%`;
    kfSection.classList.toggle('auto', kAuto !== 'off');
  }
  // How long a plucked note rings before it's plucked again
  const ringMs = () => (kp.inst === 'ukulele' ? 2.4 : kp.inst === 'bass' ? 4 : 3.4) * 1000;
  function kPlay() {
    // the Tuner goes quiet
    quietTuner();
    kStopSound();
    const auto = kAuto === 'run';
    silence(auto && kp.sound === 'string' ? 0.3 : 0.06);    // the last note fades out gently
    kOn = true;
    const m = kMidi();
    if (kp.sound === 'tone') toneOn(m, 0.6);
    else if (auto) {
      // Playing every note in turn: evenly spaced plucks, as many as fit whole in "Each note"
      // (at least one), so every note sounds the same and the last pluck rings on into the pause.
      const n = Math.max(1, Math.round((kp.hold * 1000) / ringMs()));
      const every = (kp.hold * 1000) / n;
      pluckRich(m, kp.inst, 1);
      for (let i = 1; i < n; i++) kLater(() => { if (!kOn) return; silence(0.15); pluckRich(m, kp.inst, 1); }, i * every);
    } else {
      const again = () => { if (!kOn) return; silence(0.15); pluckRich(m, kp.inst, 1); kLater(again, ringMs()); };
      pluckRich(m, kp.inst, 1);
      kLater(again, ringMs());
    }
    kRender();
  }
  function kStop() { autoClear(); kAuto = 'off'; kOn = false; kStopSound(); silence(); kRender(); }
  otherStop = () => { if (kOn || kAuto !== 'off') { autoClear(); kAuto = 'off'; kOn = false; kStopSound(); kRender(); } };

  // ----- Every note in turn: each for "hold" seconds, a "gap" second pause, then the next one up -----
  // After G♯ it starts again from A, or with "Go up an octave each round" from the next A up
  // (and after the highest octave for the instrument, from the lowest).
  function kStep(d) {
    let i = kIdx() + d, o = kp.oct;
    if (i > 11) { i = 0; if (kp.rise) o = o + 1 > range()[1] ? range()[0] : o + 1; }
    if (i < 0) { i = 11; }
    kp.pc = ORDER[i]; kp.oct = o;
  }
  function nextName() {
    const save = { pc: kp.pc, oct: kp.oct };
    kStep(1); const n = kName(kMidi()); Object.assign(kp, save);
    return n;
  }
  function autoClear() { clearTimeout(kAutoTimer); kAutoTimer = 0; }
  function autoNote() {
    autoClear();
    if (kAuto !== 'run') return;
    kPlay();
    kAutoTimer = setTimeout(() => {
      if (kAuto !== 'run') return;
      const next = () => { if (kAuto !== 'run') return; kStep(1); saveKp(); autoNote(); };
      // A string is left to ring on into the pause (it fades by itself); a tone stops.
      kOn = false; kStopSound();
      if (kp.sound === 'tone') silence(0.12);
      kRender();
      if (kp.gap > 0) kAutoTimer = setTimeout(next, kp.gap * 1000);
      else next();
    }, kp.hold * 1000);
  }
  function autoToggle() {
    if (kAuto === 'run') { kAuto = 'paused'; autoClear(); kOn = false; kStopSound(); silence(0.08); kRender(); return; }
    kAuto = 'run'; autoNote();
  }
  $k('.kf-autobtn').addEventListener('click', autoToggle);
  $k('.kf-autostop').addEventListener('click', kStop);
  const onStep = (cls, fn) => kfSection.querySelectorAll(`.${cls} [data-d]`).forEach((b) => b.addEventListener('click', () => fn(+b.dataset.d)));
  onStep('kf-hold', (d) => { kp.hold = Math.max(1, Math.min(30, kp.hold + d)); saveKp(); kRender(); });
  onStep('kf-gap', (d) => { kp.gap = Math.max(0, Math.min(10, kp.gap + d)); saveKp(); kRender(); });
  $k('.kf-rise input').addEventListener('change', (e) => { kp.rise = e.target.checked; saveKp(); kRender(); });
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
    let i = kIdx() + d, o = kp.oct;
    const [lo, hi] = range();
    if (i > 11) { if (o >= hi) return; i = 0; o++; }
    if (i < 0) { if (o <= lo) return; i = 11; o--; }
    kp.pc = ORDER[i]; kp.oct = o;
    kChange();
  };
  const octave = (d) => { const [lo, hi] = range(); kp.oct = Math.max(lo, Math.min(hi, kp.oct + d)); kChange(); };
  onStep('kf-oct', octave);
  kfSection.querySelectorAll('[data-ksound]').forEach((b) => b.addEventListener('click', () => { kp.sound = b.dataset.ksound; kChange(); }));
  kfSection.querySelectorAll('[data-kinst]').forEach((b) => b.addEventListener('click', () => {
    if (kp.inst === b.dataset.kinst) return;
    kp.inst = b.dataset.kinst; kp.oct = START[kp.inst];
    kChange();
  }));

  // In a window now: nothing to fold
  function kSetOpen() {}
  // × (added by panels.js) or Esc closes the window and stops the sound.
  const kClose = () => { if (window.FretPanels) window.FretPanels.hide('keyfinder'); else { kStop(); kfSection.hidden = true; } };
  // Keys, after clicking in the Note Finder: ← → a semitone, ↑ ↓ an octave,
  // Space plays / stops the note, T string/tone, A every note in turn / pause, Esc closes.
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
  function saveKp() { E.store.set({ keyFinderPrefs2: kp }).catch(() => {}); }
  // (keyFinderPrefs2: the octave now says which A the notes start on)
  E.store.get('keyFinderPrefs2').then((r) => {
    const p = r && r.keyFinderPrefs2;
    if (p && typeof p === 'object') {
      if (RANGE[p.inst]) kp.inst = p.inst;
      if (Number.isInteger(p.pc) && p.pc >= 0 && p.pc < 12) kp.pc = p.pc;
      const [lo, hi] = range();
      kp.oct = Number.isInteger(p.oct) ? Math.max(lo, Math.min(hi, p.oct)) : START[kp.inst];
      if (p.sound === 'tone' || p.sound === 'string') kp.sound = p.sound;
      if (Number.isInteger(p.hold) && p.hold >= 1 && p.hold <= 30) kp.hold = p.hold;
      if (Number.isInteger(p.gap) && p.gap >= 0 && p.gap <= 10) kp.gap = p.gap;
      kp.rise = p.rise === true;
    } else {
      // first time: the song's instrument
      const i = C.getInstrument();
      kp.inst = i === 'bass' ? 'bass' : i === 'ukulele' ? 'ukulele' : 'guitar';
      kp.oct = START[kp.inst];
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
    const kf = E.item({ html: '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 5v8M12 5v8M16 5v8" /><path d="M8 13v6M12 13v6M16 13v6" stroke-width="1.2"/></svg><span>Note Finder</span>', onPick: openKeyFinder });
    if (tab >= 0 && menu.children[tab + 1]) { menu.insertBefore(kf, menu.children[tab + 1]); menu.insertBefore(it, kf); } else menu.append(it, kf);
  };
  const btn = document.getElementById('tunerBtn');
  if (btn) btn.addEventListener('click', open);

  window.FretTuner = { open, play: playOne, stop, startLoop, pluck, setOpen, keyFinder: { open: openKeyFinder, play: kPlay, stop: kStop, setOpen: (v) => kSetOpen(!!v), set: (o) => { Object.assign(kp, o); kChange(); } } };
})();
