/* My YouTube Guitar Companion · Practice ▸ Chords and Practice ▸ Strumming
 *
 * Two practice windows that look and work like Licks and Fingerpicking (the list on the
 * left by style, I Learned It, add after, the bars as cards you can change, move, repeat
 * or delete, the same player: Tempo, Repeat, Pause, Speed Up, and the strum playing lights up):
 *   Chords     common chord progressions by style, and intros and outros, strummed with a
 *              strum you pick, moved to the song's key.
 *   Strumming  strum patterns by style, played over a chord progression you pick (or this
 *              song's chords).
 * A bar is { chs: [chord names, spread over the bar], cells: ['D' | 'U' | 'X' | '' …], acc: [bool …] }.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const L = window.FretPracticeLib;
  const ST = window.FretStrums;
  if (!E || !C || !L || !ST) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const { ICONS, field, selectEl, KEYS, PC } = L;
  const TIME_NAME = { 2: '2/4', 3: '3/4', 4: '4/4', 6: '6/8', 12: '12/8' };

  // ---------------------------------------------------------------------------
  // Strum patterns (one bar): '>' accents a stroke, '-' is a rest, X a chuck (muted)
  // ---------------------------------------------------------------------------
  const SP = (genre, name, beats, sub, cells) => {
    const toks = cells.split(' ');
    if (toks.length !== beats * sub) throw new Error(`strum ${name}: ${toks.length} cells, needs ${beats * sub}`);
    return { genre, name, beats, sub, cells: toks.map((c) => { c = c.replace('>', ''); return c === '-' ? '' : c; }), acc: toks.map((c) => c.startsWith('>')), scale: TIME_NAME[beats], time: TIME_NAME[beats] };
  };
  const STRUMS = [
    SP('Pop', 'Old Faithful', 4, 2, 'D - D U - U D U'),
    SP('Pop', 'Pop Ballad', 4, 2, 'D - D - D U D U'),
    SP('Pop', 'The Push', 4, 2, 'D - D U - U - U'),
    SP('Pop', 'Campfire', 4, 2, 'D - D U D U D U'),
    SP('Pop', 'Down, Down-Up', 4, 2, 'D - D U D - D U'),
    SP('Pop', 'Steady Eighths', 4, 2, 'D U D U D U D U'),
    SP('Pop', 'Syncopated Pop', 4, 2, 'D - - U - U D U'),
    SP('Pop', 'Pop Sixteenths', 4, 4, 'D - D U - U D U D - D U - U D U'),
    SP('Pop', 'Half-Bar Push', 4, 2, 'D - D U - U D -'),
    SP('Rock', 'Rock Eighths', 4, 2, 'D D D D D D D D'),
    SP('Rock', 'Accented Rock', 4, 2, '>D - D U - U >D U'),
    SP('Rock', 'Power Eighths', 4, 2, '>D D D D >D D D D'),
    SP('Rock', 'Driving Sixteenths', 4, 4, 'D U D U D U D U D U D U D U D U'),
    SP('Rock', 'Gallop', 4, 4, 'D - D U D - D U D - D U D - D U'),
    SP('Rock', 'Stop-Start', 4, 2, '>D - - - D - D U'),
    SP('Rock', 'Anthem', 4, 2, 'D - D - D - D U'),
    SP('Rock', 'Bo Diddley Beat', 4, 2, '>D - D U - >U D -'),
    SP('Folk', 'All Downs', 4, 2, 'D - D - D - D -'),
    SP('Folk', 'Quarter Notes', 4, 1, 'D D D D'),
    SP('Folk', 'Thumb And Brush', 4, 2, 'D - U - D - U -'),
    SP('Folk', 'Folk Shuffle', 12, 1, 'D - U D - U D - U D - U'),
    SP('Folk', 'Jig', 6, 1, '>D U D >D U D'),
    SP('Country', 'Boom-Chuck', 4, 2, '>D - X - >D - X -'),
    SP('Country', 'Train Beat', 4, 4, 'X U D U X U D U X U D U X U D U'),
    SP('Country', 'Two-Step', 4, 2, '>D - U - >D U - U'),
    SP('Country', 'Country Waltz', 3, 1, '>D D D'),
    SP('Country', 'Shuffle Strum', 12, 1, '>D - U >D - U >D - U >D - U'),
    SP('Reggae', 'Off-Beat Chops', 4, 2, '- D - D - D - D'),
    SP('Reggae', 'Ska Upbeats', 4, 2, '- >U - >U - >U - >U'),
    SP('Reggae', 'One-Drop Chop', 4, 4, '- - - - D - - - - - - - D - - -'),
    SP('Reggae', 'Double Chop', 4, 4, '- - D D - - - - - - D D - - - -'),
    SP('Funk', 'Funk Sixteenths', 4, 4, 'D U D U >X U D U D U D U >X U D U'),
    SP('Funk', 'Disco', 4, 4, '>D - U - >X - U - >D - U - >X - U -'),
    SP('Funk', 'Chicken Scratch', 4, 4, 'X X D X X X D X X X D X X D X X'),
    SP('Funk', 'Funk Push', 4, 4, 'D - - U - U D - - U - U D U - U'),
    SP('Funk', 'Chuck On 2 And 4', 4, 2, 'D U >X U D U >X U'),
    SP('Blues', 'Shuffle', 12, 1, '>D D U >D D U >D D U >D D U'),
    SP('Blues', 'Slow Blues', 12, 1, 'D - - D - U D - - D - U'),
    SP('Blues', 'Blues Stabs', 4, 2, '>D - - - - - >D -'),
    SP('Blues', 'Strum And Chuck', 4, 2, 'D - >X U - U >X U'),
    SP('Latin', 'Bossa Nova', 4, 4, 'D - - D - - D - - D - - D - D -'),
    SP('Latin', 'Rumba', 4, 4, 'D - U >X - U D U D - U >X - U D U'),
    SP('Latin', 'Calypso', 4, 2, 'D - D U U D U -'),
    SP('Latin', 'Clave Strum', 4, 4, 'D - - D - - D - - - D - D - - -'),
    SP('Punk', 'Punk Downs', 4, 4, 'D D D D D D D D D D D D D D D D'),
    SP('Punk', 'Palm-Mute Gallop', 4, 4, 'D - D D D - D D D - D D D - D D'),
    SP('Waltz & 6/8', 'Waltz', 3, 2, 'D - D U D U'),
    SP('Waltz & 6/8', 'Waltz Boom-Chuck-Chuck', 3, 1, '>D D D'),
    SP('Waltz & 6/8', 'Six-Eight Ballad', 6, 1, 'D D U D D U'),
    SP('Waltz & 6/8', 'Six-Eight Down-Ups', 6, 2, 'D - D U D U D - D U D U'),
    SP('Waltz & 6/8', 'Slow Waltz', 3, 2, 'D - - - D U'),
    SP('Ballad', 'Slow Ballad', 4, 2, 'D - - - D - D U'),
    SP('Ballad', 'Gentle Push', 4, 2, 'D - - U - U - -'),
    SP('Ballad', 'Ballad Sixteenths', 4, 4, 'D - - - D - D U D - - - D - D U'),
    SP('Ballad', 'Whole Notes', 4, 1, '>D - - -'),
    SP('Ballad', 'Half Notes', 4, 1, 'D - D -'),
  ];

  // ---------------------------------------------------------------------------
  // Chord progressions (bars split by |, chords in a bar by spaces)
  // ---------------------------------------------------------------------------
  const PG = (genre, name, key, bars, beats = 4) => {
    const b = bars.split('|').map((x) => x.trim().split(/\s+/));
    return { genre, name, key, beats, bars: b, scale: b.map((x) => x.join(' ')).join(' | '), time: TIME_NAME[beats] };
  };
  const PROGS = [
    PG('Pop', 'I–V–vi–IV', 'C', 'C | G | Am | F'),
    PG('Pop', 'vi–IV–I–V', 'C', 'Am | F | C | G'),
    PG('Pop', '50s Doo-Wop (I–vi–IV–V)', 'C', 'C | Am | F | G'),
    PG('Pop', 'I–IV–vi–V', 'G', 'G | C | Em | D'),
    PG('Pop', 'Royal Road (IV–V–iii–vi)', 'C', 'F | G | Em | Am'),
    PG('Pop', 'I–iii–IV–iv', 'C', 'C | Em | F | Fm'),
    PG('Pop', 'Sensitive (vi–IV–I–V in G)', 'G', 'Em | C | G | D'),
    PG('Pop', 'Two-Chord Vamp', 'D', 'D | D | G | G'),
    PG('Rock', 'I–IV–V', 'E', 'E | A | B | A'),
    PG('Rock', 'I–bVII–IV', 'D', 'D | C | G | D'),
    PG('Rock', 'Mixolydian Vamp', 'A', 'A | G | D | A'),
    PG('Rock', 'Minor Rock (i–VI–VII)', 'E', 'Em | C | D | D'),
    PG('Rock', 'Andalusian', 'A', 'Am | G | F | E'),
    PG('Rock', 'Classic Rock (I–V–IV)', 'G', 'G | D | C | G'),
    PG('Rock', 'Power Chords', 'E', 'E5 | G5 | A5 | C5 D5'),
    PG('Rock', 'Power Ballad', 'C', 'C | G | Am | Em | F | C | F | G'),
    PG('Blues', '12-Bar Blues', 'A', 'A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7'),
    PG('Blues', '12-Bar Quick Change', 'E', 'E7 | A7 | E7 | E7 | A7 | A7 | E7 | E7 | B7 | A7 | E7 | B7'),
    PG('Blues', 'Minor Blues', 'A', 'Am | Am | Am | Am | Dm | Dm | Am | Am | E7 | Dm | Am | E7'),
    PG('Blues', '8-Bar Blues', 'C', 'C | G7 | F | F7 | C | G7 | C | G7'),
    PG('Blues', 'Jazz Blues', 'F', 'F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7'),
    PG('Jazz', 'ii–V–I', 'C', 'Dm7 | G7 | Cmaj7 | Cmaj7'),
    PG('Jazz', 'Minor ii–V–i', 'A', 'Bm7b5 | E7 | Am7 | Am7'),
    PG('Jazz', 'I–vi–ii–V Turnaround', 'C', 'Cmaj7 | A7 | Dm7 | G7'),
    PG('Jazz', 'Circle Of Fourths', 'C', 'Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 | Dm7 | G7 | Cmaj7'),
    PG('Jazz', 'Rhythm Changes (A)', 'Bb', 'Bb G7 | Cm7 F7 | Bb G7 | Cm7 F7 | Bb Bb7 | Eb Ebm | Bb F7 | Bb'),
    PG('Folk', 'I–IV–I–V', 'G', 'G | C | G | D'),
    PG('Folk', 'Three-Chord Song', 'D', 'D | G | A | D'),
    PG('Folk', 'Celtic (I–bVII)', 'D', 'D | C | G | D'),
    PG('Folk', 'Folk Waltz', 'G', 'G | C | D | G', 3),
    PG('Folk', 'Dorian Vamp', 'A', 'Am | D | Am | D'),
    PG('Country', 'I–IV–V–I', 'G', 'G | C | D | G'),
    PG('Country', 'Eight-Bar Country', 'G', 'G | G | C | C | D | D | G | G'),
    PG('Country', 'Country Waltz', 'C', 'C | F | G7 | C', 3),
    PG('Country', 'Two-Step', 'A', 'A | D | E | A'),
    PG('Country', 'Secondary Dominant (I–II7–V)', 'G', 'G | A7 | D7 | G'),
    PG('Soul', 'Soul ii–V', 'C', 'Dm7 | G7 | Em7 | Am7'),
    PG('Soul', 'Motown', 'C', 'C | Am | Dm | G7'),
    PG('Soul', 'Gospel Walk-Down (IV–iii–ii–I)', 'C', 'F | Em | Dm | C'),
    PG('Soul', 'Neo-Soul Sevenths', 'D', 'Gmaj7 | F#m7 | Em7 | Dmaj7'),
    PG('Latin', 'Bossa Nova', 'C', 'Dm7 | G7 | Cmaj7 | A7'),
    PG('Latin', 'Flamenco (Andalusian)', 'A', 'Am | G | F | E'),
    PG('Latin', 'Salsa ii–V', 'C', 'Dm7 | G7 | Dm7 | G7'),
    PG('Latin', 'Rumba', 'A', 'Am | Dm | E7 | Am'),
    PG('Latin', 'Cha-Cha', 'C', 'C | G7 | G7 | C'),
    PG('Reggae', 'I–IV Skank', 'G', 'G | C | G | C'),
    PG('Reggae', 'Roots (I–V–vi–IV)', 'A', 'A | E | F#m | D'),
    PG('Reggae', 'Minor Groove', 'A', 'Am | Dm | Am | Dm'),
    PG('Punk', 'Pop-Punk', 'E', 'E | B | C#m | A'),
    PG('Punk', 'Three Chords Fast', 'A', 'A | D | E | D'),
    PG('Gospel', 'Gospel I–IV', 'C', 'C | F | C | G'),
    PG('Gospel', 'Plagal Lift', 'G', 'G | C | G | C Cm'),
    // intros: ways to start, by style
    PG('Intros', 'Pop Intro · I–IV Vamp', 'C', 'C F | C F | C F | G'),
    PG('Intros', 'Rock Intro · Power Riff', 'E', 'E5 | G5 A5 | E5 | D5 A5'),
    PG('Intros', 'Folk Intro · Walk To The Start', 'G', 'G | C | D | D'),
    PG('Intros', 'Blues Intro · From The Five', 'A', 'E7 | D7 | A7 | E7'),
    PG('Intros', 'Jazz Intro · I–vi–ii–V', 'C', 'Cmaj7 A7 | Dm7 G7'),
    PG('Intros', 'Country Intro · Tag', 'G', 'D7 | G | D7 | G'),
    PG('Intros', 'Ballad Intro · Suspended', 'D', 'Dsus4 D | Dsus2 D | Dsus4 D | A'),
    PG('Intros', 'Soul Intro · ii–V Lift', 'C', 'Dm7 | G7 | Cmaj7 | Cmaj7'),
    PG('Intros', 'Reggae Intro · Skank In', 'G', 'G | G | C | D'),
    PG('Intros', 'Latin Intro · Minor Vamp', 'A', 'Am | E7 | Am | E7'),
    // outros: ways to end, by style
    PG('Outros', 'Pop Outro · IV–V–I', 'C', 'F | G | C | C'),
    PG('Outros', 'Rock Outro · bVI–bVII–I', 'E', 'C | D | E | E'),
    PG('Outros', 'Blues Outro · V–IV–I Tag', 'A', 'E7 | D7 | A7 | A7'),
    PG('Outros', 'Jazz Outro · Tritone Ending', 'C', 'Dm7 Db7 | Cmaj7 | Cmaj7 | Cmaj7'),
    PG('Outros', 'Folk Outro · Amen (IV–I)', 'G', 'C | C | G | G'),
    PG('Outros', 'Ballad Outro · Minor Four', 'C', 'F | Fm | C | C'),
    PG('Outros', 'Country Outro · Walk Home', 'G', 'C | D7 | G | G'),
    PG('Outros', 'Soul Outro · Backdoor', 'C', 'Fm | Bb7 | C | C'),
    PG('Outros', 'Latin Outro · Picardy', 'A', 'Dm | E7 | A | A'),
    PG('Outros', 'Punk Outro · Hit And Stop', 'E', 'A | B | E | E'),
  ];
  // the strum each style starts with (Chords)
  const STYLE_STRUM = { Pop: 'Old Faithful', Rock: 'Accented Rock', Blues: 'Shuffle', Jazz: 'Quarter Notes', Folk: 'Thumb And Brush', Country: 'Boom-Chuck', Soul: 'Funk Push', Latin: 'Bossa Nova', Reggae: 'Off-Beat Chops', Punk: 'Punk Downs', Gospel: 'Pop Ballad', Intros: 'Old Faithful', Outros: 'Slow Ballad' };
  // the progressions Strumming offers to strum over
  const STRUM_OVER = ['I–V–vi–IV', 'vi–IV–I–V', '50s Doo-Wop (I–vi–IV–V)', 'I–IV–I–V', 'Three-Chord Song', 'I–IV–V', 'Minor Rock (i–VI–VII)', 'Andalusian', '12-Bar Blues', 'ii–V–I', 'Two-Chord Vamp', 'I–IV Skank'].map((n) => PROGS.find((p) => p.name === n)).filter(Boolean);

  // ---------------------------------------------------------------------------
  // Chord names moved to another key
  // ---------------------------------------------------------------------------
  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const FLAT_KEYS = new Set([5, 10, 3, 8, 1]);                 // F, Bb, Eb, Ab, Db
  function transpose(name, d, toKey) {
    if (!d) return name;
    const names = FLAT_KEYS.has(((toKey % 12) + 12) % 12) ? FLAT : SHARP;
    const mv = (r) => names[((PC[r] + d) % 12 + 12) % 12];
    const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(name);
    if (!m || PC[m[1]] == null) return name;
    return mv(m[1]) + m[2] + (m[3] ? `/${mv(m[3])}` : '');
  }
  const okChord = (n) => { try { return !!C.parseChord(n); } catch (_) { return false; } };

  // ---------------------------------------------------------------------------
  // The window
  // ---------------------------------------------------------------------------
  const INSTS = [['guitar', 'Guitar'], ['guitar7', 'Guitar 7'], ['ukulele', 'Ukulele']];
  function makeChordWindow(cfg) {
    const strumMode = cfg.mode === 'strum';
    const ITEMS = cfg.items, GROUPS = cfg.groups;
    const overlay = h('div', `cl-overlay lk-overlay cp-overlay lk-${cfg.id}`);
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="cl-win" role="dialog" aria-modal="true" aria-label="${cfg.title} Practice">
        <div class="cl-head">
          <span class="cl-title">${cfg.icon}Practice · ${cfg.title}</span>
          <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
        <div class="cl-body">
          <div class="cl-left lk-left">
            <input class="cl-search" type="search" placeholder="${cfg.find}" aria-label="${cfg.find}" maxlength="40" spellcheck="false">
            <div class="lk-genres"></div>
            <div class="cl-results lk-list"></div>
          </div>
          <div class="cl-right lk-right"></div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const $o = (s) => overlay.querySelector(s);
    const list = $o('.lk-list'), right = $o('.lk-right'), search = $o('.cl-search'), genresEl = $o('.lk-genres');
    let genre = 'All', pick = ITEMS[0], seq = [ITEMS[0]], key = null, caret = null;
    let inst = null;                       // null: the song's instrument
    let over = null;                       // Strumming: the progression's name, or 'song'
    let strumName = null;                  // Chords: the strum's name, or null (the style's)
    const prac = { ...L.PRAC_DEFAULTS };
    let learned = new Set();
    E.store.get([cfg.prefsKey, cfg.learnedKey]).then((r) => {
      const p = r && r[cfg.prefsKey];
      if (p) {
        if (GROUPS.includes(p.genre) || p.genre === 'Learned') genre = p.genre;
        L.cleanPrac(p, prac);
        if (INSTS.some(([v]) => v === p.inst)) inst = p.inst;
        if (typeof p.over === 'string' && (p.over === 'song' || STRUM_OVER.some((x) => x.name === p.over))) over = p.over;
      }
      if (Array.isArray(r && r[cfg.learnedKey])) learned = new Set(r[cfg.learnedKey].filter((x) => typeof x === 'string').slice(0, 3000));
    }).catch(() => {});
    const savePrefs = () => E.store.set({ [cfg.prefsKey]: { genre, ...prac, inst, over } }).catch(() => {});
    const saveLearned = () => E.store.set({ [cfg.learnedKey]: [...learned] }).catch(() => {});
    const instNow = () => inst || (['guitar', 'guitar7', 'ukulele'].includes(C.getInstrument()) ? C.getInstrument() : 'guitar');
    const seqName = () => seq.map((x) => x.name).join(' + ');
    // this song's chords, in order (up to 8 bars)
    function songChords() {
      if (!L.songOn() || !C.songChords) return [];
      try { return C.songChords().map((x) => (typeof x === 'string' ? x : x.name)).filter(okChord).slice(0, 8); } catch (_) { return []; }
    }
    const overProg = () => {
      if (over === 'song' && songChords().length) return { name: 'This Song’s Chords', key: null, bars: songChords().map((c) => [c]), song: true };
      return STRUM_OVER.find((x) => x.name === over) || STRUM_OVER[0];
    };
    const songKey = () => (L.songOn() ? L.songRoot() : null);
    const writtenKey = () => (strumMode ? (overProg().song ? null : PC[overProg().key]) : PC[seq[0].key]);
    const keyNow = () => (key != null ? key : (songKey() ?? writtenKey() ?? 0));
    const strumOf = () => {
      if (strumMode) return seq[0];
      const beats = seq[0].beats;
      const want = strumName && STRUMS.find((s) => s.name === strumName && s.beats === beats);
      return want || STRUMS.find((s) => s.name === STYLE_STRUM[seq[0].genre] && s.beats === beats) || STRUMS.find((s) => s.beats === beats) || STRUMS[0];
    };

    // ----- The bars -----
    let work = null, hist = [], fut = [], edited = false, barsEl = null, undoB = null, redoB = null, restartB = null;
    function rebuild() {
      const pat = strumOf();
      const bars = [];
      if (strumMode) {
        const pg = overProg();
        const d = pg.song ? 0 : keyNow() - PC[pg.key];
        seq.forEach((s) => pg.bars.forEach((chs) => bars.push({ chs: chs.map((c) => transpose(c, d, keyNow())), cells: s.cells.slice(), acc: s.acc.slice() })));
      } else {
        seq.forEach((pg) => {
          const d = keyNow() - PC[pg.key];
          pg.bars.forEach((chs) => bars.push({ chs: chs.map((c) => transpose(c, d, keyNow())), cells: pat.cells.slice(), acc: pat.acc.slice() }));
        });
      }
      work = { beats: pat.beats, sub: pat.sub, bars };
      hist = []; fut = []; edited = false;
    }
    const snap = () => JSON.stringify(work.bars);
    function mutate(fn) { hist.push(snap()); if (hist.length > 100) hist.shift(); fut = []; fn(); edited = true; drawBars(); syncEditBtns(); }
    function undo() { if (!hist.length) return; fut.push(snap()); work.bars = JSON.parse(hist.pop()); edited = true; drawBars(); syncEditBtns(); }
    function redo() { if (!fut.length) return; hist.push(snap()); work.bars = JSON.parse(fut.pop()); edited = true; drawBars(); syncEditBtns(); }
    function syncEditBtns() {
      if (undoB) undoB.disabled = !hist.length;
      if (redoB) redoB.disabled = !fut.length;
      if (restartB) restartB.disabled = !edited;
      const note = right.querySelector('.lk-edited');
      if (note) note.hidden = !edited;
    }
    // the strums in time: each stroke strums the bar's chord at that point
    function lineNow() {
      const { beats, sub, bars } = work;
      const events = [];
      bars.forEach((b, m) => {
        const n = b.cells.length;
        b.cells.forEach((v, i) => {
          if (!v) return;
          const ch = b.chs[Math.min(b.chs.length - 1, Math.floor((i * b.chs.length) / n))];
          events.push({ beat: m * beats + i / sub, len: 1 / sub, chord: ch, kind: v, acc: !!b.acc[i], sub, at: { m, i } });
        });
      });
      return { events, beats: bars.length * beats };
    }
    const NEXT = { '': 'D', D: 'U', U: 'X', X: '' };
    function editChords(mi, wrap) {
      const b = work.bars[mi];
      const inp = h('input', 'cl-name cpm-chin');
      inp.value = b.chs.join(' ');
      inp.maxLength = 40;
      inp.setAttribute('aria-label', 'The chords in this bar (two or more: with spaces)');
      wrap.replaceWith(inp);
      inp.focus(); inp.select();
      let done = false;
      const finish = (keep) => {
        if (done) return;
        done = true;
        const chs = inp.value.trim().split(/\s+/).filter(Boolean).slice(0, 4);
        if (keep && chs.length && chs.join(' ') !== b.chs.join(' ')) {
          const bad = chs.filter((c) => !okChord(c));
          if (bad.length) { E.toast(`Not a chord: ${bad.join(', ')}`, true); drawBars(); return; }
          mutate(() => { b.chs = chs; });
        } else drawBars();
      };
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
      inp.addEventListener('blur', () => finish(true));
    }
    function drawBars() {
      if (!barsEl) return;
      barsEl.textContent = '';
      const B = work.bars;
      const labels = ST.countLabels({ beats: work.beats, sub: work.sub, bars: 1 });
      B.forEach((b, mi) => {
        const card = h('div', 'lkm cpm');
        card.draggable = true;
        card.dataset.m = String(mi);
        const head = h('div', 'lkm-head');
        const grip = h('span', 'lkm-grip'); grip.innerHTML = ICONS.grip; grip.title = 'Drag to move this bar';
        head.append(grip, h('span', 'lkm-n', `Bar ${mi + 1}`), h('span', 'lk-sp'));
        const mb = (icon, title, fn, off) => { const x = h('button', 'lkm-b'); x.type = 'button'; x.innerHTML = icon; x.title = title; x.setAttribute('aria-label', title); x.disabled = !!off; x.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); head.appendChild(x); };
        mb(ICONS.left, 'Move this bar left', () => mutate(() => { B.splice(mi - 1, 0, B.splice(mi, 1)[0]); }), mi === 0);
        mb(ICONS.right, 'Move this bar right', () => mutate(() => { B.splice(mi + 1, 0, B.splice(mi, 1)[0]); }), mi === B.length - 1);
        mb(ICONS.dup, 'Repeat this bar (a copy after it)', () => mutate(() => { B.splice(mi + 1, 0, JSON.parse(JSON.stringify(b))); }));
        mb(ICONS.del, 'Delete this bar', () => mutate(() => { B.splice(mi, 1); }), B.length < 2);
        card.appendChild(head);
        const n = b.cells.length;
        const grid = h('div', 'cpm-grid');
        grid.style.gridTemplateColumns = `repeat(${n}, var(--cpm-w))`;
        // the chord names, where each one starts
        const chRow = h('button', 'cpm-chords');
        chRow.type = 'button';
        chRow.title = 'Click to change the chord (two in a bar: type both, like C G)';
        chRow.style.gridColumn = `1 / span ${n}`;
        chRow.style.gridTemplateColumns = `repeat(${n}, var(--cpm-w))`;
        b.chs.forEach((c, j) => { const s = h('span', 'cpm-ch', c); s.style.gridColumn = `${Math.floor((j * n) / b.chs.length) + 1} / span ${Math.max(1, Math.floor(n / b.chs.length))}`; s.dataset.j = String(j); chRow.appendChild(s); });
        chRow.addEventListener('click', () => editChords(mi, chRow));
        grid.appendChild(chRow);
        b.cells.forEach((v, i) => {
          const c = h('button', `cpm-cell${v ? '' : ' rest'}${b.acc[i] ? ' acc' : ''}${i % work.sub === 0 ? ' beat' : ''}`);
          c.type = 'button';
          c.dataset.m = String(mi); c.dataset.i = String(i);
          c.innerHTML = `<span class="cpm-acc">${b.acc[i] && v ? '>' : ''}</span><span class="cpm-g">${v ? ST.glyphSvg(v) : ''}</span><span class="cpm-count">${labels[i] || ''}</span>`;
          c.title = `${{ D: 'Down', U: 'Up', X: 'Chuck (muted)', '': 'Rest' }[v]}: click for ${{ D: 'Up', U: 'Chuck', X: 'Rest', '': 'Down' }[v]}; Shift+click to accent it`;
          c.addEventListener('click', (e) => {
            if (e.shiftKey) { if (v) mutate(() => { b.acc[i] = !b.acc[i]; }); return; }
            mutate(() => { b.cells[i] = NEXT[v]; if (!b.cells[i]) b.acc[i] = false; });
          });
          grid.appendChild(c);
        });
        card.appendChild(grid);
        card.addEventListener('dragstart', (e) => { if (e.target !== card) return; e.dataTransfer.setData('text/x-cp-bar', String(mi)); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
        card.addEventListener('dragend', () => { card.classList.remove('dragging'); barsEl.querySelectorAll('.drop-l,.drop-r').forEach((x) => x.classList.remove('drop-l', 'drop-r')); });
        card.addEventListener('dragover', (e) => {
          if (![...e.dataTransfer.types].includes('text/x-cp-bar')) return;
          e.preventDefault();
          const r = card.getBoundingClientRect();
          const after = e.clientX > r.left + r.width / 2;
          card.classList.toggle('drop-r', after); card.classList.toggle('drop-l', !after);
        });
        card.addEventListener('dragleave', () => card.classList.remove('drop-l', 'drop-r'));
        card.addEventListener('drop', (e) => {
          const from = +e.dataTransfer.getData('text/x-cp-bar');
          if (!Number.isInteger(from)) return;
          e.preventDefault();
          const r = card.getBoundingClientRect();
          let to = mi + (e.clientX > r.left + r.width / 2 ? 1 : 0);
          if (from < to) to--;
          if (to === from) { drawBars(); return; }
          mutate(() => { B.splice(to, 0, B.splice(from, 1)[0]); });
        });
        barsEl.appendChild(card);
      });
      const add = h('button', 'lkm-add');
      add.type = 'button';
      add.innerHTML = '<span>+</span>Add Bar';
      add.title = 'Add a bar at the end (the last chord, with the strum)';
      add.addEventListener('click', addBar);
      barsEl.appendChild(add);
    }
    function addBar() {
      const last = work.bars[work.bars.length - 1];
      const pat = strumOf();
      mutate(() => { work.bars.push({ chs: [last ? last.chs[last.chs.length - 1] : 'C'], cells: (last ? last.cells : pat.cells).slice(), acc: (last ? last.acc : pat.acc).slice() }); });
    }

    // ----- The list -----
    function renderGenres() {
      genresEl.textContent = '';
      ['All', ...GROUPS, 'Learned'].forEach((g) => {
        const n = g === 'All' ? ITEMS.length : g === 'Learned' ? ITEMS.filter((x) => learned.has(x.name)).length : ITEMS.filter((x) => x.genre === g).length;
        const b = h('button', `lk-genre${g === genre ? ' on' : ''}${g === 'Learned' ? ' learned' : ''}`, g === 'Learned' ? `✓ Learned ${n}` : g);
        b.type = 'button';
        b.title = g === 'Learned' ? `The ${cfg.nounPl} you’ve learned: ${n}` : `${g}: ${n} ${n === 1 ? cfg.noun : cfg.nounPl}`;
        b.addEventListener('click', () => { genre = g; savePrefs(); renderGenres(); renderList(); });
        genresEl.appendChild(b);
      });
    }
    function renderList() {
      list.textContent = '';
      const q = search.value.trim().toLowerCase();
      const shown = ITEMS.filter((x) => (genre === 'All' || x.genre === genre || (genre === 'Learned' && learned.has(x.name))) && (!q || `${x.name} ${x.genre} ${x.scale}`.toLowerCase().includes(q)));
      shown.forEach((x) => {
        const row = h('div', `lk-row-item${x === pick ? ' on' : ''}${seq.includes(x) && x !== pick ? ' in' : ''}`);
        const b = h('button', 'lk-item');
        b.type = 'button';
        const nm = h('span', 'lk-name', x.name);
        if (learned.has(x.name)) { const ck = h('span', 'lk-learnedmark', '✓'); ck.title = 'Learned'; nm.appendChild(ck); }
        b.append(nm, h('span', 'lk-tag', strumMode ? `${x.genre} · ${x.time}` : `${genre === 'All' || genre === 'Learned' ? `${x.genre} · ` : ''}${x.scale}`));
        b.title = `Practice this ${cfg.noun}`;
        b.addEventListener('click', () => { stop(); pick = x; seq = [x]; key = null; renderList(); renderPick(true); });
        const add = h('button', 'lk-add');
        add.type = 'button';
        add.innerHTML = ICONS.combine;
        add.title = `Add after: play “${x.name}” after ${seq.length > 1 ? 'the others' : `“${seq[0].name}”`}`;
        add.setAttribute('aria-label', add.title);
        add.addEventListener('click', () => {
          if (seq.length >= 8) { E.toast(`Up to 8 ${cfg.nounPl} in a row.`); return; }
          if (x.beats !== seq[0].beats || (strumMode && x.sub !== seq[0].sub)) { E.toast(`Only ${cfg.nounPl} in the same time (${seq[0].time}${strumMode ? `, the same steps a beat` : ''}) can go after each other.`); return; }
          stop(); seq.push(x); renderList(); renderPick(true);
        });
        row.append(b, add);
        list.appendChild(row);
      });
      if (!shown.length) list.appendChild(h('p', 'cl-none', genre === 'Learned' ? `Tick “I Learned It” on a ${cfg.noun} and it shows here.` : `No ${cfg.nounPl} found.`));
    }
    search.addEventListener('input', renderList);
    function learnBox(x, label) {
      const l = h('label', `lk-learn${learned.has(x.name) ? ' on' : ''}`);
      const cb = h('input'); cb.type = 'checkbox'; cb.checked = learned.has(x.name);
      cb.addEventListener('change', () => { if (cb.checked) learned.add(x.name); else learned.delete(x.name); l.classList.toggle('on', cb.checked); saveLearned(); renderGenres(); renderList(); });
      l.append(cb);
      if (label) l.append(h('span', null, label));
      l.title = cb.checked ? 'You’ve learned this one' : 'Tick it when you can play it';
      return l;
    }

    // ----- The player: the strum playing lights up -----
    const player = L.makePlayer({
      prac, save: savePrefs, sound: () => instNow(), getLine: () => lineNow(),
      onNote: (e) => {
        if (!barsEl) return;
        barsEl.querySelectorAll('.play').forEach((x) => x.classList.remove('play'));
        if (!e || !e.at) return;
        const c = barsEl.querySelector(`.cpm-cell[data-m="${e.at.m}"][data-i="${e.at.i}"]`);
        if (c) c.classList.add('play');
        const card = barsEl.querySelectorAll('.cpm')[e.at.m];
        const b = work.bars[e.at.m];
        if (card && b) { const j = Math.min(b.chs.length - 1, Math.floor((e.at.i * b.chs.length) / b.cells.length)); const ch = card.querySelector(`.cpm-ch[data-j="${j}"]`); if (ch) ch.classList.add('play'); }
      },
    });
    const stop = () => player.stop();

    // ----- The right side -----
    function renderPick(fresh) {
      if (fresh || !work) rebuild();
      right.textContent = '';
      const k = keyNow();
      const head = h('div', 'lk-head');
      const top = h('div', 'lk-top');
      if (seq.length === 1) top.append(h('div', 'lk-title', seq[0].name), learnBox(seq[0], 'I Learned It'));
      else {
        const chips = h('div', 'lk-seq');
        seq.forEach((x, n) => {
          const c = h('span', 'lk-chip');
          c.append(learnBox(x, ''), h('span', null, x.name));
          const del = h('button', 'lk-chipx', '×');
          del.type = 'button'; del.title = `Take “${x.name}” out`;
          del.addEventListener('click', () => { stop(); seq.splice(n, 1); pick = seq[0]; renderList(); renderPick(true); });
          c.appendChild(del);
          chips.appendChild(c);
          if (n < seq.length - 1) chips.appendChild(h('span', 'lk-plus', '+'));
        });
        top.appendChild(chips);
      }
      head.appendChild(top);
      const facts = h('div', 'lk-facts');
      const fact = (label, v) => { const f = h('span', 'lk-fact'); f.append(h('b', null, label), document.createTextNode(` ${v}`)); facts.appendChild(f); };
      fact('Style', [...new Set(seq.map((x) => x.genre))].join(', '));
      fact('Time', seq[0].time);
      head.appendChild(facts);
      right.appendChild(head);

      // setup: key · (Strumming: chords to strum over | Chords: the strum) · instrument
      const setRow = h('div', 'lk-card lk-setup');
      const sk = songKey();
      const songProg = strumMode && overProg().song;
      const keySel = selectEl('The key to play it in', KEYS.map((name, i) => [i, `${name}${i === sk ? ' (this song)' : ''}`]), k, (v) => { key = +v; stop(); renderPick(true); });
      if (songProg) { keySel.disabled = true; keySel.title = 'This song’s chords, as they are'; }
      setRow.appendChild(field('Key', keySel));
      if (strumMode) {
        const opts = STRUM_OVER.map((p) => [p.name, `${p.name}: ${p.bars.map((b) => b.join(' ')).join(' ')}`]);
        if (songChords().length) opts.unshift(['song', `This Song’s Chords: ${songChords().join(' ')}`]);
        setRow.appendChild(field('Chords', selectEl('The chords to strum over', opts, songProg ? 'song' : overProg().name, (v) => { over = v; key = null; savePrefs(); stop(); renderPick(true); }), 'lkf-wide'));
      } else {
        const beats = seq[0].beats;
        const opts = STRUMS.filter((s) => s.beats === beats).map((s) => [s.name, s.name, s.genre]);
        setRow.appendChild(field('Strum', selectEl('The strum to play it with', opts, strumOf().name, (v) => { strumName = v; stop(); renderPick(true); }), 'lkf-wide'));
      }
      setRow.appendChild(field('Instrument', selectEl('What you play it on', INSTS, instNow(), (v) => { inst = v; savePrefs(); const was = player.isPlaying(); stop(); if (was) player.start(); })));
      right.appendChild(setRow);

      // the bars
      const box = h('div', 'lk-card lk-barsbox');
      const tools = h('div', 'lk-tools');
      const tb = (icon, label, title, fn) => { const b = h('button', 'lk-tool'); b.type = 'button'; b.innerHTML = `${icon || ''}${label ? `<span>${label}</span>` : ''}`; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); tools.appendChild(b); return b; };
      undoB = tb(ICONS.undo, '', 'Undo', undo);
      redoB = tb(ICONS.redo, '', 'Redo', redo);
      tools.appendChild(h('span', 'lk-tsep'));
      tb('', '+ Bar', 'Add a bar at the end', addBar);
      tools.appendChild(h('span', 'lk-sp'));
      const ed = h('span', 'lk-edited', 'Changed'); ed.hidden = !edited;
      tools.appendChild(ed);
      restartB = tb(ICONS.restart, 'Start Over', `Back to the ${cfg.noun} as it was (Undo brings your changes back)`, () => { const keep = hist.concat([snap()]); rebuild(); hist = keep; drawBars(); syncEditBtns(); });
      box.appendChild(tools);
      barsEl = h('div', 'lk-bars cp-bars');
      barsEl.style.setProperty('--cpm-w', work.sub === 4 ? '22px' : work.sub === 3 ? '26px' : '30px');
      box.appendChild(barsEl);
      barsEl.title = 'Click a stroke to change it (Down → Up → Chuck → Rest); Shift+click accents it. Click a chord name to change it (two chords in a bar: type both, like C G). Each bar has ‹ › to move it, a copy button and the trash, or drag it by its handle.';
      right.appendChild(box);
      drawBars(); syncEditBtns();

      right.appendChild(player.render());

      const acts = h('div', 'lk-acts');
      const ins = h('button', 'cl-btn small lk-ins');
      ins.type = 'button';
      ins.innerHTML = `${ICONS.insed}<span>Insert Into Editor</span>`;
      ins.title = strumMode ? 'Put the chords and the strum (as a picture) in your notes, where your cursor was' : 'Put the chords in your notes, where your cursor was';
      ins.addEventListener('click', insertNotes);
      acts.appendChild(ins);
      right.appendChild(acts);
    }

    // ----- Putting it in your notes -----
    function chordLines() {
      const out = [];
      for (let i = 0; i < work.bars.length; i += 4) {
        out.push(work.bars.slice(i, i + 4).map((b) => b.chs.join(' ').padEnd(Math.max(8, b.chs.join(' ').length + 2))).join('').trimEnd());
      }
      return out;
    }
    async function insertNotes() {
      stop();
      const keyName = KEYS[keyNow()].split('/')[0];
      const lines = [`[${seqName()}${strumMode ? ` · ${work.beats ? ({ 2: '2/4', 3: '3/4', 4: '4/4', 6: '6/8', 12: '12/8' })[work.beats] : ''}` : ''}${strumMode && overProg().song ? '' : ` · ${keyName}`}]`, ...chordLines()];
      overlay.hidden = true;
      caret = E.insertLines(lines, caret);
      if (C.classify) C.classify();
      if (strumMode && ST.insertPattern) {
        // the strum, as a picture: the first bar if they're all the same, else up to 8 bars
        const same = work.bars.every((b) => b.cells.join() === work.bars[0].cells.join() && b.acc.join() === work.bars[0].acc.join());
        const bars = same ? [work.bars[0]] : work.bars.slice(0, 8);
        caret = await ST.insertPattern({ name: seqName().slice(0, 40), beats: work.beats, sub: work.sub, bars: bars.length, cells: bars.flatMap((b) => b.cells), acc: bars.flatMap((b) => b.acc) }, caret, true);
      } else E.toast(`${seqName()} inserted`);
    }

    // ----- Open / close -----
    function open() {
      E.closeMenus();
      caret = E.caretRange();
      key = null;
      overlay.hidden = false;
      renderGenres(); renderList(); renderPick(true);
      search.focus({ preventScroll: true });
    }
    function close() { stop(); overlay.hidden = true; }
    $o('.cl-close').addEventListener('click', close);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    overlay.addEventListener('keydown', (e) => {
      if (e.key === ' ' && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); player.toggle(); }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.target.tagName !== 'INPUT' && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.target.tagName !== 'INPUT' && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); redo(); }
      e.stopPropagation();
    });
    document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape' && e.target.tagName !== 'INPUT') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
    E.onVideo(() => { if (!overlay.hidden && !edited) renderPick(true); });
    return { open, close, isOpen: () => !overlay.hidden };
  }

  const CHORDS_ICON = '<svg viewBox="0 0 24 24" class="edicon"><rect x="4" y="3" width="16" height="18" rx="2" class="ln"/><path d="M4 8h16M9.3 3v18M14.7 3v18" class="ln" stroke-width="1.1"/><circle cx="9.3" cy="11" r="1.8"/><circle cx="14.7" cy="15" r="1.8"/></svg>';
  const STRUM_ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M7 3v14M3.5 13.5L7 17l3.5-3.5" class="ln"/><path d="M17 21V7M13.5 10.5L17 7l3.5 3.5" class="ln"/></svg>';
  const chordWin = makeChordWindow({
    mode: 'chords', id: 'chordprac', title: 'Chords', icon: CHORDS_ICON, items: PROGS, groups: [...new Set(PROGS.map((p) => p.genre))],
    noun: 'progression', nounPl: 'progressions', find: 'Find A Progression', prefsKey: 'chordPracPrefs', learnedKey: 'chordPracLearned',
  });
  const strumWin = makeChordWindow({
    mode: 'strum', id: 'strumprac', title: 'Strumming', icon: STRUM_ICON, items: STRUMS, groups: [...new Set(STRUMS.map((p) => p.genre))],
    noun: 'strum', nounPl: 'strums', find: 'Find A Strum', prefsKey: 'strumPracPrefs', learnedKey: 'strumPracLearned',
  });
  window.FretChordPractice = { open: chordWin.open, PROGS, STRUMS, transpose, CHORDS_ICON };
  window.FretStrumPractice = { open: strumWin.open, STRUMS, STRUM_ICON };
})();
