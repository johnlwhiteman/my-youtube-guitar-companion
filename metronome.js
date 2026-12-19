/* My YouTube Guitar Companion · Metronome
 *
 * A click (or drum, woodblock, cowbell…) at the song's BPM, with the beat on
 * the lucky cat's paw. The BPM and beats per bar are saved with the song and
 * with each loop (loops.js keeps them), so every loop can have its own tempo.
 * Sound, volume and the two options below are yours, for every song.
 *
 *   Tap    tap along: the BPM follows your taps, and the clicks line up with them.
 *   Guess  listens to the video for a few seconds and finds the beat
 *          (content.js does the listening, in the YouTube page).
 *   Follow video speed: at 75% speed a 120 BPM song clicks at 90.
 *   Only while the video plays: silent while it's paused.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const L = window.FretLoops;
  if (!E || !L) return;
  const $ = (id) => document.getElementById(id);

  const MIN = 20, MAX = 300;
  const clampBpm = (v) => Math.max(MIN, Math.min(MAX, Math.round(v)));
  const SOUNDS = [
    ['beep', 'Beep'], ['click', 'Click'], ['wood', 'Woodblock'], ['drums', 'Drums'],
    ['cowbell', 'Cowbell'], ['hihat', 'Hi-hat'], ['rim', 'Rimshot'], ['clave', 'Clave'],
  ];
  let prefs = { sound: 'beep', volume: 0.8, follow: true, withVideo: false, hand: 'left' };
  let on = false;

  // ---------------------------------------------------------------------------
  // Sound (made on the fly with Web Audio; no sound files)
  // ---------------------------------------------------------------------------
  let ctx = null, master = null, noise = null;
  function audio() {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      if (window.FretAudioOut) window.FretAudioOut.use(ctx);          // File ▸ Settings ▸ Speakers
      master = ctx.createGain();
      master.gain.value = prefs.volume;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    armSleep();
    return ctx;
  }
  // Let the sound card rest: after 20 s with nothing playing, the audio is suspended (it wakes on the next sound).
  let sleepT = 0;
  function armSleep() {
    clearTimeout(sleepT);
    sleepT = setTimeout(() => { if (!ctx) return; if (on) armSleep(); else ctx.suspend().catch(() => {}); }, 20000);
  }

  // A short sound: gain envelope from `peak` down to silence over `len` seconds.
  function env(t, peak, len, attack = 0.002) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(master);
    return g;
  }
  function tone(t, type, freq, peak, len, endFreq) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + len * 0.8);
    o.connect(env(t, peak, len));
    o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(t, filter, freq, peak, len, q) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filter; f.frequency.value = freq; if (q) f.Q.value = q;
    s.connect(f); f.connect(env(t, peak, len, 0.001));
    s.start(t); s.stop(t + len + 0.02);
  }
  const kick = (t, a) => tone(t, 'sine', 150, a ? 1 : 0.85, 0.32, 42);
  const snare = (t, a) => { hiss(t, 'highpass', 1400, a ? 0.75 : 0.6, 0.16); tone(t, 'triangle', 190, 0.35, 0.08); };
  const hat = (t, a, open) => hiss(t, 'highpass', 7500, a ? 0.45 : 0.32, open ? 0.18 : 0.045);
  // beatInBar: 0 = first beat of the bar; n: the beat's number since starting.
  function sound(name, t, beatInBar, beats, n) {
    const accent = beats > 1 && beatInBar === 0;
    switch (name) {
      case 'click': hiss(t, 'bandpass', accent ? 4200 : 3000, accent ? 1 : 0.7, 0.025, 1.2); break;
      case 'wood': tone(t, 'sine', accent ? 1250 : 880, accent ? 0.9 : 0.7, 0.09); tone(t, 'triangle', (accent ? 1250 : 880) * 2.6, 0.12, 0.04); break;
      case 'cowbell': [540, 800].forEach((f) => tone(t, 'square', accent ? f * 1.12 : f, accent ? 0.22 : 0.16, 0.28)); break;
      case 'hihat': hat(t, accent, accent); break;
      case 'rim': tone(t, 'triangle', accent ? 1900 : 1700, 0.5, 0.03); hiss(t, 'bandpass', 3500, accent ? 0.8 : 0.55, 0.04, 3); break;
      case 'clave': tone(t, 'sine', accent ? 2900 : 2500, accent ? 0.85 : 0.6, 0.06); break;
      case 'drums': {
        // A basic beat: bass drum on 1 (and 3), snare on 2 and 4, hi-hat on every beat.
        const b = beats > 1 ? beatInBar : n % 2;
        if (b === 0) kick(t, true);
        else if (b % 2) snare(t, false);
        else kick(t, false);
        hat(t, false);
        break;
      }
      default: tone(t, 'sine', accent ? 1760 : 1046, accent ? 0.9 : 0.6, 0.07);   // beep
    }
  }

  // ---------------------------------------------------------------------------
  // Timing: sounds are booked a little ahead on the audio clock, so they stay
  // steady even when the page is busy.
  // ---------------------------------------------------------------------------
  const AHEAD = 0.12;      // seconds booked in advance
  let timer = 0, nextAt = 0, count = 0;
  const settings = () => L.metro.get();
  function rate() {
    const p = L.playback();
    return prefs.follow && p.known ? p.rate : 1;
  }
  const effBpm = () => Math.max(5, settings().bpm * rate());
  function active() {
    if (!on) return false;
    if (prefs.withVideo) { const p = L.playback(); return p.known && p.playing; }
    return true;
  }
  function tick() {
    if (!ctx) return;
    if (!active()) { nextAt = 0; return; }
    const now = ctx.currentTime;
    if (!nextAt || nextAt < now - 0.25) { nextAt = now + 0.06; count = 0; }   // (re)start on beat 1
    const { beats } = settings();
    while (nextAt < now + AHEAD) {
      const inBar = count % Math.max(1, beats);
      sound(prefs.sound, nextAt, inBar, beats, count);
      showBeat(nextAt, inBar);
      nextAt += 60 / effBpm();
      count++;
    }
  }
  function start() {
    audio();
    nextAt = 0;
    clearInterval(timer);
    timer = setInterval(tick, 25);
    tick();
  }
  function stop() { clearInterval(timer); timer = 0; nextAt = 0; clearBeat(); }

  // ---------------------------------------------------------------------------
  // The cat's paw and the beat dots
  // ---------------------------------------------------------------------------
  const arm = document.querySelector('#mtCat .nk-arm');
  const dotsEl = $('mtDots');
  function drawDots() {
    const { beats } = settings();
    const n = Math.max(1, Math.min(12, beats));
    if (dotsEl.childElementCount === n) return;
    dotsEl.textContent = '';
    for (let i = 0; i < n; i++) { const d = document.createElement('i'); if (i === 0 && n > 1) d.className = 'accent'; dotsEl.appendChild(d); }
  }
  let upTimer = 0;
  function showBeat(at, inBar) {
    const lat = (ctx.outputLatency || ctx.baseLatency || 0);
    const delay = Math.max(0, (at - ctx.currentTime + lat) * 1000);
    setTimeout(() => {
      if (!on) return;
      const beatMs = 60000 / effBpm();
      arm.style.setProperty('--mt-down', `${Math.round(Math.min(110, beatMs * 0.25))}ms`);
      arm.style.setProperty('--mt-up', `${Math.round(Math.min(600, beatMs * 0.55))}ms`);
      arm.classList.add('down');
      clearTimeout(upTimer);
      upTimer = setTimeout(() => arm.classList.remove('down'), Math.min(140, beatMs * 0.3));
      drawDots();
      [...dotsEl.children].forEach((d, i) => d.classList.toggle('now', i === inBar));
    }, delay);
  }
  function clearBeat() {
    arm.classList.remove('down');
    [...dotsEl.children].forEach((d) => d.classList.remove('now'));
  }

  // ---------------------------------------------------------------------------
  // Controls
  // ---------------------------------------------------------------------------
  const bpmIn = $('mtBpm');
  function setBpm(v) {
    if (!Number.isFinite(v)) { render(); return; }
    const bpm = clampBpm(v);
    if (bpm !== settings().bpm) L.metro.set({ bpm });
    render();
  }
  function setOn(v) {
    on = !!v;
    if (on) start(); else stop();
    render();
  }
  $('mtOn').addEventListener('click', () => setOn(!on));
  $('mtCat').addEventListener('click', () => setOn(!on));
  // Show / hide the controls (like Loops): the arrow at the left, or the title. Remembered.
  function setOpen(v, save = true) {
    $('metro').classList.toggle('collapsed', !v);
    $('mtCollapse').setAttribute('aria-expanded', String(v));
    if (save) E.store.set({ metroOpen: v }).catch(() => {});
  }
  $('mtCollapse').addEventListener('click', () => setOpen($('metro').classList.contains('collapsed')));
  $('mtTitle').addEventListener('click', () => setOpen($('metro').classList.contains('collapsed')));
  E.store.get('metroOpen').then((r) => setOpen(!!(r && r.metroOpen), false)).catch(() => {});

  // − / + (hold to repeat; Shift: 5 at a time)
  document.querySelectorAll('#metro [data-mt]').forEach((btn) => {
    let t1 = 0, t2 = 0;
    const step = (big) => setBpm(settings().bpm + (+btn.dataset.mt) * (big ? 5 : 1));
    const end = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      step(e.shiftKey);
      t1 = setTimeout(() => { t2 = setInterval(() => step(e.shiftKey), 80); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, end));
  });
  // Typing a BPM: Enter or leaving the box sets it, Esc cancels, ↑/↓ step.
  bpmIn.addEventListener('focus', () => bpmIn.select());
  bpmIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); bpmIn.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); bpmIn.dataset.cancel = '1'; bpmIn.blur(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      setBpm(settings().bpm + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1));
      bpmIn.select();
    }
  });
  bpmIn.addEventListener('blur', () => {
    if (bpmIn.dataset.cancel) { delete bpmIn.dataset.cancel; render(); return; }
    const v = parseFloat(bpmIn.value);
    if (!Number.isFinite(v) || v < MIN || v > MAX) { if (bpmIn.value.trim()) E.toast(`BPM: ${MIN}–${MAX}`, true); render(); return; }
    setBpm(v);
  });

  // Tap: the BPM from your last taps (up to 8); a pause of 2 s starts over.
  // While the metronome is on, the clicks line up with your taps.
  let taps = [];
  $('mtTap').addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); tap(); } });
  $('mtTap').addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } });
  function tap() {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 9) taps.shift();
    const btn = $('mtTap');
    btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 90);
    if (taps.length < 2) { btn.textContent = 'Tap…'; return; }
    const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b);
    const mid = gaps[Math.floor(gaps.length / 2)];
    const bpm = clampBpm(60000 / mid / (prefs.follow ? rate() : 1));   // the song's BPM, even at another speed
    btn.textContent = `Tap ${taps.length}`;
    clearTimeout(tap.reset); tap.reset = setTimeout(() => { btn.textContent = 'Tap'; }, 2200);
    if (bpm !== settings().bpm) L.metro.set({ bpm });
    if (on && ctx && timer) {                 // line the clicks up with the taps
      nextAt = ctx.currentTime + 60 / effBpm() - (ctx.outputLatency || 0);
      count = taps.length;
    }
    render();
  }

  // ---------------------------------------------------------------------------
  // Guess: listen to the song (content.js) and set the BPM
  // ---------------------------------------------------------------------------
  const LISTEN = 15;   // seconds of music
  const pending = new Map();
  if (E.DOCKED) {
    window.addEventListener('message', (e) => {
      if (e.source !== window.parent || e.origin !== E.PARENT_ORIGIN) return;
      const d = e.data || {};
      if (d.mygc !== 'tempo' || typeof d.reqId !== 'string') return;
      const done = pending.get(d.reqId);
      if (done) { pending.delete(d.reqId); done(d.result); }
    });
  }
  function toPage(msg) {
    if (E.DOCKED) return E.toParent(msg.docked);
    return chrome.runtime.sendMessage({ type: 'mygc:toTab', tabId: E.getTabId(), msg: msg.window });
  }
  function requestTempo() {
    const limit = (LISTEN * 2 + 15) * 1000;
    if (!E.hasChrome) return Promise.resolve({ ok: false, reason: 'error' });
    if (!E.DOCKED) {
      return Promise.race([
        toPage({ window: { type: 'mygc:tempo', secs: LISTEN } }).catch(() => null),
        new Promise((r) => setTimeout(() => r({ ok: false, reason: 'timeout' }), limit)),
      ]).then((r) => (r && typeof r === 'object' && 'ok' in r ? r : { ok: false, reason: 'notab' }));
    }
    return new Promise((resolve) => {
      const reqId = Math.random().toString(36).slice(2);
      const t = setTimeout(() => { pending.delete(reqId); resolve({ ok: false, reason: 'timeout' }); }, limit);
      pending.set(reqId, (r) => { clearTimeout(t); resolve(r || { ok: false, reason: 'error' }); });
      toPage({ docked: { mygc: 'tempo', reqId, secs: LISTEN } });
    });
  }
  const WHY = {
    novideo: 'Open a YouTube video first.',
    noaudio: 'Couldn’t hear the video. Play it for a moment, then try Guess again.',
    audio: 'Chrome is blocking sound on the YouTube page. Click the video once, then try Guess again.',
    silent: 'It was too quiet to hear a beat. Turn the video’s volume up and try again.',
    short: 'Not enough of the song played. Let it play, then try again.',
    busy: 'Already listening…',
    timeout: 'The YouTube page took too long to answer. Try again.',
    notab: 'The YouTube tab isn’t answering. Reload it and try again.',
    error: 'Couldn’t listen to the video. Reload the YouTube tab and try again.',
  };
  let guessing = false, countdown = 0;
  async function guess() {
    if (guessing) {                       // second click: stop listening
      toPage({ docked: { mygc: 'tempo-cancel' }, window: { type: 'mygc:tempoCancel' } });
      return;
    }
    if (!E.getVideo()) { E.toast(WHY.novideo, true); return; }
    const videoAtStart = E.getVideo();
    guessing = true;
    let left = LISTEN;
    $('mtCat').classList.add('listening');
    $('mtGuess').classList.add('busy');
    $('mtGuess').title = 'Listening… click to stop';
    const label = () => { $('mtGuessLbl').textContent = `Listening ${Math.max(1, left)}s`; };
    label();
    countdown = setInterval(() => { if (L.playback().playing) left--; label(); }, 1000);
    E.toast('Listening to the song… let it play');
    let r;
    try { r = await requestTempo(); } finally {
      guessing = false;
      clearInterval(countdown);
      $('mtCat').classList.remove('listening');
      $('mtGuess').classList.remove('busy');
      $('mtGuess').title = 'Guess the BPM by listening to the song';
      $('mtGuessLbl').textContent = 'Guess';
    }
    if (E.getVideo() !== videoAtStart) return;
    if (!r || !r.ok) {
      if (r && r.reason === 'cancelled') return;
      E.toast(WHY[r && r.reason] || WHY.error, true);
      return;
    }
    const bpm = clampBpm(r.bpm);
    L.metro.set({ bpm });
    render();
    const alts = [...new Set((r.alts || []).map(clampBpm))].filter((b) => b !== bpm).slice(0, 2);
    const sure = r.confidence >= 0.5 ? '' : ' (not sure)';
    E.toast(`${bpm} BPM${sure}${alts.length ? ` · could also be ${alts.join(' or ')}` : ''}`);
  }
  $('mtGuess').addEventListener('click', guess);

  // ---------------------------------------------------------------------------
  // Settings menu: sound, beats per bar, options, volume, ½ / ×2
  // ---------------------------------------------------------------------------
  function savePrefs() { E.store.set({ metroPrefs: prefs }).catch(() => {}); }
  function preview(name) {
    audio();
    const t = ctx.currentTime + 0.03;
    const { beats } = settings();
    sound(name, t, 0, beats, 0);
    sound(name, t + 0.32, 1, beats, 1);
  }
  E.builders.metroMenu = (menu) => {
    const group = (text) => { const g = document.createElement('div'); g.className = 'menu-group'; g.textContent = text; menu.appendChild(g); };
    const rebuild = () => { menu.textContent = ''; E.builders.metroMenu(menu); };
    group('Sound');
    const grid = document.createElement('div');
    grid.className = 'mt-sounds';
    SOUNDS.forEach(([id, name]) => {
      // A copy of a menu item without its close-on-click, so you can try the sounds one after another.
      const b = E.item({ html: `<span>${name}</span>`, selected: prefs.sound === id, onPick: () => {} }).cloneNode(true);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { prefs.sound = id; savePrefs(); preview(id); rebuild(); });
      grid.appendChild(b);
    });
    menu.appendChild(grid);

    group('Volume');
    const vol = document.createElement('div');
    vol.className = 'mt-vol';
    const range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.step = '1';
    range.value = String(Math.round(prefs.volume * 100));
    range.setAttribute('aria-label', 'Metronome volume');
    const out = document.createElement('output');
    out.textContent = `${range.value}%`;
    range.addEventListener('input', () => {
      prefs.volume = +range.value / 100;
      out.textContent = `${range.value}%`;
      if (master) master.gain.setTargetAtTime(prefs.volume, ctx.currentTime, 0.02);
    });
    range.addEventListener('change', () => { savePrefs(); if (!on) preview(prefs.sound); });
    vol.append(range, out);
    menu.appendChild(vol);

    group('Beats per bar');
    const { beats, bpm } = settings();
    menu.appendChild(E.item({
      html: '<span>Accent the first beat of</span>', hint: beats > 1 ? `${beats} beats` : 'none',
      sub: (m) => {
        [[1, 'No accent'], [2, '2 (2/4)'], [3, '3 (3/4, waltz)'], [4, '4 (4/4)'], [5, '5 (5/4)'], [6, '6 (6/8)'], [7, '7 (7/8)'], [8, '8'], [9, '9 (9/8)'], [12, '12 (12/8)']]
          .forEach(([n, text]) => m.appendChild(E.item({ html: `<span>${text}</span>`, selected: beats === n, onPick: () => { L.metro.set({ beats: n }); count = 0; render(); } })));
      },
    }));

    menu.appendChild(E.sep());
    menu.appendChild(E.item({ html: '<span>Follow the video’s speed</span>', selected: prefs.follow, onPick: () => { prefs.follow = !prefs.follow; savePrefs(); render(); } }));
    menu.appendChild(E.item({ html: '<span>Only while the video plays</span>', selected: prefs.withVideo, onPick: () => { prefs.withVideo = !prefs.withVideo; savePrefs(); render(); } }));
    // which paw the cat waves (as the cat sees it: its left paw is on your right)
    menu.appendChild(E.item({
      html: '<span>The cat waves its</span>', hint: prefs.hand === 'right' ? 'Right Paw' : 'Left Paw',
      sub: (m) => [['left', 'Left Paw'], ['right', 'Right Paw']].forEach(([v, t]) => m.appendChild(E.item({ html: `<span>${t}</span>`, selected: prefs.hand === v, onPick: () => { prefs.hand = v; savePrefs(); render(); } }))),
    }));
    menu.appendChild(E.sep());
    menu.appendChild(E.item({ html: '<span>Half time</span>', hint: `÷2 → ${clampBpm(bpm / 2)}`, onPick: () => setBpm(bpm / 2) }));
    menu.appendChild(E.item({ html: '<span>Double time</span>', hint: `×2 → ${clampBpm(bpm * 2)}`, onPick: () => setBpm(bpm * 2) }));
  };

  // ---------------------------------------------------------------------------
  // Drawing
  // ---------------------------------------------------------------------------
  let lastEff = '';
  function render() {
    const { bpm } = settings();
    $('metro').classList.toggle('on', on);
    $('mtCat').setAttribute('aria-pressed', String(on));
    $('mtCat').classList.toggle('righty', prefs.hand === 'right');
    $('mtOn').setAttribute('aria-checked', String(on));
    $('mtOnLabel').textContent = on ? 'On' : 'Off';
    if (document.activeElement !== bpmIn) bpmIn.value = String(bpm);
    // At another speed (and following it), the caption shows what you actually hear.
    const r = rate();
    const eff = prefs.follow && Math.abs(r - 1) > 0.004 ? `→ ${Math.round(bpm * r)}` : '';
    if (eff !== lastEff) {
      lastEff = eff;
      $('mtBpmLbl').textContent = eff ? `BPM ${eff}` : 'BPM';
      $('mtBpmLbl').classList.toggle('eff', !!eff);
      $('mtBpmLbl').parentElement.parentElement.title = eff
        ? `${bpm} BPM in the song; ${Math.round(bpm * r)} at the video’s ${Math.round(r * 100)}% speed`
        : 'Beats per minute (↑/↓ change it, Shift for 5)';
    }
    drawDots();
  }
  // The loop's BPM changes when you pick another loop or video.
  window.addEventListener('mygc:loop-changed', render);
  setInterval(() => { if (on || lastEff) render(); }, 500);   // follows the video's speed

  E.store.get('metroPrefs').then((r) => {
    const p = r && r.metroPrefs;
    if (p && typeof p === 'object') {
      if (SOUNDS.some(([id]) => id === p.sound)) prefs.sound = p.sound;
      if (Number.isFinite(p.volume)) prefs.volume = Math.max(0, Math.min(1, p.volume));
      prefs.follow = p.follow !== false;
      prefs.withVideo = p.withVideo === true;
      prefs.hand = p.hand === 'right' ? 'right' : 'left';
      render();
    }
  }).catch(() => {});
  render();

  // The song's time signature (Instrument · Tuning · Capo · Time row): picking one sets the beats in a bar
  window.addEventListener('mygc:time-changed', (e) => {
    const b = e.detail && e.detail.picked && window.FretChords ? window.FretChords.getTimeSig() : null;
    if (b && b !== settings().beats) { L.metro.set({ beats: b }); render(); }
  });
  window.FretMetronome = { setOn, isOn: () => on, guess, tap, setOpen: (v) => setOpen(!!v), getBpm: () => settings().bpm };
})();
