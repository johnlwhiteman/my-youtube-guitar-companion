// My YouTube Guitar Companion content script (YouTube pages).
// Shows the docked editor as a panel on the right side of the page and
// narrows the page so the video isn't covered. No Chrome side panel is used.
(() => {
  // After My YouTube Guitar Companion is updated or reloaded, an old copy of this script stays in
  // open YouTube tabs, disconnected. A fresh copy always takes over from it
  // (an "already loaded" flag would let the dead copy block the new one).
  document.dispatchEvent(new CustomEvent('mygc:replace'));

  const EXT_ORIGIN = new URL(chrome.runtime.getURL('')).origin;
  const DEFAULT_WIDTH = 640;   // wide enough for every tool on the Editor's toolbar
  const MIN_WIDTH = 340;
  const MAX_WIDTH = 900;
  const ROOT_CLASS = 'mygc-docked';

  let host = null;     // panel container
  let frame = null;    // iframe with the editor
  let width = DEFAULT_WIDTH;
  let lastSentKey = null;

  // ----- Video detection -----------------------------------------------------
  function currentVideoId() {
    const u = new URL(location.href);
    if (u.pathname === '/watch') return u.searchParams.get('v');
    const m = u.pathname.match(/^\/(shorts|live)\/([\w-]{6,})/);
    return m ? m[2] : null;
  }
  function currentTitle() {
    const h1 = document.querySelector('ytd-watch-metadata #title h1, h1.ytd-watch-metadata, #title h1');
    const t = (h1 && h1.textContent.trim()) || document.title || '';
    return t.replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*YouTube\s*$/, '').trim();
  }
  function sendVideo(force) {
    if (!frame || !frame.contentWindow) return;
    const videoId = currentVideoId();
    const key = videoId || '';
    if (!force && key === lastSentKey) return;
    lastSentKey = key;
    frame.contentWindow.postMessage({ mygc: 'video', videoId, title: currentTitle() }, EXT_ORIGIN);
  }
  // YouTube is a single-page app: listen for its navigation event, with a
  // light URL check as a backup.
  document.addEventListener('yt-navigate-finish', () => sendVideo(false));
  let lastHref = location.href;
  let loopVideoId = currentVideoId();
  const mainTimer = setInterval(() => {
    if (!extensionAlive()) return removeEverything();
    if (location.href === lastHref) return;
    lastHref = location.href;
    sendVideo(false);
    const id = currentVideoId();          // a new video stops any loop and resets the speed
    if (id !== loopVideoId) { loopVideoId = id; loop.reset(); }
  }, 1000);

  // ----- A saved video opened from the Videos list: don't start it by itself -----
  // YouTube starts a video as soon as it loads (and sometimes again a moment
  // later), so for a few seconds every start is undone, until you click or press
  // a key on the page, or use the companion.
  let holding = false, holdUntil = 0, holdTimer = 0;
  function endHold() { holding = false; clearInterval(holdTimer); }
  (() => {
    let want = null;
    try { want = sessionStorage.getItem('mygc-hold'); sessionStorage.removeItem('mygc-hold'); } catch (_) {}
    if (!want || want !== currentVideoId()) return;
    holding = true; holdUntil = Date.now() + 8000;
    const stopIt = (v) => { if (holding && v && !v.paused) { v.pause(); try { v.currentTime = 0; } catch (_) {} } };
    const bound = new WeakSet();
    holdTimer = setInterval(() => {
      if (!holding || Date.now() > holdUntil) { endHold(); return; }
      const v = document.querySelector('video');
      if (v && !bound.has(v)) { bound.add(v); v.addEventListener('playing', () => stopIt(v)); }
      stopIt(v);
    }, 100);
    ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, (e) => { if (e.isTrusted) endHold(); }, { capture: true, once: true }));
  })();

  // ----- When My YouTube Guitar Companion is removed, disabled or updated -----------------------
  // Chrome doesn't take out what an extension already put into an open page,
  // so this copy cleans up after itself: panel, page width, speed lock, speed.
  let gone = false;
  function extensionAlive() {
    try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; }
  }
  function removeEverything(replaced = false) {
    if (gone) return;
    gone = true;
    document.removeEventListener('mygc:replace', onReplaced);
    clearInterval(mainTimer);
    try { loop.reset(); } catch (_) {}                    // releases the speed lock, speed back to 100%
    try { chordOverlay.hide(); } catch (_) {}
    if (host) { host.remove(); host = null; frame = null; }
    const root = document.documentElement;
    root.classList.remove(ROOT_CLASS);
    root.style.removeProperty('--mygc-width');
    const style = document.getElementById('mygc-style');
    if (style) style.remove();
    document.querySelectorAll('[data-mygc-main]').forEach((v) => v.removeAttribute('data-mygc-main'));
    // switch off page-bridge.js, unless a fresh copy is taking over (it uses the bridge)
    if (!replaced) window.postMessage({ source: 'mygc', type: 'teardown' }, location.origin);
    window.dispatchEvent(new Event('resize'));
  }
  const onReplaced = () => removeEverything(true);
  document.addEventListener('mygc:replace', onReplaced);

  // ----- Page layout ---------------------------------------------------------
  function ensureStyle() {
    if (document.getElementById('mygc-style')) return;
    const style = document.createElement('style');
    style.id = 'mygc-style';
    style.textContent = `
      html.${ROOT_CLASS} { width: calc(100% - var(--mygc-width)) !important; min-width: 0 !important; }
      html.${ROOT_CLASS} #masthead-container,
      html.${ROOT_CLASS} ytd-masthead { width: calc(100% - var(--mygc-width)) !important; }
      #mygc-dock {
        position: fixed !important; top: 0 !important; right: 0 !important; bottom: 0 !important;
        width: var(--mygc-width) !important; z-index: 2147483000 !important;
        display: block !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
        box-shadow: -1px 0 0 rgba(128,128,128,.28), -6px 0 18px rgba(0,0,0,.10) !important;
        background: transparent !important;
      }
      #mygc-dock > iframe {
        display: block !important; width: 100% !important; height: 100% !important;
        border: 0 !important; margin: 0 !important; color-scheme: normal;
      }
      #mygc-dock > .mygc-resize {
        position: absolute !important; left: -4px; top: 0; bottom: 0; width: 8px;
        cursor: col-resize; z-index: 1; background: transparent;
      }
      #mygc-dock > .mygc-resize:hover,
      #mygc-dock.mygc-resizing > .mygc-resize { background: rgba(59,111,216,.35); }
      #mygc-dock.mygc-resizing > iframe { pointer-events: none !important; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function applyWidth() {
    document.documentElement.style.setProperty('--mygc-width', `${width}px`);
  }

  // Let YouTube recompute the player size after the page width changes.
  function nudgeLayout() {
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
  }

  // ----- Show / hide ---------------------------------------------------------
  async function show() {
    if (host || gone) return;
    try {
      // dockWidth2: a width you dragged it to (the older dockWidth, from the narrower default, is ignored)
      const { dockWidth2 } = await chrome.storage.local.get('dockWidth2');
      if (Number(dockWidth2)) width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Number(dockWidth2)));
      // never more than 60% of the window, so the video keeps room
      width = Math.min(width, Math.max(MIN_WIDTH, Math.round(window.innerWidth * 0.6)));
    } catch (_) {}
    if (host) return;
    ensureStyle();
    applyWidth();

    host = document.createElement('div');
    host.id = 'mygc-dock';
    const handle = document.createElement('div');
    handle.className = 'mygc-resize';
    handle.title = 'Drag to resize';
    frame = document.createElement('iframe');
    frame.src = chrome.runtime.getURL('editor.html?mode=docked');
    frame.allow = 'clipboard-read; clipboard-write; autoplay; microphone';   // autoplay: the metronome's sound; microphone: the Mic Tuner
    host.append(handle, frame);
    document.documentElement.appendChild(host);
    document.documentElement.classList.add(ROOT_CLASS);
    lastSentKey = null;
    setupResize(handle);
    nudgeLayout();
  }

  function hide(resetPlayer = true) {
    if (!host) return;
    if (resetPlayer) loop.reset();
    chordOverlay.hide();               // the editor that drew it is closing
    host.remove();
    host = null;
    frame = null;
    document.documentElement.classList.remove(ROOT_CLASS);
    nudgeLayout();
  }

  function setupResize(handle) {
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      host.classList.add('mygc-resizing');
      const move = (ev) => {
        width = Math.round(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, window.innerWidth - ev.clientX)));
        applyWidth();
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        if (host) host.classList.remove('mygc-resizing');
        if (extensionAlive()) chrome.storage.local.set({ dockWidth2: width });
        nudgeLayout();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  // ----- Loop engine ---------------------------------------------------------
  // Runs next to the <video> so loop points are hit accurately.
  // Commands come from the editor; status is streamed back while the editor's
  // Loops panel is open (it sends "hello" every couple of seconds).
  let statusTarget = 'frame';   // 'frame' (docked iframe) or 'runtime' (editor window)
  const loop = (() => {
    const MIN_RATE = 0.07, MAX_RATE = 5;
    let cfg = null;             // { a, b, on, speed, pause, rampOn, rampFrom, rampTo, rampStep }
    let prevSig = null;         // speed settings last applied
    let rampStarted = false;    // a loop run is under way (resumes after a pause)
    let rate = 1;               // current playback rate (ramps per loop)
    let iter = 0;               // completed repetitions
    let waitTimer = null;       // pause between loops
    let waitUntil = 0;
    let lastHello = 0;
    let streamTimer = null;
    let tickTimer = null;
    let boundVideo = null;

    const clampRate = (r) => Math.max(MIN_RATE, Math.min(MAX_RATE, r));
    // The main video is the biggest player video on the page (YouTube also keeps
    // small/hidden hover-preview players around). It's marked for page-bridge.js.
    // Hover previews are never picked while there's any other player video.
    const PREVIEW = 'ytd-video-preview, #video-preview, #inline-preview-player';
    let mainVideo = null;
    function video() {
      let best = null, score = -1;
      document.querySelectorAll('#movie_player video, video.html5-main-video').forEach((v) => {
        const r = v.getBoundingClientRect();
        const sc = v.closest(PREVIEW) ? 0 : 1 + r.width * r.height;
        if (sc > score) { score = sc; best = v; }
      });
      if (!best) best = document.querySelector('video');
      if (best !== mainVideo) {
        if (mainVideo) mainVideo.removeAttribute('data-mygc-main');
        mainVideo = best;
      }
      if (best && !best.hasAttribute('data-mygc-main')) best.setAttribute('data-mygc-main', '');
      return best;
    }
    const hasLoop = () => cfg && cfg.a != null && cfg.b != null && cfg.b > cfg.a;
    const looping = () => hasLoop() && cfg.on;

    function clearWait() {
      clearTimeout(waitTimer);
      waitTimer = null;
      waitUntil = 0;
    }

    function status() {
      const v = video();
      return {
        t: v ? v.currentTime : 0,
        d: v && isFinite(v.duration) ? v.duration : 0,
        paused: v ? v.paused && !waitTimer : true,
        waiting: !!waitTimer,
        waitLeft: waitTimer ? Math.max(0, (waitUntil - Date.now()) / 1000) : 0,
        rate: waitTimer ? rate : (v ? v.playbackRate : 1),
        iter,
        conflict: Date.now() - conflictAt < 6000,
        // your Guitar Playa companion's panel, if that's what is holding the speed
        other: document.getElementById('yt-guitar-companion-host') ? 'Guitar Playa Companion' : '',
        videoId: currentVideoId(),
        pitchState: pitch.state(),
        at: Date.now(),
      };
    }

    function send() {
      if (gone) return;
      const s = status();
      if (statusTarget === 'frame') {
        if (frame && frame.contentWindow) frame.contentWindow.postMessage({ mygc: 'status', status: s }, EXT_ORIGIN);
      } else {
        chrome.runtime.sendMessage({ type: 'mygc:status', status: s }).catch(() => {});
      }
    }

    function streaming() {
      if (streamTimer) return;
      streamTimer = setInterval(() => {
        if (Date.now() - lastHello > 5000) { clearInterval(streamTimer); streamTimer = null; return; }
        send();
      }, 200);
    }

    // ----- Speed -----
    // page-bridge.js (in YouTube's page) applies and holds the speed, so
    // YouTube can't keep resetting it. Pitch is preserved.
    // ----- Speed (pitch preserved) -----
    // page-bridge.js (in YouTube's page) locks the main video at our speed. We also
    // set it directly here when that lock isn't answering, and re-check every second.
    let desired = null;          // speed My YouTube Guitar Companion wants; null = YouTube decides
    let bridgeRate = null;
    let lastPong = 0;
    let speedTimer = null;
    const isAd = () => !!document.querySelector('#movie_player.ad-showing');
    const lockActive = () => Date.now() - lastPong < 5000;
    const toPage = (msg) => window.postMessage({ source: 'mygc', ...msg }, location.origin);
    let conflictAt = 0;            // something else keeps changing the speed
    window.addEventListener('message', (e) => {
      if (e.source !== window || !e.data || e.data.source !== 'mygc-page') return;
      if (e.data.type === 'pong') lastPong = Date.now();
      else if (e.data.type === 'conflict') conflictAt = Date.now();
    });
    function syncBridge(force) {
      const want = desired === null ? 0 : desired;
      if (!force && want === bridgeRate) return;
      bridgeRate = want;
      toPage({ type: 'force-rate', rate: want });
    }
    function apply(v) {
      syncBridge(false);
      if (desired === null || !v || isAd()) return;
      if (lockActive()) return;                      // the page-side lock is holding it
      if (Date.now() - conflictAt < 6000) return;    // something else holds the speed: don't fight
      syncBridge(true);                              // not answering: (re)arm it
      if (!v.preservesPitch) v.preservesPitch = true; // fallback if that lock isn't running
      if (Math.abs(v.playbackRate - desired) > 0.001) v.playbackRate = desired;
    }
    function setRate(v, r) {
      rate = r;
      desired = r;
      syncBridge(true);
      apply(v);
      if (!speedTimer) {
        toPage({ type: 'ping' });
        speedTimer = setInterval(() => {               // catch-all (also restores the speed after ads)
          if (desired === null) { clearInterval(speedTimer); speedTimer = null; return; }
          toPage({ type: 'ping' });
          if (!isAd()) apply(video());
        }, 1000);
      }
    }
    function release(v) {
      desired = null;
      rate = 1;
      syncBridge(true);                              // releases the page-side lock
      if (v && !isAd() && Math.abs(v.playbackRate - 1) > 0.001) v.playbackRate = 1;
    }

    // ----- Pitch (Loops ▸ Pitch): the video's sound moved up or down, same speed -----
    // page-bridge.js does it, in YouTube's own page: a video's sound can only be taken
    // over once, and there every copy of the bridge (after an extension update too) shares
    // the same one, so a new pitch works straight away. This just passes the number on.
    const pitch = (() => {
      let want = 0, state = 'off', told = false;
      const url = chrome.runtime.getURL('pitch-worklet.js');
      window.addEventListener('message', (e) => {
        if (e.source !== window || !e.data || e.data.source !== 'mygc-page' || e.data.type !== 'pitch') return;
        if (typeof e.data.state === 'string' && e.data.state !== state) { state = e.data.state; send(); }
      });
      const tell = () => window.postMessage({ source: 'mygc', type: 'pitch', semis: want, url }, location.origin);
      return {
        set(semis) {
          const s2 = Number.isFinite(+semis) ? Math.max(-12, Math.min(12, +semis)) : 0;
          if (told && s2 === want && (state === 'on' || state === 'off')) return;
          want = s2; told = true;                  // (always tell the page the first time: it may still hold an older pitch)
          tell();
        },
        recheck() { if (want) tell(); },
        state: () => state,
      };
    })();

    function bindVideo() {
      const v = video();
      if (!v || v === boundVideo) return v;
      boundVideo = v;
      pitch.recheck();
      ['play', 'pause', 'seeked', 'ratechange'].forEach((ev) => v.addEventListener(ev, () => { if (Date.now() - lastHello < 5000) send(); }));
      v.addEventListener('play', ensureTick);
      return v;
    }

    // Watches for the end of the loop (B) only while a loop is playing.
    function ensureTick() {
      if (tickTimer || !looping()) return;
      tickTimer = setInterval(tick, 25);
    }
    function stopTick() { clearInterval(tickTimer); tickTimer = null; }

    function tick() {
      const v = boundVideo;
      if (!v || !looping()) return stopTick();
      if (waitTimer) return;
      if (v.paused) return stopTick();
      if (v.currentTime >= cfg.b - 0.02) repeat(v);
    }

    // Speed the loop starts at: "Each loop" From, or the normal Speed.
    // Speed is the speed. "Each loop" only takes over while a loop is repeating.
    const ramping = () => looping() && cfg.rampOn;
    const speedOn = () => !!cfg && cfg.speedOn !== false;
    // Speed off (and no Increment running): My YouTube Guitar Companion leaves the speed alone.
    const controlling = () => ramping() || speedOn();
    const startRate = () => clampRate(((cfg && (ramping() ? cfg.rampFrom : (speedOn() ? cfg.speed : 100))) || 100) / 100);
    function applyStart(v) {
      if (controlling()) setRate(v, rate);
      else if (desired !== null) release(v);
    }
    // One step from the current speed toward "To", never past it
    // (e.g. 95% + 10% → 100%, not 105%).
    function nextRampRate(r) {
      const to = clampRate(cfg.rampTo / 100);
      const step = Math.abs(cfg.rampStep || 0) / 100;
      if (!step) return r;
      if (Math.abs(r - to) < 0.001) return cfg.rampRepeat ? clampRate(cfg.rampFrom / 100) : r;  // goal reached
      const next = r < to ? Math.min(to, r + step) : Math.max(to, r - step);
      return Math.round(next * 100) / 100;
    }

    function repeat(v) {
      iter++;
      if (ramping()) rate = nextRampRate(rate);
      v.currentTime = cfg.a;
      if (cfg.pause > 0) {
        v.pause();
        waitUntil = Date.now() + cfg.pause * 1000;
        waitTimer = setTimeout(() => {
          waitTimer = null;
          waitUntil = 0;
          applyStart(v);
          v.play().catch(() => {});
          ensureTick();
          send();
        }, cfg.pause * 1000);
      } else {
        applyStart(v);
      }
      send();
    }

    function command(cmd) {
      if (cmd.type === 'play' || cmd.type === 'seek') endHold();   // you pressed Play (or moved): no more holding
      const v = bindVideo();
      switch (cmd.type) {
        case 'hello':
          lastHello = Date.now();
          streaming();
          send();
          break;
        case 'config': {
          cfg = cmd.loop || null;
          // The panel's speed is what plays. Changing Speed or the Each-loop
          // settings starts the speed over.
          if (cfg) {
            const sig = [cfg.speed, cfg.speedOn, ramping(), cfg.rampFrom, cfg.rampTo, cfg.rampStep, cfg.a, cfg.b].join();
            if (sig !== prevSig) { rate = startRate(); iter = 0; rampStarted = false; }
            prevSig = sig;
            applyStart(v);
          }
          if (cfg) ensureTick();
          pitch.set(cfg ? cfg.pitch || 0 : 0);
          send();
          break;
        }
        case 'play': {
          if (!v) break;
          if (cmd.loop) cfg = cmd.loop;
          clearWait();
          if (cmd.restart) rampStarted = false;     // play the loop from the start (loop 1, first speed)
          // A paused loop carries on where it stopped (same loop count, same speed).
          if (!(looping() && rampStarted)) { iter = 0; rate = startRate(); }
          rampStarted = looping();
          const outside = looping() && (cmd.restart || v.currentTime < cfg.a - 0.05 || v.currentTime >= cfg.b - 0.05);
          if (outside) v.currentTime = cfg.a;
          applyStart(v);
          if (cmd.loop) pitch.set(cfg.pitch || 0);
          // Delay happens before every loop, the first one too.
          if (looping() && cfg.pause > 0 && (outside || Math.abs(v.currentTime - cfg.a) < 0.1)) {
            v.pause();
            waitUntil = Date.now() + cfg.pause * 1000;
            waitTimer = setTimeout(() => {
              waitTimer = null;
              waitUntil = 0;
              applyStart(v);
              v.play().catch(() => {});
              ensureTick();
              send();
            }, cfg.pause * 1000);
          } else {
            v.play().catch(() => {});
            ensureTick();
          }
          send();
          break;
        }
        case 'pause':
          clearWait();
          if (v) v.pause();
          send();
          break;
        case 'seek':
          if (v && isFinite(cmd.t)) { v.currentTime = Math.max(0, cmd.t); send(); }
          break;
        case 'reset':
          reset();
          break;
        case 'goto':                    // open a saved video (Videos list), paused: it waits for you
          if (/^[\w-]{6,20}$/.test(cmd.id || '')) {
            try { sessionStorage.setItem('mygc-hold', cmd.id); } catch (_) {}
            location.assign(`https://www.youtube.com/watch?v=${cmd.id}`);
          }
          break;
      }
    }

    function reset() {
      clearWait();
      cfg = null;
      prevSig = null;
      rampStarted = false;
      iter = 0;
      stopTick();
      release(video());
      pitch.set(0);
    }

    return { command, reset, send, video };
  })();

  // ----- Tempo (Metronome ▸ Guess) -------------------------------------------
  // Listens to the video's own sound for a few seconds (a copy of it from
  // captureStream, so what you hear isn't changed), marks where notes and drum
  // hits start in three bands (bass, middle, cymbals), and finds the beat that
  // lines up with them best. Nothing is recorded or sent anywhere.
  const tempo = (() => {
    let job = null;

    // How strongly the notes repeat every `lag` frames, for every lag.
    function estimate(env, fps) {
      const n = env.length;
      if (n < fps * 4) return null;
      // Take away the slowly changing loudness, keep only the rises.
      const half = Math.max(1, Math.round(fps * 0.25));
      const pre = new Float64Array(n + 1);
      for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + env[i];
      const x = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - half), hi = Math.min(n, i + half + 1);
        x[i] = Math.max(0, env[i] - (pre[hi] - pre[lo]) / (hi - lo));
      }
      // Soften each hit over a few frames (~20 ms) so small timing wobbles still line up.
      const K = [1, 3, 5, 6, 5, 3, 1], kh = 3, ks = 24;
      const xs = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = -kh; j <= kh; j++) { const q = i + j; if (q >= 0 && q < n) sum += x[q] * K[j + kh]; }
        xs[i] = sum / ks;
      }
      x.set(xs);
      const maxLag = Math.min(n - 2, Math.ceil(fps * 60 / 40) * 4 + 2);
      const ac = new Float64Array(maxLag + 1);
      for (let l = 0; l <= maxLag; l++) {
        let sum = 0;
        for (let i = 0, m = n - l; i < m; i++) sum += x[i] * x[i + l];
        ac[l] = sum / (n - l);
      }
      if (!(ac[0] > 0)) return null;
      const at = (L) => { const i = Math.floor(L), f = L - i; return i + 1 <= maxLag ? ac[i] * (1 - f) + ac[i + 1] * f : NaN; };
      // A tempo scores well when the notes repeat after 1, 2, 3 and 4 beats, and
      // (as in most music) there are notes on the half beats too. The half beats
      // keep it from settling on 2/3 or 2/5 of the real tempo.
      const W = [[0.5, 0.5], [1, 1], [2, 0.6], [3, 0.4], [4, 0.3]];
      const raw = (bpm) => {
        const L = (fps * 60) / bpm;
        let s = 0, w = 0;
        W.forEach(([k, wk]) => { const v = at(L * k); if (!Number.isNaN(v)) { s += wk * v; w += wk; } });
        return w ? s / w / ac[0] : 0;
      };
      // Most songs sit around 120 BPM: a gentle preference for that, to choose between half and double.
      const prior = (bpm) => Math.exp(-0.5 * (Math.log2(bpm / 120) / 1.1) ** 2);
      let best = 0, bestScore = -1, total = 0, count = 0;
      for (let b = 40; b <= 240; b += 0.5) {
        const sc = raw(b) * prior(b);
        total += sc; count++;
        if (sc > bestScore) { bestScore = sc; best = b; }
      }
      // Fine-tune around the winner.
      let fine = best, fineScore = -1;
      for (let b = best - 1.5; b <= best + 1.5; b += 0.02) {
        const sc = raw(b);
        if (sc > fineScore) { fineScore = sc; fine = b; }
      }
      const confidence = Math.max(0, Math.min(1, (bestScore / (total / count) - 1) / 2));
      const alts = [fine / 2, fine * 2, (fine * 2) / 3, (fine * 3) / 2]
        .filter((b) => b >= 30 && b <= 300)
        .map((b) => ({ bpm: b, score: raw(b) / Math.max(1e-9, raw(fine)) }))
        .filter((a) => a.score > 0.6)
        .sort((p, q) => q.score - p.score);
      return { bpm: fine, confidence, alts };
    }

    function cancel() { if (job) job.cancelled = true; }

    async function guess(secs) {
      if (job) return { ok: false, reason: 'busy' };
      secs = Math.max(6, Math.min(40, Number(secs) || 15));
      const v = loop.video();
      if (!v) return { ok: false, reason: 'novideo' };
      const me = (job = { cancelled: false });
      const isAd = () => !!document.querySelector('#movie_player.ad-showing');
      let ctx = null, stream = null, startedIt = false;
      try {
        if (typeof v.captureStream !== 'function') return { ok: false, reason: 'noaudio' };
        if (v.paused && !isAd()) { startedIt = true; await v.play().catch(() => {}); }
        stream = v.captureStream();
        for (let i = 0; i < 20 && !stream.getAudioTracks().length; i++) await new Promise((r) => setTimeout(r, 100));
        if (!stream.getAudioTracks().length) return { ok: false, reason: 'noaudio' };
        ctx = new AudioContext();
        try { await ctx.resume(); } catch (_) {}
        if (ctx.state !== 'running') return { ok: false, reason: 'audio' };

        const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
        const merge = ctx.createChannelMerger(3);
        const band = (type, f, q, ch) => {
          const b = ctx.createBiquadFilter();
          b.type = type; b.frequency.value = f; if (q) b.Q.value = q;
          src.connect(b); b.connect(merge, 0, ch);
        };
        band('lowpass', 180, 0, 0);       // kick, bass
        band('bandpass', 900, 0.6, 1);    // snare, guitar, voice
        band('highpass', 5000, 0, 2);     // hi-hats, cymbals
        const proc = ctx.createScriptProcessor(1024, 3, 1);
        const mute = ctx.createGain(); mute.gain.value = 0;
        merge.connect(proc); proc.connect(mute); mute.connect(ctx.destination);

        const HOP = 256, fps = ctx.sampleRate / HOP;
        const want = Math.round(secs * fps);
        const env = [];
        const prev = [0, 0, 0];
        let rateSum = 0, rateN = 0;
        await new Promise((resolve) => {
          const giveUp = setTimeout(resolve, (secs * 2 + 8) * 1000);
          proc.onaudioprocess = (e) => {
            if (me.cancelled || env.length >= want) { clearTimeout(giveUp); resolve(); return; }
            if (v.paused || v.seeking || isAd()) return;    // only count what's actually playing
            const chans = [0, 1, 2].map((c) => e.inputBuffer.getChannelData(c));
            for (let h = 0; h + HOP <= chans[0].length; h += HOP) {
              let onset = 0;
              for (let c = 0; c < 3; c++) {
                let sq = 0;
                const d = chans[c];
                for (let i = h; i < h + HOP; i++) sq += d[i] * d[i];
                const level = Math.log1p(1000 * Math.sqrt(sq / HOP));
                onset += Math.max(0, level - prev[c]);
                prev[c] = level;
              }
              env.push(onset);
            }
            rateSum += v.playbackRate || 1; rateN++;
          };
        });
        proc.onaudioprocess = null;
        if (me.cancelled) return { ok: false, reason: 'cancelled' };
        if (env.length < fps * 4) return { ok: false, reason: 'short' };
        if (Math.max(...env) < 0.02) return { ok: false, reason: 'silent' };
        const est = estimate(env, fps);
        if (!est) return { ok: false, reason: 'short' };
        // Played slower or faster than normal: give the song's own tempo.
        const rate = rateN ? rateSum / rateN : 1;
        return {
          ok: true,
          bpm: est.bpm / rate,
          confidence: est.confidence,
          alts: est.alts.map((a) => Math.round((a.bpm / rate) * 10) / 10),
          heard: Math.round(env.length / fps),
        };
      } catch (e) {
        return { ok: false, reason: 'error', message: String(e && e.message || e) };
      } finally {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (ctx) ctx.close().catch(() => {});
        if (startedIt && !v.paused) v.pause();
        job = null;
      }
    }
    return { guess, cancel, estimate };
  })();


  // ----- Chords on the video (the editor's overlay button) --------------------
  // A small glass panel inside the player (so it shows in full screen too) with
  // the song's chords and their fingerings. The charts arrive as SVG pictures
  // and the names as text; nothing else is put into the page. Drag it by its
  // title, × closes it. It goes away if the editor stops talking to it.
  const chordOverlay = (() => {
    let host = null, root = null, data = null, lastHeard = 0, pos = null, ro = null;
    const player = () => document.getElementById('movie_player');
    const CSS = `
      :host { all: initial; position: absolute; z-index: 61; top: 12px; left: 12px; pointer-events: none; }
      .box { pointer-events: auto; display: inline-flex; flex-direction: column; gap: 3px; max-width: var(--maxw, 60%);
        padding: 4px 6px 5px; border-radius: 9px; color: #fff; font: 12px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        background: rgba(18, 18, 22, .68); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        box-shadow: 0 4px 18px rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.12); opacity: .96; }
      .bar { display: flex; align-items: center; gap: 6px; cursor: move; user-select: none; padding: 0 1px; }
      .t { font-weight: 700; font-size: 9.5px; letter-spacing: .5px; text-transform: uppercase; color: rgba(255,255,255,.75); }
      .capo { font-size: 9.5px; font-weight: 700; color: #f0b35a; }
      .x { margin-left: auto; width: 18px; height: 18px; border: 0; padding: 0; border-radius: 5px; background: transparent; color: rgba(255,255,255,.75);
        font: 15px/18px system-ui, sans-serif; cursor: pointer; }
      .x:hover { background: rgba(255,255,255,.16); color: #fff; }
      .list { display: flex; flex-wrap: wrap; gap: 3px 6px; }
      .card { display: flex; flex-direction: column; align-items: center; min-width: 0; }
      .n { font-weight: 700; font-size: var(--fs, 12px); white-space: nowrap; line-height: 1.1; }
      .s { font-weight: 600; font-size: calc(var(--fs, 12px) - 2px); color: #f0b35a; margin-left: 3px; }
      img { height: var(--h, 64px); width: auto; display: block; }
      .empty { color: rgba(255,255,255,.7); font-size: 11.5px; padding: 2px 2px 3px; }
    `;
    function size() {
      const p = player();
      if (!p || !host) return;
      const r = p.getBoundingClientRect();
      // Small: each chart is about a tenth of the video's height.
      const h = Math.round(Math.max(40, Math.min(76, r.height * 0.1)));
      host.style.setProperty('--h', `${h}px`);
      host.style.setProperty('--fs', `${Math.round(Math.max(10, Math.min(14, h * 0.22)))}px`);
      host.style.setProperty('--maxw', `${Math.round(r.width * 0.7)}px`);
      if (pos) place();
    }
    function place() {
      const p = player();
      if (!p || !host || !pos) return;
      const pr = p.getBoundingClientRect(), b = host.getBoundingClientRect();
      const left = Math.max(0, Math.min(pr.width - b.width, pos.x * pr.width));
      const top = Math.max(0, Math.min(pr.height - b.height, pos.y * pr.height));
      host.style.left = `${left}px`; host.style.top = `${top}px`;
    }
    function build() {
      const p = player();
      if (!p) return false;
      if (host && host.parentNode === p) return true;
      if (host) host.remove();
      host = document.createElement('div');
      host.id = 'mygc-chords';
      root = host.attachShadow({ mode: 'closed' });
      const style = document.createElement('style'); style.textContent = CSS;
      const box = document.createElement('div'); box.className = 'box';
      const bar = document.createElement('div'); bar.className = 'bar'; bar.title = 'Drag to move';
      const t = document.createElement('span'); t.className = 't'; t.textContent = 'Chords';
      const capo = document.createElement('span'); capo.className = 'capo';
      const x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.textContent = '×'; x.title = 'Hide the chords';
      const list = document.createElement('div'); list.className = 'list';
      bar.append(t, capo, x); box.append(bar, list); root.append(style, box);
      // Clicks on the panel stay on the panel (they don't pause the video).
      ['click', 'dblclick', 'mousedown', 'pointerdown', 'mouseup', 'keydown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
      x.addEventListener('click', () => { hide(); tellEditorClosed(); });
      bar.addEventListener('pointerdown', (e) => {
        if (e.target === x || e.button !== 0) return;
        e.preventDefault();
        bar.setPointerCapture(e.pointerId);
        const pr = player().getBoundingClientRect(), b = host.getBoundingClientRect();
        const dx = e.clientX - b.left, dy = e.clientY - b.top;
        const move = (ev) => {
          pos = { x: (ev.clientX - dx - pr.left) / pr.width, y: (ev.clientY - dy - pr.top) / pr.height };
          place();
        };
        const up = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
        bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
      });
      p.appendChild(host);
      if (ro) ro.disconnect();
      ro = new ResizeObserver(size); ro.observe(p);
      size();
      return true;
    }
    const okSrc = (s) => typeof s === 'string' && s.startsWith('data:image/svg+xml') && s.length < 30000;
    const txt = (s, n) => String(s || '').slice(0, n);
    function render() {
      if (!data || !build()) return;
      const list = root.querySelector('.list');
      root.querySelector('.capo').textContent = data.capo ? `Capo ${data.capo}` : '';
      list.textContent = '';
      if (!data.chords.length) {
        const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'No chords in your notes yet';
        list.appendChild(e);
      }
      data.chords.forEach((c) => {
        const card = document.createElement('div'); card.className = 'card';
        const n = document.createElement('div'); n.className = 'n'; n.textContent = txt(c.name, 24);
        // with a capo: the chord it sounds as, small, beside the shape's name
        if (c.sounds) { const s2 = document.createElement('span'); s2.className = 's'; s2.textContent = txt(c.sounds, 24); s2.title = `sounds as ${txt(c.sounds, 24)}`; n.appendChild(s2); }
        card.appendChild(n);
        if (okSrc(c.src)) { const img = document.createElement('img'); img.alt = ''; img.src = c.src; card.appendChild(img); }
        list.appendChild(card);
      });
      size();
    }
    function hide() {
      data = null;
      if (ro) { ro.disconnect(); ro = null; }
      if (host) { host.remove(); host = null; root = null; }
    }
    function tellEditorClosed() {
      if (frame && frame.contentWindow) frame.contentWindow.postMessage({ mygc: 'overlay-closed' }, EXT_ORIGIN);
      try { chrome.runtime.sendMessage({ type: 'mygc:overlayClosed' }).catch(() => {}); } catch (_) {}
    }
    function update(d) {
      lastHeard = Date.now();
      if (!d || typeof d !== 'object') return;
      if (d.ping) { if (data) build(); return; }
      if (!d.on) { hide(); return; }
      const chords = Array.isArray(d.chords) ? d.chords.slice(0, 40).filter((c) => c && typeof c === 'object') : [];
      data = { capo: Math.max(0, Math.min(12, d.capo | 0)), chords };
      render();
    }
    // YouTube rebuilds the player now and then, and the editor may be closed.
    setInterval(() => {
      if (!data) return;
      if (Date.now() - lastHeard > 15000) { hide(); return; }
      if (!host || host.parentNode !== player()) render();
    }, 2000);
    return { update, hide };
  })();

  // ----- Captions (Edit ▸ Insert ▸ Captions/Subtitles) --------------------------------------
  // page-bridge.js reads them from YouTube's player; this passes them along.
  const captionJobs = new Map();
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.source !== 'mygc-page' || e.data.type !== 'captions') return;
    const done = captionJobs.get(e.data.reqId);
    if (done) { captionJobs.delete(e.data.reqId); done(e.data.result || { ok: false, reason: 'error' }); }
  });
  function getCaptions(videoId) {
    return new Promise((resolve) => {
      const reqId = Math.random().toString(36).slice(2);
      const timer = setTimeout(() => { captionJobs.delete(reqId); resolve({ ok: false, reason: 'timeout' }); }, 20000);
      captionJobs.set(reqId, (r) => { clearTimeout(timer); resolve(r); });
      window.postMessage({ source: 'mygc', type: 'captions', reqId, videoId: videoId || currentVideoId() }, location.origin);
    });
  }

  // ----- Messages ------------------------------------------------------------
  // From the editor iframe.
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== EXT_ORIGIN) return;
    const d = e.data || {};
    if (d.mygc === 'ready') sendVideo(true);
    else if (d.mygc === 'close') hide(true);
    else if (d.mygc === 'player') { statusTarget = 'frame'; loop.command(d.cmd || {}); }
    else if (d.mygc === 'tempo' && typeof d.reqId === 'string') {
      const target = frame.contentWindow;
      tempo.guess(d.secs).then((result) => target.postMessage({ mygc: 'tempo', reqId: d.reqId, result }, EXT_ORIGIN));
    }
    else if (d.mygc === 'tempo-cancel') tempo.cancel();
    else if (d.mygc === 'overlay') chordOverlay.update(d);
    else if (d.mygc === 'captions' && typeof d.reqId === 'string') {
      const target = frame.contentWindow;
      getCaptions(d.videoId).then((result) => target.postMessage({ mygc: 'captions', reqId: d.reqId, result }, EXT_ORIGIN));
    }
    else if (d.mygc === 'file' && typeof d.reqId === 'string') {
      const target = frame.contentWindow;
      target.postMessage({ mygc: 'file-ack', reqId: d.reqId }, EXT_ORIGIN);
      fileOp(d).then((result) => target.postMessage({ mygc: 'file', reqId: d.reqId, result }, EXT_ORIGIN));
    }
  });

  // ----- File ▸ Open / Save / Save As for the docked editor ---------------------
  // Chrome doesn't let the editor's frame show the file explorer or write to a file,
  // but this page can (right after your click in the editor). It remembers the file
  // you opened or saved, so Save writes over that file.
  const FILE_TYPES = [{ description: 'My YouTube Guitar Companion backup (.json)', accept: { 'application/json': ['.json'] } }];
  function fileDb() {
    return new Promise((resolve, reject) => {
      const rq = indexedDB.open('mygc-files', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('handles');
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
  }
  async function lastFile() {
    try { const db = await fileDb(); return await new Promise((res) => { const g = db.transaction('handles').objectStore('handles').get('saveFile'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); }); } catch (_) { return null; }
  }
  async function rememberFile(h) {
    try { const db = await fileDb(); await new Promise((res) => { const t = db.transaction('handles', 'readwrite'); t.objectStore('handles').put(h, 'saveFile'); t.oncomplete = res; t.onerror = res; }); } catch (_) {}
  }
  async function writeFile(h, text) { const w = await h.createWritable(); await w.write(text); await w.close(); }
  async function fileOp(d) {
    try {
      if (!window.showSaveFilePicker) return { error: 'This version of Chrome can’t save files from here. Undock the editor and save there.' };
      if (d.op === 'open') {
        const [h] = await window.showOpenFilePicker({ id: 'mygc', types: FILE_TYPES, multiple: false });
        const f = await h.getFile();
        const text = await f.text();
        await rememberFile(h);
        return { ok: true, name: f.name, text, size: f.size, modified: f.lastModified };
      }
      const json = String(d.json || '');
      // after saving a tab, chord …: write to your file if Chrome already allows it; never ask
      if (d.op === 'savequiet') {
        const h = await lastFile();
        if (!h) return { none: true };
        let ok = (await h.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
        if (!ok) ok = (await h.requestPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
        if (!ok) return { denied: true, name: h.name };
        await writeFile(h, json);
        return { ok: true, name: h.name };
      }
      if (d.op === 'save') {
        const h = await lastFile();
        if (h) {
          let ok = (await h.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (!ok) ok = (await h.requestPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted';
          if (!ok) return { error: `Chrome didn't allow saving to ${h.name}. Press Save again and choose “Save changes” (or “Allow”), or use Save As.` };
          try { await writeFile(h, json); return { ok: true, name: h.name }; }
          catch (_) { /* moved or deleted: pick it again below */ }
        }
      }
      const h = await window.showSaveFilePicker({ id: 'mygc', suggestedName: String(d.name || 'My-YouTube-Guitar-Companion.json'), types: FILE_TYPES });
      await writeFile(h, json);
      await rememberFile(h);
      return { ok: true, name: h.name };
    } catch (e) {
      if (e && e.name === 'AbortError') return { cancel: true };
      return { error: (e && e.message) || String(e) };
    }
  }

  // From the background script.
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'mygc:captions') {
      getCaptions(msg.videoId).then(sendResponse);
      return true;
    }
    if (msg.type === 'mygc:tempo') {
      tempo.guess(msg.secs).then(sendResponse);
      return true;
    }
    if (msg.type === 'mygc:tempoCancel') { tempo.cancel(); sendResponse({ ok: true }); return; }
    if (msg.type === 'mygc:overlay') { chordOverlay.update(msg); sendResponse({ ok: true }); return; }
    if (msg.type === 'mygc:toggleDock') { host ? hide() : show(); }
    else if (msg.type === 'mygc:showDock') show();
    else if (msg.type === 'mygc:hideDock') hide(!msg.keepPlayer);
    else if (msg.type === 'mygc:ping') { /* just answer */ }
    else if (msg.type === 'mygc:player') { statusTarget = 'runtime'; loop.command(msg.cmd || {}); }
    else return;
    sendResponse({ open: !!host || msg.type === 'mygc:showDock' });
  });
})();
