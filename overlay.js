/* My YouTube Guitar Companion · Chords on the video
 *
 * View ▸ Chords On The Video shows this song's chords, with their
 * fingerings, in a small panel over the YouTube video (content.js draws it).
 * It follows your notes: change a chord, a fingering, the tuning or the capo
 * and the panel changes too. Drag it by its title; × closes it.
 *
 * Each chart goes over as a picture (an SVG image with its own colours), so
 * nothing from your notes is ever put into the YouTube page as markup.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C || !E.hasChrome) return;

  // Light lines on the panel's dark glass.
  const STYLE = `
    text { stroke: none; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; }
    .ch-str, .ch-fret { stroke: rgba(255,255,255,.78); stroke-width: 1.1; }
    .ch-nut { stroke: #fff; stroke-width: 4; }
    .ch-capo { stroke: #f0b35a; stroke-width: 4.5; stroke-linecap: round; }
    .ch-dot { fill: #4f8ff7; stroke: none; }
    .ch-dot.root { fill: #ff5a5f; }
    .ch-fing { fill: #fff; font-size: 7.5px; font-weight: 700; }
    .ch-open { fill: #fff; font-size: 9px; }
    .ch-open.root { fill: #ff8a8e; font-weight: 700; }
    .ch-x { fill: #fff; font-size: 11px; font-weight: 700; }
    .ch-base { fill: #f0b35a; font-size: 8px; font-weight: 700; }
    .ch-none { fill: #bbb; font-size: 10px; }`;
  function picture(shape, name) {
    const svg = C.diagram(shape, name);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // Trim the empty margins (the panel should cover as little video as it can).
    const [, , W, H] = (svg.getAttribute('viewBox') || '0 0 104 100').split(/\s+/).map(Number);
    const w = W - 16, h = H - 6;
    svg.setAttribute('viewBox', `2 3 ${w} ${h}`);
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.textContent = STYLE;
    svg.insertBefore(st, svg.firstChild);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  }
  function payload() {
    const capo = C.getCapo();
    return {
      on,
      capo,
      chords: C.songChords().slice(0, 40).map(({ name, shape }) => ({
        name,
        sounds: capo ? (C.soundsAs(name) || '') : '',
        src: picture(shape, name),
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Talking to the YouTube page
  // ---------------------------------------------------------------------------
  function toPage(msg) {
    if (E.DOCKED) E.toParent({ mygc: 'overlay', ...msg });
    else chrome.runtime.sendMessage({ type: 'mygc:toTab', tabId: E.getTabId(), msg: { type: 'mygc:overlay', ...msg } }).catch(() => {});
  }
  let on = false, lastSig = '';
  function send(force) {
    if (!on) { if (force) toPage({ on: false }); lastSig = ''; return; }
    const p = payload();
    const sig = JSON.stringify(p);
    if (!force && sig === lastSig) { toPage({ ping: true }); return; }   // still here, nothing new
    lastSig = sig;
    toPage(p);
  }
  function setOn(v, save = true) {
    on = !!v;
    if (save) E.store.set({ chordOverlay: on }).catch(() => {});
    send(true);
  }
  E.addViewToggle({
    label: 'Chords On The Video',
    order: 200,
    icon: '<svg viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="14" rx="2"/><path d="M8.5 21h7"/><path d="M6 8h6M6 8v6.5M8 8v6.5M10 8v6.5M12 8v6.5M6 10.8h6" stroke-width="1.3"/><path d="M15 8.5h3.5M15 11h3.5M15 13.5h2.2" stroke-width="1.5"/></svg>',
    get: () => on,
    enabled: () => C.songChords().length > 0,   // greyed out until the notes have chords
    offHint: 'No chords yet',
    set: (v) => {
      setOn(v);
      if (on && !C.songChords().length) E.toast('No chords in your notes yet: type a chord line (like  G   D   Em   C) and they’ll show on the video.');
    },
  });

  // Closed with × on the video: switch the button off too.
  if (E.DOCKED) {
    window.addEventListener('message', (e) => {
      if (e.source === window.parent && e.origin === E.PARENT_ORIGIN && e.data && e.data.mygc === 'overlay-closed') setOn(false);
    });
  } else {
    chrome.runtime.onMessage.addListener((msg, sender) => {
      if (msg && msg.type === 'mygc:overlayClosed' && sender.tab && (E.getTabId() == null || sender.tab.id === E.getTabId())) setOn(false);
    });
  }

  // Keep it in step with the notes, tuning and capo, and say "still here" now
  // and then (the panel goes away by itself if the editor is closed).
  let t = 0;
  const soon = () => { clearTimeout(t); t = setTimeout(() => send(false), 400); };
  new MutationObserver(soon).observe(document.getElementById('editor'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-v', 'class'] });
  window.addEventListener('mygc:tuning-changed', soon);
  E.onVideo(() => setTimeout(() => send(true), 300));
  setInterval(() => { if (on) send(false); }, 3000);

  E.store.get('chordOverlay').then((r) => { if (r && r.chordOverlay) setOn(true, false); }).catch(() => {});
  window.FretOverlay = { setOn, isOn: () => on };
})();
