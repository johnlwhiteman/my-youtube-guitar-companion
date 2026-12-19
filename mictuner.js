/* My YouTube Guitar Companion · Tools ▸ Mic Tuner
 *
 * Tune by ear-free: it listens through a microphone you pick and shows how far
 * each string is from its note, as a needle (analog) and as numbers (digital).
 * The strings are those of the song's Instrument and Tuning (standard tuning
 * for the instrument if none was picked). Auto follows whichever string you
 * play; click a string to tune just that one. The sound never leaves your
 * computer: it is measured here and not recorded.
 * The microphone: a button shows the one in use; until one is chosen the chooser opens
 * (allow the microphone, then every input with a level bar and "Use This"). If it's blocked
 * it shows exactly where to turn it back on; micperm.html is the fallback tab when Chrome
 * can't ask inside the docked panel.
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
      <button class="mic-chip" type="button" title="The microphone it listens to: click to change it">
        <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>
        <span class="mic-chip-name">Choose a microphone</span><b>Change</b>
      </button>
      <button class="tn-btn mic-go" type="button"></button>
      <div class="tn-seg mic-view" role="radiogroup" aria-label="Display">
        <button data-view="both" role="radio">Both</button><button data-view="analog" role="radio">Analog</button><button data-view="digital" role="radio">Digital</button>
      </div>
    </div>
    <div class="mic-pick" hidden></div>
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
        <div class="mic-freq"></div>
      </div>
    </div>
    <div class="mt-row mic-strings">
      <button class="mic-auto" type="button" title="Follow whichever string you play">Auto</button>
      <span class="mic-strs" role="group" aria-label="Strings: click one to tune just that string"></span>
      <span class="mic-tuning"></span>
    </div>
    <div class="mic-level" aria-hidden="true"><i></i></div>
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
  let prefs = { device: '', deviceLabel: '', chosen: false, view: 'both' };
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

  // ----- Choosing the microphone -----
  // One panel, right in the Mic Tuner: allow the microphone (if it isn't yet), then every
  // input with a level meter, so you can see which one hears you; "Use This" picks it.
  // If the microphone is blocked, it says exactly where to turn it back on.
  async function permState() {
    try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch (_) { return 'unknown'; }
  }
  const MIC_SVG = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>';
  // The microphone is chosen in Settings: until it is, a link there (it listens to the default one meanwhile)
  let micMissing = false;
  function renderChip() {
    const chip = $m('.mic-chip');
    chip.style.display = prefs.chosen && !micMissing ? 'none' : '';
    $m('.mic-chip-name').textContent = micMissing ? 'That microphone isn’t there' : 'No microphone chosen yet';
    chip.classList.toggle('none', true);
    chip.title = 'Open Settings to choose the microphone';
    const b = chip.querySelector('b'); if (b) b.textContent = 'Choose In Settings';
  }
  /** Inputs Chrome can use, each once ("Default" and "Communications" are copies). */
  async function inputs() {
    let all = [];
    try { all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (_) {}
    const def = all.find((d) => d.deviceId === 'default');
    const seen = new Set();
    const list = all.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label)
      .filter((d) => { const k = `${d.groupId}|${d.label}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => a.label.localeCompare(b.label));
    return { list, def, named: all.some((d) => d.label) };
  }
  let meters = [], mctx = null, mraf = 0;
  function stopMeters() {
    meters.forEach((m) => m.stream.getTracks().forEach((t) => t.stop()));
    meters = [];
    if (mraf) cancelAnimationFrame(mraf); mraf = 0;
    if (mctx && mctx.state === 'running') mctx.suspend().catch(() => {});
  }
  function drawMeters() {
    mraf = 0;
    meters.forEach((m) => {
      m.an.getFloatTimeDomainData(m.buf);
      let pk = 0; for (let i = 0; i < m.buf.length; i++) { const v = Math.abs(m.buf[i]); if (v > pk) pk = v; }
      m.bar.style.width = `${Math.min(100, Math.round(Math.sqrt(pk) * 130))}%`;
    });
    if (meters.length) mraf = requestAnimationFrame(drawMeters);
  }
  // Where the chooser is shown: here in the Mic Tuner, or in another tool that listens
  // (Practice Strumming, the Note & Chord Finder) — each passes its own box and what to do next.
  const tunerTarget = {
    box: () => $m('.mic-pick'),
    visible: () => !section.hidden,
    onUse: (r) => msg(`Using ${r.id ? r.label : 'the computer’s default microphone'}. Press Listen, then play one string at a time.`),
  };
  let pk = tunerTarget;
  function closePicker() { stopMeters(); pk.box().hidden = true; if (pk.onClose) pk.onClose(); }
  const pickBox = () => { const p = pk.box(); p.hidden = false; p.textContent = ''; p.classList.remove('bad'); p.classList.add('mic-pick'); return p; };
  const btnEl = (label, cls, fn) => { const b = h('button', `tn-btn ${cls || ''}`, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
  async function openPicker(t) {
    stopMeters();
    if (pk !== (t || tunerTarget) && pk.box().isConnected) pk.box().hidden = true;
    pk = t || tunerTarget;
    if (pk === tunerTarget) stop(true);
    const st = await permState();
    if (st === 'denied') return pickBlocked();
    const { named } = await inputs();
    if (st === 'granted' || named) return pickList();
    // Not allowed yet: ask
    const p = pickBox();
    p.appendChild(h('div', 'mic-pick-title', 'Choose your microphone'));
    p.appendChild(h('p', null, 'First let the companion use the microphone, so it can see your inputs. Chrome will ask: choose Allow. Nothing is recorded.'));
    const row = h('div', 'mic-pick-acts');
    row.appendChild(btnEl('Allow Microphone', 'primary', allowHere));
    if (prefs.chosen) row.appendChild(btnEl('Done', '', closePicker));
    p.appendChild(row);
  }
  async function allowHere() {
    msg('Waiting for Chrome…');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      msg('');
      pickList();
    } catch (e) { msg(''); failed(e); }
  }
  async function failed(e) {
    const st = await permState();
    const n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') {
      if (st === 'denied') return pickBlocked();
      if (st === 'granted') return pickSystem('Chrome may use the microphone, but the computer said no.');
      return pickNoPrompt();
    }
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return pickSystem('Chrome can’t find a microphone. If one is plugged in, the computer may be hiding it from Chrome.');
    if (n === 'NotReadableError' || n === 'AbortError') return pickSystem('Chrome found the microphone but couldn’t open it: another program may be using it, or the computer is blocking Chrome.');
    return pickSystem(`The microphone didn’t work (${(e && e.message) || n || 'unknown error'}).`);
  }
  async function pickList() {
    stopMeters();
    const { list, def } = await inputs();
    if (!list.length && !def) return pickSystem('Chrome can’t find a microphone. If one is plugged in, the computer may be hiding it from Chrome.');
    const p = pickBox();
    p.appendChild(h('div', 'mic-pick-title', 'Choose your microphone'));
    p.appendChild(h('p', null, 'Play a string: the bar that moves is the microphone that hears you.'));
    const ul = h('ul', 'mic-pick-list');
    const rows = [];
    if (def) rows.push({ id: '', label: 'Computer’s default', sub: def.label.replace(/^Default\s*-\s*/i, ''), open: 'default' });
    list.forEach((d) => rows.push({ id: d.deviceId, label: d.label, sub: '', open: d.deviceId }));
    mctx = mctx || new AudioContext();
    if (mctx.state === 'suspended') mctx.resume().catch(() => {});
    rows.forEach((r) => {
      const on = prefs.chosen && (r.id === prefs.device || (!r.id && !prefs.device));
      const li = h('li', `mic-pick-row${on ? ' on' : ''}`);
      const nm = h('div', 'mic-pick-name', r.label);
      if (r.sub) nm.appendChild(h('span', null, r.sub));
      const meter = h('div', 'mic-pick-meter'); const bar = h('i'); meter.appendChild(bar);
      li.append(nm, meter, btnEl(on ? 'Using' : 'Use This', on ? 'primary' : '', () => use(r)));
      ul.appendChild(li);
      navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: r.open }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then((stream) => {
        if (!li.isConnected || pk.box().hidden) { stream.getTracks().forEach((t) => t.stop()); return; }
        const an = mctx.createAnalyser(); an.fftSize = 1024;
        mctx.createMediaStreamSource(stream).connect(an);
        meters.push({ stream, an, buf: new Float32Array(an.fftSize), bar });
        if (!mraf) mraf = requestAnimationFrame(drawMeters);
      }).catch(() => { li.classList.add('off'); nm.appendChild(h('span', null, 'Can’t open it now (in use by another program?)')); });
    });
    p.appendChild(ul);
    if (prefs.chosen) { const row = h('div', 'mic-pick-acts'); row.appendChild(btnEl(pk.doneLabel || 'Done', '', pk.onDone || closePicker)); p.appendChild(row); }
  }
  function use(r) {
    prefs.device = r.id; prefs.deviceLabel = r.id ? r.label : ''; prefs.chosen = true; micMissing = false;
    savePrefs(); renderChip();
    const t = pk;
    closePicker();
    t.onUse(r);
  }
  // Blocked: exactly where to turn it back on
  function pickBlocked() {
    stopMeters();
    const p = pickBox();
    p.classList.add('bad');
    p.appendChild(h('div', 'mic-pick-title', 'The microphone is blocked for the companion'));
    const url = `chrome://settings/content/siteDetails?site=${encodeURIComponent(location.origin)}`;
    const ol = h('ol');
    const li1 = h('li');
    li1.append('Open Chrome’s settings for the companion: ', btnEl('Open Settings', 'primary small', () => openSettings(url)));
    const where = h('div', 'mic-where');
    const code = h('code', null, url);
    where.append('or paste this into Chrome’s address bar: ', code, btnEl('Copy', 'small', () => { navigator.clipboard.writeText(url).then(() => msg('Copied: paste it into the address bar of a new tab.')).catch(() => {}); }));
    li1.appendChild(where);
    ol.append(li1, h('li', null, 'Next to Microphone, choose Allow.'), h('li', null, 'Come back here: it carries on by itself.'));
    p.appendChild(ol);
    p.appendChild(h('p', 'mic-small', '(Chrome ▸ Settings ▸ Privacy and security ▸ Site settings ▸ Microphone also lists it, under “Not allowed”.)'));
  }
  function openSettings(url) {
    try { chrome.tabs.create({ url }).catch(() => chrome.tabs.create({ url: 'chrome://settings/content/microphone' })); } catch (_) { msg('Paste the address above into a new tab.', true); }
  }
  // Allowed in Chrome but the computer blocks it (or nothing is plugged in)
  function pickSystem(why) {
    stopMeters();
    const p = pickBox();
    p.classList.add('bad');
    p.appendChild(h('div', 'mic-pick-title', 'No sound is getting through'));
    p.appendChild(h('p', null, why));
    const ul = h('ul');
    const win = h('li'); win.innerHTML = '<b>Windows:</b> Settings ▸ Privacy &amp; security ▸ Microphone: turn on <b>Microphone access</b> and <b>Let desktop apps access your microphone</b>. (Quick way: press <b>Windows+R</b>, type <code>ms-settings:privacy-microphone</code>, Enter.)';
    const mac = h('li'); mac.innerHTML = '<b>Mac:</b> System Settings ▸ Privacy &amp; Security ▸ Microphone: turn on <b>Google Chrome</b>, then quit and reopen Chrome.';
    const busy = h('li'); busy.innerHTML = 'If another program is recording from it (a DAW, Audacity), stop it there, or turn off <b>exclusive mode</b> in the microphone’s Windows sound properties.';
    ul.append(win, mac, busy);
    p.appendChild(ul);
    const row = h('div', 'mic-pick-acts');
    row.appendChild(btnEl('Try Again', 'primary', allowHere));
    p.appendChild(row);
  }
  // Chrome couldn't show its question here (the panel docked in YouTube): a tab of its own can
  function pickNoPrompt() {
    stopMeters();
    const p = pickBox();
    p.appendChild(h('div', 'mic-pick-title', 'Chrome couldn’t ask here'));
    p.appendChild(h('p', null, 'Open a tab where Chrome can ask: choose Allow there and pick your microphone, then come back.'));
    const row = h('div', 'mic-pick-acts');
    row.append(btnEl('Open Tab To Allow', 'primary', () => {
      const url = chrome.runtime.getURL('micperm.html#ask');
      try { chrome.tabs.create({ url }).catch(() => window.open(url, '_blank')); } catch (_) { window.open(url, '_blank'); }
    }), btnEl('Try Again', '', allowHere));
    p.appendChild(row);
  }
  $m('.mic-chip').addEventListener('click', () => { if (window.FretSettings) window.FretSettings.open(); });
  // Picked in the tab
  try {
    chrome.runtime.onMessage.addListener((m) => {
      if (!m || m.type !== 'mygc-mic') return;
      prefs.device = m.device === 'default' ? '' : (m.device || ''); prefs.deviceLabel = prefs.device ? (m.label || '') : ''; prefs.chosen = true; micMissing = false;
      savePrefs(); renderChip(); closePicker();
      if (!section.hidden) msg(`Using ${m.label || 'that microphone'}. Press Listen, then play one string at a time.`);
    });
  } catch (_) {}
  navigator.permissions && navigator.permissions.query({ name: 'microphone' }).then((perm) => {
    perm.onchange = () => { if (!pk.visible() || pk.box().hidden) return; if (perm.state === 'granted') pickList(); else if (perm.state === 'denied') pickBlocked(); };
  }).catch(() => {});
  navigator.mediaDevices && navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', () => { if (pk.visible() && !pk.box().hidden && pk.box().querySelector('.mic-pick-list')) pickList(); });
  // The device you picked, found again by name if its id changed (the window and the docked panel differ)
  async function deviceId() {
    if (!prefs.device) return '';
    const { list } = await inputs();
    if (list.some((d) => d.deviceId === prefs.device)) return prefs.device;
    const d = prefs.deviceLabel && list.find((x) => x.label === prefs.deviceLabel);
    if (d) { prefs.device = d.deviceId; savePrefs(); return d.deviceId; }
    return prefs.device;
  }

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
    if (pk !== tunerTarget) { stopMeters(); pk = tunerTarget; }
    if ((await permState()) === 'denied') { msg(''); pickBlocked(); return; }
    msg('Starting the microphone…');
    try {
      const id = await deviceId();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      stream = null; renderGo(); msg('');
      if (e && e.name === 'OverconstrainedError') { micMissing = true; renderChip(); msg('That microphone isn’t there any more: choose another one in Settings.', true); return; }
      failed(e);
      return;
    }
    if (pk === tunerTarget) closePicker();
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 8192;                      // long enough for a bass's low E (41 Hz)
    src.connect(analyser);                        // (not to the speakers)
    buf = new Float32Array(analyser.fftSize);
    history.length = 0;
    const label = stream.getAudioTracks()[0] && stream.getAudioTracks()[0].label;
    msg(`Listening${label ? ` to ${label}` : ''}. Play one string at a time.`);
    renderGo();
    timer = setInterval(tick, 80);
    stream.getAudioTracks().forEach((t) => t.addEventListener('ended', () => { stop(); msg('The microphone stopped.', true); }));
  }
  function stop(quiet) {
    clearInterval(timer); timer = 0;
    if (src) { try { src.disconnect(); } catch (_) {} src = null; }
    analyser = null; buf = null; half = null; nsdfBuf = null;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    const lv = $m('.mic-level i'); if (lv) lv.style.width = '0';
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
    let peak = 0;
    for (let i = 0; i < buf.length; i += 4) { const v = Math.abs(buf[i]); if (v > peak) peak = v; }
    $m('.mic-level i').style.width = `${Math.min(100, Math.round(Math.sqrt(peak) * 130))}%`;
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
      $m('.mic-freq').textContent = '';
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
    $m('.mic-freq').textContent = `${f.toFixed(1)} Hz · ${nm}${Math.floor(goal / 12) - 1} is ${freqOf(goal).toFixed(1)} Hz · ${cents > 0 ? '+' : ''}${Math.round(cents)} cents`;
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
    renderChip();
    if (stream) return;
    msg('Press Listen, then play one string at a time.');
  }
  /** Show the Mic Tuner with its microphone chooser open (Practice Strumming uses it). */
  function choose() {
    if (window.FretPanels) window.FretPanels.show('mictuner');
    setTimeout(openPicker, 50);
  }
  E.store.get('micTuner').then((r) => {
    const p = r && r.micTuner;
    if (p && typeof p === 'object') {
      if (typeof p.device === 'string') prefs.device = p.device;
      if (typeof p.deviceLabel === 'string') prefs.deviceLabel = p.deviceLabel;
      prefs.chosen = p.chosen === true || !!p.deviceLabel;
      renderChip();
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
  /** Show the microphone chooser in another tool's box: opts { visible(), onUse(r), onClose(), doneLabel, onDone() }. */
  function pick(box, opts = {}) { return openPicker({ box: () => box, visible: opts.visible || (() => box.isConnected && !!box.offsetParent), onUse: opts.onUse || (() => {}), onClose: opts.onClose, doneLabel: opts.doneLabel, onDone: opts.onDone }); }
  function closeIn(box) { if (pk.box() === box) closePicker(); else box.hidden = true; }
  window.FretMicTuner = {
    open, stop: (q) => { if (pk === tunerTarget) stopMeters(); $m('.mic-pick').hidden = true; stop(q); }, detect, show, choose, chosen: () => prefs.chosen, ICON,
    pick, closePicker: closeIn,
    /** The chosen input's id here (found again by name if needed), or '' for the default. */
    deviceId,
  };
})();
