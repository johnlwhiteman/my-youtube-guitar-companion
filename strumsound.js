/* My YouTube Guitar Companion · the strummed and plucked sound
 *
 * Strummed chords and plucked notes made from a model of a real string (no
 * recordings), with a guitar's or ukulele's body and a small room. Used by the
 * Strums Editor, Practice, Ear Training, the Tuner, the Note Finder and more:
 *
 *   window.FretStrums.sound  { start, now, chord, note, stop, mute, click, ctx, setInstrument, chordNotes, setVolume, reset }
 *   window.FretStrums.synth  (sampleRate, Hz, 'guitar' | 'guitar7' | 'ukulele' | 'bass', seed) → samples
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C) return;
  let volume = 0.8, lastSound = 0;

  // ---------------------------------------------------------------------------
  // Sound: strummed chords from plucked strings (the Tuner's string sound)
  // ---------------------------------------------------------------------------
  let ctx = null, master = null, noise = null, body = null, bodyKind = '';
  // master (volume) → the instrument's body (EQ) → dry + a small room (reverb) → speakers
  function audio() {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      if (window.FretAudioOut) window.FretAudioOut.use(ctx);          // File ▸ Settings ▸ Speakers
      master = ctx.createGain(); master.gain.value = volume;
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.2), ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // the room: a short stereo reverb made from decaying noise
      const len = Math.round(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 80 ? i / 80 : 1); }
      const room = ctx.createConvolver(); room.buffer = ir;
      const wet = ctx.createGain(); wet.gain.value = 0.16;
      const out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 3; out.attack.value = 0.004; out.release.value = 0.2;
      body = { lo: ctx.createBiquadFilter(), mid: ctx.createBiquadFilter(), hi: ctx.createBiquadFilter(), top: ctx.createBiquadFilter() };
      body.lo.type = 'peaking'; body.mid.type = 'peaking'; body.hi.type = 'peaking'; body.top.type = 'lowpass';
      master.connect(body.lo); body.lo.connect(body.mid); body.mid.connect(body.hi); body.hi.connect(body.top);
      body.top.connect(out); body.top.connect(room); room.connect(wet); wet.connect(out); out.connect(ctx.destination);
    }
    setBody(soundInst());
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    armSleep();
    return ctx;
  }
  // Let the sound card rest: after 20 s with nothing playing, the audio is suspended (it wakes on the next sound).
  let sleepT = 0;
  function armSleep() {
    clearTimeout(sleepT);
    sleepT = setTimeout(() => { if (!ctx) return; if (Date.now() - lastSound < 15000) armSleep(); else ctx.suspend().catch(() => {}); }, 20000);
  }

  // The instrument it sounds like: the song's, unless something (Practice Strumming) picks another
  let instOverride = null;
  const soundInst = () => instOverride || C.getInstrument();
  // The body of the instrument: a guitar's low "box" resonance and presence, a ukulele's smaller, softer body
  function setBody(inst) {
    if (!body || bodyKind === inst) return;
    bodyKind = inst;
    const B = { guitar: [105, 1.5, 230, 1, 3000, 1.5, 11000], guitar7: [95, 1.5, 220, 1, 3000, 1.5, 11000], bass: [70, 1.5, 180, 0.5, 1200, 0.5, 5000], ukulele: [190, 1, 420, 1, 2600, 1, 8000] }[inst] || [105, 1.5, 230, 1, 3000, 1.5, 11000];
    body.lo.frequency.value = B[0]; body.lo.gain.value = B[1]; body.lo.Q.value = 1.4;
    body.mid.frequency.value = B[2]; body.mid.gain.value = B[3]; body.mid.Q.value = 1.1;
    body.hi.frequency.value = B[4]; body.hi.gain.value = B[5]; body.hi.Q.value = 0.8;
    body.top.frequency.value = B[6]; body.top.Q.value = 0.5;
  }
  // ---------------------------------------------------------------------------
  // A plucked string, made to sound like the instrument: two slightly different
  // vibrations of the string (so it shimmers as real strings do), a pick (or finger)
  // that excites it at a point along the string, a loss that dulls the high
  // overtones as the note rings, the wooden body's resonances, and the pick's click.
  // ---------------------------------------------------------------------------
  const VOICES = {
    //          seconds, ring (s at 110 Hz), brightness, where it's plucked, pick click, body modes [Hz, gain, Q]
    guitar:  { dur: 3.8, ring: 8.0, bright: 0.62, at: 0.13, click: 0.05, body: [[98, 0.9, 9], [196, 0.7, 11], [390, 0.35, 12], [1100, 0.12, 6], [2700, 0.1, 5]], top: 7500 },
    guitar7: { dur: 4.0, ring: 8.5, bright: 0.6, at: 0.13, click: 0.05, body: [[92, 0.9, 9], [190, 0.7, 11], [385, 0.35, 12], [1100, 0.12, 6], [2700, 0.1, 5]], top: 7500 },
    ukulele: { dur: 2.6, ring: 4.2, bright: 0.38, at: 0.22, click: 0.025, body: [[240, 0.9, 10], [460, 0.6, 12], [880, 0.3, 10], [2000, 0.1, 6]], top: 5200 },
    bass:    { dur: 4.4, ring: 10.0, bright: 0.3, at: 0.16, click: 0.02, body: [[55, 0.6, 7], [110, 0.4, 8]], top: 2800 },
  };
  function synth(sr, freq, inst, seed) {
    const V = VOICES[inst] || VOICES.guitar;
    const n = Math.round(V.dur * sr);
    const out = new Float32Array(n);
    let rnd = seed >>> 0 || 1;
    const rand = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296 * 2 - 1; };
    // the excitation: soft noise, shaped like the string under the pick, then the
    // comb of where it was plucked (overtones with a node there are weaker)
    const exciteLen = Math.max(4, Math.round(sr / freq));
    const ex = new Float32Array(exciteLen);
    let lp = 0;
    const soft = 0.2 + 0.75 * V.bright;
    for (let i = 0; i < exciteLen; i++) { lp += soft * (rand() - lp); ex[i] = lp * Math.sin(Math.PI * (i + 0.5) / exciteLen) ** 0.6; }
    const k = Math.max(1, Math.round(exciteLen * V.at));
    const pluck = new Float32Array(exciteLen);
    for (let i = 0; i < exciteLen; i++) pluck[i] = ex[i] - (i >= k ? ex[i - k] : 0) * 0.92;
    // two vibrations of the string, a hair apart in pitch and decay
    const ring = V.ring * Math.min(1.8, Math.max(0.45, Math.pow(110 / freq, 0.45)));
    const loss = Math.min(0.48, 0.5 * (1 - V.bright) + 0.04 + Math.min(0.2, freq / 9000));
    const one = (f, decayMul, gain) => {
      const P = sr / f;
      let N = Math.floor(P - loss), frac = P - loss - N;
      if (frac < 0.1) { N -= 1; frac += 1; }
      const c = (1 - frac) / (1 + frac);
      const rho = Math.min(0.99998, Math.pow(10, -3 / (f * ring * decayMul)));
      const line = new Float32Array(N);
      for (let i = 0; i < N; i++) line[i] = pluck[Math.min(exciteLen - 1, Math.floor(i * exciteLen / N))];
      let idx = 0, prev = 0, apX = 0, apY = 0;
      for (let i = 0; i < n; i++) {
        const x = line[idx];
        const y = (1 - loss) * x + loss * prev; prev = x;                       // the string's loss: highs fade first
        const ap = c * y + apX - c * apY; apX = y; apY = ap;                     // fine tuning
        line[idx] = ap * rho;
        idx = idx + 1 === N ? 0 : idx + 1;
        out[i] += x * gain;
      }
    };
    one(freq, 1, 0.62);
    one(freq * (1 + 0.0009 + rand() * 0.0004), 0.82, 0.38);
    // the pick (or finger) on the string: a tiny bright click at the start
    const clickN = Math.round(sr * 0.012);
    let hp = 0, hpx = 0;
    for (let i = 0; i < clickN; i++) { const x = rand(); hp = 0.75 * (hp + x - hpx); hpx = x; out[i] += hp * V.click * (1 - i / clickN) ** 2; }
    // the body: resonant modes added to the string (two-pole band-pass filters), then a soft top end
    const res = new Float32Array(n);
    for (const [bf, bg, q] of V.body) {
      const w = 2 * Math.PI * bf / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
      const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) {
        const x = out[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        res[i] += y * bg;
      }
    }
    const tw = Math.exp(-2 * Math.PI * V.top / sr);
    let tl = 0, peak = 1e-9;
    for (let i = 0; i < n; i++) {
      const x = out[i] * 0.7 + res[i] * 1.6;
      tl = (1 - tw) * x + tw * tl;
      out[i] = tl;
      const a = tl < 0 ? -tl : tl; if (a > peak) peak = a;
    }
    const g = 0.8 / peak, fadeN = Math.round(sr * 0.08);
    for (let i = 0; i < n; i++) out[i] *= g * (i > n - fadeN ? (n - i) / fadeN : 1);
    return out;
  }

  const bufs = new Map();
  function stringBuf(midi) {
    const inst = soundInst();
    const variant = Math.floor(Math.random() * 3);              // three slightly different plucks per note
    const key = `${midi}|${inst}|${variant}|${ctx.sampleRate}`;
    if (bufs.has(key)) { const b = bufs.get(key); bufs.delete(key); bufs.set(key, b); return b; }   // most recent last
    {
      if (bufs.size >= 72) bufs.delete(bufs.keys().next().value);
      const voice = inst === 'ukulele' ? { ring: 2.4, bright: 0.5, at: 0.2 } : inst === 'bass' ? { ring: 3.5, bright: 0.4, at: 0.2 } : { ring: 3.4, bright: 0.8, at: 0.12 };
      voice.seed = 12345 + variant * 7919 + midi * 31;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const data = synth(ctx.sampleRate, freq, inst, voice.seed);
      const b = ctx.createBuffer(1, data ? data.length : 1, ctx.sampleRate);
      if (data) b.copyToChannel(data, 0);
      bufs.set(key, b);
    }
    return bufs.get(key);
  }
  let ringing = [];   // the strings still sounding from the last stroke
  function damp(t, len = 0.03) {
    ringing.forEach((g) => { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, len); } catch (_) {} });
    ringing = [];
  }
  /** Notes of the chord used for the sound (lowest string first, MIDI). */
  function chordNotes(name) {
    if (instOverride && instOverride !== C.getInstrument()) return chordOn(name, instOverride);
    const tuning = C.getTuning(), capo = C.getCapo();
    const list = C.voicings ? C.voicings(name) : [];
    const shape = list && list[0];
    if (!shape) return tuning.map((m) => m + capo);
    return shape.frets.map((f, i) => (f < 0 ? null : tuning[i] + capo + f)).filter((m) => m != null);
  }
  // A chord on another instrument (its standard tuning): each string the nearest chord note in
  // the first frets, the lowest strings left out until the root.
  const STD = { guitar: [40, 45, 50, 55, 59, 64], guitar7: [35, 40, 45, 50, 55, 59, 64], bass: [28, 33, 38, 43], ukulele: [67, 60, 64, 69] };
  function chordOn(name, inst) {
    const c = C.parseChord(name);
    const t = STD[inst] || STD.guitar;
    if (!c) return t.slice();
    const tones = new Set(c.iv.map((x) => (c.root + x) % 12));
    const bass = c.bass != null ? c.bass : c.root;
    const out = [];
    let started = inst === 'ukulele';                     // a ukulele strums every string
    t.forEach((open) => {
      let f = -1;
      for (let k = 0; k <= 4; k++) if (tones.has((open + k) % 12)) { f = k; break; }
      if (!started) { const fr = [0, 1, 2, 3, 4, 5].find((k) => (open + k) % 12 === bass); if (fr == null) return; f = fr; started = true; }
      if (f >= 0) out.push(open + f);
    });
    if (inst === 'bass') return out.slice(0, 2);
    return out.length >= 2 ? out : t.slice();
  }
  function stroke(kind, t, notes, accent, stepDur) {
    lastSound = Date.now();
    const spread = Math.min(soundInst() === 'ukulele' ? 0.01 : 0.016, stepDur / 9);
    damp(t);
    if (kind === 'X') {
      // a chuck: muted strings, a short percussive burst
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.9;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * accent, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.1);
      notes.forEach((m, k) => {
        const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
        const gg = ctx.createGain(); gg.gain.setValueAtTime(0.18, t + k * 0.004); gg.gain.setTargetAtTime(0, t + k * 0.004 + 0.015, 0.012);
        src.connect(gg); gg.connect(master); src.start(t + k * 0.004); src.stop(t + 0.2);
      });
      return;
    }
    const order = kind === 'D' ? notes : notes.slice().reverse().slice(0, Math.max(3, notes.length - 2));
    const level = (kind === 'D' ? 0.4 : 0.3) * accent;
    const n = notes.length;
    // the pick across the strings: a soft scrape
    const sc = ctx.createBufferSource(); sc.buffer = noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
    const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.05 * accent, t + 0.003); sg.gain.exponentialRampToValueAtTime(0.0001, t + spread * order.length + 0.02);
    sc.connect(hp); hp.connect(sg); sg.connect(master); sc.start(t); sc.stop(t + 0.12);
    order.forEach((m, k) => {
      const at = t + k * spread * (0.8 + Math.random() * 0.4);       // a hand, not a machine
      const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
      src.detune.value = (Math.random() - 0.5) * 6;                   // strings are never quite in tune
      const g = ctx.createGain(); g.gain.value = level * (0.85 + Math.random() * 0.3) * (kind === 'D' ? 1 - 0.25 * (k / n) : 1);
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const idx = notes.indexOf(m);
      if (pan) { pan.pan.value = n > 1 ? (idx / (n - 1) - 0.5) * 0.5 : 0; src.connect(g); g.connect(pan); pan.connect(master); } else { src.connect(g); g.connect(master); }
      src.start(at); src.stop(at + src.buffer.duration);
      ringing.push(g);
    });
  }
  function click(t, first) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = first ? 1760 : 1175;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(first ? 0.35 : 0.22, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.06);
  }


  const sound = {
    start: () => { audio(); return ctx.currentTime; },
    now: () => (ctx ? ctx.currentTime : 0),
    /** Strum a chord: kind 'D' (down), 'U' (up) or 'X' (chuck). */
    chord: (name, t, kind = 'D', accent = 1, stepDur = 0.25) => { audio(); stroke(kind, t, chordNotes(name), accent, stepDur); },
    /** Pluck one note (MIDI, as it sounds) for `len` seconds. */
    note: (m, t, level = 0.5, len = 1.2) => {
      audio();
      lastSound = Date.now();
      const src = ctx.createBufferSource(); src.buffer = stringBuf(m);
      const g = ctx.createGain(); g.gain.setValueAtTime(level, t); g.gain.setTargetAtTime(0, t + len, 0.06);
      src.connect(g); g.connect(master); src.start(t); src.stop(t + len + 0.5);
      ringing.push(g);
    },
    /** A held note of another kind: 'organ' (a pipe organ's stops) or 'tone' (a pure tone). */
    voice: (m, t, level = 0.5, len = 1.2, kind = 'tone') => {
      audio();
      lastSound = Date.now();
      const f = 440 * Math.pow(2, (m - 69) / 12);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      if (kind === 'organ') {
        // built on the octave below: 16', 8', 4', 2 2/3', 2', 1 1/3', 1' (harmonics 1 2 4 6 8 12 16 of f/2)
        const amp = new Float32Array(17);
        [[1, 0.45], [2, 1], [4, 0.7], [6, 0.38], [8, 0.34], [12, 0.18], [16, 0.14]].forEach(([k, a]) => { amp[k] = a; });
        o.setPeriodicWave(ctx.createPeriodicWave(amp, new Float32Array(17)));
        o.frequency.value = f / 2;
        const vib = ctx.createOscillator(); vib.frequency.value = 5.6;
        const vd = ctx.createGain(); vd.gain.value = f * 0.0025;
        vib.connect(vd); vd.connect(o.frequency); vib.start(t); vib.stop(t + len + 0.6);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level * 0.42, t + 0.03);
        g.gain.setValueAtTime(level * 0.42, t + len); g.gain.setTargetAtTime(0, t + len, 0.07);
      } else {
        o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 1, 0.12, 0.04]), new Float32Array(4)));
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level * 0.55, t + 0.04);
        g.gain.setValueAtTime(level * 0.55, t + len); g.gain.setTargetAtTime(0, t + len, 0.08);
      }
      o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.6);
      ringing.push(g);
    },
    stop: () => { if (ctx) damp(ctx.currentTime, 0.02); },
    /** Choke what's ringing at time t (a short, chopped strum). */
    mute: (t) => { if (ctx) damp(t, 0.015); },
    /** A metronome click at time t (first: the first beat of a bar). */
    click: (t, first) => { audio(); click(t, first); },
    /** The AudioContext these sounds use (for timing against a microphone). */
    ctx: () => audio(),
    /** Sound like another instrument ('guitar', 'guitar7', 'ukulele', 'bass'), or null for the song's. */
    setInstrument: (inst) => { instOverride = inst || null; if (body) setBody(soundInst()); },
    chordNotes,

    /** Loudness, 0 to 1. */
    setVolume: (v) => { volume = Math.max(0, Math.min(1, +v || 0)); if (master) master.gain.value = volume; },
    /** Forget the string sounds made so far (the tuning changed). */
    reset: () => bufs.clear(),
  };

  window.addEventListener('mygc:tuning-changed', () => bufs.clear());

  // One volume for every player (Licks, Fingerpicking, Strumming, Strums, Tabs, Ear Training, Circle
  // of Fifths), remembered; each player's Volume slider moves all of them.
  const VOL_ICON = (v) => `<svg viewBox="0 0 24 24"><path class="fill" d="M4 9h4l5-4v14l-5-4H4z"/>${v > 0 ? '<path d="M16 9.5a3.5 3.5 0 0 1 0 5"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}${v > 0.5 ? '<path d="M18.5 7a7 7 0 0 1 0 10"/>' : ''}</svg>`;
  E.store.get('playVolume').then((r) => { const v = r && r.playVolume; if (typeof v === 'number' && v >= 0 && v <= 1) { sound.setVolume(v); window.dispatchEvent(new CustomEvent('mygc:volume', { detail: v })); } }).catch(() => {});
  function volumeControl() {
    const w = document.createElement('label');
    w.className = 'vol-ctl';
    w.title = 'Volume';
    const ic = document.createElement('span'); ic.className = 'vol-ic';
    const r = document.createElement('input');
    r.type = 'range'; r.min = '0'; r.max = '100'; r.step = '1';
    r.setAttribute('aria-label', 'Volume');
    const show = (v) => { r.value = String(Math.round(v * 100)); ic.innerHTML = VOL_ICON(v); r.style.setProperty('--v', `${Math.round(v * 100)}%`); w.title = `Volume ${Math.round(v * 100)}%`; };
    show(volume);
    r.addEventListener('input', () => {
      const v = +r.value / 100;
      sound.setVolume(v);
      window.dispatchEvent(new CustomEvent('mygc:volume', { detail: v }));
      clearTimeout(volumeControl.t);
      volumeControl.t = setTimeout(() => E.store.set({ playVolume: v }).catch(() => {}), 300);
    });
    ic.addEventListener('click', (e) => {          // click the speaker: mute / back
      e.preventDefault();
      const v = volume > 0 ? 0 : (volumeControl.last || 0.8);
      if (volume > 0) volumeControl.last = volume;
      sound.setVolume(v);
      window.dispatchEvent(new CustomEvent('mygc:volume', { detail: v }));
      E.store.set({ playVolume: v }).catch(() => {});
    });
    const onV = (e) => { if (!w.isConnected) { if (w.dataset.on) window.removeEventListener('mygc:volume', onV); return; } w.dataset.on = '1'; show(e.detail); };
    window.addEventListener('mygc:volume', onV);
    w.append(ic, r);
    return w;
  }
  window.FretStrums = Object.assign(window.FretStrums || {}, { sound, synth, volumeControl });
})();
