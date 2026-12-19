/* My YouTube Guitar Companion · Practice ▸ Ear Training
 *
 * Pick the instrument (Guitar, Ukulele, Bass, Pipe Organ or Tone) and how many times each note plays, then press Play: it plays a
 * random note from that instrument (without showing which), over and over until you pick
 * its letter. Right: it shows in green and the next note plays. If the plays run out first,
 * it counts as wrong, shows the answer, and goes on. Pause stops it.
 * Keys: A–G (Shift for sharp), Space play/pause.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ALT = ['', 'D♭', '', 'D♯', '', '', 'G♭', '', 'G♯', '', 'A♯', ''];
  const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const sound = () => (window.FretStrums && window.FretStrums.sound) || null;

  const prefs = { inst: 'guitar', times: 3 };
  const savePrefs = () => E.store.set({ earPrefs4: { ...prefs } }).catch(() => {});
  E.store.get('earPrefs4').then((r) => { if (r && r.earPrefs4) Object.assign(prefs, r.earPrefs4); if (!ov.hidden) renderSetup(); }).catch(() => {});
  // every note each instrument plays (MIDI), open strings to the 15th fret
  const RANGE = { guitar: [40, 79], ukulele: [60, 84], bass: [28, 58], organ: [36, 84], tone: [48, 84] };
  const GAP = 2200;                                  // ms between plays of the same note

  // ----- The window -----
  // (like the other editors' and practices' icons: lines, with a colored note)
  const ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M5 10a6 6 0 1 1 10.5 4c-1.3 1.4-2.5 2.2-2.5 4a3 3 0 0 1-5.5 1.6" class="ln"/><path d="M8.5 10.5a2.5 2.5 0 0 1 5 0" class="ln"/><circle cx="18.5" cy="7.5" r="2.1" class="dot root"/><path d="M20.6 7.5V2" class="ln"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24"><path class="fill" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay et-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win et-win" role="dialog" aria-modal="true" aria-label="Ear Training">
    <div class="cl-head"><span class="cl-title">${ICON}Practice · Ear Training</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <div class="fd-row et-setup"></div>
      <div class="et-stage">
        <div class="et-big">?</div>
        <div class="et-dots" aria-hidden="true"></div>
      </div>
      <div class="et-answers" role="group" aria-label="Your answer"></div>
      <div class="et-score"></div>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);

  // ----- One row: Instrument · Play/Pause · Plays per note -----
  const sel = (label, options, value, onChange, title) => {
    const w = h('label', 'fd-field'); if (title) w.title = title;
    const s = h('select', 'cl-select');
    s.setAttribute('aria-label', label);
    options.forEach(([v, t]) => { const o = h('option', null, t); o.value = String(v); s.appendChild(o); });
    s.value = String(value);
    s.addEventListener('change', () => onChange(s.value));
    w.append(h('span', 'fd-lbl', label), s);
    return w;
  };
  let playBtn = null;
  function renderSetup() {
    const box = $('.et-setup');
    box.textContent = '';
    playBtn = h('button', 'tn-btn primary et-go');
    playBtn.type = 'button';
    paintPlay();
    playBtn.addEventListener('click', () => (running ? pause() : go()));
    box.append(
      sel('Instrument', [['guitar', 'Guitar'], ['ukulele', 'Ukulele'], ['bass', 'Bass'], ['organ', 'Pipe Organ'], ['tone', 'Tone']], RANGE[prefs.inst] ? prefs.inst : 'guitar', (v) => { prefs.inst = v; savePrefs(); }),
      playBtn,
      sel('Plays', [1, 2, 3, 4, 5, 6, 8, 10].map((n) => [n, `${n} time${n > 1 ? 's' : ''}`]), prefs.times, (v) => { prefs.times = +v; savePrefs(); dots(); }, 'How many times each note plays before it shows the answer (and counts it wrong)'),
    );
    if (window.FretStrums && window.FretStrums.volumeControl) { const w = h('label', 'fd-field'); w.append(h('span', 'fd-lbl', 'Volume'), window.FretStrums.volumeControl()); box.appendChild(w); }
  }
  function paintPlay() {
    if (!playBtn) return;
    playBtn.innerHTML = `${running ? PAUSE : PLAY}<span>${running ? 'Pause' : 'Play'}</span>`;
    playBtn.title = running ? 'Pause (Space)' : 'Start (Space)';
    playBtn.classList.toggle('on', running);
  }
  function renderAnswers() {
    const box = $('.et-answers');
    box.textContent = '';
    for (let pc = 0; pc < 12; pc++) {
      const b = h('button', `et-ans${ALT[pc] ? ' sharp' : ''}`, ALT[pc] ? `${NAMES[pc]} / ${ALT[pc]}` : NAMES[pc]);
      b.type = 'button'; b.dataset.pc = String(pc);
      b.disabled = target == null;
      b.addEventListener('click', () => answer(pc));
      box.appendChild(b);
    }
  }
  // how many plays are left for this note
  function dots() {
    const box = $('.et-dots');
    box.textContent = '';
    if (target == null) return;
    for (let i = 0; i < prefs.times; i++) box.appendChild(h('span', `et-dot${i < plays ? ' used' : ''}`));
  }

  // ----- Running -----
  let running = false, target = null, last = null, plays = 0, missed = false, timer = 0;
  const score = { right: 0, notes: 0, streak: 0, best: 0 };
  let kept = { notes: 0, right: 0, firstTry: 0, best: 0, since: Date.now() };   // all time (Practice ▸ Statistics)
  E.store.get('earStats').then((r) => { const k = r && r.earStats; if (k && typeof k === 'object') kept = { ...kept, ...k }; }).catch(() => {});
  const keep = () => E.store.set({ earStats: kept }).catch(() => {});
  function pickNote() {
    const [lo, hi] = RANGE[prefs.inst] || RANGE.guitar;
    let m;
    do m = lo + Math.floor(Math.random() * (hi - lo + 1)); while (m === last);
    return m;
  }
  function sounding() {
    const s = sound(); if (!s || target == null) return;
    s.stop();
    if ((prefs.inst === 'organ' || prefs.inst === 'tone') && s.voice) { s.voice(target, s.start() + 0.05, 0.6, 1.6, prefs.inst); return; }
    s.setInstrument(prefs.inst);
    s.note(target, s.start() + 0.05, 0.6, 1.8);
  }
  function go() {
    running = true; paintPlay();
    if (target == null) next(); else { clearTimeout(timer); playAgain(); }
  }
  function pause() {
    running = false; paintPlay();
    clearTimeout(timer);
    const s = sound(); if (s) s.stop();
  }
  function next() {
    clearTimeout(timer);
    if (!running || ov.hidden) return;
    target = pickNote(); last = target; plays = 0; missed = false;
    $('.et-big').textContent = '?';
    $('.et-big').className = 'et-big';
    renderAnswers();
    playAgain();
  }
  // play it; after the last play, wait a moment, then it's wrong
  function playAgain() {
    if (!running || target == null) return;
    if (plays >= prefs.times) { timesUp(); return; }
    sounding(); plays++; dots();
    timer = setTimeout(playAgain, GAP);
  }
  function timesUp() {
    count(false);
    $('.et-big').textContent = NAMES[target % 12];
    $('.et-big').className = 'et-big wrong';
    flash(target % 12, 'is', 1400);
    target = null;
    ov.querySelectorAll('.et-ans').forEach((b) => { b.disabled = true; });
    timer = setTimeout(next, 1600);
  }
  function count(right) {
    score.notes++; kept.notes++;
    if (right) { score.right++; kept.right++; kept.firstTry++; score.streak++; score.best = Math.max(score.best, score.streak); kept.best = Math.max(kept.best || 0, score.best); }
    else score.streak = 0;
    keep(); renderScore();
  }
  function flash(pc, cls, ms = 650) {
    const b = ov.querySelector(`.et-ans[data-pc="${pc}"]`);
    if (!b) return;
    b.classList.remove('is', 'was'); void b.offsetWidth; b.classList.add(cls);
    setTimeout(() => b.classList.remove(cls), ms);
  }
  function answer(pc) {
    if (target == null || !running) return;
    if (pc !== target % 12) { missed = true; flash(pc, 'was'); return; }   // keep listening
    clearTimeout(timer);
    count(!missed);
    $('.et-big').textContent = NAMES[pc];
    $('.et-big').className = `et-big ${missed ? 'shown' : 'right'}`;
    flash(pc, 'is', 1000);
    target = null; dots();
    ov.querySelectorAll('.et-ans').forEach((b) => { b.disabled = true; });
    timer = setTimeout(next, 1100);
  }
  function renderScore() {
    const s = score;
    $('.et-score').textContent = s.notes ? `${s.right} of ${s.notes} right · streak ${s.streak} · best ${s.best}` : '';
  }

  // ----- Open / close, keys -----
  function open() {
    E.closeMenus();
    ov.hidden = false;
    renderSetup(); renderAnswers(); dots(); renderScore();
    playBtn.focus();
  }
  function close() {
    pause();
    target = null;
    $('.et-big').textContent = '?'; $('.et-big').className = 'et-big';
    const s = sound(); if (s) s.setInstrument(null);
    ov.hidden = true;
  }
  $('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === ' ') { e.preventDefault(); if (running) pause(); else go(); }
    else if (/^[a-g]$/.test(k) && target != null) { e.preventDefault(); const pc = LETTER[k]; answer(e.shiftKey ? (pc + 1) % 12 : pc); }
  });
  window.addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  // Practice ▸ Ear Training (after Strumming)
  const prev = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    if (prev) prev(menu);
    menu.appendChild(E.item({ html: `${ICON}<span>Ear Training</span>`, onPick: open }));
  };
  window.FretEarTraining = { open, close, answer };
})();
