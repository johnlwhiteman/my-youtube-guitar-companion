/* My YouTube Guitar Companion · Tools ▸ Mic Tuner
 *
 * Tune by ear-free: it listens through a microphone you pick and shows how far
 * each string is from its note, as a needle (analog) and as numbers (digital).
 * The strings are those of the song's Instrument and Tuning (standard tuning
 * for the instrument if none was picked). Auto follows whichever string you
 * play; click a string to tune just that one. The sound never leaves your
 * computer: it is measured here and not recorded.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const nameOf = (m) => NAMES[((m % 12) + 12) % 12];   // just the letter
  const freqOf = (m, a4 = 440) => a4 * 2 ** ((m - 69) / 12);
  const IN_TUNE = 5;           // cents either way that count as in tune

  // ----- The window -----
  const section = h('section', 'metro tuner mictuner');
  section.id = 'mictuner';
  section.hidden = true;
  section.setAttribute('aria-label', 'Mic Tuner');
  const ticks = [];
  for (let c = -50; c <= 50; c += 5) {
    const a = (c / 50) * 60 * Math.PI / 180, long = c % 25 === 0;
    const r1 = long ? 70 : 76, r2 = 84;
    ticks.push(`<line x1="${(100 + r1 * Math.sin(a)).toFixed(1)}" y1="${(100 - r1 * Math.cos(a)).toFixed(1)}" x2="${(100 + r2 * Math.sin(a)).toFixed(1)}" y2="${(100 - r2 * Math.cos(a)).toFixed(1)}" class="mic-tick${long ? ' long' : ''}${c === 0 ? ' zero' : ''}"/>`);
  }
  section.innerHTML = `
    <div class="mt-head"><span class="lp-title mt-title">Mic Tuner</span></div>
    <div class="mt-row mic-row">
      <label class="mic-dev" title="Which microphone to listen to">
        <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>
        <select aria-label="Microphone"><option value="">Default microphone</option></select>
      </label>
      <button class="tn-btn mic-go" type="button"></button>
      <div class="tn-seg mic-view" role="radiogroup" aria-label="Display">
        <button data-view="both" role="radio">Both</button><button data-view="analog" role="radio">Analog</button><button data-view="digital" role="radio">Digital</button>
      </div>
    </div>
    <div class="mic-show">
      <div class="mic-analog">
        <svg viewBox="0 0 200 118" aria-hidden="true">
          <path class="mic-arc" d="M${(100 - 84 * Math.sin(Math.PI / 3)).toFixed(1)} ${(100 - 84 * Math.cos(Math.PI / 3)).toFixed(1)} A84 84 0 0 1 ${(100 + 84 * Math.sin(Math.PI / 3)).toFixed(1)} ${(100 - 84 * Math.cos(Math.PI / 3)).toFixed(1)}"/>
          <path class="mic-zone" d="M${(100 - 84 * Math.sin(Math.PI / 30)).toFixed(1)} ${(100 - 84 * Math.cos(Math.PI / 30)).toFixed(1)} A84 84 0 0 1 ${(100 + 84 * Math.sin(Math.PI / 30)).toFixed(1)} ${(100 - 84 * Math.cos(Math.PI / 30)).toFixed(1)}"/>
          ${ticks.join('')}
          <text x="30" y="112" class="mic-lbl">♭ −50</text><text x="170" y="112" class="mic-lbl" text-anchor="end">+50 ♯</text>
          <g class="mic-needle"><line x1="100" y1="100" x2="100" y2="24"/><circle cx="100" cy="100" r="5"/></g>
        </svg>
        <div class="mic-anote">–</div>
      </div>
      <div class="mic-digital">
        <div class="mic-note">–</div>
        <div class="mic-say">Play a string</div>
      </div>
    </div>
    <div class="mt-row mic-strings">
      <button class="mic-auto" type="button" title="Follow whichever string you play">Auto</button>
      <span class="mic-strs" role="group" aria-label="Strings: click one to tune just that string"></span>
      <span class="mic-tuning"></span>
    </div>
    <div class="mic-msg" role="status"></div>`;
  document.body.appendChild(section);
  const $m = (s) => section.querySelector(s);
  // The fretboard: dots where the note you're playing could be, the likeliest one big
  const board = window.FretBoard ? window.FretBoard.create({ frets: 12 }) : null;
  if (board) {
    board.el.classList.add('mic-board');
    $m('.mic-show').after(board.el);
    board.onPick = (i) => { target = target === i ? -1 : i; renderStrings(); };
  }
  let boardKey = '';

  // ----- Settings -----
  let prefs = { device: '', view: 'both' };
  let target = -1;             // string index to tune, or -1 for Auto
  const savePrefs = () => E.store.set({ micTuner: prefs }).catch(() => {});

  // The strings: the song's instrument and tuning (standard if none was picked)
  function strings() {
    const t = C.getTuning();
    if (t && t.length) return t;
    const inst = C.getInstrument();
    const std = (C.TUNINGS || []).find((x) => x.kind === inst && x.notes);   // the first one listed is standard
    return (std ? std.notes : C.STANDARD).slice();
  }
  function tuningLabel() {
    const p = C.tuningPreset && C.tuningPreset();
    const inst = { guitar: 'Guitar', guitar7: 'Guitar 7', bass: 'Bass', ukulele: 'Ukulele' }[C.getInstrument()] || 'Guitar';
    return `${inst} · ${p ? p.name : strings().map((m) => NAMES[m % 12]).join(' ')}`;
  }
  function renderStrings() {
    const box = $m('.mic-strs');
    box.textContent = '';
    const st = strings();
    if (target >= st.length) target = -1;
    st.forEach((m, i) => {
      const b = h('button', `mic-str${target === i ? ' sel' : ''}`, nameOf(m));
      b.type = 'button';
      b.dataset.i = String(i);
      b.title = `String ${st.length - i} (${nameOf(m)}): click to tune just this string; again for Auto`;
      b.addEventListener('click', () => { target = target === i ? -1 : i; renderStrings(); });
      box.appendChild(b);
    });
    $m('.mic-auto').classList.toggle('on', target < 0);
    $m('.mic-tuning').textContent = tuningLabel();
    if (board) {
      const key = `${st.join(',')}|${C.getCapo()}|${C.getInstrument()}`;
      if (key !== boardKey) { board.set({ notes: st, capo: C.getCapo(), instrument: C.getInstrument() }); boardKey = key; }
    }
  }
  $m('.mic-auto').addEventListener('click', () => { target = -1; renderStrings(); });
  function renderView() {
    section.dataset.view = prefs.view;
    section.querySelectorAll('[data-view]').forEach((b) => { const on = b.dataset.view === prefs.view; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  }
  section.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { prefs.view = b.dataset.view; savePrefs(); renderView(); }));

  // ----- Microphones -----
  async function listDevices() {
    const sel = $m('.mic-dev select');
    let devs = [];
    try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (_) {}
    sel.textContent = '';
    const def = h('option', null, 'Default microphone'); def.value = ''; sel.appendChild(def);
    devs.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications').forEach((d, k) => {
      const o = h('option', null, d.label || `Microphone ${k + 1}`); o.value = d.deviceId; sel.appendChild(o);
    });
    sel.value = [...sel.options].some((o) => o.value === prefs.device) ? prefs.device : '';
  }
  $m('.mic-dev select').addEventListener('change', (e) => { prefs.device = e.target.value; savePrefs(); if (stream) start(); });
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => { if (!section.hidden) listDevices(); });

  // ----- Listening -----
  let ctx = null, stream = null, src = null, analyser = null, buf = null, half = null, timer = 0;
  const history = [];
  function msg(t, bad) { const m = $m('.mic-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
  function renderGo() {
    const b = $m('.mic-go');
    b.innerHTML = stream ? '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop</span>'
      : '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>Listen</span>';
    b.classList.toggle('on', !!stream);
    section.classList.toggle('listening', !!stream);
  }
  async function start() {
    stop(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('This browser can’t use a microphone here.', true); return; }
    msg('Asking for the microphone…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: prefs.device ? { exact: prefs.device } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      stream = null; renderGo();
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) msg('Chrome didn’t allow the microphone. Click the microphone icon in the address bar (or the lock) to allow it, then press Listen again.', true);
      else if (e && e.name === 'OverconstrainedError') { prefs.device = ''; savePrefs(); msg('That microphone isn’t there any more: picked the default one. Press Listen again.', true); listDevices(); }
      else if (e && e.name === 'NotFoundError') msg('No microphone found. Plug one in and press Listen again.', true);
      else msg(`Couldn’t use the microphone (${(e && e.message) || 'unknown error'}).`, true);
      return;
    }
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 8192;                      // long enough for a bass's low E (41 Hz)
    src.connect(analyser);                        // (not to the speakers)
    buf = new Float32Array(analyser.fftSize);
    history.length = 0;
    msg('Play one string at a time.');
    renderGo();
    listDevices();                                // names show once the microphone is allowed
    timer = setInterval(tick, 80);
    stream.getAudioTracks().forEach((t) => t.addEventListener('ended', () => { stop(); msg('The microphone stopped.', true); }));
  }
  function stop(quiet) {
    clearInterval(timer); timer = 0;
    if (src) { try { src.disconnect(); } catch (_) {} src = null; }
    analyser = null; buf = null; half = null; nsdfBuf = null;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    renderGo();
    if (!quiet) { show(null); msg(''); }
  }
  $m('.mic-go').addEventListener('click', () => (stream ? stop() : start()));

  let nsdfBuf = null;
  // Pitch: the McLeod method (normalised square difference), from 30 Hz to 1.4 kHz
  function detect(x, sr) {
    let rms = 0;
    for (let i = 0; i < x.length; i++) rms += x[i] * x[i];
    rms = Math.sqrt(rms / x.length);
    if (rms < 0.006) return null;                 // too quiet
    const minLag = Math.floor(sr / 1400), maxLag = Math.min(Math.floor(sr / 30), x.length >> 1);
    const W = x.length - maxLag;
    if (!nsdfBuf || nsdfBuf.length < maxLag + 2) nsdfBuf = new Float32Array(maxLag + 2);
    const nsdf = nsdfBuf; nsdf.fill(0);
    for (let tau = minLag; tau <= maxLag; tau++) {
      let acf = 0, m = 0;
      for (let i = 0; i < W; i++) { const a = x[i], b = x[i + tau]; acf += a * b; m += a * a + b * b; }
      nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
    }
    // key maxima between positive zero crossings; take the first one close to the best
    const peaks = [];
    let tau = minLag;
    while (tau < maxLag && nsdf[tau] > 0) tau++;
    while (tau < maxLag) {
      while (tau < maxLag && nsdf[tau] <= 0) tau++;
      let best = tau;
      while (tau < maxLag && nsdf[tau] > 0) { if (nsdf[tau] > nsdf[best]) best = tau; tau++; }
      if (best < maxLag && nsdf[best] > 0) peaks.push(best);
    }
    if (!peaks.length) return null;
    const top = Math.max(...peaks.map((p) => nsdf[p]));
    if (top < 0.6) return null;                   // not a clear note
    const p = peaks.find((q) => nsdf[q] >= 0.9 * top);
    const a = nsdf[p - 1] || 0, b = nsdf[p], c = nsdf[p + 1] || 0;
    const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
    return sr / (p + (Number.isFinite(shift) ? shift : 0));
  }
  function tick() {
    if (!analyser) return;
    analyser.getFloatTimeDomainData(buf);
    // half the sample rate is plenty for strings, and a quarter of the work
    if (!half || half.length !== buf.length >> 1) half = new Float32Array(buf.length >> 1);
    for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) * 0.5;
    const f = detect(half, ctx.sampleRate / 2);
    if (!f) { if (history.length) history.shift(); if (!history.length) show(null); return; }
    history.push(f);
    if (history.length > 5) history.shift();
    const sorted = history.slice().sort((p, q) => p - q);
    show(sorted[sorted.length >> 1]);             // the middle of the last few: steadier
  }

  // ----- Showing it -----
  function show(f) {
    const needle = $m('.mic-needle');
    if (!f) {
      section.classList.remove('intune', 'sharp', 'flat', 'hasnote');
      needle.style.transform = 'rotate(0deg)';
      ['.mic-note', '.mic-anote'].forEach((s2) => { $m(s2).textContent = '–'; });
      $m('.mic-say').textContent = stream ? 'Play a string' : 'Press Listen';
      section.querySelectorAll('.mic-str').forEach((b) => b.classList.remove('hit', 'ok'));
      if (board) { board.dots([]); board.still(); }
      return;
    }
    const exact = 69 + 12 * Math.log2(f / 440);
    const st = strings();
    // the note to tune to: the string you picked, the nearest string (Auto), or the nearest note
    let goal, idx = target;
    if (idx < 0) {
      let best = -1, dist = Infinity;
      st.forEach((m, i) => { const d = Math.abs(exact - m); if (d < dist) { dist = d; best = i; } });
      idx = dist <= 2.5 ? best : -1;
    }
    goal = idx >= 0 ? st[idx] : Math.round(exact);
    const cents = Math.max(-99, Math.min(99, (exact - goal) * 100));
    const ok = Math.abs(cents) <= IN_TUNE;
    section.classList.add('hasnote');
    section.classList.toggle('intune', ok);
    section.classList.toggle('sharp', !ok && cents > 0);
    section.classList.toggle('flat', !ok && cents < 0);
    needle.style.transform = `rotate(${(Math.max(-50, Math.min(50, cents)) / 50) * 60}deg)`;
    const nm = nameOf(goal);
    $m('.mic-note').textContent = nm;
    $m('.mic-anote').textContent = nm;
    $m('.mic-say').textContent = ok ? 'In tune ✓' : cents < 0 ? 'Tune up ↑' : 'Tune down ↓';
    section.querySelectorAll('.mic-str').forEach((b) => { const on = +b.dataset.i === idx; b.classList.toggle('hit', on); b.classList.toggle('ok', on && ok); });
    if (board) showOnBoard(exact, idx, ok);
  }
  // Where you're probably playing: the string being tuned (open, or at the capo) when the note
  // is near it, otherwise every place the nearest note can be played, the lowest fret first.
  function showOnBoard(exact, idx, ok) {
    const st = strings(), capo = C.getCapo(), state = ok ? 'ok' : 'off';
    const m = Math.round(exact);
    let list = window.FretBoard.positions(m, st, capo, board.frets);
    let main;
    // tuning (no capo): the string being tuned, even a little out of tune
    if (idx >= 0 && !capo && Math.abs(exact - st[idx]) < 1.5) main = { s: idx, f: 0 };
    else main = list[0];
    list = list.filter((d) => !main || d.s !== main.s || d.f !== main.f);
    board.dots([...list.map((d) => ({ ...d, state: 'maybe' })), ...(main ? [{ ...main, main: true, state }] : [])]);
    if (main) { if (!board.ringing(main.s)) { board.still(); board.ring(main.s, { sustain: true, strength: 0.6 }); } }
    else board.still();
  }

  // ----- Open / close (the window itself is managed by panels.js) -----
  window.addEventListener('mygc:tuning-changed', () => { if (!section.hidden) renderStrings(); });
  function open() {
    renderStrings(); renderView(); renderGo(); show(null);
    listDevices();
    if (!stream) msg('Press Listen, then play one string at a time.');
  }
  E.store.get('micTuner').then((r) => {
    const p = r && r.micTuner;
    if (p && typeof p === 'object') {
      if (typeof p.device === 'string') prefs.device = p.device;
      if (['both', 'analog', 'digital'].includes(p.view)) prefs.view = p.view;
    }
    renderView();
  }).catch(() => {});
  renderGo(); renderView();

  // Tools ▸ Mic Tuner (after Tuner)
  const ICON = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>';
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON}<span>Mic Tuner</span>`, onPick: () => window.FretPanels && window.FretPanels.show('mictuner') });
    const after = [...menu.children].find((x) => /^\s*Tuner\s*$/.test(x.textContent));
    if (after && after.nextSibling) menu.insertBefore(it, after.nextSibling); else menu.appendChild(it);
  };
  window.FretMicTuner = { open, stop, detect, show, ICON };
})();
