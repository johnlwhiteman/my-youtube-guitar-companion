/* My YouTube Guitar Companion · File ▸ Settings
 *
 * Microphone (input): every input Chrome can use, with a level bar (the same chooser as the
 * Mic Tuner); the one you pick is used by everything that listens.
 * Speakers (output): where the companion's sounds play (strums, the tuner, the metronome,
 * ear training, scale practice …), with Test. Stored: audioOut = { id, label }.
 * window.FretAudioOut.use(ctx) sends an AudioContext to the chosen speakers (and keeps it
 * there when you change them).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // ----- Output: every AudioContext we make plays on the chosen speakers -----
  let out = { id: '', label: '' };
  const ctxs = new Set();
  const canSink = typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype;
  function sinkOf(ctx) { if (!canSink) return; ctx.setSinkId(out.id || '').catch(() => {}); }
  window.FretAudioOut = {
    use(ctx) { if (!ctx || ctxs.has(ctx)) return; ctxs.add(ctx); if (out.id) sinkOf(ctx); },
    get: () => ({ ...out }),
    supported: canSink,
  };
  E.store.get('audioOut').then((r) => { if (r && r.audioOut && typeof r.audioOut.id === 'string') { out = r.audioOut; ctxs.forEach(sinkOf); } }).catch(() => {});

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay st-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win st-win" role="dialog" aria-modal="true" aria-label="Settings">
    <div class="cl-head"><span class="cl-title">${ICON}Settings</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <section class="st-sec">
        <h3>Microphone (Input)</h3>
        <p class="st-note">What the Mic Tuner, Note Finder, Ear Training, Scales and the strumming timing check listen to. Play: the bar that moves is the one that hears you.</p>
        <div class="fd-micpick st-micpick"></div>
      </section>
      <section class="st-sec">
        <h3>Speakers (Output)</h3>
        <p class="st-note">Where the companion’s sounds play: strums, the tuner, the metronome, Ear Training, Scales. (The video plays wherever Chrome plays it.)</p>
        <div class="fd-row st-outrow"><select class="cl-select st-out" aria-label="Speakers"></select><button class="tn-btn st-test" type="button">▶ Test</button></div>
        <div class="st-outmsg"></div>
      </section>
      <div class="si-foot st-foot"><span class="si-grow"></span><button class="cl-btn st-done" type="button">Done</button></div>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);

  async function fillOutputs() {
    const sel = $('.st-out');
    sel.textContent = '';
    let devs = [];
    try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput'); } catch (_) {}
    const def = devs.find((d) => d.deviceId === 'default');
    const o0 = h('option', null, def && def.label ? `Computer’s default: ${def.label.replace(/^Default\s*-\s*/i, '')}` : 'Computer’s default'); o0.value = ''; sel.appendChild(o0);
    const seen = new Set();
    devs.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label)
      .filter((d) => { const k = `${d.groupId}|${d.label}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => a.label.localeCompare(b.label))
      .forEach((d) => { const o = h('option', null, d.label); o.value = d.deviceId; sel.appendChild(o); });
    let v = out.id;
    if (v && ![...sel.options].some((o) => o.value === v)) { const byName = [...sel.options].find((o) => o.textContent === out.label); v = byName ? byName.value : ''; }
    sel.value = v;
    const named = devs.some((d) => d.label);
    $('.st-outmsg').textContent = !canSink ? 'This version of Chrome can’t send sounds to other speakers: update Chrome to choose them.'
      : !named ? 'Allow the microphone (above) to see the names of your speakers and headphones.' : '';
    sel.disabled = !canSink;
  }
  $('.st-out').addEventListener('change', () => {
    const sel = $('.st-out');
    out = { id: sel.value, label: sel.value ? sel.selectedOptions[0].textContent : '' };
    E.store.set({ audioOut: out }).catch(() => {});
    ctxs.forEach(sinkOf);
    E.toast(`Sounds play on ${out.id ? out.label : 'the computer’s default speakers'}`);
  });
  $('.st-test').addEventListener('click', () => {
    const s = window.FretStrums && window.FretStrums.sound;
    if (!s) return;
    const t = s.start() + 0.05;
    s.chord('G', t, 'D', 1, 0.25);
    s.chord('C', t + 0.7, 'D', 1, 0.25);
  });

  function open() {
    E.closeMenus();
    ov.hidden = false;
    const MT = window.FretMicTuner;
    if (MT && MT.pick) MT.pick($('.st-micpick'), { visible: () => !ov.hidden, onUse: () => { E.toast('Microphone chosen'); open(); }, doneLabel: 'Keep This One', onDone: () => E.toast('Microphone kept') });
    fillOutputs();
  }
  function close() { const MT = window.FretMicTuner; if (MT) MT.closePicker($('.st-micpick')); ov.hidden = true; }
  $('.cl-close').addEventListener('click', close);
  $('.st-done').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  window.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => { if (!ov.hidden) fillOutputs(); });

  // File ▸ Settings… (before Exit)
  const prev = E.builders.fileMenu;
  E.builders.fileMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON}<span>Settings…</span>`, onPick: open });
    const exit = [...menu.children].find((x) => /^\s*Exit\s*$/.test(x.textContent));
    if (exit) { const before = exit.previousElementSibling; if (before && before.classList.contains('menu-sep')) menu.insertBefore(it, before); else menu.insertBefore(it, exit); } else menu.appendChild(it);
  };
  window.FretSettings = { open, close };
})();
