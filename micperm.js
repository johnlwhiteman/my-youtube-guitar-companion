/* My YouTube Guitar Companion · Allow the microphone (micperm.html)
 *
 * Opened in a tab of its own by the Mic Tuner. A normal tab has an address bar, so Chrome
 * can ask for the microphone properly, and the answer counts for the whole companion
 * (its window and the panel docked in YouTube). Once allowed it lists every input Chrome
 * can use, each with a live level meter, so you can see which one hears you, and
 * "Use This" picks it for the Mic Tuner. If the microphone was blocked, or the computer
 * itself blocks Chrome, it says how to fix that, step by step.
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const show = (id, on) => { $(id).hidden = !on; };
  let perm = null;            // PermissionStatus
  let meters = [];            // { stream, analyser, buf, bar }
  let ctx = null, raf = 0, picked = '';

  function state(text, kind) { const s = $('state'); s.textContent = text; s.className = `mp-state${kind ? ` ${kind}` : ''}`; }

  async function permState() {
    try { perm = perm || await navigator.permissions.query({ name: 'microphone' }); return perm.state; } catch (_) { return 'unknown'; }
  }

  async function ask() {
    stopMeters();
    state('Asking Chrome…');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      await granted();
    } catch (e) {
      await failed(e);
    }
  }

  async function failed(e) {
    const name = e && e.name;
    const st = await permState();
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      if (st === 'denied') { blocked(); return; }
      // Allowed in Chrome, but refused anyway: the computer's own privacy settings
      if (st === 'granted') { system('Chrome is allowed to use the microphone, but the computer refused it.'); return; }
      show('stepAsk', true); show('stepBlocked', false);
      state('Chrome’s question was closed without an answer. Press Allow Microphone again and choose Allow.', 'bad');
      return;
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') { system('Chrome can’t find any microphone or input. Plug one in (or turn it on), then press Try Again.'); return; }
    if (name === 'NotReadableError' || name === 'AbortError') { system('Chrome found the input but couldn’t open it. Something else may have it, or the computer’s privacy settings are blocking Chrome.'); return; }
    state(`Couldn’t use the microphone (${(e && e.message) || name || 'unknown error'}).`, 'bad');
  }

  function blocked() {
    stopMeters();
    show('stepAsk', false); show('stepDevices', false); show('stepSystem', false); show('stepBlocked', true);
  }
  function system(why) {
    stopMeters();
    $('sysWhy').textContent = why;
    show('stepAsk', false); show('stepBlocked', false); show('stepDevices', false); show('stepSystem', true);
  }

  // ----- Allowed: every input, with a level meter -----
  async function granted() {
    show('stepAsk', false); show('stepBlocked', false); show('stepSystem', false); show('stepDevices', true);
    const r = await chrome.storage.local.get('micTuner').catch(() => ({}));
    picked = (r.micTuner && r.micTuner.device) || '';
    await listInputs();
  }

  async function listInputs() {
    stopMeters();
    const ul = $('devs');
    ul.textContent = '';
    let all = [];
    try { all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (_) {}
    const { devices, defaultGroup } = realInputs(all);
    if (!devices.length) { system('Chrome is allowed, but the computer isn’t showing it any inputs.'); return; }
    ctx = ctx || new AudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    for (const d of devices) {
      const li = h('li', `mp-dev${d.deviceId === picked ? ' picked' : ''}`);
      const name = h('div', 'mp-name', d.label || 'Microphone');
      name.title = d.label;
      name.appendChild(h('span', 'mp-sub', d.groupId && d.groupId === defaultGroup ? 'The computer’s default input' : 'Input'));
      const meter = h('div', 'mp-meter'); const bar = h('i'); meter.appendChild(bar);
      const use = h('button', `mp-btn small${d.deviceId === picked ? ' on' : ''}`, d.deviceId === picked ? 'Using This' : 'Use This');
      use.type = 'button';
      use.addEventListener('click', () => pick(d));
      li.append(name, meter, use);
      ul.appendChild(li);
      // Listen to it for the meter (some inputs can't be opened while another program has them)
      navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: d.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then((stream) => {
        if (!li.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
        src.connect(analyser);
        meters.push({ stream, analyser, buf: new Float32Array(analyser.fftSize), bar });
        if (!raf) raf = requestAnimationFrame(draw);
      }).catch(() => { li.classList.add('err'); name.querySelector('.mp-sub').textContent = 'Can’t open it right now (another program may be using it)'; });
    }
  }
  /** Chrome lists "Default" and "Communications" as extra copies of real inputs: keep each input once. */
  function realInputs(all) {
    const def = all.find((d) => d.deviceId === 'default');
    const defaultGroup = def ? def.groupId : (all[0] && all[0].groupId);
    const seen = new Set();
    const devices = [];
    for (const d of all) {
      if (d.deviceId === 'default' || d.deviceId === 'communications' || !d.deviceId) continue;
      const key = `${d.groupId}|${d.label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      devices.push(d);
    }
    // The default input when it isn't listed on its own as well
    if (def && !devices.some((d) => d.groupId === def.groupId)) devices.push(def);
    // Only aliases (some systems): use them as they are
    if (!devices.length) all.filter((d) => d.deviceId).forEach((d) => devices.push(d));
    devices.sort((a, b) => (b.groupId === defaultGroup) - (a.groupId === defaultGroup) || a.label.localeCompare(b.label));
    return { devices, defaultGroup };
  }
  function draw() {
    raf = 0;
    for (const m of meters) {
      m.analyser.getFloatTimeDomainData(m.buf);
      let peak = 0;
      for (let i = 0; i < m.buf.length; i++) { const v = Math.abs(m.buf[i]); if (v > peak) peak = v; }
      const pct = Math.min(100, Math.round(Math.sqrt(peak) * 130));   // quiet sounds still show
      m.bar.style.width = `${pct}%`;
    }
    if (meters.length) raf = requestAnimationFrame(draw);
  }
  function stopMeters() {
    meters.forEach((m) => m.stream.getTracks().forEach((t) => t.stop()));
    meters = [];
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }
  async function pick(d) {
    const r = await chrome.storage.local.get('micTuner').catch(() => ({}));
    const prefs = Object.assign({ view: 'both' }, r.micTuner || {}, { device: d.deviceId === 'default' ? '' : d.deviceId, deviceLabel: d.deviceId === 'default' ? '' : d.label, chosen: true });
    await chrome.storage.local.set({ micTuner: prefs }).catch(() => {});
    picked = d.deviceId;
    chrome.runtime.sendMessage({ type: 'mygc-mic', device: d.deviceId, label: d.label }).catch(() => {});
    document.querySelectorAll('.mp-dev').forEach((li) => {
      const on = li.querySelector('.mp-name').title === d.label;
      li.classList.toggle('picked', on);
      const b = li.querySelector('.mp-btn'); b.classList.toggle('on', on); b.textContent = on ? 'Using This' : 'Use This';
    });
    show('done', true);
  }

  // ----- Buttons -----
  $('allowBtn').addEventListener('click', ask);
  $('retryBtn').addEventListener('click', start);
  $('retry2Btn').addEventListener('click', ask);
  $('settingsBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: `chrome://settings/content/siteDetails?site=${encodeURIComponent(location.origin)}` }).catch(() => {
      chrome.tabs.create({ url: 'chrome://settings/content/microphone' }).catch(() => {});
    });
  });
  $('closeBtn').addEventListener('click', async () => {
    try { const t = await chrome.tabs.getCurrent(); if (t) { chrome.tabs.remove(t.id); return; } } catch (_) {}
    window.close();
  });
  window.addEventListener('pagehide', stopMeters);
  navigator.mediaDevices && navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', () => { if (!$('stepDevices').hidden) listInputs(); });

  async function start() {
    const st = await permState();
    if (perm && !perm.onchange) perm.onchange = () => start();      // fixed in Settings: carry on by itself
    if (st === 'granted') return ask();                               // (opens one quietly, then lists them)
    if (st === 'denied') return blocked();
    show('stepAsk', true); show('stepBlocked', false); show('stepSystem', false); show('stepDevices', false);
    state('The companion doesn’t have the microphone yet.');
    if (/[#&]ask/.test(location.hash)) ask();                         // ask straight away when opened from Listen
  }
  start();
})();
