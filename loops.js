/* My YouTube Guitar Companion Loops: A–B looping for the YouTube video, saved per video.
 *
 * The loop itself runs in the YouTube page (content.js). This file is the
 * panel: it sends commands and shows the live status it streams back.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const $ = (id) => document.getElementById(id);

  const SPEED = { min: 7, max: 500, step: 5 };     // % (Chrome can't go below 6.25%)
  const PAUSE = { min: 0, max: 60, step: 0.5 };    // seconds
  const STEP = { min: 1, max: 100, step: 5 };      // % change per loop (direction comes from From → To)
  const PITCH = { min: -12, max: 12, step: 1 };    // semitones (half steps) the video is moved up or down
  const NUDGE = 0.1;                               // seconds (Shift = 1 s)
  // bpm / beats: the metronome (metronome.js), saved with the song and with each loop.
  const DEFAULTS = { a: null, b: null, on: true, speedOn: true, speed: 100, pause: 0, rampOn: false, rampFrom: 50, rampTo: 100, rampStep: 5, rampRepeat: false, bpm: 120, beats: 4, pitch: 0 };
  const KEYS = ['a', 'b', 'on', 'speedOn', 'speed', 'pause', 'rampOn', 'rampFrom', 'rampTo', 'rampStep', 'rampRepeat', 'bpm', 'beats', 'pitch'];
  // Loops saved before the metronome have no BPM: they keep whatever the metronome is set to.
  // Song-wide settings: a saved loop without them leaves them as they are
  const METRO_KEYS = ['bpm', 'beats', 'pitch'];

  let videoKey = null;                                             // storage key for this video
  let data = { loops: [], selectedId: null, cur: { ...DEFAULTS } };
  let status = null;                                               // last status from the page
  let open = true;        // the Loops header (time, status) is always live
  let expanded = false;   // the rest of the Loops panel

  // ---------------------------------------------------------------------------
  // Talking to the YouTube page
  // ---------------------------------------------------------------------------
  function send(cmd) {
    if (!E.hasChrome) return;
    if (E.DOCKED) {
      E.toParent({ mygc: 'player', cmd });
    } else {
      chrome.runtime.sendMessage({ type: 'mygc:toTab', tabId: E.getTabId(), msg: { type: 'mygc:player', cmd } }).catch(() => {});
    }
  }
  const loopConfig = () => {
    const c = data.cur;
    const cfg = Object.fromEntries(KEYS.map((k) => [k, c[k]]));
    // Increment only applies once a valid loop (A before B) is set.
    cfg.speedOn = true;   // Speed always works, loop or not
    cfg.rampOn = validLoop() && !!c.rampOn;
    return cfg;
  };
  const validLoop = () => data.cur.a != null && data.cur.b != null && data.cur.a < data.cur.b;
  const halfLoop = () => (data.cur.a == null) !== (data.cur.b == null);

  // Inline error in the status line (no pop-ups).
  let errMsg = '', errUntil = 0, errTimer = 0;
  function showError(msg, el) {
    errMsg = msg; errUntil = Date.now() + 3500;
    if (el) shake(el);
    renderLive();
    clearTimeout(errTimer);
    errTimer = setTimeout(renderLive, 3600);
  }

  let lastStatusAt = Date.now();   // grace period at start-up
  let mismatchSince = 0;
  let conflictToastAt = 0;
  function onStatus(s) {
    if (!s || typeof s !== 'object') return;
    status = s;
    lastStatusAt = Date.now();
    if (s.conflict && Date.now() - conflictToastAt > 20000) {
      conflictToastAt = Date.now();
      E.toast(s.other
        ? `${s.other} is also holding this video’s speed. Close its panel on this tab to use My YouTube Guitar Companion’s speed.`
        : 'Another extension is holding this video’s speed. Turn it off on this tab to use My YouTube Guitar Companion’s speed.', true);
    }
    renderLive();
    kickClock();
  }
  if (E.DOCKED) {
    window.addEventListener('message', (e) => {
      if (e.source !== window.parent || e.origin !== E.PARENT_ORIGIN) return;
      if (e.data && e.data.mygc === 'status') onStatus(e.data.status);
    });
  } else if (E.hasChrome) {
    chrome.runtime.onMessage.addListener((msg, sender) => {
      if (!msg || msg.type !== 'mygc:status' || !sender.tab) return;
      const tabId = E.getTabId();
      if (tabId == null || sender.tab.id === tabId) onStatus(msg.status);
    });
  }
  // Ask the page to keep streaming status (it stops ~5 s after the last hello).
  setInterval(() => { send({ type: 'hello' }); if (open) renderLive(); }, 2000);
  setTimeout(() => send({ type: 'hello' }), 300);

  // ---------------------------------------------------------------------------
  // Time helpers
  // ---------------------------------------------------------------------------
  function nowTime() {
    if (!status) return 0;
    let t = status.t;
    if (!status.paused && !status.waiting) t += ((Date.now() - status.at) / 1000) * status.rate;
    return status.d ? Math.min(t, status.d) : t;
  }
  const round1 = (t) => Math.round(t * 10) / 10;
  function fmt(t) {
    if (t == null || !isFinite(t)) return '';
    t = Math.max(0, round1(t));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const sec = (t % 60).toFixed(1).padStart(4, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  }
  function parseTime(str) {
    const parts = String(str).trim().split(':');
    if (!parts.length || parts.length > 3 || parts.some((p) => p === '' || !/^\d+(\.\d+)?$/.test(p))) return NaN;
    return parts.reduce((acc, p) => acc * 60 + parseFloat(p), 0);
  }
  const duration = () => (status && status.d) || Infinity;

  function shake(el) {
    el.classList.remove('lp-shake');
    void el.offsetWidth;
    el.classList.add('lp-shake');
  }

  // ---------------------------------------------------------------------------
  // State changes
  // ---------------------------------------------------------------------------
  const selected = () => data.loops.find((l) => l.id === data.selectedId) || null;
  function isDirty() {
    const l = selected();
    if (!l) return false;
    return KEYS.some((k) => (METRO_KEYS.includes(k) && l[k] == null ? false : (l[k] ?? DEFAULTS[k]) !== data.cur[k]));
  }

  let saveTimer = null;
  function persist() {
    if (!videoKey) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => E.store.set({ [videoKey]: data }), 300);
  }

  /** Something in the working loop changed: save, tell the page, redraw. */
  function changed() {
    persist();
    autoSaveSoon();
    send({ type: 'config', loop: loopConfig() });
    render();
  }

  function setPoint(which, t, el) {
    const c = data.cur;
    t = round1(t);
    if (which === 'a') {
      if (t < 0 || (c.b != null && t >= c.b)) { showError(c.b != null && t === c.b ? 'A can’t be the same as B' : 'A has to be before B', el); return false; }
      c.a = t;
    } else {
      if (t <= 0 || t > duration() + 0.05 || (c.a != null && t <= c.a)) { showError(c.a != null && t === c.a ? 'B can’t be the same as A' : 'B has to be after A', el); return false; }
      c.b = t;
    }
    errUntil = 0;
    changed();
    return true;
  }

  $('lpSetA').addEventListener('click', () => setPoint('a', nowTime(), $('lpA')));
  $('lpSetB').addEventListener('click', () => setPoint('b', nowTime(), $('lpB')));

  // ---------------------------------------------------------------------------
  // Scrub slider (under Set A / Set B): the whole video. Drag anywhere to move
  // the video (Shift: slow, for fine moves); drag the A / B flags to move the
  // loop's ends. Arrow keys when it has focus: 1 s (Shift 5 s).
  // ---------------------------------------------------------------------------
  let scrubT = null;          // the time being dragged to
  let dragWhich = null;       // 'seek', 'a' or 'b' while dragging
  let lastSeekAt = 0, seekTimer = 0;
  function seekTo(t, now) {
    const d = duration();
    t = Math.max(0, Math.min(isFinite(d) ? d : t, t));
    if (status) { status.t = t; status.at = Date.now(); }   // show it right away (the page confirms)
    clearTimeout(seekTimer);
    const go = () => { lastSeekAt = Date.now(); send({ type: 'seek', t }); };
    if (now || Date.now() - lastSeekAt > 70) go(); else seekTimer = setTimeout(go, 70);
  }
  function scrubTime(e, el, from, startX) {
    const r = el.getBoundingClientRect();
    const d = duration();
    if (!isFinite(d) || r.width <= 0) return null;
    const fine = e.shiftKey ? 0.1 : 1;               // Shift: a tenth of the speed
    const x = startX + (e.clientX - startX) * fine;
    const t = from != null && e.shiftKey ? from + ((e.clientX - startX) / r.width) * d * fine : ((x - r.left) / r.width) * d;
    return Math.max(0, Math.min(d, t));
  }
  (function wireScrub() {
    const el = $('lpScrub');
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !isFinite(duration())) return;
      if (e.target.closest('.lp-scrub-lbl')) return;      // a loop's label: picks that loop (click)
      e.preventDefault();
      let flag = e.target.closest('.lp-scrub-flag');
      if (flag && e.clientY < flag.getBoundingClientRect().top) flag = null;     // its line over the track: that's a seek
      const which = flag ? flag.dataset.pt : null;
      const c = data.cur;
      const startX = e.clientX;
      const from = which ? c[which] : (e.shiftKey ? nowTime() : null);
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      dragWhich = which || 'seek';
      const move = (ev) => {
        let t = scrubTime(ev, el, from, startX);
        if (t == null) return;
        if (which) {
          // keep A before B (at least 0.1 s apart)
          t = round1(which === 'a' ? Math.min(t, (c.b != null ? c.b : duration()) - NUDGE) : Math.max(t, (c.a != null ? c.a : 0) + NUDGE));
          if (t !== c[which]) { c[which] = t; render(); }
          scrubT = t;
        } else {
          scrubT = t;
          seekTo(t);
        }
        drawScrub();
      };
      const up = (ev) => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        el.classList.remove('dragging');
        if (which) {
          changed();
          seekTo(which === 'a' ? c.a : Math.max(c.a ?? 0, c.b - 2), true);   // hear it: A, or just before B
        } else if (scrubT != null) seekTo(scrubT, true);
        scrubT = null; dragWhich = null;
        drawScrub();
        renderLive();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      if (!which && from == null) move(e);          // a click jumps there
    });
    // hover: show the time under the mouse
    el.addEventListener('pointermove', (e) => {
      const tip = $('lpScrubTip');
      const d = duration();
      if (!isFinite(d)) { tip.hidden = true; return; }
      const r = el.getBoundingClientRect();
      const t = scrubT != null ? scrubT : Math.max(0, Math.min(d, ((e.clientX - r.left) / r.width) * d));
      const x = scrubT != null ? (scrubT / d) * r.width : e.clientX - r.left;
      tip.textContent = fmt(t);
      tip.style.left = `${Math.max(0, Math.min(r.width, x))}px`;
      tip.hidden = false;
    });
    el.addEventListener('pointerleave', () => { if (scrubT == null) $('lpScrubTip').hidden = true; });
    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 5 : 1;
      let t = null;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') t = nowTime() - step;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') t = nowTime() + step;
      else if (e.key === 'Home') t = 0;
      else if (e.key === 'End' && isFinite(duration())) t = duration() - 0.5;
      if (t == null) return;
      e.preventDefault(); e.stopPropagation();
      seekTo(t, true);
      drawScrub(); renderLive();
    });
  })();
  function drawScrub() {
    const el = $('lpScrub');
    if (!el) return;
    const d = duration();
    const ok = isFinite(d) && d > 0;
    el.classList.toggle('off', !ok);
    el.title = ok ? 'Drag to move through the video (hold Shift for fine moves). Drag the A or B flag to move that end of the loop.' : 'Waiting for the video…';
    $('lpScrubDur').textContent = ok ? fmt(d).replace(/\.\d$/, '') : '–:––';
    if (!ok) return;
    const c = data.cur;
    const pct = (v) => `${Math.max(0, Math.min(100, (v / d) * 100))}%`;
    const vt = dragWhich === 'seek' && scrubT != null ? scrubT : nowTime();
    $('lpScrubThumb').style.left = pct(vt);
    $('lpScrubFill').style.width = pct(vt);
    el.setAttribute('aria-valuemax', String(Math.round(d)));
    el.setAttribute('aria-valuenow', String(Math.round(vt)));
    el.setAttribute('aria-valuetext', fmt(vt));
    const fa = $('lpScrubA'), fb = $('lpScrubB'), ab = $('lpScrubAB');
    fa.hidden = c.a == null; fb.hidden = c.b == null;
    fa.classList.toggle('dragging', dragWhich === 'a'); fb.classList.toggle('dragging', dragWhich === 'b');
    if (c.a != null) { fa.style.left = pct(c.a); fa.title = `A ${fmt(c.a)}: drag to move`; }
    if (c.b != null) { fb.style.left = pct(c.b); fb.title = `B ${fmt(c.b)}: drag to move`; }
    ab.hidden = c.a == null || c.b == null;
    if (!ab.hidden) { ab.style.left = pct(c.a); ab.style.width = `calc(${pct(c.b)} - ${pct(c.a)})`; }
    ab.classList.toggle('on', !!c.on);
    drawTimelineLoops(d);
  }
  // Every loop on the timeline: its name on top, its part of the video on the track.
  // The loop you're on is green; the others are gray (click a name to go to that loop).
  let tlSig = '';
  function drawTimelineLoops(d) {
    const el = $('lpScrub'), labels = $('lpScrubLabels'), segs = $('lpScrubSegs');
    const c = data.cur, sel = selected();
    const items = data.loops.filter((l) => l.id !== data.selectedId && l.a != null && l.b != null && l.b > l.a)
      .map((l) => ({ id: l.id, name: l.name, a: l.a, b: l.b, cur: false }));
    if (validLoop()) items.push({ id: sel ? sel.id : '', name: sel ? sel.name : nextName(), a: c.a, b: c.b, cur: true, unsaved: !sel });
    const W = el.clientWidth;
    const sig = JSON.stringify([W, d, items]);
    if (sig === tlSig) return;
    tlSig = sig;
    labels.textContent = ''; segs.textContent = '';
    const pct = (v) => `${Math.max(0, Math.min(100, (v / d) * 100))}%`;
    items.sort((x, y) => x.a - y.a || (x.cur ? 1 : -1));
    const lanes = [];                                  // right edge (px) of the last label in each lane
    items.forEach((it) => {
      const seg = document.createElement('div');
      seg.className = `lp-scrub-seg${it.cur ? ' cur' : ''}`;
      seg.style.left = pct(it.a); seg.style.width = `calc(${pct(it.b)} - ${pct(it.a)})`;
      if (!it.cur) segs.appendChild(seg);              // the current one is the green A–B band
      const lb = document.createElement('div');
      lb.className = `lp-scrub-lbl${it.cur ? ' cur' : ''}${it.unsaved ? ' unsaved' : ''}`;
      lb.textContent = it.name;
      lb.title = `${it.name}: ${fmt(it.a)}–${fmt(it.b)}${it.cur ? (it.unsaved ? ' (not saved yet)' : ' (the loop you\'re on)') : ' · click to go to this loop'}`;
      lb.style.left = pct(it.a);
      labels.appendChild(lb);
      const x = (it.a / d) * W;
      const w = Math.min(lb.offsetWidth, 140);
      let lane = lanes.findIndex((r) => r + 4 <= x);
      if (lane < 0 && lanes.length < 3) { lane = lanes.length; lanes.push(0); }
      if (lane < 0) lane = lanes.indexOf(Math.min(...lanes));   // full: share the least busy lane
      lanes[lane] = x + w;
      lb.style.top = `${lane * 15}px`;
      if (!it.cur) lb.addEventListener('click', (e) => { e.stopPropagation(); selectLoop(it.id); });
    });
    el.style.setProperty('--lanes', String(Math.max(1, lanes.length)));
  }

  // Fine-tune A/B: − / + (Shift = 1 s). Jumps the video there so you can hear it.
  function nudge(which, dir, big) {
    const c = data.cur;
    const cur = c[which];
    if (cur == null) return;
    const lo = which === 'a' ? 0 : (c.a != null ? c.a + NUDGE : NUDGE);
    const hi = which === 'a' ? (c.b != null ? c.b - NUDGE : duration()) : duration();
    const next = round1(Math.max(lo, Math.min(hi, cur + dir * (big ? 1 : NUDGE))));
    if (next === cur) { shake($(which === 'a' ? 'lpA' : 'lpB')); return; }
    c[which] = next;
    changed();
    send({ type: 'seek', t: which === 'a' ? c.a : Math.max(c.a ?? 0, c.b - 2) });
  }

  // Typing a time into A or B.
  function commitTimeInput(which) {
    const input = $(which === 'a' ? 'lpAVal' : 'lpBVal');
    const t = parseTime(input.value);
    if (!isFinite(t) || !setPoint(which, t, $(which === 'a' ? 'lpA' : 'lpB'))) {
      if (!isFinite(t) && input.value.trim()) showError('Use m:ss.s, e.g. 1:23.5', $(which === 'a' ? 'lpA' : 'lpB'));
      render();
    }
  }

  // Speed / pause / speed-change fields.
  const FIELDS = {
    speed: { input: 'lpSpeed', spec: SPEED, show: (v) => `${v}%`, parse: (s) => parseFloat(String(s).replace('%', '')), hint: 'Speed: 7–500%' },
    pause: { input: 'lpPause', spec: PAUSE, show: (v) => `${v}s`, parse: (s) => parseFloat(String(s).replace(/s(ec)?/i, '')), hint: 'Delay: 0–60 seconds' },
    rampFrom: { input: 'lpRampFrom', spec: SPEED, show: (v) => `${v}%`, parse: (s) => parseFloat(String(s).replace('%', '')), hint: 'Start speed: 7–500%' },
    rampTo: { input: 'lpRampTo', spec: SPEED, show: (v) => `${v}%`, parse: (s) => parseFloat(String(s).replace('%', '')), hint: 'End speed: 7–500%' },
    pitch: { input: 'lpPitch', spec: PITCH, show: (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'), parse: (s) => parseFloat(String(s).replace(/[−–]/g, '-').replace(/[^\d.+-]/g, '')), hint: 'Pitch: −12 to +12 half steps' },
    rampStep: { input: 'lpRampStep', spec: STEP, show: (v) => `${v}%`, parse: (s) => parseFloat(String(s).replace(/[%+−-]/g, '')), hint: 'Change per loop: 1–100%' },
  };
  const roundTo = (v, step) => Math.round(v / step) * step;
  function setField(name, value) {
    const f = FIELDS[name];
    const { min, max } = f.spec;
    if (!isFinite(value) || value < min || value > max) {
      showError(f.hint, $(f.input).parentElement);
      render();
      return;
    }
    data.cur[name] = Math.round(value * 100) / 100;
    changed();
  }
  function stepField(name, dir, big, fromKeys = false) {
    const f = FIELDS[name];
    // − / + while the box still has the cursor: take what's typed there first (and let go
    // of the box, which would otherwise keep showing the old number and put it back)
    const inp = $(f.input);
    if (inp && !fromKeys && document.activeElement === inp) inp.blur();
    const step = f.spec.step * (big ? 5 : 1);
    const was = Number.isFinite(data.cur[name]) ? data.cur[name] : DEFAULTS[name];
    let v = roundTo(was + dir * step, f.spec.step);
    if (!Number.isFinite(v)) v = DEFAULTS[name];
    v = Math.max(f.spec.min, Math.min(f.spec.max, v));                  // (0 is a real value: Pitch goes −1, 0, +1)
    data.cur[name] = Math.round(v * 100) / 100;
    changed();
    if (fromKeys && inp) inp.value = f.show(data.cur[name]);       // ↑ / ↓ in the box: show the new number there
  }

  // Buttons that repeat while held (− / +).
  function holdRepeat(btn, fn) {
    let t1 = null, t2 = null;
    const stop = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', (e) => {
      if (btn.disabled || e.button !== 0) return;
      e.preventDefault();
      fn(e.shiftKey);
      t1 = setTimeout(() => { t2 = setInterval(() => fn(e.shiftKey), 90); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  }
  document.querySelectorAll('.loops [data-nudge]').forEach((b) => holdRepeat(b, (big) => nudge(b.dataset.nudge, +b.dataset.dir, big)));
  document.querySelectorAll('.loops [data-field]').forEach((b) => holdRepeat(b, (big) => stepField(b.dataset.field, +b.dataset.dir, big)));

  // Inputs: Enter/blur commits, Esc cancels, ↑/↓ steps.
  function wireInput(input, commit, step) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); input.dataset.cancel = '1'; input.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey); input.select(); }
    });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', () => {
      if (input.dataset.cancel) { delete input.dataset.cancel; render(); return; }
      commit();
    });
  }
  wireInput($('lpAVal'), () => commitTimeInput('a'), (d, big) => nudge('a', d, big));
  wireInput($('lpBVal'), () => commitTimeInput('b'), (d, big) => nudge('b', d, big));
  Object.entries(FIELDS).forEach(([name, f]) => {
    wireInput($(f.input), () => {
      const v = f.parse($(f.input).value);
      if (v === data.cur[name]) return render();
      setField(name, v);
    }, (d, big) => stepField(name, d, big, true));
  });

  $('lpOn').addEventListener('click', () => { data.cur.on = !data.cur.on; changed(); });
  $('lpNew').addEventListener('click', () => newLoop());

  // To A / To B. With the loop on, To B starts 2 s before B so you hear the end.
  $('lpToA').addEventListener('click', () => { if (data.cur.a != null) send({ type: 'seek', t: data.cur.a }); });
  $('lpToB').addEventListener('click', () => {
    const c = data.cur;
    if (c.b == null) return;
    send({ type: 'seek', t: c.on && c.a != null ? Math.max(c.a, c.b - 2) : c.b });
  });
  $('lpRampOn').addEventListener('click', () => { if (!validLoop()) return; data.cur.rampOn = !data.cur.rampOn; changed(); });
  // Increment repeat: start over from "from" after reaching "to" (default: stay at "to")
  $('lpRampRepeat').addEventListener('click', () => { data.cur.rampRepeat = !data.cur.rampRepeat; changed(); });
  // Speed on/off: off leaves the video at its normal speed (your setting is kept).

  // Play / pause.
  const isPlaying = () => status && (!status.paused || status.waiting);
  $('lpPlay').addEventListener('click', () => {
    if (isPlaying()) send({ type: 'pause' });
    else send({ type: 'play', loop: loopConfig() });
    if (status) { status = { ...status, paused: !isPlaying(), waiting: false, at: Date.now(), t: nowTime() }; renderLive(); }
  });

  // ---------------------------------------------------------------------------
  // Loops in the notes: right-click ▸ Insert loop puts a chip in the text;
  // clicking a chip selects that loop and plays it.
  // ---------------------------------------------------------------------------
  const editorEl = document.getElementById('editor');
  // The Edit menu and the right-click menu list this video's loops (insert.js).
  const publishLoopMenu = () => window.dispatchEvent(new Event('mygc:lists-changed'));

  function fillChip(chip, l) {
    chip.textContent = l ? `${l.name} · ${fmt(l.a)}–${fmt(l.b)}` : 'Loop deleted';
    chip.classList.toggle('missing', !l);
    chip.title = l ? 'Play This Loop' : '';
  }
  function refreshChips() {
    editorEl.querySelectorAll('span.fn-loop[data-loop]').forEach((chip) => {
      const l = data.loops.find((x) => x.id === chip.dataset.loop);
      const text = l ? `${l.name} · ${fmt(l.a)}–${fmt(l.b)}` : 'Loop deleted';
      if (chip.textContent !== text) fillChip(chip, l);
    });
  }
  function insertLoopChip(id) {
    const l = data.loops.find((x) => x.id === id);
    if (!l) return;
    const chip = document.createElement('span');
    chip.className = 'fn-loop';
    chip.contentEditable = 'false';
    chip.dataset.loop = l.id;
    fillChip(chip, l);
    const sel = window.getSelection();
    let range = sel.rangeCount ? sel.getRangeAt(0) : null;
    if (!range || !editorEl.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editorEl.lastElementChild || editorEl);
    }
    range.collapse(false);                       // never replace selected text
    const space = document.createTextNode('\u00a0');
    range.insertNode(space);
    range.insertNode(chip);
    range.setStartAfter(space);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    editorEl.focus();
    editorEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
  }
  window.FretLoops = {
    // The metronome's BPM and beats per bar live in the working loop (and each saved loop).
    metro: {
      get: () => ({ bpm: data.cur.bpm ?? DEFAULTS.bpm, beats: data.cur.beats ?? DEFAULTS.beats }),
      set: (patch) => { METRO_KEYS.forEach((k) => { if (patch[k] != null) data.cur[k] = patch[k]; }); changed(); },
    },
    // What the video is doing right now (the metronome follows its speed).
    playback: () => ({ playing: !!isPlaying(), rate: status && status.rate > 0 ? status.rate : 1, known: !!status }),
    list: () => data.loops.map((l) => ({ id: l.id, name: l.name, range: `${fmt(l.a)}–${fmt(l.b)}` })),
    insert: (id, range) => { E.placeCaret(range); insertLoopChip(String(id)); },
  };
  if (E.hasChrome) {
    chrome.runtime.onMessage.addListener((msg, sender) => {
      if (!msg || msg.type !== 'mygc:insertLoop' || sender.id !== chrome.runtime.id || sender.tab) return;
      insertLoopChip(String(msg.id));
    });
  }
  // Click a chip: play that loop from the start (Loop switches on). Click again
  // while it plays: stop. Click again: from the start.
  editorEl.addEventListener('click', (e) => {
    const chip = e.target.closest && e.target.closest('span.fn-loop[data-loop]');
    if (!chip || !editorEl.contains(chip)) return;
    e.preventDefault();
    const l = data.loops.find((x) => x.id === chip.dataset.loop);
    if (!l) { showError('That loop was deleted'); return; }
    const stop = data.selectedId === l.id && isPlaying();
    if (stop) {
      send({ type: 'pause' });
    } else {
      if (data.selectedId !== l.id) selectLoop(l.id);
      if (!data.cur.on) { data.cur.on = true; changed(); }
      send({ type: 'play', loop: loopConfig(), restart: true });
    }
    if (status) { status = { ...status, paused: stop, waiting: false, at: Date.now(), t: nowTime() }; }
    renderLive();
  });
  function markPlayingChips(playing) {
    editorEl.querySelectorAll('span.fn-loop[data-loop]').forEach((chip) => {
      chip.classList.toggle('playing', !!playing && chip.dataset.loop === data.selectedId);
    });
  }

  // ---------------------------------------------------------------------------
  // Saved loops: pick, new, save, rename, delete
  // ---------------------------------------------------------------------------
  const PENCIL_SVG = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const TRASH_SVG = '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  function deleteLoop(id) {
    const l = data.loops.find((x) => x.id === id);
    if (!l) return;
    data.loops = data.loops.filter((x) => x.id !== id);
    // the loop you had loaded: Set A / Set B start over
    if (data.selectedId === id) { data.selectedId = null; data.cur.a = null; data.cur.b = null; }
    E.toast(`Deleted “${l.name}”`);
    changed();
  }
  E.builders.loopMenu = (menu) => {
    const title = videoName(E.getVideo()) || 'This video';
    const head = document.createElement('div');
    head.className = 'menu-group lp-video';
    head.textContent = title;
    head.title = title;
    menu.appendChild(head);
    if (!data.loops.length) {
      const empty = document.createElement('div');
      empty.className = 'menu-item lp-empty';
      empty.textContent = 'No saved loops yet';
      menu.appendChild(empty);
    }
    const redraw = () => { menu.textContent = ''; E.builders.loopMenu(menu); };
    const moveLoop = (from, to) => {
      if (to < 0 || to >= data.loops.length || from === to) return;
      const [x] = data.loops.splice(from, 1);
      data.loops.splice(to, 0, x);
      changed();
      redraw();
    };
    let dragFrom = -1;
    data.loops.forEach((l, k) => {
      const row = document.createElement('div');
      row.className = 'lp-li';
      // drag a loop up or down the list (or use the arrows)
      row.draggable = true;
      row.addEventListener('dragstart', (e) => { dragFrom = k; row.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', l.id); } catch (_) {} });
      row.addEventListener('dragend', () => { row.classList.remove('drag'); menu.querySelectorAll('.over-top, .over-bottom').forEach((x) => x.classList.remove('over-top', 'over-bottom')); });
      row.addEventListener('dragover', (e) => { if (dragFrom < 0 || dragFrom === k) return; e.preventDefault(); const r = row.getBoundingClientRect(), below = e.clientY > r.top + r.height / 2; row.classList.toggle('over-bottom', below); row.classList.toggle('over-top', !below); });
      row.addEventListener('dragleave', () => row.classList.remove('over-top', 'over-bottom'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const below = row.classList.contains('over-bottom');
        let to = k + (below ? 1 : 0);
        if (dragFrom < to) to--;
        const from = dragFrom; dragFrom = -1;
        moveLoop(from, to);
      });
      const arrow = (dir) => {
        const b = document.createElement('button');
        b.className = 'lp-li-del lp-li-move';
        b.title = dir < 0 ? 'Move up' : 'Move down';
        b.setAttribute('aria-label', b.title);
        b.innerHTML = dir < 0 ? '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
        b.disabled = dir < 0 ? k === 0 : k === data.loops.length - 1;
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', (e) => { e.stopPropagation(); moveLoop(k, k + dir); });
        return b;
      };
      row.appendChild(E.item({
        html: `<span style="overflow:hidden;text-overflow:ellipsis;max-width:170px">${escapeHtml(l.name)}</span><span class="hint">${fmt(l.a)}–${fmt(l.b)}${l.bpm ? ` · ${l.bpm} BPM` : ''}</span>`,
        selected: l.id === data.selectedId,
        onPick: () => selectLoop(l.id),
      }));
      const del = document.createElement('button');
      del.className = 'lp-li-del';
      del.title = 'Delete';
      del.innerHTML = TRASH_SVG;
      del.addEventListener('mousedown', (e) => e.preventDefault());
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteLoop(l.id);
        menu.textContent = '';                 // redraw: title stays at the top
        E.builders.loopMenu(menu);
      });
      row.append(arrow(-1), arrow(1), del);
      menu.appendChild(row);
    });
  };
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function selectLoop(id) {
    const l = data.loops.find((x) => x.id === id);
    if (!l) return;
    data.selectedId = id;
    data.cur = Object.fromEntries(KEYS.map((k) => [k, l[k] ?? (METRO_KEYS.includes(k) ? data.cur[k] : DEFAULTS[k])]));
    changed();
    send({ type: 'seek', t: l.a });
  }

  function newLoop() {
    if (naming) finishNaming(false);
    data.selectedId = null;
    data.cur = { ...data.cur, a: null, b: null };
    changed();
  }

  // Inline naming (new loop or rename).
  let naming = null; // 'new' | 'rename'
  let afterSave = false; // naming opened by the loop row's Save
  function startNaming(mode) {
    naming = mode;
    const input = $('lpNameInput');
    const l = selected();
    input.value = mode === 'rename' && l ? l.name : nextName();
    $('lpPicker').hidden = true;
    input.hidden = false;
    input.focus();
    input.select();
  }
  function nextName() {
    let n = data.loops.length + 1;
    while (data.loops.some((l) => l.name === `Loop ${n}` || l.name === `Loop-${n}`)) n++;
    return `Loop ${n}`;
  }
  function finishNaming(ok) {
    if (!naming) return;
    const savedRename = afterSave; afterSave = false;
    const input = $('lpNameInput');
    const name = input.value.trim();
    const mode = naming;
    naming = null;
    input.hidden = true;
    $('lpPicker').hidden = false;
    if (!ok || !name) return render();
    if (mode === 'new') {
      const loop = { id: `l${Date.now().toString(36)}`, name, ...loopConfig() };
      data.loops.push(loop);
      data.selectedId = loop.id;
      E.toast(`Saved “${name}”`);
    } else {
      const l = selected();
      if (l) l.name = name;
    }
    changed();
    if (savedRename) saveAll(true).catch(() => {});   // renamed right after Save: keep it saved
  }
  $('lpNameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finishNaming(true); }
    else if (e.key === 'Escape') { e.preventDefault(); finishNaming(false); }
  });
  $('lpNameInput').addEventListener('blur', () => finishNaming(true));

  // Double-click the loop box to edit its name (or name a new loop to save it).
  $('lpPicker').addEventListener('dblclick', (e) => {
    e.preventDefault();
    E.closeMenus();
    if (selected()) startNaming('rename');
    else if (data.cur.a != null && data.cur.b != null) startNaming('new');
  });

  $('lpDelete').addEventListener('click', () => {
    const l = selected();
    if (l) deleteLoop(l.id);
    else { data.cur.a = null; data.cur.b = null; changed(); }   // unsaved A/B: just clear it
  });

  // ---------------------------------------------------------------------------
  // Drawing
  // ---------------------------------------------------------------------------
  function render() {
    renderVideos();
    refreshChips();
    publishLoopMenu();
    const c = data.cur;
    const l = selected();
    const picker = $('lpPicker');
    picker.classList.toggle('is-new', !l);
    picker.classList.toggle('dirty', isDirty());
    // a loop being made shows the name it will get (Loop #); a saved loop you've changed says so
    $('lpName').textContent = l ? `${l.name}${isDirty() ? ' (changed)' : ''}` : c.a != null && c.b != null ? nextName() : 'New loop';
    $('lpName').title = l ? (isDirty() ? `${l.name}: changed. Save keeps the changes; double-click to rename.` : `${l.name}: double-click to rename.`) : c.a != null && c.b != null ? `Not saved yet: Save keeps it as “${nextName()}” (and you can rename it then).` : 'Set A and B to make a loop.';
    $('lpRange').textContent = c.a != null && c.b != null ? `${fmt(c.a)}–${fmt(c.b)}` : '';
    $('lpDelete').disabled = !l && c.a == null;

    const aIn = $('lpAVal'), bIn = $('lpBVal');
    if (document.activeElement !== aIn) aIn.value = fmt(c.a);
    if (document.activeElement !== bIn) bIn.value = fmt(c.b);
    aIn.disabled = c.a == null;
    bIn.disabled = c.b == null;
    document.querySelectorAll('[data-nudge="a"]').forEach((b) => { b.disabled = c.a == null; });
    document.querySelectorAll('[data-nudge="b"]').forEach((b) => { b.disabled = c.b == null; });
    $('lpNew').disabled = false;                   // always: leaves what's there and starts over
    $('lpSetA').classList.toggle('next', c.a == null);   // still to set: same quiet highlight on both
    $('lpSetB').classList.toggle('next', c.b == null);
    $('lpToA').disabled = c.a == null;
    $('lpToB').disabled = c.b == null;

    $('lpOn').setAttribute('aria-checked', String(c.on));
    $('lpOnLabel').textContent = c.on ? 'On' : 'Off';
    // Speed and Increment: only with a valid loop. Increment stays off until switched on.
    const valid = validLoop();
    $('lpRampOn').setAttribute('aria-pressed', String(valid && c.rampOn));
    $('lpRampRepeat').setAttribute('aria-pressed', String(c.rampRepeat));
    $('lpRampRow').classList.toggle('unavail', !valid);
    $('lpRampOn').disabled = !valid;
    $('lpRampRow').querySelectorAll('.lp-field button, .lp-field input, #lpRampRepeat').forEach((el) => { el.disabled = !valid || !c.rampOn; });
    $('lpRampRow').title = valid ? '' : 'Set A And B First';
    document.querySelectorAll('#lpRampRow .lp-field').forEach((f) => f.classList.toggle('off', !valid || !c.rampOn));
    Object.entries(FIELDS).forEach(([name, f]) => {
      if (document.activeElement !== $(f.input)) $(f.input).value = f.show(c[name]);
    });
    const pf = document.querySelector('.lp-pitch');
    if (pf) pf.classList.toggle('shifted', !!c.pitch);
    renderLive();
    window.dispatchEvent(new Event('mygc:loop-changed'));   // the metronome follows the loop's BPM
  }

  function renderLive() {
    const playing = isPlaying();
    const c = data.cur;
    const now = fmt(nowTime()) || '0:00.0';
    $('lpAVal').placeholder = c.a == null ? now : '–:––';
    $('lpBVal').placeholder = c.b == null ? now : '–:––';
    $('lpPlay').classList.toggle('playing', !!playing);
    markPlayingChips(playing);
    const label = playing ? 'Pause' : 'Play';
    if ($('lpPlay').lastElementChild.textContent !== label) $('lpPlay').lastElementChild.textContent = label;
    const looping = playing && c.on && c.a != null && c.b != null;
    if (!open) return;
    drawScrub();
    $('lpNow').textContent = fmt(nowTime()) || '0:00.0';
    let info = '';
    const ramping = looping && c.rampOn;
    // Keep the loop status up while paused mid-run, so you can see where it stopped.
    const showRun = status && c.on && c.a != null && c.b != null && (playing || status.iter > 0 || nowTime() > c.a + 0.05);
    if (showRun) {
      const done = Math.max(0, Math.min(100, Math.round(((nowTime() - c.a) / (c.b - c.a)) * 100)));
      info = `Loop ${status.iter + 1} · ${status.waiting ? `delay ${status.waitLeft.toFixed(1)}s` : `${done}% done`} · ${Math.round(status.rate * 100)}% speed`;
    }
    // The video isn't actually at the chosen speed (checked for 3 s): say so.
    let mismatch = false;
    if (status && !status.waiting && !(looping && c.rampOn)) {
      const real = Math.round(status.rate * 100);
      if (real !== Math.round(c.speed)) {
        if (!mismatchSince) mismatchSince = Date.now();
        if (Date.now() - mismatchSince > 3000) { info = `⚠ Video is playing at ${real}%, not ${c.speed}%`; mismatch = true; }
      } else mismatchSince = 0;
    }
    // Not hearing from the YouTube page: say so instead of failing silently.
    let lost = open && E.hasChrome && Date.now() - lastStatusAt > 6000;
    if (lost) info = 'Can’t reach the video – reload the YouTube tab';
    else if (status && c.pitch && status.pitchState === 'blocked') info = 'Click the YouTube video once to change its pitch';
    else if (status && status.pitchState === 'reload') info = 'Reload the YouTube tab once to change the pitch (the extension was updated)';
    else if (status && c.pitch && status.pitchState === 'failed') info = '⚠ The pitch of this video can’t be changed';
    else if (status && status.conflict) { info = `Speed held by ${status.other || 'another extension'}`; lost = true; }
    const err = Date.now() < errUntil;
    if (err) info = errMsg;
    $('lpInfo').textContent = info;
    $('lpInfo').classList.toggle('err', err);
    $('lpInfo').classList.toggle('ramp', ramping && !lost && !err);
    $('lpInfo').classList.toggle('lost', lost || mismatch);
  }

  // Smooth clock: animates only while the panel is open and the video plays.
  let rafId = 0;
  function animate() {
    rafId = 0;
    renderLive();
    if (open && isPlaying()) rafId = requestAnimationFrame(animate);
  }
  function kickClock() { if (!rafId && open && isPlaying()) rafId = requestAnimationFrame(animate); }

  // ---------------------------------------------------------------------------
  // Videos: saved videos (each with its own loops and notes). Always shown.
  //   videos = { <videoId>: { title, savedAt, loops: <count> } }
  // ---------------------------------------------------------------------------
  let videos = {};
  const VIDEO_ID = /^[\w-]{6,20}$/;
  const storeVideos = () => E.store.set({ videos });
  // A saved video's name (renamable); otherwise YouTube's title.
  const videoName = (id) => (id && videos[id] && videos[id].title) || E.getTitle() || id || '';

  // Rename a saved video inside the Videos list.
  function renameVideoInline(vid, row) {
    const item = row.querySelector('.menu-item');
    const input = document.createElement('input');
    input.className = 'lp-name-input vd-rename';
    input.maxLength = 120;
    input.value = videos[vid].title || vid;
    input.setAttribute('aria-label', 'Video name');
    item.replaceWith(input);
    row.querySelectorAll('.lp-li-del').forEach((b) => { b.hidden = true; });
    input.focus(); input.select();
    let done = false;
    const finish = (ok) => {
      if (done) return; done = true;
      const name = input.value.trim().slice(0, 120);
      if (ok && name && videos[vid]) { videos[vid].title = name; storeVideos(); renderVideos(); render(); }
      const menu = row.parentElement;
      if (menu) { menu.textContent = ''; E.builders.videoMenu(menu); }
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('mousedown', (e) => e.stopPropagation());
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('blur', () => finish(true));
  }

  async function loadVideos() {
    try { const got = (await E.store.get('videos')).videos; videos = got && typeof got === 'object' ? got : {}; } catch (_) { videos = {}; }
    renderVideos();
  }

  // ----- Saving: one Save for the whole video (notes, loops and settings) -----
  // Save is off until something changes. Leaving a video with changes asks
  // Save / Don't save. Drafts are still written as you go, so nothing is lost;
  // the last saved version is kept as "snap:<id>" for Don't save.
  let baseline = null;          // how the video looked when last saved (or opened)
  let skipFlush = false;        // Don't save: don't write the draft back
  const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x))
    ? Object.keys(x).sort().reduce((o, key) => (o[key] = x[key], o), {}) : x);
  // Chord-line markers are added automatically; they aren't a change.
  const plainNotes = (h) => String(h || '').replace(/ class="fn-(?:chordline|lyric|section|tab)"/g, '');
  const snapshot = () => canon([plainNotes(E.getNotes()), data.loops, data.cur]);
  const videoDirty = () => baseline !== null && snapshot() !== baseline;

  async function setBaseline(id) {
    baseline = snapshot();
    if (id && videos[id]) {
      try {
        const snap = (await E.store.get(`snap:${id}`))[`snap:${id}`];
        if (snap && snap.loops) baseline = canon([plainNotes(snap.notes), snap.loops.loops, snap.loops.cur]);
      } catch (_) {}
    }
    renderVideos();
  }

  async function saveAll(quiet, auto = false) {
    const id = E.getVideo();
    if (!id) return;
    const c = data.cur;
    const l = selected();
    if (validLoop() && !auto) {                 // Save (not the save-as-you-go) keeps the loop you're editing
      if (l) Object.assign(l, loopConfig());
      else {                                    // a new loop is only made by pressing Save
        const loop = { id: `l${Date.now().toString(36)}`, name: nextName(), ...loopConfig() };
        data.loops.push(loop);
        data.selectedId = loop.id;
      }
    }
    videos[id] = { title: (videos[id] && videos[id].title) || E.getTitle() || id, savedAt: (videos[id] && videos[id].savedAt) || Date.now(), loops: data.loops.length };
    clearTimeout(saveTimer);
    await E.flushNotes();
    await E.store.set({
      videos,
      [videoKey]: data,
      [`snap:${id}`]: { notes: E.getNotes(), loops: { loops: data.loops, selectedId: data.selectedId, cur: data.cur } },
    });
    baseline = snapshot();
    render();
    // (no message: the Save button now says Saved)
  }
  $('vdSave').addEventListener('click', () => { saveAll().catch((e) => E.toast(e.message, true)); });
  // Loop row Save: saves everything, then offers the loop's name for renaming (Enter renames, Esc keeps it).
  $('lpSave').addEventListener('click', async () => {
    if (!validLoop()) {
      const c = data.cur;
      return E.toast(c.a == null && c.b == null ? 'Set A and B first, then Save' : c.a == null ? 'Set A first, then Save' : c.b == null ? 'Set B first, then Save' : 'B needs to be after A', true);
    }
    const was = selected();
    if (was && !isDirty()) { try { await saveAll(true); } catch (_) {} return E.toast(`“${was.name}” is saved`); }
    try { await saveAll(); } catch (e) { return E.toast(e.message, true); }
    if (was) { E.toast(`Saved the changes to “${was.name}”`); return; }   // an existing loop you edited
    if (selected()) { afterSave = true; startNaming('rename'); }          // a new one: its name, ready to change
  });

  // ----- Saved videos save themselves -----
  // Once a video has been saved, every change is saved as you go (a moment
  // after you stop), with no questions when you leave it. A video that was
  // never saved shows a quiet hint to Save; leaving it lets its changes go.
  const isSaved = () => { const id = E.getVideo(); return !!(id && videos[id]); };
  // Saving anything for this song (a note, a link, a tab, a strum pattern) saves the video
  // too, if it hasn't been saved yet.
  window.addEventListener('mygc:song-saved', () => { if (E.getVideo() && !isSaved()) saveAll().catch(() => {}); });
  let autoTimer = 0;
  function autoSaveSoon() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => { if (isSaved() && videoDirty()) saveAll(true, true).catch(() => {}); }, 700);
  }
  E.setLeaveHook(async (oldId) => {
    clearTimeout(autoTimer);
    if (oldId && oldId === movedFrom) {        // its link was replaced: nothing goes back under the old id
      movedFrom = null;
      clearTimeout(saveTimer);
      skipFlush = true;
      return 'discard';
    }
    if (!oldId || !videoDirty()) return 'keep';
    if (videos[oldId]) { await saveAll(true, true); return 'keep'; }   // saved: keep everything
    clearTimeout(saveTimer);                   // never saved: forget its changes
    await E.store.remove([`notes:${oldId}`, `loops:${oldId}`, `info:${oldId}`]);
    skipFlush = true;
    return 'discard';
  });
  window.addEventListener('mygc:notes-changed', () => { requestAnimationFrame(renderVideos); autoSaveSoon(); });
  document.getElementById('editor').addEventListener('input', () => { requestAnimationFrame(renderVideos); autoSaveSoon(); });

  async function deleteVideo(id) {
    const v = videos[id];
    if (!v) return;
    delete videos[id];
    await E.store.remove([`loops:${id}`, `snap:${id}`, `toolbox:${id}`, `tuning:${id}`, `instrument:${id}`, `tabs:${id}`, `capo:${id}`, `time:${id}`, `info:${id}`, `strums:${id}`]);
    if (id === E.getVideo()) {             // the one you're on: its loops go too
      data = { loops: [], selectedId: null, cur: { ...data.cur, a: null, b: null } };
      changed();
    }
    storeVideos();
    renderVideos();
    E.toast(`Deleted “${v.title}”`);
  }

  function renderVideos() {
    const id = E.getVideo();
    const saved = !!(id && videos[id]);
    const dirty = videoDirty();
    const n = data.loops.length;
    $('vdName').textContent = id ? videoName(id) : 'No video';
    $('vdInfo').textContent = !id ? '' : saved ? `${n} loop${n === 1 ? '' : 's'}${dirty ? ' · changed' : ''}` : 'not saved';
    $('vdPicker').classList.toggle('vd-unsaved', !saved);
    // Half a loop (only A or only B) isn't ready to save yet.
    // The video can be saved any time; the loop row's Save needs a valid loop.
    // A saved video saves itself: its button just says so.
    $('vdSave').disabled = !id || (saved && !dirty);
    $('vdSave').textContent = saved && !dirty ? 'Saved' : 'Save';
    $('vdSave').title = saved ? 'Saved automatically as you go' : 'Save this video (notes, loops, metronome)';
    // The loop row's Save makes a new loop (or keeps changes to an older one).
    $('lpSave').disabled = !id;                    // on whenever a video is chosen
    $('lpSave').title = !validLoop() ? 'Save (set A and B first)' : selected() ? (isDirty() ? `Save the changes to “${selected().name}”` : `“${selected().name}” is saved`) : `Save this loop as “${nextName()}”`;
  }

  E.builders.videoMenu = (menu) => {
    const list = Object.entries(videos).sort((a, b) => (b[1].savedAt || 0) - (a[1].savedAt || 0));
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'menu-item lp-empty';
      empty.textContent = 'No saved videos yet';
      menu.appendChild(empty);
    }
    const current = E.getVideo();
    list.forEach(([vid, v]) => {
      const n = vid === current ? data.loops.length : (v.loops || 0);
      const row = document.createElement('div');
      row.className = 'lp-li';
      row.appendChild(E.item({
        html: `<span style="overflow:hidden;text-overflow:ellipsis;max-width:220px">${escapeHtml(v.title || vid)}</span>`,
        hint: `${n} loop${n === 1 ? '' : 's'}`,
        selected: vid === current,
        onPick: () => { if (vid !== current && VIDEO_ID.test(vid)) send({ type: 'goto', id: vid }); },
      }));
      const edit = document.createElement('button');
      edit.className = 'lp-li-del';
      edit.title = 'Rename';
      edit.innerHTML = PENCIL_SVG;
      edit.addEventListener('mousedown', (e) => e.preventDefault());
      edit.addEventListener('click', (e) => { e.stopPropagation(); renameVideoInline(vid, row); });
      const del = document.createElement('button');
      del.className = 'lp-li-del';
      del.title = 'Delete';
      del.innerHTML = TRASH_SVG;
      del.addEventListener('mousedown', (e) => e.preventDefault());
      del.addEventListener('click', (e) => { e.stopPropagation(); deleteVideo(vid); row.remove(); });
      const link = document.createElement('button');
      link.className = 'lp-li-del';
      link.title = 'Replace the video link (keeps the notes, loops and everything else)';
      link.innerHTML = LINK_SVG;
      link.addEventListener('mousedown', (e) => e.preventDefault());
      link.addEventListener('click', (e) => { e.stopPropagation(); replaceLinkInline(vid, row); });
      row.append(link, edit, del);
      menu.appendChild(row);
    });
  };

  // ----- Replace a saved video's link -----
  // Everything saved for it (notes, loops, Notebook, tabs, strums, tuning, capo …)
  // moves to the new video; only the link changes.
  const LINK_SVG = '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>';
  const PER_VIDEO = ['notes', 'loops', 'snap', 'toolbox', 'tuning', 'instrument', 'tabs', 'capo', 'time', 'info', 'strums'];
  function videoIdFrom(text) {
    const t = String(text || '').trim();
    if (/^[\w-]{11}$/.test(t)) return t;
    let u;
    try { u = new URL(/^https?:/i.test(t) ? t : `https://${t}`); } catch (_) { return null; }
    const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
      id = u.searchParams.get('v');
      const m = /^\/(?:shorts|embed|live|v)\/([\w-]+)/.exec(u.pathname);
      if (!id && m) id = m[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  }
  let movedFrom = null;          // the old id of the video you're on, once its data has moved
  async function replaceVideoLink(oldId, newId) {
    const isCur = oldId === E.getVideo();
    if (isCur) {                                 // everything on screen goes in first
      await saveAll(true, true).catch(() => {});
      window.dispatchEvent(new Event('mygc:flush'));
      await new Promise((r) => setTimeout(r, 80));
    }
    const oldKeys = PER_VIDEO.map((k) => `${k}:${oldId}`);
    const got = await E.store.get(oldKeys);
    const moved = {};
    PER_VIDEO.forEach((k) => { if (got[`${k}:${oldId}`] !== undefined) moved[`${k}:${newId}`] = got[`${k}:${oldId}`]; });
    const newKeys = PER_VIDEO.map((k) => `${k}:${newId}`);
    await E.store.remove(newKeys);               // anything the new video had is replaced
    videos[newId] = { ...videos[oldId] };
    delete videos[oldId];
    await E.store.set({ ...moved, videos });
    await E.store.remove(oldKeys);
    renderVideos();
    if (isCur) {
      // Leaving the old id: nothing is written back under it; then the YouTube tab opens the new link.
      movedFrom = oldId;
      setTimeout(() => { if (movedFrom === oldId && !videos[oldId]) E.store.remove(oldKeys).catch(() => {}); }, 4000);
      send({ type: 'goto', id: newId });
      if (E.loadVideo) E.loadVideo(newId, videos[newId].title).catch(() => {});
    }
    E.toast(`“${videos[newId].title || newId}” now uses the new link`);
  }
  function replaceLinkInline(vid, row) {
    const item = row.querySelector('.menu-item');
    const box = document.createElement('div');
    box.className = 'vd-relink';
    const input = document.createElement('input');
    input.className = 'lp-name-input vd-rename';
    input.placeholder = 'Paste the new YouTube link';
    input.setAttribute('aria-label', 'New video link');
    const msg = document.createElement('div');
    msg.className = 'vd-relink-msg';
    msg.textContent = `Everything saved for “${videos[vid].title || vid}” moves to the new link. Enter to replace, Esc to cancel.`;
    box.append(input, msg);
    item.replaceWith(box);
    row.querySelectorAll('.lp-li-del').forEach((b) => { b.hidden = true; });
    input.focus();
    let done = false, sure = null;
    const back = () => { const menu = row.parentElement; if (menu) { menu.textContent = ''; E.builders.videoMenu(menu); } };
    const finish = async (ok) => {
      if (done) return;
      if (!ok) { done = true; return back(); }
      const id = videoIdFrom(input.value);
      if (!id) { msg.textContent = 'That isn\'t a YouTube video link. Paste a link like youtube.com/watch?v=… or youtu.be/…'; msg.classList.add('err'); return; }
      if (id === vid) { msg.textContent = 'That\'s the same video. Paste a different link.'; msg.classList.add('err'); return; }
      if (videos[id] && sure !== id) {
        sure = id;
        msg.textContent = `“${videos[id].title || id}” is already saved. Press Enter again to replace it (its own notes and loops are lost), or Esc.`;
        msg.classList.add('err');
        return;
      }
      done = true;
      try { await replaceVideoLink(vid, id); } catch (e) { E.toast(`Couldn't replace the link: ${e.message}`, true); }
      E.closeMenus();
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('input', () => { msg.classList.remove('err'); });
    ['mousedown', 'click'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
  }

  // Export wants everything saved right now.
  window.addEventListener('mygc:flush', () => { clearTimeout(saveTimer); if (videoKey) E.store.set({ [videoKey]: data }); });
  // Opened a .json file: reload what's on screen.
  window.addEventListener('mygc:data-changed', async () => {
    videoKey = null;
    await loadFor(E.getVideo());
    await loadVideos();
  });

  // ---------------------------------------------------------------------------
  // Show / hide, per-video data
  // ---------------------------------------------------------------------------
  // The Loops menu shows or hides the panel; its header row always stays.
  function setOpen(v, save = true) {
    expanded = v;
    $('loops').classList.toggle('collapsed', !v);
    $('lpCollapse').setAttribute('aria-expanded', String(v));
    if (save) E.store.set({ loopsOpen: v });
    send({ type: 'hello' }); render(); kickClock();
  }
  $('lpCollapse').addEventListener('click', () => setOpen(!expanded));
  // View ▸ Loops: show or hide the whole Loops section.
  let loopsShown = true;
  function setShown(v, save = true) {
    loopsShown = v;
    $('loops').hidden = !v;
    if (save) E.store.set({ loopsShown: v });
  }
  setShown(true, false);   // panels.js decides (View ▸ Loops); the arrow on the Loops row shows/hides its controls
  window.FretLoops.setOpen = (v) => setOpen(!!v);
  document.querySelector('.lp-head .lp-title').addEventListener('click', () => setOpen(!expanded));

  async function loadFor(videoId) {
    const key = `loops:${videoId || '_general'}`;
    if (key === videoKey) return;
    if (videoKey && !skipFlush) { clearTimeout(saveTimer); await E.store.set({ [videoKey]: data }); }
    skipFlush = false;
    videoKey = key;
    let saved = null;
    try { saved = (await E.store.get(key))[key]; } catch (_) {}
    data = {
      loops: Array.isArray(saved && saved.loops) ? saved.loops : [],
      selectedId: saved ? saved.selectedId : null,
      cur: Object.fromEntries(KEYS.map((k) => [k, (saved && saved.cur && saved.cur[k] !== undefined) ? saved.cur[k] : DEFAULTS[k]])),
    };
    status = null;
    send({ type: 'config', loop: loopConfig() });
    render();
    await setBaseline(videoId);
  }
  E.onVideo((id) => loadFor(id).then(() => { render(); renderVideos(); }));
  window.addEventListener('pagehide', () => { if (videoKey) E.store.set({ [videoKey]: data }); });

  (async () => {
    try {
      const { loopsOpen } = await E.store.get('loopsOpen');
      setOpen(!!loopsOpen, false);
      await loadVideos();
    } catch (_) {}
    if (E.getVideo() && !videoKey) loadFor(E.getVideo());
  })();
})();
