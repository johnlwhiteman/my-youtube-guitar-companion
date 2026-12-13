// My YouTube Guitar Companion speed lock. Runs in YouTube's own page context (manifest "world": "MAIN").
//
// YouTube's player keeps re-applying its own speed to the <video>, turns pitch
// preservation off, and only accepts its own preset speeds. While My YouTube Guitar Companion is in
// charge, the main video is held at My YouTube Guitar Companion's speed with pitch preserved:
//   - writes from YouTube's page code are intercepted (guard on the element's
//     playbackRate and preservesPitch),
//   - speed-change events on the main video are handled here first and go no
//     further, so YouTube never reacts and starts a tug-of-war,
//   - anything that still changes it is undone straight away, and a 200 ms check
//     catches the rest.
// During ads YouTube is left alone. When My YouTube Guitar Companion lets go, everything is put back.
// Messages: window.postMessage with source "mygc" (in) / "mygc-page" (out).
// Also reads the video's captions on request (Edit ▸ Insert ▸ Captions/Subtitles).
(() => {
  // A newer copy (after an extension update) tells older copies to switch off.
  const myId = Math.random().toString(36).slice(2);
  window.postMessage({ source: 'mygc', type: 'teardown', keep: myId }, location.origin);

  const RATE = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate');
  const PITCH = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'preservesPitch');
  let forced = null; // My YouTube Guitar Companion's speed, or null when My YouTube Guitar Companion isn't controlling it
  const locked = new Set();
  let recent = [];
  let lastHeard = 0; // last message from My YouTube Guitar Companion
  let pauseUntil = 0;
  // If something else keeps undoing our speed (e.g. another extension's speed
  // lock on the same tab), stop fighting for a few seconds and report it:
  // fighting is what makes the audio crackle.
  let fixes = [];
  let backoffUntil = 0;
  // Only back off for another speed lock we can actually see: Guitar Playa
  // Companion's mark on the video, or someone else's lock replacing ours.
  // Ordinary resets by YouTube itself are simply corrected.
  function otherLock(v) {
    const d = Object.getOwnPropertyDescriptor(v, 'playbackRate');
    return v.hasAttribute('data-ygc-main') || (d && d.set && d.set !== ourRateSetter);
  }
  function corrected(v) {
    if (!otherLock(v)) return;
    const now = Date.now();
    fixes = fixes.filter((t) => now - t < 3000);
    fixes.push(now);
    if (fixes.length >= 6) {
      fixes = [];
      backoffUntil = now + 5000;
      post({ type: 'conflict' });
    }
  }

  const inAd = () => !!document.querySelector('#movie_player.ad-showing');
  const isMain = (v) => v.hasAttribute('data-mygc-main');
  const holding = (v) => forced !== null && isMain(v) && !inAd();
  const post = (msg) => window.postMessage({ source: 'mygc-page', ...msg }, location.origin);

  function ourRateSetter(r) { RATE.set.call(this, holding(this) ? forced : r); }
  function lock(v) {
    if (locked.has(v)) return;
    Object.defineProperty(v, 'playbackRate', {
      configurable: true,
      enumerable: true,
      get() { return RATE.get.call(this); },
      set: ourRateSetter,
    });
    if (PITCH) {
      Object.defineProperty(v, 'preservesPitch', {
        configurable: true,
        enumerable: true,
        get() { return PITCH.get.call(this); },
        set(x) { PITCH.set.call(this, holding(this) ? true : x); },
      });
    }
    locked.add(v);
  }
  function unlockAll() {
    locked.forEach((v) => { delete v.playbackRate; delete v.preservesPitch; }); // back to built-in behaviour
    locked.clear();
  }
  // Safety switch: if My YouTube Guitar Companion stops answering (removed, disabled or updated)
  // while this tab is visible, stop holding the speed and hand it back to YouTube.
  function release() {
    forced = null;
    unlockAll();
    document.querySelectorAll('video[data-mygc-main]').forEach((v) => { if (!inAd()) RATE.set.call(v, 1); });
    tellPlayer(1);
  }
  function enforce() {
    if (forced === null) return;
    if (document.visibilityState === 'visible' && Date.now() - lastHeard > 10000) return release();
    if (Date.now() < backoffUntil) return;
    document.querySelectorAll('video[data-mygc-main]').forEach((v) => {
      lock(v);
      if (!holding(v)) return;
      if (PITCH && !PITCH.get.call(v)) PITCH.set.call(v, true);
      if (Math.abs(RATE.get.call(v) - forced) > 0.001) { RATE.set.call(v, forced); corrected(v); }
    });
  }
  const timer = setInterval(enforce, 200);
  // Background tabs have slowed timers: don't mistake that for My YouTube Guitar Companion being gone.
  const onVisible = () => { if (document.visibilityState === 'visible') lastHeard = Date.now(); };
  document.addEventListener('visibilitychange', onVisible);

  function onRateChange(e) {
    const v = e.target;
    if (!(v instanceof HTMLMediaElement) || !holding(v)) return;
    e.stopImmediatePropagation();                 // YouTube never sees it, so it doesn't fight back
    if (Math.abs(RATE.get.call(v) - forced) < 0.001) return;
    const now = Date.now();
    if (now < backoffUntil || now < pauseUntil) return;
    recent = recent.filter((t) => now - t < 1000);
    recent.push(now);
    if (recent.length > 40) { pauseUntil = now + 1000; return; }   // safety valve against runaway loops
    RATE.set.call(v, forced);
    corrected(v);
  }
  window.addEventListener('ratechange', onRateChange, true);

  // Keep YouTube's own speed setting in step when it's one YouTube offers (keeps its ⚙ menu honest).
  function tellPlayer(rate) {
    const p = document.getElementById('movie_player');
    try {
      const avail = (p && p.getAvailablePlaybackRates && p.getAvailablePlaybackRates()) || [];
      if (avail.includes(rate) && p.getPlaybackRate() !== rate) p.setPlaybackRate(rate);
    } catch (_) { /* player API not ready */ }
  }

  // ----- Captions (for Edit ▸ Insert ▸ Captions/Subtitles) --------------------------------
  // Reads the video's caption tracks from the player and downloads the best one
  // (captions someone wrote before auto-generated ones; the browser's language
  // first). Only text and times go back to My YouTube Guitar Companion.
  //
  // YouTube may refuse caption downloads that don't carry the player's own
  // token. The player adds it when it shows captions, so the request it makes
  // is borrowed (read from the browser's list of finished requests); if there
  // isn't one yet, captions are switched on briefly so the player makes one.
  const seenCaptionUrls = [];
  function noteResource(name) {
    if (typeof name === 'string' && name.includes('/api/timedtext') && !seenCaptionUrls.includes(name)) {
      seenCaptionUrls.push(name);
      if (seenCaptionUrls.length > 30) seenCaptionUrls.shift();
    }
  }
  try {
    performance.getEntriesByType('resource').forEach((r) => noteResource(r.name));
    new PerformanceObserver((list) => list.getEntries().forEach((r) => noteResource(r.name)))
      .observe({ type: 'resource', buffered: true });
  } catch (_) { /* no resource timing: the plain download is still tried */ }
  const tokenUrlFor = (videoId) => {
    for (let i = seenCaptionUrls.length - 1; i >= 0; i--) {
      try {
        const u = new URL(seenCaptionUrls[i], location.origin);
        if (u.searchParams.get('v') === videoId && u.searchParams.get('pot')) return u;
      } catch (_) {}
    }
    return null;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Pull a JSON object that follows `marker` out of a page's HTML.
  function jsonAfter(html, marker) {
    let i = html.indexOf(marker);
    if (i < 0) return null;
    i = html.indexOf('{', i + marker.length);
    if (i < 0) return null;
    let depth = 0, str = false, escp = false;
    for (let j = i; j < html.length; j++) {
      const c = html[j];
      if (str) { if (escp) escp = false; else if (c === '\\') escp = true; else if (c === '"') str = false; continue; }
      if (c === '"') str = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) { try { return JSON.parse(html.slice(i, j + 1)); } catch (_) { return null; } }
    }
    return null;
  }
  async function playerResponse(videoId) {
    const p = document.getElementById('movie_player');
    const ok = (r) => r && r.videoDetails && r.videoDetails.videoId === videoId ? r : null;
    try { const r = ok(p && p.getPlayerResponse && p.getPlayerResponse()); if (r) return r; } catch (_) {}
    const r = ok(window.ytInitialPlayerResponse);
    if (r) return r;
    // Not the video on screen: read it from its watch page.
    const res = await fetch(`/watch?v=${encodeURIComponent(videoId)}`, { credentials: 'include' });
    return ok(jsonAfter(await res.text(), 'ytInitialPlayerResponse'));
  }
  const trackName = (t) => (t.name && (t.name.simpleText || (t.name.runs || []).map((x) => x.text).join(''))) || t.languageCode || '';
  function pickTrack(tracks, audioLang) {
    const want = [audioLang, ...(navigator.languages || [navigator.language])]
      .filter(Boolean).map((l) => String(l).toLowerCase().split('-')[0]);
    const score = (t) => {
      const lang = String(t.languageCode || '').toLowerCase().split('-')[0];
      const k = want.indexOf(lang);
      return (t.kind === 'asr' ? 0 : 100) + (k < 0 ? 0 : 20 - k) + (t.isTranslatable === false ? 0 : 1);
    };
    return tracks.slice().sort((a, b) => score(b) - score(a))[0];
  }
  // json3: { events: [{ tStartMs, dDurationMs, segs: [{ utf8, tOffsetMs }] }] }
  function parseJson3(text) {
    let data;
    try { data = JSON.parse(text); } catch (_) { return null; }
    if (!data || !Array.isArray(data.events)) return null;
    const cues = [];
    for (const ev of data.events) {
      if (!Array.isArray(ev.segs) || ev.aAppend) continue;
      const t = Number(ev.tStartMs) || 0;
      const segs = ev.segs.map((s) => ({ t: t + (Number(s.tOffsetMs) || 0), s: String(s.utf8 || '') })).filter((s) => s.s);
      if (segs.length) cues.push({ t, d: Number(ev.dDurationMs) || 0, segs });
      if (cues.length >= 4000) break;
    }
    return cues;
  }
  async function download(url) {
    url.searchParams.set('fmt', 'json3');
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) return null;
    const text = await res.text();
    return text.trim() ? parseJson3(text) : null;
  }
  function withToken(base, tokenUrl) {
    const u = new URL(base.toString());
    const skip = new Set(['fmt', 'lang', 'kind', 'name', 'tlang', 'v']);
    tokenUrl.searchParams.forEach((val, k) => { if (!skip.has(k) && !u.searchParams.has(k)) u.searchParams.set(k, val); });
    if (tokenUrl.searchParams.get('pot')) u.searchParams.set('pot', tokenUrl.searchParams.get('pot'));
    return u;
  }
  // Switch captions on for a moment so the player fetches them with its token.
  async function borrowToken(videoId, track) {
    const p = document.getElementById('movie_player');
    if (!p || !p.setOption || !p.getVideoData || (p.getVideoData() || {}).video_id !== videoId) return null;
    let before = null;
    try { before = p.getOption('captions', 'track'); } catch (_) {}
    const wasOn = !!(before && before.languageCode);
    try {
      if (!wasOn && p.loadModule) p.loadModule('captions');
      p.setOption('captions', 'track', { languageCode: track.languageCode, ...(track.kind ? { kind: track.kind } : {}) });
    } catch (_) { return null; }
    let found = null;
    for (let i = 0; i < 25 && !found; i++) { await wait(200); found = tokenUrlFor(videoId); }
    try {
      if (wasOn) p.setOption('captions', 'track', before);
      else { p.setOption('captions', 'track', {}); if (p.unloadModule) p.unloadModule('captions'); }
    } catch (_) {}
    return found;
  }
  async function getCaptions(videoId) {
    if (!/^[\w-]{6,20}$/.test(videoId || '')) return { ok: false, reason: 'novideo' };
    const resp = await playerResponse(videoId);
    if (!resp) return { ok: false, reason: 'novideo' };
    const list = resp.captions && resp.captions.playerCaptionsTracklistRenderer;
    const tracks = (list && Array.isArray(list.captionTracks) ? list.captionTracks : []).filter((t) => t && t.baseUrl);
    if (!tracks.length) return { ok: false, reason: 'none' };
    let audioLang = '';
    try {
      const at = (list.audioTracks || [])[list.defaultAudioTrackIndex || 0];
      const ct = at && tracks[at.defaultCaptionTrackIndex];
      audioLang = ct ? ct.languageCode : '';
    } catch (_) {}
    const track = pickTrack(tracks, audioLang);
    const base = new URL(track.baseUrl, location.origin);
    const info = { ok: true, lang: track.languageCode || '', name: trackName(track), auto: track.kind === 'asr', title: (resp.videoDetails.title || '') };
    let cues = await download(new URL(base)).catch(() => null);
    if (!cues || !cues.length) {
      let tok = tokenUrlFor(videoId) || await borrowToken(videoId, track);
      if (tok) cues = await download(withToken(base, tok)).catch(() => null);
    }
    if (!cues || !cues.length) return { ok: false, reason: 'blocked', name: info.name };
    return { ...info, cues };
  }

  // ---------------------------------------------------------------------------
  // Pitch (Loops ▸ Pitch): the video's sound moved up or down in half steps, at the
  // same speed. The video's sound goes through Web Audio only once a pitch is set (at 0
  // it passes straight through). A video's sound can be taken over only once, so it's
  // kept on the page (window.__mygcPitch) and every later copy of this script, after an
  // extension update, uses the same one: the new pitch works straight away.
  // ---------------------------------------------------------------------------
  function makePitcher() {
    let ac = null, src = null, el = null, node = null, mode = '', want = 0, state = 'off', armed = false, url = '';
    const P = { set, state: () => state, onState: null };
    const ratio = () => Math.pow(2, want / 12);
    const tell = (st) => { state = st; if (P.onState) try { P.onState(st); } catch (_) {} };
    const mainVideo = () => document.querySelector('video[data-mygc-main]') || document.querySelector('#movie_player video.html5-main-video') || document.querySelector('#movie_player video');
    // the pitch shifter: an AudioWorklet (pitch-worklet.js), or the same code here when that can't load
    function scriptNode() {
      const sp = ac.createScriptProcessor(4096, 2, 2);
      const W = Math.round(ac.sampleRate * 0.055), N = 1 << 15, mask = N - 1, buf = [new Float32Array(N), new Float32Array(N)];
      let w = 0, d = 0;
      sp.onaudioprocess = (e) => {
        const ib = e.inputBuffer, ob = e.outputBuffer, n = ob.length, r = ratio();
        const ins = [ib.getChannelData(0), ib.getChannelData(ib.numberOfChannels > 1 ? 1 : 0)];
        const outs = [ob.getChannelData(0), ob.getChannelData(1)];
        if (r === 1) { outs[0].set(ins[0]); outs[1].set(ins[1]); return; }
        const half = W / 2, step = r - 1;
        for (let i = 0; i < n; i++) {
          d -= step; if (d < 0) d += W; else if (d >= W) d -= W;
          let d2 = d + half; if (d2 >= W) d2 -= W;
          const g1 = Math.sin(Math.PI * d / W) ** 2, g2 = 1 - g1;
          for (let c = 0; c < 2; c++) {
            const b = buf[c]; b[w] = ins[c][i];
            const r1 = w - d - 2, i1 = Math.floor(r1), f1 = r1 - i1, r2 = w - d2 - 2, i2 = Math.floor(r2), f2 = r2 - i2;
            const a1 = b[i1 & mask], b1 = b[(i1 + 1) & mask], a2 = b[i2 & mask], b2 = b[(i2 + 1) & mask];
            outs[c][i] = g1 * (a1 + (b1 - a1) * f1) + g2 * (a2 + (b2 - a2) * f2);
          }
          w = (w + 1) & mask;
        }
      };
      return sp;
    }
    async function makeNode() {
      if (node) return;
      if (url && ac.audioWorklet) {
        try {
          await Promise.race([ac.audioWorklet.addModule(url), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 2500))]);
          node = new AudioWorkletNode(ac, 'mygc-pitch-shift', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
          mode = 'worklet';
          return;
        } catch (_) { /* the page doesn't allow it: do it here instead */ }
      }
      node = scriptNode();
      mode = 'script';
    }
    function route() {
      try { src.disconnect(); } catch (_) {}
      if (node) { try { node.disconnect(); } catch (_) {} }
      if (want && node) {
        if (mode === 'worklet') node.port.postMessage({ ratio: ratio() });
        src.connect(node); node.connect(ac.destination);
      } else src.connect(ac.destination);
    }
    // Chrome only starts a page's sound after a click or key on it: wait for one
    function armGesture() {
      if (armed) return;
      armed = true;
      const go = () => { armed = false; window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); apply(); };
      window.addEventListener('pointerdown', go, true);
      window.addEventListener('keydown', go, true);
    }
    async function apply() {
      const v = mainVideo();
      if (!want && !src) { tell('off'); return; }                    // nothing to do: leave the sound alone
      try {
        if (!ac) ac = new AudioContext({ latencyHint: 'playback' });
        if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 400))]).catch(() => {});
        if (ac.state !== 'running') { tell(want ? 'blocked' : 'off'); armGesture(); return; }
        if (v && v !== el) {                                           // a new video element: take its sound
          let fresh;
          try { fresh = ac.createMediaElementSource(v); } catch (e) {
            // taken by a copy from before this version (only reloading the tab frees it)
            tell(e && e.name === 'InvalidStateError' ? 'reload' : 'failed');
            return;
          }
          if (src) { try { src.disconnect(); } catch (_) {} }
          src = fresh; el = v;
        }
        if (!src) { tell(want ? 'failed' : 'off'); return; }
        if (want) await makeNode();
        route();
        tell(want ? 'on' : 'off');
      } catch (e) {
        console.warn('My YouTube Guitar Companion: pitch', e);
        tell('failed');
      }
    }
    function set(semis, workletUrl) {
      const s2 = Number.isFinite(+semis) ? Math.max(-12, Math.min(12, +semis)) : 0;
      if (typeof workletUrl === 'string' && /^chrome-extension:\/\//.test(workletUrl)) url = workletUrl;
      want = s2;
      apply();
    }
    return P;
  }
  const pitcher = window.__mygcPitch && typeof window.__mygcPitch.set === 'function' ? window.__mygcPitch : (window.__mygcPitch = makePitcher());
  pitcher.onState = (st) => post({ type: 'pitch', state: st });   // (this copy reports; older ones are switched off)

  function onMessage(e) {
    if (e.source !== window || !e.data || e.data.source !== 'mygc') return;
    const d = e.data;
    lastHeard = Date.now();
    if (d.type === 'force-rate') {
      const r = Number(d.rate);
      if (r >= 0.07 && r <= 5) {
        forced = r;
        enforce();
        tellPlayer(r);
      } else {
        forced = null;
        unlockAll();
        tellPlayer(1);
      }
    } else if (d.type === 'pitch') {
      pitcher.set(d.semis, d.url);
    } else if (d.type === 'ping') {
      post({ type: 'pong' });
    } else if (d.type === 'captions' && typeof d.reqId === 'string') {
      getCaptions(String(d.videoId || ''))
        .catch(() => ({ ok: false, reason: 'error' }))
        .then((result) => post({ type: 'captions', reqId: d.reqId, result }));
    } else if (d.type === 'teardown' && d.keep !== myId) {
      if (forced !== null) release();
      clearInterval(timer);
      window.removeEventListener('ratechange', onRateChange, true);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisible);
    }
  }
  window.addEventListener('message', onMessage);
})();
