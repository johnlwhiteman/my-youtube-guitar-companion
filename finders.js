/* My YouTube Guitar Companion · Tools ▸ Note Finder
 *
 * A note (played into the microphone, picked from the lists, or typed as a frequency):
 * its name, its frequency, and every place on the fretboard that plays exactly that note
 * (the same frequency) on your instrument, tuning and capo. The microphone inputs are
 * listed when it opens (the same chooser as the Mic Tuner).
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const pretty = (n) => String(n).replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
  const nameOf = (m) => NAMES[((m % 12) + 12) % 12];
  const octName = (m) => `${nameOf(m)}${Math.floor(m / 12) - 1}`;
  const freqOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const midiOf = (f) => 69 + 12 * Math.log2(f / 440);
  const sound = () => (window.FretStrums && window.FretStrums.sound) || null;
  const MT = () => window.FretMicTuner;

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><circle cx="7" cy="17" r="3"/><path d="M10 17V5l6-2v4l-6 2"/><circle cx="17.5" cy="15.5" r="3.5"/><path d="M20 18l2.5 2.5"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay nf-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win" role="dialog" aria-modal="true" aria-label="Note Finder">
    <div class="cl-head"><span class="cl-title">${ICON}Note Finder</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <div class="fd-micpick" hidden></div>
      <div class="fd-row">
        <button class="tn-btn primary nf-listen" type="button" title="Play a note: it finds it"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg><span>Listen</span></button>
        <button class="nf-setmic" type="button" title="Open Settings to choose the microphone" hidden>Choose your microphone in Settings</button>
        <span class="fd-sep"></span>
        <label class="fd-field"><span class="fd-lbl">Note</span><select class="cl-select nf-note"></select></label>
        <label class="fd-field"><span class="fd-lbl">Octave</span><select class="cl-select nf-oct"></select></label>
        <label class="fd-field"><span class="fd-lbl">Or Hz</span><input class="nf-hz" type="text" inputmode="decimal" placeholder="110" title="Type a frequency in hertz, then Enter"></label>
        <button class="tn-btn nf-play" type="button" title="Hear it"><svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>Play</span></button>
      </div>
      <div class="nf-show">
        <div class="nf-big">A2</div>
        <div class="nf-hzbig">110.00 Hz</div>
        <div class="nf-heard"></div>
      </div>
      <div class="nf-boardbox"></div>
      <label class="tn-opt nf-octopt"><input type="checkbox" class="nf-others"><span>Also show the note in other octaves (faint)</span></label>
      <div class="nf-list"></div>
      <div class="fd-msg"></div>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);
  NAMES.forEach((n, i) => { const o = h('option', null, n); o.value = String(i); $('.nf-note').appendChild(o); });
  for (let o = 0; o <= 7; o++) { const x = h('option', null, String(o)); x.value = String(o); $('.nf-oct').appendChild(x); }
  const board = window.FretBoard ? window.FretBoard.create({ frets: 15 }) : null;
  if (board) { board.el.classList.add('nf-board'); $('.nf-boardbox').appendChild(board.el); board.onPick = (i) => { const t = C.getTuning(); const s2 = sound(); if (s2) s2.note(t[i] + C.getCapo(), s2.start() + 0.02, 0.5, 1.4); }; }
  const msg = (t, bad) => { const m = $('.fd-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); };

  // ----- What's shown: the note, its frequency, every place it is -----
  let noteMidi = 45, heardHz = null;
  function render() {
    const t = C.getTuning(), capo = C.getCapo(), n = t.length;
    $('.nf-note').value = String(((noteMidi % 12) + 12) % 12);
    $('.nf-oct').value = String(Math.floor(noteMidi / 12) - 1);
    const list = $('.nf-list');
    list.textContent = '';
    $('.nf-big').textContent = octName(noteMidi);
    $('.nf-hzbig').textContent = `${freqOf(noteMidi).toFixed(2)} Hz`;
    const cents = heardHz ? Math.round((midiOf(heardHz) - noteMidi) * 100) : 0;
    $('.nf-heard').textContent = heardHz ? `Heard ${heardHz.toFixed(1)} Hz (${cents > 0 ? '+' : ''}${cents} cents)` : '';
    const frets = board ? board.frets : 15;
    const exact = window.FretBoard.positions(noteMidi, t, capo, frets);
    const others = [];
    if ($('.nf-others').checked) for (let k = -4; k <= 4; k++) if (k) others.push(...window.FretBoard.positions(noteMidi + 12 * k, t, capo, frets));
    if (board) {
      board.set({ notes: t, capo, instrument: C.getInstrument() });
      board.dots([...others.map((d) => ({ ...d, state: 'maybe' })), ...exact.map((d) => ({ ...d, main: true, state: 'ok' }))]);
    }
    if (!exact.length) { list.textContent = `${octName(noteMidi)} can’t be played on this instrument and tuning (up to fret ${frets}${capo ? `, from the capo at ${capo}` : ''}).`; return; }
    list.appendChild(h('b', null, `${exact.length} place${exact.length === 1 ? '' : 's'}: `));
    list.appendChild(document.createTextNode(exact.map((d) => `string ${n - d.s} ${d.f === 0 ? 'open' : `fret ${d.f}`}`).join(' · ')));
  }
  const pickNote = (m) => { noteMidi = m; heardHz = null; render(); };
  $('.nf-note').addEventListener('change', () => pickNote((+$('.nf-oct').value + 1) * 12 + +$('.nf-note').value));
  $('.nf-oct').addEventListener('change', () => pickNote((+$('.nf-oct').value + 1) * 12 + +$('.nf-note').value));
  $('.nf-others').addEventListener('change', render);
  $('.nf-hz').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key !== 'Enter') return;
    const f = parseFloat($('.nf-hz').value);
    if (!(f > 15 && f < 5000)) { msg('Type a frequency between 16 and 5000 Hz.', true); return; }
    noteMidi = Math.round(midiOf(f)); heardHz = f; msg(''); render();
  });
  $('.nf-play').addEventListener('click', () => {
    const s = sound(); if (!s) return;
    s.note(noteMidi, s.start() + 0.02, 0.55, 1.6);
  });
  // ----- The microphone: the inputs are listed when it opens -----
  function showInputs(thenListen) {
    const box = $('.fd-micpick');
    if (!MT() || !MT().pick) return;
    MT().pick(box, {
      visible: () => !ov.hidden,
      onUse: () => { if (thenListen || !L) listen(); },
      doneLabel: 'Done',
    });
  }
  // The microphone is chosen in Settings: until it is, a link there (it listens to the default one meanwhile)
  const syncMic = (missing) => { $('.nf-setmic').hidden = !(missing || (MT() && MT().chosen && !MT().chosen())); if (missing) $('.nf-setmic').textContent = 'That microphone isn’t there: choose one in Settings'; };
  $('.nf-setmic').addEventListener('click', () => { if (window.FretSettings) window.FretSettings.open(); });

  // ----- Listening: the pitch of the note you play -----
  let L = null;
  async function listen() {
    if (L) return stopListening();
    MT() && MT().closePicker($('.fd-micpick'));
    let stream;
    try {
      const id = MT() && MT().deviceId ? await MT().deviceId() : '';
      const opts = (dev) => ({ audio: { deviceId: dev ? { exact: dev } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      try { stream = await navigator.mediaDevices.getUserMedia(opts(id)); } catch (e) { if (e && e.name === 'OverconstrainedError') stream = await navigator.mediaDevices.getUserMedia(opts('')); else throw e; }
    } catch (e) { syncMic(true); msg(e && e.name === 'NotAllowedError' ? 'Chrome isn’t allowed to use the microphone: allow it in Settings (Microphone).' : 'Couldn’t open the microphone: check it in Settings.', true); return; }
    const ctx = new AudioContext();
    const an = ctx.createAnalyser(); an.fftSize = 8192;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize), half = new Float32Array(an.fftSize >> 1), hist = [];
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) * 0.5;
      const f = MT() && MT().detect(half, ctx.sampleRate / 2);
      if (!f) { hist.length = 0; return; }
      hist.push(f); if (hist.length > 5) hist.shift();
      const med = hist.slice().sort((a, b) => a - b)[hist.length >> 1];
      heardHz = med; noteMidi = Math.round(midiOf(med));
      render();
    };
    L = { ctx, stream, timer: setInterval(tick, 90) };
    ov.classList.add('listening');
    $('.nf-listen').classList.add('on'); $('.nf-listen span').textContent = 'Stop';
    const label = stream.getAudioTracks()[0] && stream.getAudioTracks()[0].label;
    msg(`Listening${label ? ` to ${label}` : ''}: play one note at a time.`);
  }
  function stopListening() {
    if (!L) return;
    clearInterval(L.timer); L.stream.getTracks().forEach((t) => t.stop()); L.ctx.close().catch(() => {});
    L = null;
    ov.classList.remove('listening');
    $('.nf-listen').classList.remove('on'); $('.nf-listen span').textContent = 'Listen';
    msg('');
  }
  $('.nf-listen').addEventListener('click', listen);

  // ----- Open / close -----
  function close() { stopListening(); if (MT()) MT().closePicker($('.fd-micpick')); ov.hidden = true; }
  $('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  window.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  function open() {
    E.closeMenus();
    ov.hidden = false;
    render();
    syncMic(false);                        // (a link to Settings until a microphone is chosen)
  }
  window.addEventListener('mygc:tuning-changed', () => { if (!ov.hidden) render(); });

  // Tools ▸ Note Finder (after the Mic Tuner)
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON}<span>Note Finder</span>`, onPick: open });
    const kids = [...menu.children];
    const after = kids.find((x) => /Mic Tuner/.test(x.textContent));
    if (after && after.nextSibling) menu.insertBefore(it, after.nextSibling); else menu.appendChild(it);
  };
  window.FretFinders = { open, openNote: open };
})();
