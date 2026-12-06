/* My YouTube Guitar Companion · Tools ▸ Tuner
 *
 * Plays each string of the tuning you picked (Guitar, Guitar 7, Bass, Ukulele),
 * so you can tune by ear: as a plucked string (it sounds like the instrument)
 * or as a steady tone. Repeat keeps it going while you turn the peg.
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
  const noteName = (m) => `${NOTE[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
  let prefs = { sound: 'string', a4: 440, volume: 0.8, repeat: false };
  const freqOf = (m) => prefs.a4 * Math.pow(2, (m - 69) / 12);

  // ---------------------------------------------------------------------------
  // The string sound
  // ---------------------------------------------------------------------------
  // How each instrument's strings sound: how long they ring (seconds to fade
  // out), how bright the pluck is (0 dull … 1 bright), where it's plucked.
  const VOICE = {
    guitar: { ring: 3.6, bright: 0.85, at: 0.14 },
    guitar7: { ring: 3.6, bright: 0.85, at: 0.14 },
    bass: { ring: 5.0, bright: 0.45, at: 0.2 },
    ukulele: { ring: 1.9, bright: 0.4, at: 0.18 },   // nylon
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
    return ctx;
  }
  const cache = new Map();
  function stringBuffer(m, inst) {
    const voice = VOICE[inst] || VOICE.guitar;
    const secs = Math.min(6, voice.ring * 1.4);
    const key = `${m}|${prefs.a4}|${inst}|${ctx.sampleRate}`;
    if (!cache.has(key)) {
      if (cache.size > 40) cache.clear();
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

  // What's sounding now (so it can be stopped).
  let voices = [];
  function stopAll(soft = true) {
    const t = ctx ? ctx.currentTime : 0;
    voices.forEach((v) => {
      try {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setTargetAtTime(0, t, soft ? 0.04 : 0.005);
        v.src.stop(t + 0.3);
      } catch (_) {}
    });
    voices = [];
  }
  function sound(m, when = 0, holdSecs = 0) {
    audio();
    const t = ctx.currentTime + 0.02 + when;
    const inst = C.getInstrument();
    const gain = ctx.createGain();
    gain.connect(master);
    let src;
    if (prefs.sound === 'tone') {
      src = ctx.createOscillator();
      src.setPeriodicWave(toneWave());
      src.frequency.value = freqOf(m);
      const len = holdSecs || 2.6;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.04);
      if (len < 1e6) { gain.gain.setValueAtTime(0.32, t + len - 0.25); gain.gain.linearRampToValueAtTime(0, t + len); src.stop(t + len + 0.05); }
    } else {
      src = ctx.createBufferSource();
      src.buffer = stringBuffer(m, inst);
      gain.gain.value = 1;
      // a little body: take the harsh top off
      const body = ctx.createBiquadFilter();
      body.type = 'lowpass'; body.frequency.value = inst === 'ukulele' ? 3500 : inst === 'bass' ? 2500 : 6000;
      src.connect(body); body.connect(gain);
      src.start(t);
      voices.push({ src, gain });
      return src;
    }
    src.connect(gain);
    src.start(t);
    voices.push({ src, gain });
    return src;
  }

  // ---------------------------------------------------------------------------
  // The window
  // ---------------------------------------------------------------------------
  const FORK = '<svg viewBox="0 0 24 24" class="tn-icon"><path d="M9 2v8a3 3 0 0 0 6 0V2"/><path d="M12 13v9"/><path d="M19 5.5c1 1 1.6 2.4 1.6 3.9M20.6 3c1.6 1.6 2.6 3.9 2.6 6.4" class="tn-waves"/></svg>';
  const overlay = h('div', 'cl-overlay tn-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win tn-win" role="dialog" aria-modal="true" aria-label="Tuner">
      <div class="cl-head">
        <span class="cl-title">${FORK}Tuner</span>
        <button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-headctl"></div>
      <div class="tn-body">
        <div class="tn-strings" role="group" aria-label="Strings"></div>
        <div class="tn-controls">
          <div class="tn-seg" role="radiogroup" aria-label="Sound">
            <button data-sound="string" role="radio" title="Sounds like the string, plucked">String</button>
            <button data-sound="tone" role="radio" title="A steady tone">Tone</button>
          </div>
          <button class="tn-btn tn-repeat" aria-pressed="false" title="Keep playing the string until you stop it (R)">
            <svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>Repeat
          </button>
          <button class="tn-btn tn-all" title="Play every string, low to high (A)">Play all</button>
          <button class="tn-btn tn-stop" title="Stop (Space)">Stop</button>
          <span class="tn-a4" title="Concert pitch: the A above middle C">
            <span class="tn-lbl">A4</span>
            <button data-a4="-1" title="Lower">−</button><input class="tn-a4in" type="text" inputmode="numeric" aria-label="A4 in hertz"><span class="tn-hz">Hz</span><button data-a4="1" title="Higher">+</button>
          </span>
          <label class="tn-vol" title="Volume"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg><input type="range" min="0" max="100" aria-label="Volume"></label>
        </div>
        <p class="tn-hint"></p>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  const stringsEl = $o('.tn-strings');

  let current = -1;        // index of the string playing (lowest string = 0)
  let repeatTimer = 0;
  let allTimer = 0;
  const tuning = () => C.getTuning();
  const stringNo = (i, n) => n - i;   // string 1 is the highest

  function renderStrings() {
    const t = tuning();
    stringsEl.textContent = '';
    stringsEl.style.setProperty('--n', t.length);
    t.forEach((m, i) => {
      const b = h('button', 'tn-string');
      b.dataset.i = String(i);
      const f = freqOf(m);
      b.title = `String ${stringNo(i, t.length)}: ${noteName(m)}, ${f.toFixed(2)} Hz (key ${stringNo(i, t.length)})`;
      const nm = noteName(m);
      b.append(
        h('span', 'tn-no', String(stringNo(i, t.length))),
        h('span', 'tn-note', nm.replace(/-?\d+$/, '')),
        h('span', 'tn-oct', nm.match(/-?\d+$/)[0]),
        h('span', 'tn-hzv', `${f < 100 ? f.toFixed(2) : f.toFixed(1)} Hz`),
        h('span', 'tn-wire'),
      );
      b.style.setProperty('--thick', `${(1 + (t.length - 1 - i) * 0.5).toFixed(1)}px`);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => (current === i ? stop() : play(i)));
      stringsEl.appendChild(b);
    });
    mark();
  }
  function mark() {
    stringsEl.querySelectorAll('.tn-string').forEach((b) => b.classList.toggle('on', +b.dataset.i === current));
    // re-trigger the wire's shake
    const on = stringsEl.querySelector('.tn-string.on .tn-wire');
    if (on) { on.style.animation = 'none'; void on.offsetWidth; on.style.animation = ''; }
  }
  function renderControls() {
    overlay.querySelectorAll('[data-sound]').forEach((b) => {
      const on = b.dataset.sound === prefs.sound;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
    });
    $o('.tn-repeat').setAttribute('aria-pressed', String(prefs.repeat));
    const a4 = $o('.tn-a4in');
    if (document.activeElement !== a4) a4.value = String(prefs.a4);
    $o('.tn-vol input').value = String(Math.round(prefs.volume * 100));
    const kind = (C.INSTRUMENTS.find((x) => x.id === C.getInstrument()) || {}).name || 'Guitar';
    const capo = C.getCapo();
    $o('.tn-hint').textContent = `${kind}: click a string, or press its number. Tune the open strings` +
      (capo ? ' (take the capo off, or ignore it: these are the open-string notes).' : '.') +
      (prefs.sound === 'string' ? ' Repeat plucks it again every few seconds.' : ' With Repeat the tone keeps going.');
  }

  function stop() {
    clearTimeout(repeatTimer); repeatTimer = 0;
    clearTimeout(allTimer); allTimer = 0;
    stopAll();
    current = -1;
    mark();
  }
  function play(i) {
    const t = tuning();
    if (i < 0 || i >= t.length) return;
    clearTimeout(repeatTimer); clearTimeout(allTimer); allTimer = 0;
    stopAll(false);
    current = i;
    mark();
    const m = t[i];
    if (prefs.sound === 'tone') {
      sound(m, 0, prefs.repeat ? 1e9 : 2.6);
      if (!prefs.repeat) repeatTimer = setTimeout(() => { if (current === i) { current = -1; mark(); } }, 2600);
      return;
    }
    sound(m);
    const every = (C.getInstrument() === 'bass' ? 3.4 : C.getInstrument() === 'ukulele' ? 2.2 : 2.8) * 1000;
    const again = () => {
      if (current !== i) return;
      if (!prefs.repeat) { current = -1; mark(); return; }
      stopAll(true);
      sound(m);
      mark();
      repeatTimer = setTimeout(again, every);
    };
    repeatTimer = setTimeout(again, prefs.repeat ? every : every * 0.9);
  }
  function playAll() {
    stop();
    const t = tuning();
    const tone = prefs.sound === 'tone';
    const gap = tone ? 0.9 : 0.45;
    t.forEach((m, i) => sound(m, i * gap, tone ? gap * 0.95 : 0));
    // light each string as it sounds
    let i = 0;
    const step = () => {
      current = i < t.length ? i : -1; mark();
      if (i++ < t.length) allTimer = setTimeout(step, gap * 1000);
      else allTimer = 0;
    };
    step();
  }

  // Controls
  overlay.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => {
    prefs.sound = b.dataset.sound; savePrefs(); renderControls();
    if (current >= 0) play(current);
  }));
  $o('.tn-repeat').addEventListener('click', () => {
    prefs.repeat = !prefs.repeat; savePrefs(); renderControls();
    if (current >= 0) play(current);
  });
  $o('.tn-all').addEventListener('click', playAll);
  $o('.tn-stop').addEventListener('click', stop);
  function setA4(v) {
    if (!Number.isFinite(v)) { renderControls(); return; }
    prefs.a4 = Math.max(415, Math.min(466, Math.round(v)));
    savePrefs(); renderControls(); renderStrings();
    if (current >= 0) play(current);
  }
  overlay.querySelectorAll('[data-a4]').forEach((b) => b.addEventListener('click', () => setA4(prefs.a4 + +b.dataset.a4)));
  const a4In = $o('.tn-a4in');
  a4In.addEventListener('focus', () => a4In.select());
  a4In.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); a4In.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); a4In.value = String(prefs.a4); a4In.blur(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setA4(prefs.a4 + (e.key === 'ArrowUp' ? 1 : -1)); a4In.select(); }
    e.stopPropagation();
  });
  a4In.addEventListener('blur', () => setA4(parseFloat(a4In.value)));
  const vol = $o('.tn-vol input');
  vol.addEventListener('input', () => {
    prefs.volume = +vol.value / 100;
    if (master) master.gain.setTargetAtTime(prefs.volume, ctx.currentTime, 0.02);
  });
  vol.addEventListener('change', savePrefs);

  // Keys: 1–7 play that string (1 = the highest), ← → the next string,
  // Space stops (or plays again), R repeat, A play all, Esc close.
  overlay.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    const n = tuning().length;
    if (/^[1-9]$/.test(e.key) && +e.key <= n) { e.preventDefault(); play(n - +e.key); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const from = current >= 0 ? current : (e.key === 'ArrowLeft' ? n : -1);
      play(Math.max(0, Math.min(n - 1, from + (e.key === 'ArrowRight' ? 1 : -1))));
    }
    else if (e.key === ' ') { e.preventDefault(); if (current >= 0) stop(); else play(lastPlayed()); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); $o('.tn-repeat').click(); }
    else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); playAll(); }
  });
  let last = -1;
  const lastPlayed = () => (last >= 0 && last < tuning().length ? last : tuning().length - 1);
  stringsEl.addEventListener('click', (e) => { const b = e.target.closest('.tn-string'); if (b) last = +b.dataset.i; });

  function open() {
    E.closeMenus();
    overlay.hidden = false;
    L.fillHead(overlay);
    renderStrings();
    renderControls();
    overlay.querySelector('.tn-win').focus();
  }
  function close() { stop(); overlay.hidden = true; }
  $o('.tn-win').tabIndex = -1;
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden || e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation(); close();
  }, true);
  // Another instrument or tuning: new strings.
  window.addEventListener('mygc:tuning-changed', () => { if (!overlay.hidden) { stop(); renderStrings(); renderControls(); } });

  function savePrefs() { E.store.set({ tunerPrefs: prefs }).catch(() => {}); }
  E.store.get('tunerPrefs').then((r) => {
    const p = r && r.tunerPrefs;
    if (!p || typeof p !== 'object') return;
    if (p.sound === 'tone' || p.sound === 'string') prefs.sound = p.sound;
    if (Number.isFinite(p.a4) && p.a4 >= 415 && p.a4 <= 466) prefs.a4 = Math.round(p.a4);
    if (Number.isFinite(p.volume)) prefs.volume = Math.max(0, Math.min(1, p.volume));
    prefs.repeat = p.repeat === true;
  }).catch(() => {});

  // Tools ▸ Tuner, and the tuning-fork button on the row under Loops
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const tab = [...menu.children].findIndex((x) => /Tab Editor/.test(x.textContent));
    const it = E.item({ html: `${FORK}<span>Tuner</span>`, onPick: open });
    if (tab >= 0 && menu.children[tab + 1]) menu.insertBefore(it, menu.children[tab + 1]); else menu.appendChild(it);
  };
  const btn = document.getElementById('tunerBtn');
  if (btn) btn.addEventListener('click', open);

  window.FretTuner = { open, close, play, stop, pluck };
})();
