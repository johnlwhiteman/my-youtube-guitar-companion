/* My YouTube Guitar Companion · Practice ▸ Strumming
 *
 * Strum along with a pattern over chord changes:
 *   Pattern (this song's saved patterns, or a preset) · Chords (the song's to start;
 *   type your own, e.g. "G C D G") · change every 1, 2 or 4 bars · BPM · Speed Up
 *   (a little faster each loop, up to a goal) · Sound (guitar and click, click only,
 *   guitar only) · Count-In.
 *   The big chord and the next one, the pattern with D / U over the arrows and the
 *   step being played lit up, and Bar · Loop · BPM.
 *   Check My Timing listens through the microphone and marks each strum on time
 *   (green), a little off (amber) or missed (red), with how early or late you were
 *   on average. Calibrate measures your microphone and speakers' delay once.
 * Everything is timed on the Strums Editor's audio clock (FretStrums.sound).
 * Stored: practicePrefs.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords, S = window.FretStrums;
  if (!E || !C || !S) return;
  const sound = S.sound;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const pretty = (n) => String(n).replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
  const copy = (x) => JSON.parse(JSON.stringify(x));

  const ON_TIME = 0.035, CLOSE = 0.08;      // seconds either way: green, amber
  const prefs = { ref: 'preset:0', rows: null, inst: '', bpm: 80, speed: 'off', goal: 120, sound: 'both', countIn: true, offset: 0 };
  const savePrefs = () => E.store.set({ practicePrefs: { ...prefs } }).catch(() => {});
  E.store.get('practicePrefs').then((r) => { if (r && r.practicePrefs) { Object.assign(prefs, r.practicePrefs); rowsClean = false; } }).catch(() => {});

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18 12h3M16.3 7.7l2.1-2.1"/><circle cx="12" cy="14" r="6"/><path d="M12 14l2.5-2.5"/></svg>';
  const overlay = h('div', 'cl-overlay pr-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win pr-win" role="dialog" aria-modal="true" aria-label="Strumming">
      <div class="cl-head">
        <span class="cl-title">${ICON}Practice · Strumming</span>
        <button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="pr-body">
        <div class="pr-setup"></div>
        <div class="pr-prog"></div>
        <div class="pr-stage">
          <div class="pr-steps"></div>
          <div class="pr-chords"><div class="pr-now">G</div><div class="pr-next"></div></div>
          <div class="pr-lane" aria-label="The pattern"></div>
          <div class="pr-info"></div>
        </div>
        <div class="pr-controls"></div>
        <div class="pr-micpick" hidden></div>
        <div class="pr-timing"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);

  // ----- Patterns -----
  let saved = [];        // this song's saved patterns
  let extra = null;      // a pattern handed over by the Strums Editor (maybe unsaved)
  async function loadSaved() {
    const k = `strums:${E.getVideo() || '_general'}`;
    try { const r = await E.store.get(k); saved = (Array.isArray(r && r[k]) ? r[k] : []).map(S.cleanStrum).filter(Boolean); } catch (_) { saved = []; }
  }
  function patternOf(ref) {
    const [kind, v] = String(ref).split(':');
    if (kind === 'editor' && extra) return extra;
    if (kind === 'saved') { const p = saved.find((x) => x.id === v); if (p) return p; }
    const p = S.PRESETS[+v] || S.PRESETS[0];
    return { ...copy(p), bars: p.bars || 1 };
  }

  // ----- Chords -----
  function songChords() {
    const seen = [];
    for (const c of C.songChords()) if (!seen.includes(c.name)) seen.push(c.name);
    return seen.slice(0, 8);
  }
  const okChord = (t) => { const n = C.canonName(String(t || '').trim()) || String(t || '').trim(); return C.isChordName(n) ? n : null; };

  // ----- The progression: rows of { chord, bars, pattern } you can add, edit, move and delete -----
  const newRow = (chord, ref) => ({ id: Math.random().toString(36).slice(2, 9), chord: chord || 'G', bars: 1, ref: ref || prefs.ref });
  let rowsClean = false;
  function ensureRows() {
    if (rowsClean && Array.isArray(prefs.rows) && prefs.rows.length) return;
    rowsClean = true;
    if (Array.isArray(prefs.rows) && prefs.rows.length) {
      prefs.rows = prefs.rows.filter((r) => r && typeof r === 'object').slice(0, 32).map((r) => ({ id: r.id || newRow().id, chord: String(r.chord || 'G').slice(0, 14), bars: Math.max(1, Math.min(16, +r.bars || 1)), ref: String(r.ref || prefs.ref) }));
      if (prefs.rows.length) return;
    }
    const sc = songChords();
    prefs.rows = (sc.length ? sc.slice(0, 4) : ['G', 'C', 'D', 'G']).map((c) => newRow(c));
  }

  // ----- Setup -----
  const field = (label, el, title) => { const w = h('label', 'pr-field'); if (title) w.title = title; w.append(h('span', 'pr-lbl', label), el); return w; };
  const sel = (options, value, onChange, cls = '') => {
    const s2 = h('select', `cl-select pr-select ${cls}`);
    for (const o of options) {
      if (o.group) { const g = h('optgroup'); g.label = o.group; o.items.forEach(([v, t]) => { const x = h('option', null, t); x.value = v; g.appendChild(x); }); s2.appendChild(g); continue; }
      const x = h('option', null, o[1]); x.value = o[0]; s2.appendChild(x);
    }
    s2.value = String(value);
    if (s2.selectedIndex < 0 && s2.options.length) s2.selectedIndex = 0;
    s2.addEventListener('change', () => onChange(s2.value));
    return s2;
  };
  const stepper = (value, min, max, onSet, step = 1) => {
    const w = h('span', 'tn-step pr-step');
    w.innerHTML = '<button type="button" data-d="-1" aria-label="Less">−</button><input type="text" inputmode="numeric"><button type="button" data-d="1" aria-label="More">+</button>';
    const input = w.querySelector('input');
    input.value = String(value);
    const set = (v) => { v = Math.max(min, Math.min(max, Math.round(v))); if (Number.isFinite(v)) { input.value = String(v); onSet(v); } else input.value = String(value); };
    w.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => set(+input.value + step * +b.dataset.d)));
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); });
    input.addEventListener('blur', () => set(parseFloat(input.value)));
    return w;
  };
  function patternOptions() {
    const groups = [];
    if (extra) groups.push({ group: 'From The Strums Editor', items: [['editor:', extra.name || 'This pattern']] });
    if (saved.length) groups.push({ group: 'This Song', items: saved.map((p) => [`saved:${p.id}`, p.name]) });
    const byTime = {};
    S.PRESETS.forEach((p, i) => { const t = (S.TIMES.find(([b]) => b === p.beats) || [0, `${p.beats}`])[1]; (byTime[t] = byTime[t] || []).push([`preset:${i}`, p.name]); });
    Object.entries(byTime).forEach(([t, items]) => groups.push({ group: `Presets · ${t}`, items }));
    return groups;
  }
  const INSTS = [['', 'The Song’s Instrument'], ['guitar', 'Guitar (6 String)'], ['guitar7', 'Guitar (7 String)'], ['ukulele', 'Ukulele'], ['bass', 'Bass']];
  function renderSetup() {
    const box = $o('.pr-setup');
    box.textContent = '';
    const inst = sel(INSTS, prefs.inst, (v) => { prefs.inst = v; savePrefs(); sound.setInstrument(v || null); }, 'pr-inst');
    inst.title = 'What it sounds like: a 6 or 7 string guitar, a ukulele or a bass (strummed in standard tuning), or the instrument set for the song';
    const bpm = stepper(prefs.bpm, 30, 240, (v) => { prefs.bpm = v; live.bpm = v; savePrefs(); info(); });
    const speed = sel([['off', 'Steady'], ['2/1', '+2 Every Loop'], ['5/2', '+5 Every 2 Loops'], ['5/1', '+5 Every Loop'], ['10/2', '+10 Every 2 Loops']], prefs.speed, (v) => { prefs.speed = v; savePrefs(); goalBox.hidden = v === 'off'; });
    speed.title = 'Speed Up: a little faster after each time through, up to the Goal';
    const goal = stepper(prefs.goal, 40, 240, (v) => { prefs.goal = v; savePrefs(); }, 5);
    const goalBox = field('Goal', goal, 'Stop speeding up at this BPM');
    goalBox.hidden = prefs.speed === 'off';
    const snd = h('div', 'tn-seg pr-seg');
    [['both', 'Guitar + Click'], ['click', 'Click Only'], ['guitar', 'Guitar Only']].forEach(([v, t]) => {
      const b = h('button', prefs.sound === v ? 'on' : '', t);
      b.type = 'button';
      b.title = v === 'click' ? 'Just the click: you play the strums' : v === 'guitar' ? 'The strums without the click' : 'The strums with a click on every beat';
      b.addEventListener('click', () => { prefs.sound = v; savePrefs(); snd.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); });
      snd.appendChild(b);
    });
    const ci = h('label', 'tn-opt pr-opt');
    ci.title = 'One bar of clicks before it starts';
    const cb = h('input'); cb.type = 'checkbox'; cb.checked = prefs.countIn;
    cb.addEventListener('change', () => { prefs.countIn = cb.checked; savePrefs(); });
    ci.append(cb, h('span', null, 'Count-In'));
    const r1 = h('div', 'pr-row'); r1.append(field('Sound', inst), snd, ci);
    const r2 = h('div', 'pr-row'); r2.append(field('BPM', bpm), field('Speed', speed), goalBox);
    box.append(r1, r2);
    renderProg();
  }
  // The progression editor
  let dragId = null;
  function renderProg() {
    ensureRows();
    const box = $o('.pr-prog');
    box.textContent = '';
    const head = h('div', 'pr-prog-head');
    head.append(h('span', 'pr-lbl', 'Chords · Bars · Strum'));
    const songBtn = h('button', 'cl-btn small', 'Use Song’s Chords');
    songBtn.type = 'button'; songBtn.title = 'Start again from the chords in your notes (one bar each)';
    const sc = songChords();
    songBtn.disabled = !sc.length;
    songBtn.addEventListener('click', () => { const ref = prefs.rows[0] ? prefs.rows[0].ref : prefs.ref; prefs.rows = sc.map((c) => newRow(c, ref)); changedRows(); });
    const allSel = sel(patternOptions(), '', (v) => { if (!v) return; prefs.rows.forEach((r) => { r.ref = v; }); prefs.ref = v; changedRows(); }, 'pr-allpat');
    allSel.insertBefore(Object.assign(h('option', null, 'Same Strum For All…'), { value: '' }), allSel.firstChild); allSel.value = '';
    head.append(h('span', 'sr-grow'), allSel, songBtn);
    box.appendChild(head);
    const list = h('ol', 'pr-rows');
    prefs.rows.forEach((r, k) => {
      const li = h('li', 'pr-rowitem');
      li.dataset.id = r.id;
      li.draggable = true;
      li.addEventListener('dragstart', (e) => { dragId = r.id; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
      li.addEventListener('dragend', () => { dragId = null; li.classList.remove('drag'); });
      li.addEventListener('dragover', (e) => { if (dragId && dragId !== r.id) { e.preventDefault(); li.classList.add('over'); } });
      li.addEventListener('dragleave', () => li.classList.remove('over'));
      li.addEventListener('drop', (e) => { e.preventDefault(); li.classList.remove('over'); const from = prefs.rows.findIndex((x) => x.id === dragId); if (from < 0) return; const [x] = prefs.rows.splice(from, 1); prefs.rows.splice(prefs.rows.findIndex((y) => y.id === r.id) + (from <= k ? 1 : 0), 0, x); changedRows(); });
      const grip = h('span', 'pr-grip', '⋮⋮'); grip.title = 'Drag to move';
      const num = h('span', 'pr-num', String(k + 1));
      const chord = h('input', 'pr-rchord');
      chord.type = 'text'; chord.value = r.chord; chord.maxLength = 14; chord.spellcheck = false; chord.title = 'Chord'; chord.setAttribute('aria-label', 'Chord');
      chord.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') chord.blur(); });
      chord.addEventListener('change', () => { const c = okChord(chord.value); if (c) { r.chord = c; chord.classList.remove('bad'); changedRows(true); } else chord.classList.add('bad'); });
      const bars = stepper(r.bars, 1, 16, (v) => { r.bars = v; changedRows(true); });
      bars.title = 'Bars of this chord';
      const pat = sel(patternOptions(), r.ref, (v) => { r.ref = v; prefs.ref = v; changedRows(true); }, 'pr-rpat');
      const ib = (txt, title, fn, cls = '') => { const b = h('button', `icon-btn pr-rbtn ${cls}`, txt); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b; };
      const up = ib('↑', 'Move up', () => { if (k > 0) { prefs.rows.splice(k - 1, 0, prefs.rows.splice(k, 1)[0]); changedRows(); } });
      const dn = ib('↓', 'Move down', () => { if (k < prefs.rows.length - 1) { prefs.rows.splice(k + 1, 0, prefs.rows.splice(k, 1)[0]); changedRows(); } });
      up.disabled = k === 0; dn.disabled = k === prefs.rows.length - 1;
      const dup = ib('⧉', 'Copy this row (below it)', () => { prefs.rows.splice(k + 1, 0, { ...r, id: newRow().id }); changedRows(); });
      const del = ib('✕', 'Delete this row', () => { if (prefs.rows.length > 1) { prefs.rows.splice(k, 1); changedRows(); } }, 'del');
      del.disabled = prefs.rows.length < 2;
      li.append(grip, num, chord, field('Bars', bars), pat, up, dn, dup, del);
      list.appendChild(li);
    });
    box.appendChild(list);
    const add = h('button', 'cl-btn small primary pr-add', '+ Add Bars');
    add.type = 'button'; add.title = 'Add a row: a chord, how many bars, and its strum (the same as the last row to start)';
    add.addEventListener('click', () => { const last = prefs.rows[prefs.rows.length - 1]; prefs.rows.push(newRow(last ? last.chord : 'G', last ? last.ref : prefs.ref)); changedRows(); const ins = $o('.pr-rows li:last-child .pr-rchord'); if (ins) { ins.focus(); ins.select(); } });
    const total = prefs.rows.reduce((a, r) => a + r.bars, 0);
    const foot = h('div', 'pr-prog-foot');
    foot.append(add, h('span', 'pr-total', `${prefs.rows.length} row${prefs.rows.length === 1 ? '' : 's'} · ${total} bar${total === 1 ? '' : 's'} each time through`));
    box.appendChild(foot);
  }
  function changedRows(keepEditor) {
    savePrefs();
    if (running) stop();
    if (!keepEditor) renderProg(); else { const t = $o('.pr-total'); if (t) { const total = prefs.rows.reduce((a, r) => a + r.bars, 0); t.textContent = `${prefs.rows.length} row${prefs.rows.length === 1 ? '' : 's'} · ${total} bar${total === 1 ? '' : 's'} each time through`; } }
    renderStage();
  }

  // ----- The stage: where you are, the chord now and next, this row's pattern -----
  let cells = [], laneRef = null;
  function renderLane(p) {
    const lane = $o('.pr-lane');
    lane.textContent = '';
    const labels = S.countLabels(p);
    const perBar = p.beats * p.sub;
    cells = p.cells.map((v, i) => {
      const c = h('div', `pr-cell${i % p.sub === 0 ? ' beat' : ''}${i % perBar === 0 && i ? ' bar' : ''}${v ? '' : ' rest'}`);
      c.append(h('span', 'pr-acc', v && p.acc && p.acc[i] ? '>' : ''), h('span', `pr-letter pr-l${v}`, v === 'D' || v === 'U' ? v : ''));
      const g = h('span', 'pr-glyph'); g.innerHTML = S.glyphSvg(v); c.appendChild(g);
      c.appendChild(h('span', 'pr-count', labels[i]));
      lane.appendChild(c);
      return c;
    });
  }
  function renderStage() {
    ensureRows();
    const steps = $o('.pr-steps');
    steps.textContent = '';
    prefs.rows.forEach((r, k) => { const b = h('span', 'pr-stepchip', `${pretty(r.chord)}${r.bars > 1 ? ` ×${r.bars}` : ''}`); b.dataset.k = String(k); steps.appendChild(b); });
    showRow(0, false);
    info();
  }
  function showRow(k, soon) {
    const r = prefs.rows[k % prefs.rows.length], nx = prefs.rows[(k + 1) % prefs.rows.length];
    $o('.pr-now').textContent = pretty(r.chord);
    $o('.pr-next').innerHTML = prefs.rows.length > 1 ? `<span>Next</span> ${pretty(nx.chord).replace(/</g, '&lt;')}` : '';
    $o('.pr-next').classList.toggle('soon', !!soon);
    $o('.pr-steps').querySelectorAll('.pr-stepchip').forEach((c) => c.classList.toggle('on', +c.dataset.k === k));
    if (laneRef !== r.ref || !cells.length) { laneRef = r.ref; renderLane(patternOf(r.ref)); }
  }
  const live = { bpm: 80, loop: 1, bar: 1 };
  function info(text) {
    const el = $o('.pr-info');
    if (text != null) { el.textContent = text; return; }
    const total = (prefs.rows || []).reduce((a, r) => a + r.bars, 0);
    el.textContent = running ? `Bar ${live.bar} of ${total} · Loop ${live.loop} · ${Math.round(live.bpm)} BPM` : `${total} bar${total === 1 ? '' : 's'} · ${prefs.bpm} BPM · Space starts`;
  }

  // ----- Controls -----
  function renderControls() {
    const box = $o('.pr-controls');
    box.textContent = '';
    const go = h('button', `tn-btn pr-go${running ? ' on' : ''}`);
    go.type = 'button'; go.title = 'Start or stop (Space)';
    go.innerHTML = running ? '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop</span>' : '<svg viewBox="0 0 24 24"><path class="fill" d="M8 5v14l11-7z"/></svg><span>Start</span>';
    go.addEventListener('click', () => (running ? stop() : start()));
    const mic = h('label', 'tn-opt pr-opt pr-micopt');
    mic.title = 'Listen through the microphone and mark each strum: on time, a little off, or missed. Headphones work best.';
    const mb = h('input'); mb.type = 'checkbox'; mb.checked = !!listening;
    mb.addEventListener('change', () => {
      if (mb.checked) { mb.checked = false; chooseMic(); }       // the inputs first; listening starts once one is picked
      else { micOff(); renderTiming(); renderControls(); }
    });
    mic.append(mb, h('span', null, 'Check My Timing'));
    const cal = h('button', 'cl-btn small pr-cal', 'Calibrate');
    cal.type = 'button'; cal.title = 'Strum along with 8 clicks: it measures the delay of your microphone and speakers, so the timing check is fair';
    cal.disabled = !listening || running;
    cal.addEventListener('click', calibrate);
    box.append(go, mic, cal);
  }

  // ---------------------------------------------------------------------------
  // Playing: a look-ahead scheduler on the audio clock, row by row
  // ---------------------------------------------------------------------------
  let running = false, timer = 0, raf = 0;
  let at = 0, countIn = 0, loopsDone = 0, countBeats = 4;
  let pos = { row: 0, bar: 0, step: 0, total: 0 };   // where the scheduler is
  let queue = [];          // drawn steps: { t, i, row, bar, soon }
  let expected = [];       // strums to grade: { t, i }
  let calib = null;
  let curStepDur = 0.25;
  const stepDur = () => curStepDur;
  function start() {
    if (running) stop();
    ensureRows();
    sound.setInstrument(prefs.inst || null);
    sound.start();
    running = true;
    live.bpm = prefs.bpm; live.loop = 1; live.bar = 1;
    pos = { row: 0, bar: 0, step: 0, total: 0 }; loopsDone = 0;
    const p0 = patternOf(prefs.rows[0].ref);
    countBeats = p0.beats;
    countIn = prefs.countIn ? p0.beats : 0;
    at = sound.now() + 0.12;
    queue = []; expected = []; resetMarks();
    laneRef = null; showRow(0, false);
    timer = setInterval(schedule, 25);
    schedule();
    raf = requestAnimationFrame(draw);
    renderControls(); info();
  }
  function stop() {
    if (!running) return;
    running = false;
    clearInterval(timer); timer = 0;
    cancelAnimationFrame(raf); raf = 0;
    sound.stop();
    cells.forEach((c) => c.classList.remove('now'));
    $o('.pr-count-in').textContent = '';
    renderControls(); info(); renderTiming(true);
  }
  function schedule() {
    const ahead = sound.now() + 0.15;
    while (at < ahead) {
      if (countIn > 0) {
        const k = countBeats - countIn;
        sound.click(at, k === 0);
        queue.push({ t: at, countIn: k + 1 });
        at += 60 / live.bpm; countIn--;
        continue;
      }
      const r = prefs.rows[pos.row];
      const p = patternOf(r.ref);
      const perBar = p.beats * p.sub;
      const i = (pos.bar % p.bars) * perBar + pos.step;        // a 2-bar pattern goes on into the next bar
      const v = p.cells[i];
      curStepDur = 60 / live.bpm / p.sub;
      const onBeat = pos.step % p.sub === 0;
      if (prefs.sound !== 'guitar' && onBeat) sound.click(at, pos.step === 0);
      if (v && prefs.sound !== 'click') sound.chord(r.chord, at, v, p.acc && p.acc[i] ? 1.45 : onBeat ? 1 : 0.8, curStepDur);
      if (v && listening) expected.push({ t: at, i, dur: curStepDur });
      const soon = pos.bar === r.bars - 1 && pos.step >= perBar - p.sub;     // the last beat before the next row
      queue.push({ t: at, i, row: pos.row, bar: pos.total + 1, soon, ref: r.ref });
      at += curStepDur;
      // next step
      pos.step++;
      if (pos.step >= perBar) {
        pos.step = 0; pos.bar++; pos.total++;
        if (pos.bar >= r.bars) {
          pos.bar = 0; pos.row++;
          if (pos.row >= prefs.rows.length) {
            pos.row = 0; pos.total = 0; loopsDone++;
            if (prefs.speed !== 'off') {
              const [inc, every] = prefs.speed.split('/').map(Number);
              if (loopsDone % every === 0 && live.bpm < prefs.goal) live.bpm = Math.min(prefs.goal, live.bpm + inc);
            }
            queue.push({ t: at, loop: loopsDone + 1 });
          }
        }
      }
    }
  }
  let lastI = -1;
  function draw() {
    raf = 0;
    if (!running) return;
    const now = sound.now();
    while (queue.length && queue[0].t <= now) {
      const q = queue.shift();
      if (q.countIn) { $o('.pr-count-in').textContent = String(q.countIn); continue; }
      if (q.loop) { live.loop = q.loop; if (listening) loopSummary(); continue; }
      $o('.pr-count-in').textContent = '';
      if (laneRef !== q.ref) { showRow(q.row, q.soon); lastI = -1; }
      if (lastI >= 0 && cells[lastI]) cells[lastI].classList.remove('now');
      if (cells[q.i]) cells[q.i].classList.add('now');
      if (q.i === 0) resetMarks();
      lastI = q.i;
      live.bar = q.bar;
      showRow(q.row, q.soon);
      info();
    }
    grade(now);
    raf = requestAnimationFrame(draw);
  }

  // ---------------------------------------------------------------------------
  // Check My Timing: strums heard through the microphone, matched to the pattern
  // ---------------------------------------------------------------------------
  let listening = null;      // { stream, src, proc, mute }
  let onsets = [];           // times (audio clock) a strum was heard
  let stats = { hit: 0, close: 0, miss: 0, extra: 0, offs: [] };
  let loopStats = null;
  // Check My Timing: the microphone inputs first (the one in use marked), then it listens
  function chooseMic() {
    const MT = window.FretMicTuner, box = $o('.pr-micpick');
    if (!MT || !MT.pick) { micOn().then(renderControls); return; }
    const go = async () => { if (await micOn()) { renderControls(); renderTiming(); } };
    MT.pick(box, { visible: () => !overlay.hidden, onUse: go, doneLabel: 'Use This One', onDone: () => { MT.closePicker(box); go(); } });
  }
  async function micOn() {
    if (listening) return true;
    let stream;
    try {
      // echo cancellation takes the companion's own sound out of what the microphone hears
      const MTd = window.FretMicTuner;
      const dev = MTd && MTd.deviceId ? await MTd.deviceId() : '';
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev ? { ideal: dev } : undefined, echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      timingMsg('Couldn’t open the microphone: choose one in the list (it shows how to allow it, if it’s blocked).', true);
      chooseMic();
      return false;
    }
    const ac = sound.ctx();
    const src = ac.createMediaStreamSource(stream);
    const proc = ac.createScriptProcessor(256, 1, 1);
    const mute = ac.createGain(); mute.gain.value = 0;
    src.connect(proc); proc.connect(mute); mute.connect(ac.destination);   // (runs, but silent)
    let slow = 0.001, last = -1, prev = 0;
    const inLat = (stream.getAudioTracks()[0].getSettings().latency || 0.01);
    proc.onaudioprocess = (e) => {
      const x = e.inputBuffer.getChannelData(0);
      let sum = 0;
      for (let i = 0; i < x.length; i++) sum += x[i] * x[i];
      const rms = Math.sqrt(sum / x.length);
      const t = e.playbackTime - (2 * x.length) / ac.sampleRate - inLat;   // when this sound got to the microphone
      // a strum: a sudden jump in loudness well above the recent level
      if (rms > 0.012 && rms > slow * 2.6 && rms > prev * 1.5 && t - last > 0.09) { onsets.push(t); last = t; if (onsets.length > 200) onsets.shift(); }
      slow = slow * 0.97 + rms * 0.03;
      prev = rms;
    };
    listening = { stream, src, proc, mute };
    resetStats();
    timingMsg('Listening. Strum along: each strum lights up green (on time), amber (a little off) or red (missed). Headphones work best.');
    return true;
  }
  function micOff() {
    if (!listening) return;
    try { listening.proc.disconnect(); listening.src.disconnect(); listening.mute.disconnect(); } catch (_) {}
    listening.stream.getTracks().forEach((t) => t.stop());
    listening = null;
    expected = []; onsets = [];
  }
  function resetStats() { stats = { hit: 0, close: 0, miss: 0, extra: 0, offs: [] }; loopStats = { hit: 0, close: 0, miss: 0, offs: [] }; }
  function resetMarks() { cells.forEach((c) => c.classList.remove('ok', 'near', 'miss', 'early', 'late')); }
  // An expected strum is judged once it's well past: the nearest heard strum within half a step
  function grade(now) {
    if (!listening) return;
    const out = (ac) => ac.outputLatency || ac.baseLatency || 0;
    const lag = out(sound.ctx()) + (prefs.offset || 0);
    const win = Math.min(0.12, stepDur() * 0.5);
    while (expected.length && expected[0].t + lag + win < now - 0.02) {
      const ex = expected.shift();
      const target = ex.t + lag;
      let best = -1, bd = Infinity;
      onsets.forEach((o, k) => { const d = Math.abs(o - target); if (d < bd) { bd = d; best = k; } });
      const cell = cells[ex.i];
      if (best >= 0 && bd <= win) {
        const off = onsets[best] - target;
        onsets.splice(0, best + 1);                    // used, and anything before it
        stats.offs.push(off); loopStats.offs.push(off);
        if (Math.abs(off) <= ON_TIME) { stats.hit++; loopStats.hit++; cell && cell.classList.add('ok'); }
        else { stats.close++; loopStats.close++; cell && cell.classList.add('near', off < 0 ? 'early' : 'late'); }
        if (cell) cell.title = `${off < 0 ? 'Early' : 'Late'} by ${Math.round(Math.abs(off) * 1000)} ms`;
      } else {
        stats.miss++; loopStats.miss++;
        if (cell) { cell.classList.add('miss'); cell.title = 'Missed'; }
      }
      // strums heard well before this one and not near any expected strum: extras
      while (onsets.length && onsets[0] < target - win) { onsets.shift(); stats.extra++; }
    }
    renderTiming();
  }
  function loopSummary() {
    const n = loopStats.hit + loopStats.close + loopStats.miss;
    if (!n) return;
    const avg = loopStats.offs.length ? loopStats.offs.reduce((a, b) => a + b, 0) / loopStats.offs.length : 0;
    lastLoop = `Last loop: ${loopStats.hit} of ${n} on time${loopStats.offs.length ? ` · ${describe(avg)}` : ''}`;
    loopStats = { hit: 0, close: 0, miss: 0, offs: [] };
  }
  let lastLoop = '';
  const describe = (avg) => (Math.abs(avg) < 0.01 ? 'right on the beat' : `${Math.round(Math.abs(avg) * 1000)} ms ${avg < 0 ? 'early (rushing)' : 'late (dragging)'} on average`);
  function timingMsg(t, bad) { const el = $o('.pr-timing'); el.textContent = t; el.classList.toggle('bad', !!bad); el.hidden = !t; }
  function renderTiming(final) {
    if (calib) return;
    if (!listening) { if (!$o('.pr-timing').classList.contains('bad')) timingMsg(''); return; }
    const n = stats.hit + stats.close + stats.miss;
    if (!n) return;
    const avg = stats.offs.length ? stats.offs.reduce((a, b) => a + b, 0) / stats.offs.length : 0;
    const pct = Math.round((stats.hit / n) * 100);
    const el = $o('.pr-timing');
    el.classList.remove('bad'); el.hidden = false;
    el.innerHTML = '';
    const big = h('div', 'pr-score');
    big.append(h('b', null, `${pct}%`), h('span', null, 'on time'));
    const detail = h('div', 'pr-detail');
    detail.append(
      h('div', null, `${stats.hit} on time · ${stats.close} a little off · ${stats.miss} missed${stats.extra ? ` · ${stats.extra} extra` : ''}`),
      h('div', null, stats.offs.length ? `You’re ${describe(avg)}.` : ''),
      h('div', 'pr-last', final ? 'Stopped. Start again to keep practising (the score carries on until you turn Check My Timing off).' : lastLoop),
    );
    el.append(big, detail);
  }
  // Calibrate: 8 clicks, strum (or clap) on each; the middle delay becomes the offset
  async function calibrate() {
    if (!listening || running) return;
    stop();
    const ac = sound.ctx();
    const beat = 0.6, t0 = sound.now() + 0.4;
    const clicks = Array.from({ length: 8 }, (_, k) => t0 + 1.2 + k * beat);
    calib = { clicks };
    timingMsg('Calibrating: strum (or clap) exactly on each of the 8 clicks after the first two…');
    sound.click(t0, true); sound.click(t0 + beat, false);
    clicks.forEach((t) => sound.click(t, false));
    onsets = [];
    const end = clicks[clicks.length - 1] + 0.5;
    await new Promise((r) => { const w = () => (sound.now() > end ? r() : setTimeout(w, 50)); w(); });
    const lag = ac.outputLatency || ac.baseLatency || 0;
    const offs = clicks.map((t) => { let b = null; onsets.forEach((o) => { const d = o - (t + lag); if (Math.abs(d) < 0.25 && (b == null || Math.abs(d) < Math.abs(b))) b = d; }); return b; }).filter((x) => x != null).sort((a, b) => a - b);
    calib = null;
    if (offs.length < 4) { timingMsg('Calibrate didn’t hear enough strums. Turn the input up (or move closer), then try again.', true); onsets = []; return; }
    prefs.offset = Math.max(-0.2, Math.min(0.3, offs[offs.length >> 1]));
    savePrefs();
    onsets = [];
    timingMsg(`Calibrated: your microphone and speakers add ${Math.round(prefs.offset * 1000)} ms, and the timing check now allows for it.`);
  }

  // ---------------------------------------------------------------------------
  function render() { ensureRows(); renderSetup(); renderStage(); renderControls(); }
  async function open(opts = {}) {
    E.closeMenus();
    if (opts.pattern) { extra = S.cleanStrum(opts.pattern) || null; if (extra) { prefs.ref = 'editor:'; if (opts.pattern.bpm) prefs.bpm = opts.pattern.bpm; } }
    if (opts.pattern && extra) { ensureRows(); prefs.rows.forEach((r) => { r.ref = 'editor:'; }); }
    await loadSaved();
    overlay.hidden = false;
    render();
    $o('.pr-go').focus();
  }
  function close() { stop(); micOff(); sound.setInstrument(null); if (window.FretMicTuner) window.FretMicTuner.closePicker($o('.pr-micpick')); overlay.hidden = true; }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === ' ' && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); running ? stop() : start(); }
  });
  window.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);   // (before the Strums Editor's own Escape)
  $o('.pr-stage').insertAdjacentHTML('afterbegin', '<div class="pr-count-in" aria-live="polite"></div>');
  E.onVideo(() => { if (!overlay.hidden) { stop(); extra = null; loadSaved().then(render); } });

  // Practice ▸ Strumming (the first item of the Practice menu)
  const prev = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    menu.appendChild(E.item({ html: `${ICON}<span>Strumming</span>`, onPick: () => open() }));
    if (prev) prev(menu);
  };
  window.FretPractice = { open, close };
})();
