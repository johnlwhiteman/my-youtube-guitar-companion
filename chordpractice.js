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
    SP('Folk', 'Bass-Strum Folk', 4, 2, 'D - U - D U D U'),
    SP('Folk', 'Folk Eighths', 4, 2, 'D D U D U D U U'),
    SP('Rockabilly', 'Slapback Strum', 4, 2, '>D U >X U >D U >X U'),
    SP('Rockabilly', 'Boom-Chicka', 4, 2, '>D - X U >D - X U'),
    SP('Rockabilly', 'Stop-Time Hits', 4, 2, '>D - - - >D - - -'),
    SP('Rockabilly', 'Train Strum', 12, 1, 'D U U D U U D U U D U U'),
    SP('Rockabilly', 'Swing Shuffle', 12, 1, '>D - U D - U >D - U D - U'),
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
    PG('Folk', 'Folk I–V–vi–IV', 'G', 'G | D | Em | C'),
    PG('Folk', 'Modal Folk (i–bVII–bVI–bVII)', 'A', 'Am | G | F | G'),
    PG('Rockabilly', 'Rockabilly 12-Bar', 'E', 'E | E | E | E | A | A | E | E | B7 | A | E | B7'),
    PG('Rockabilly', 'Bop (I–vi–IV–V)', 'A', 'A | F#m | D | E'),
    PG('Rockabilly', 'Stop-Time Breaks', 'E', 'E | E | A | B7'),
    PG('Rockabilly', 'Rockabilly Sixth Vamp', 'E', 'E E6 | E E6 | A A6 | B7'),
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
  const STYLE_STRUM = { Rockabilly: 'Boom-Chicka', Pop: 'Old Faithful', Rock: 'Accented Rock', Blues: 'Shuffle', Jazz: 'Quarter Notes', Folk: 'Thumb And Brush', Country: 'Boom-Chuck', Soul: 'Funk Push', Latin: 'Bossa Nova', Reggae: 'Off-Beat Chops', Punk: 'Punk Downs', Gospel: 'Pop Ballad', Intros: 'Old Faithful', Outros: 'Slow Ballad' };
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
  // The window: Practice ▸ Strumming (strums and chord progressions together)
  // ---------------------------------------------------------------------------
  const INSTS = [['guitar', 'Guitar'], ['guitar7', 'Guitar 7'], ['ukulele', 'Ukulele']];
  const TIMES = [[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8'], [12, '12/8']];
  const SONG = { name: 'This Song’s Chords', genre: 'This Song', key: null, song: true };
  const ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M7 3v14M3.5 13.5L7 17l3.5-3.5" class="ln"/><path d="M17 21V7M13.5 10.5L17 7l3.5 3.5" class="ln"/><circle cx="7" cy="20.5" r="2" class="dot root"/><circle cx="17" cy="3.5" r="2" class="dot"/></svg>';
  const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
  const styleStrum = (genre, beats) => STRUMS.find((s) => s.name === STYLE_STRUM[genre] && s.beats === beats) || STRUMS.find((s) => s.beats === beats) || STRUMS[0];

  const overlay = h('div', 'cl-overlay lk-overlay cp-overlay lk-strumprac');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win" role="dialog" aria-modal="true" aria-label="Strumming Practice">
      <div class="cl-head">
        <span class="cl-title">${ICON}Practice · Strumming</span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="cl-body">
        <div class="cl-left lk-left">
          <div class="cl-seg lk-modes" role="tablist"><button type="button" data-mode="0" class="on">Strums</button><button type="button" data-mode="1">Chords</button></div>
          <input class="cl-search" type="search" placeholder="Find A Strum" aria-label="Find A Strum" maxlength="40" spellcheck="false">
          <div class="lk-genres"></div>
          <button type="button" class="lk-pathbtn" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 19h4v-4h4v-4h4V7h4"/><circle cx="4" cy="19" r="1.4" class="fill"/></svg><span>Learning Path</span></button>
          <div class="cl-results lk-list"></div>
        </div>
        <div class="cl-right lk-right"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  const list = $o('.lk-list'), right = $o('.lk-right'), search = $o('.cl-search'), genresEl = $o('.lk-genres');
  // how hard (for the learning paths): strums by speed, chucks, off-beats; progressions by their chords
  const strumScore = (x) => (x.sub === 4 ? 2 : 0) + (x.beats >= 6 ? 1 : 0) + (x.cells.includes('X') ? 1 : 0) + (x.acc.some(Boolean) ? 0.3 : 0) + (x.cells[0] ? 0 : 1) + x.cells.filter((c, i) => c && i % x.sub).length * 0.15;
  const progScore = (x) => {
    const chs = [...new Set(x.bars.flat())];
    return chs.length * 0.3 + chs.filter((c) => /7|9|dim|b5|sus|maj|m7/.test(c)).length * 0.4 + chs.filter((c) => /^(F|Bm|Bb|Eb|F#|C#|G#|Ab|Db)/.test(c)).length * 0.5 + (x.bars.length > 8 ? 1 : 0) + (x.bars.some((b) => b.length > 1) ? 1 : 0);
  };
  const LISTS = [
    { label: 'Strums', items: STRUMS, groups: [...new Set(STRUMS.map((p) => p.genre))], find: 'Find A Strum', noun: 'strum', nounPl: 'strums', score: strumScore },
    { label: 'Chords', items: PROGS, groups: [...new Set(PROGS.map((p) => p.genre))], find: 'Find A Progression', noun: 'progression', nounPl: 'progressions', score: progScore },
  ];
  let pathOn = false;
  let mode = 0, genre = 'All', key = null, caret = null, inst = null;
  let strum = STRUMS[0], strumChosen = false;
  let segs = [{ prog: PROGS[0], strum }];     // the line: a progression with a strum, plus any after it
  const prac = { ...L.PRAC_DEFAULTS };
  let learned = new Set(), seen = new Set();
  E.store.get(['strumPracPrefs', 'strumPracLearned', 'chordPracLearned', 'strumSeen']).then((r) => {
    const p = r && r.strumPracPrefs;
    if (p) {
      L.cleanPrac(p, prac);
      if (INSTS.some(([v]) => v === p.inst)) inst = p.inst;
      if (p.mode === 0 || p.mode === 1) mode = p.mode;
    }
    ['strumPracLearned', 'chordPracLearned'].forEach((k) => { if (Array.isArray(r && r[k])) r[k].forEach((x) => typeof x === 'string' && learned.add(x)); });
    if (Array.isArray(r && r.strumSeen)) r.strumSeen.forEach((x) => typeof x === 'string' && seen.add(x));
  }).catch(() => {});
  const savePrefs = () => E.store.set({ strumPracPrefs: { ...prac, inst, mode } }).catch(() => {});
  const saveLearned = () => E.store.set({ strumPracLearned: [...learned] }).catch(() => {});
  const saveSeen = () => { clearTimeout(saveSeen.t); saveSeen.t = setTimeout(() => E.store.set({ strumSeen: [...seen].slice(-3000) }).catch(() => {}), 400); };
  const instNow = () => inst || (['guitar', 'guitar7', 'ukulele'].includes(C.getInstrument()) ? C.getInstrument() : 'guitar');
  function songChords() {
    if (!L.songOn() || !C.songChords) return [];
    try { return C.songChords().map((x) => (typeof x === 'string' ? x : x.name)).filter(okChord).slice(0, 8); } catch (_) { return []; }
  }
  const barsOf = (prog) => (prog.song ? songChords().map((c) => [c]) : prog.bars);
  const songKey = () => (L.songOn() ? L.songRoot() : null);
  const firstKey = () => { const p = segs.find((x) => !x.prog.song); return p ? PC[p.prog.key] : null; };
  const keyNow = () => (key != null ? key : (songKey() ?? firstKey() ?? 0));
  const allSong = () => segs.every((x) => x.prog.song);
  const titleOf = () => segs.map((x) => `${x.prog.name} · ${x.strum.name}`).join(' + ');

  // ----- The bars -----
  let work = null, hist = [], fut = [], edited = false, barsEl = null, chartsEl = null, undoB = null, redoB = null, restartB = null;
  function rebuild() {
    const bars = [];
    segs.forEach((sg) => {
      const d = sg.prog.song ? 0 : keyNow() - PC[sg.prog.key];
      barsOf(sg.prog).forEach((chs) => bars.push({ chs: chs.map((c) => transpose(c, d, keyNow())), cells: sg.strum.cells.slice(), acc: sg.strum.acc.slice(), beats: sg.strum.beats, sub: sg.strum.sub }));
    });
    work = { bars };
    hist = []; fut = []; edited = false;
    loadOn();
  }
  // The looper plays only the bars that are on (the first to start with), remembered for each line
  let barsOn = {};
  E.store.get('strumBarsOn').then((r) => { const m = r && r.strumBarsOn; if (m && typeof m === 'object') barsOn = m; if (work && !edited) { loadOn(); if (!overlay.hidden) drawBars(); } }).catch(() => {});
  const onKey = () => titleOf();
  function loadOn() {
    const saved = barsOn[onKey()];
    work.on = work.bars.map((_, i) => (Array.isArray(saved) ? saved.includes(i) : i === 0));
    if (!work.on.some(Boolean)) work.on[0] = true;
  }
  function saveOn() {
    barsOn[onKey()] = work.on.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    E.store.set({ strumBarsOn: barsOn }).catch(() => {});
  }
  function fitOn() { work.on = work.bars.map((_, i) => !!work.on[i]); if (!work.on.some(Boolean)) work.on[0] = true; }
  const snap = () => JSON.stringify(work.bars);
  function mutate(fn) {
    hist.push(snap()); if (hist.length > 100) hist.shift(); fut = [];
    const was = new Map(work.bars.map((b, i) => [b, work.on[i]]));
    fn();
    work.on = work.bars.map((b) => !!was.get(b));             // bars keep on / off as they move; new ones are off
    if (!work.on.some(Boolean)) work.on[0] = true;
    saveOn();
    edited = true; drawBars(); syncEditBtns();
  }
  function undo() { if (!hist.length) return; fut.push(snap()); work.bars = JSON.parse(hist.pop()); fitOn(); edited = true; drawBars(); syncEditBtns(); }
  function redo() { if (!fut.length) return; hist.push(snap()); work.bars = JSON.parse(fut.pop()); fitOn(); edited = true; drawBars(); syncEditBtns(); }
  function syncEditBtns() {
    if (undoB) undoB.disabled = !hist.length;
    if (redoB) redoB.disabled = !fut.length;
    if (restartB) restartB.disabled = !edited;
    const note = right.querySelector('.lk-edited');
    if (note) note.hidden = !edited;
  }
  const chordAt = (b, i) => b.chs[Math.min(b.chs.length - 1, Math.floor((i * b.chs.length) / b.cells.length))];
  function lineNow() {
    const events = [];
    let at = 0;
    work.bars.forEach((b, m) => {
      if (!work.on[m]) return;
      b.cells.forEach((v, i) => { if (v) events.push({ beat: at + i / b.sub, len: 1 / b.sub, chord: chordAt(b, i), kind: v, acc: !!b.acc[i], sub: b.sub, at: { m, i } }); });
      at += b.beats;
    });
    return { events, beats: at };
  }
  const NEXT = { '': 'D', D: 'U', U: 'X', X: '' };
  function editChords(mi, el) {
    const b = work.bars[mi];
    const inp = h('input', 'cl-name ug-chin');
    inp.value = b.chs.join(' ');
    inp.maxLength = 40;
    inp.setAttribute('aria-label', 'The chords in this bar (two or more: with spaces)');
    el.replaceWith(inp);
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
  // like a strumming chart: the chords over a row of arrows, the beats spaced apart, a bar line after each bar
  function drawBars() {
    if (!barsEl) return;
    barsEl.textContent = '';
    const B = work.bars;
    B.forEach((b, mi) => {
      const bar = h('div', `ugb${work.on[mi] ? '' : ' off'}`);
      bar.draggable = true;
      const tools = h('div', 'ugb-tools');
      const mb = (icon, title, fn, off) => { const x = h('button', 'ugb-b'); x.type = 'button'; x.innerHTML = icon; x.title = title; x.setAttribute('aria-label', title); x.disabled = !!off; x.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); tools.appendChild(x); };
      tools.appendChild(h('span', 'ugb-n', String(mi + 1)));
      mb(ICONS.left, 'Move this bar left', () => mutate(() => { B.splice(mi - 1, 0, B.splice(mi, 1)[0]); }), mi === 0);
      mb(ICONS.right, 'Move this bar right', () => mutate(() => { B.splice(mi + 1, 0, B.splice(mi, 1)[0]); }), mi === B.length - 1);
      mb(ICONS.dup, 'Repeat this bar (a copy after it)', () => mutate(() => { B.splice(mi + 1, 0, JSON.parse(JSON.stringify(b))); }));
      mb(ICONS.del, 'Delete this bar', () => mutate(() => { B.splice(mi, 1); }), B.length < 2);
      bar.appendChild(tools);
      const n = b.cells.length;
      const cols = b.cells.map((_, i) => `${i && i % b.sub === 0 ? '8px ' : ''}var(--ug-w)`).join(' ');
      const chRow = h('button', 'ug-chords');
      chRow.type = 'button';
      chRow.title = 'Click to change the chord (two in a bar: type both, like C G)';
      b.chs.forEach((c, j) => { const s = h('span', 'ug-ch', c); s.dataset.j = String(j); s.style.left = `${(Math.floor((j * n) / b.chs.length) / n) * 100}%`; chRow.appendChild(s); });
      chRow.addEventListener('click', () => editChords(mi, chRow));
      const row = h('div', 'ug-row');
      row.style.gridTemplateColumns = cols;
      b.cells.forEach((v, i) => {
        const c = h('button', `ug-cell${v ? ` ug-${v}` : ' rest'}${b.acc[i] ? ' acc' : ''}`);
        c.type = 'button';
        c.dataset.m = String(mi); c.dataset.i = String(i);
        c.innerHTML = `<span class="ug-acc">${b.acc[i] && v ? '>' : ''}</span>${v ? ST.glyphSvg(v) : '<span class="ug-dot"></span>'}`;
        c.title = `${{ D: 'Down', U: 'Up', X: 'Chuck (muted)', '': 'Rest' }[v]}: click for ${{ D: 'Up', U: 'Chuck', X: 'Rest', '': 'Down' }[v]}; Shift+click to accent it`;
        c.addEventListener('click', (e) => {
          if (e.shiftKey) { if (v) mutate(() => { b.acc[i] = !b.acc[i]; }); return; }
          mutate(() => { b.cells[i] = NEXT[v]; if (!b.cells[i]) b.acc[i] = false; });
        });
        row.appendChild(c);
      });
      bar.append(chRow, row);
      bar.addEventListener('dragstart', (e) => { if (e.target !== bar) return; e.dataTransfer.setData('text/x-ug-bar', String(mi)); e.dataTransfer.effectAllowed = 'move'; bar.classList.add('dragging'); });
      bar.addEventListener('dragend', () => { bar.classList.remove('dragging'); barsEl.querySelectorAll('.drop-l,.drop-r').forEach((x) => x.classList.remove('drop-l', 'drop-r')); });
      bar.addEventListener('dragover', (e) => {
        if (![...e.dataTransfer.types].includes('text/x-ug-bar')) return;
        e.preventDefault();
        const r = bar.getBoundingClientRect();
        const after = e.clientX > r.left + r.width / 2;
        bar.classList.toggle('drop-r', after); bar.classList.toggle('drop-l', !after);
      });
      bar.addEventListener('dragleave', () => bar.classList.remove('drop-l', 'drop-r'));
      bar.addEventListener('drop', (e) => {
        const from = +e.dataTransfer.getData('text/x-ug-bar');
        if (!Number.isInteger(from)) return;
        e.preventDefault();
        const r = bar.getBoundingClientRect();
        let to = mi + (e.clientX > r.left + r.width / 2 ? 1 : 0);
        if (from < to) to--;
        if (to === from) { drawBars(); return; }
        mutate(() => { B.splice(to, 0, B.splice(from, 1)[0]); });
      });
      barsEl.appendChild(bar);
    });
    const add = h('button', 'ugb-add', '+');
    add.type = 'button';
    add.title = 'Add a bar at the end (the last chord, with the strum)';
    add.addEventListener('click', addBar);
    barsEl.appendChild(add);
    drawOn();
    drawCharts();
  }
  let onBox = null;
  function drawOn() {
    if (!onBox) return;
    onBox.textContent = '';
    const lb = h('span', 'lk-onlbl', 'Loop'); lb.title = 'The bars the looper plays: click a number to turn that bar on or off';
    onBox.appendChild(lb);
    work.bars.forEach((_, mi) => {
      const b = h('button', `lk-onb${work.on[mi] ? ' on' : ''}`, String(mi + 1));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(!!work.on[mi]));
      b.title = work.on[mi] ? `Bar ${mi + 1} plays: click to leave it out` : `Bar ${mi + 1} is left out: click to play it`;
      b.addEventListener('click', () => {
        if (work.on[mi] && work.on.filter(Boolean).length === 1) { E.toast('At least one bar has to play.'); return; }
        work.on[mi] = !work.on[mi]; saveOn(); drawBars();
      });
      onBox.appendChild(b);
    });
    if (work.bars.length > 1) {
      const all = work.on.every(Boolean);
      const b = h('button', 'lk-onb lk-onall', all ? 'First' : 'All');
      b.type = 'button'; b.title = all ? 'Just the first bar' : 'Play all the bars';
      b.addEventListener('click', () => { work.on = work.bars.map((_, i) => (all ? i === 0 : true)); saveOn(); drawBars(); });
      onBox.appendChild(b);
    }
  }
  function addBar() {
    const last = work.bars[work.bars.length - 1];
    mutate(() => { work.bars.push(last ? { ...JSON.parse(JSON.stringify(last)), chs: [last.chs[last.chs.length - 1]] } : { chs: ['C'], cells: strum.cells.slice(), acc: strum.acc.slice(), beats: strum.beats, sub: strum.sub }); });
  }
  // the chord charts (each chord once, in order), the one playing lit up
  function drawCharts() {
    if (!chartsEl) return;
    chartsEl.textContent = '';
    const names = [...new Set(work.bars.flatMap((b) => b.chs))].slice(0, 12);
    names.forEach((nm) => {
      const cell = h('div', 'cp-chart');
      cell.dataset.ch = nm;
      cell.appendChild(h('div', 'cp-chname', nm));
      let v = null;
      try { v = (C.voicings(nm) || [])[0]; } catch (_) {}
      if (v && C.diagram) cell.appendChild(C.diagram(v, nm));
      else cell.appendChild(h('div', 'cp-nochart', nm));
      chartsEl.appendChild(cell);
    });
  }

  // ----- The list -----
  const LIST = () => LISTS[mode];
  function setMode(i) {
    mode = i; genre = 'All';
    overlay.querySelectorAll('.lk-modes button').forEach((b) => b.classList.toggle('on', +b.dataset.mode === i));
    search.placeholder = LIST().find; search.setAttribute('aria-label', LIST().find);
    savePrefs(); renderGenres(); renderList();
  }
  overlay.querySelectorAll('.lk-modes button').forEach((b) => b.addEventListener('click', () => setMode(+b.dataset.mode)));
  function renderGenres() {
    genresEl.textContent = '';
    const items = LIST().items;
    ['All', ...LIST().groups, 'Learned'].forEach((g) => {
      const n = g === 'All' ? items.length : g === 'Learned' ? items.filter((x) => learned.has(x.name)).length : items.filter((x) => x.genre === g).length;
      const b = h('button', `lk-genre${g === genre ? ' on' : ''}${g === 'Learned' ? ' learned' : ''}`, g === 'Learned' ? '✓ Learned' : g);
      b.type = 'button';
      b.addEventListener('click', () => { genre = g; renderGenres(); renderList(); });
      genresEl.appendChild(b);
    });
  }
  const isOn = (x) => (mode === 0 ? segs.some((s) => s.strum === x) : segs.some((s) => s.prog === x));
  function choose(x) {
    if (mode === 0) { strum = x; strumChosen = true; segs = segs.map((s) => ({ ...s, strum: x })); }
    else {
      const st = strumChosen && strum.beats === x.beats ? strum : styleStrum(x.genre, x.beats);
      strum = st; segs = [{ prog: x, strum: st }]; key = null;
    }
  }
  const pathBtn = $o('.lk-pathbtn');
  pathBtn.addEventListener('click', () => { pathOn = !pathOn; pathBtn.setAttribute('aria-pressed', String(pathOn)); pathBtn.classList.toggle('on', pathOn); renderList(); });
  function renderList() {
    list.textContent = '';
    if (pathOn && L.pathView) {
      const pickIt = (x) => { stop(); choose(x); renderList(); renderPick(true); };
      list.appendChild(L.pathView({
        groups: LIST().groups, items: LIST().items, genre, score: LIST().score, learned, seen, noun: LIST().noun, nounPl: LIST().nounPl,
        current: (x) => isOn(x),
        onGenre: (g) => { genre = g; renderGenres(); renderList(); },
        onPick: pickIt,
        onPlay: (x) => { if (!isOn(x)) pickIt(x); player.start(); },
      }));
      return;
    }
    const q = search.value.trim().toLowerCase();
    const shown = LIST().items.filter((x) => (genre === 'All' || x.genre === genre || (genre === 'Learned' && learned.has(x.name))) && (!q || `${x.name} ${x.genre} ${x.scale}`.toLowerCase().includes(q)));
    shown.forEach((x) => {
      const row = h('div', `lk-row-item${isOn(x) ? ' on' : ''}${seen.has(x.name) ? ' seen' : ''}`);
      const b = h('button', 'lk-item');
      b.type = 'button';
      const nm = h('span', 'lk-name', x.name);
      if (learned.has(x.name)) { const ck = h('span', 'lk-learnedmark', '✓'); ck.title = 'Learned'; nm.appendChild(ck); }
      else if (seen.has(x.name)) { const ey = h('span', 'lk-seenmark'); ey.innerHTML = EYE; ey.title = 'You’ve seen this one'; nm.appendChild(ey); }
      b.append(nm, h('span', 'lk-tag', mode === 0 ? `${x.genre} · ${x.time} · ${x.cells.map((c) => c || '·').join('')}` : `${genre === 'All' || genre === 'Learned' ? `${x.genre} · ` : ''}${x.scale}`));
      b.title = `Practice this ${LIST().noun} (double-click: play it)`;
      b.addEventListener('click', () => { if (isOn(x) && segs.length === 1) return; stop(); choose(x); renderList(); renderPick(true); });
      b.addEventListener('dblclick', (e) => { e.preventDefault(); if (!isOn(x)) { stop(); choose(x); renderList(); renderPick(true); } player.start(); });
      const add = h('button', 'lk-add');
      add.type = 'button';
      add.innerHTML = ICONS.combine;
      add.title = mode === 0 ? `Add after: the chords again with “${x.name}”` : `Add after: play “${x.name}” after the others`;
      add.setAttribute('aria-label', add.title);
      add.addEventListener('click', () => {
        if (segs.length >= 8) { E.toast('Up to 8 in a row.'); return; }
        stop();
        if (mode === 0) segs.push({ prog: segs[segs.length - 1].prog, strum: x });
        else segs.push({ prog: x, strum: x.beats === strum.beats ? strum : styleStrum(x.genre, x.beats) });
        renderList(); renderPick(true);
      });
      row.append(b, add);
      list.appendChild(row);
    });
    if (!shown.length) list.appendChild(h('p', 'cl-none', genre === 'Learned' ? 'Tick “I Learned It” and it shows here.' : 'None found.'));
  }
  search.addEventListener('input', renderList);
  function learnBox(x, label) {
    const l = h('label', `lk-learn${learned.has(x.name) ? ' on' : ''}`);
    const cb = h('input'); cb.type = 'checkbox'; cb.checked = learned.has(x.name);
    cb.addEventListener('change', () => { if (cb.checked) learned.add(x.name); else learned.delete(x.name); l.classList.toggle('on', cb.checked); saveLearned(); renderGenres(); renderList(); });
    l.append(cb, h('span', null, label));
    l.title = cb.checked ? 'You’ve learned this one' : 'Tick it when you can play it';
    return l;
  }

  // ----- The player: the strum playing lights up, and its chord chart -----
  const player = L.makePlayer({
    prac, save: savePrefs, sound: () => instNow(), getLine: () => lineNow(),
    onNote: (e) => {
      if (!barsEl) return;
      overlay.querySelectorAll('.play').forEach((x) => x.classList.remove('play'));
      if (!e || !e.at) return;
      const c = barsEl.querySelector(`.ug-cell[data-m="${e.at.m}"][data-i="${e.at.i}"]`);
      if (c) c.classList.add('play');
      const bar = barsEl.querySelectorAll('.ugb')[e.at.m];
      const b = work.bars[e.at.m];
      if (bar && b) { const j = Math.min(b.chs.length - 1, Math.floor((e.at.i * b.chs.length) / b.cells.length)); const ch = bar.querySelector(`.ug-ch[data-j="${j}"]`); if (ch) ch.classList.add('play'); }
      if (chartsEl && e.chord) { const ch = [...chartsEl.querySelectorAll('.cp-chart')].find((x) => x.dataset.ch === e.chord); if (ch) ch.classList.add('play'); }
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
    top.appendChild(h('div', 'lk-title', titleOf()));
    const s0 = segs[0];
    // I Learned It: the strum (Strums list) or the chords (Chords list)
    if (mode === 1 && !s0.prog.song) top.appendChild(learnBox(s0.prog, 'I Learned It'));
    else if (mode === 0) top.appendChild(learnBox(s0.strum, 'I Learned It'));
    head.appendChild(top);
    const facts = h('div', 'lk-facts');
    const fact = (label, v) => { const f = h('span', 'lk-fact'); f.append(h('b', null, label), document.createTextNode(` ${v}`)); facts.appendChild(f); };
    fact('Style', [...new Set(segs.flatMap((x) => [x.prog.genre, x.strum.genre]))].join(', '));
    fact('Time', s0.strum.time);
    head.appendChild(facts);
    right.appendChild(head);
    segs.forEach((x) => { seen.add(x.prog.name); seen.add(x.strum.name); });
    saveSeen();

    // setup: key · pitch · time · chords · strum · instrument
    const setRow = h('div', 'lk-card lk-setup');
    const sk = songKey();
    const toKey = (v) => { const was = player.isPlaying(); key = ((v % 12) + 12) % 12; stop(); renderPick(true); if (was) player.start(); };
    const keySel = selectEl('The key to play it in', KEYS.map((name, i) => [i, `${name}${i === sk ? ' (this song)' : ''}`]), k, (v) => toKey(+v));
    if (allSong()) { keySel.disabled = true; keySel.title = 'This song’s chords, as they are'; }
    setRow.appendChild(field('Key', keySel));
    const fk = firstKey();
    const off = fk == null ? 0 : ((k - fk) % 12 + 18) % 12 - 6;
    const pitch = h('span', 'lks lk-pitch');
    const pDown = h('button', 'lks-b', '−'), pUp = h('button', 'lks-b', '+');
    pDown.type = pUp.type = 'button';
    pDown.title = 'Pitch: a half step down'; pUp.title = 'Pitch: a half step up';
    pDown.disabled = pUp.disabled = allSong();
    const pv = h('span', 'lk-pitchv', off ? `${off > 0 ? '+' : '−'}${Math.abs(off)}` : '0');
    pDown.addEventListener('click', () => toKey(k - 1)); pUp.addEventListener('click', () => toKey(k + 1));
    pitch.append(pDown, pv, pUp);
    setRow.appendChild(field('Pitch', pitch));
    setRow.appendChild(field('Time', selectEl('The time signature (the strum changes to one in that time)', TIMES, s0.strum.beats, (v) => {
      const beats = +v;
      if (strum.beats !== beats) { strum = STRUMS.find((s) => s.beats === beats && s.genre === strum.genre) || styleStrum(s0.prog.genre, beats); strumChosen = true; }
      segs = segs.map((x) => ({ ...x, strum })); stop(); renderList(); renderPick(true);
    })));
    const progOpts = [];
    if (songChords().length) progOpts.push(['song', `This Song’s Chords: ${songChords().join(' ')}`]);
    PROGS.forEach((p, i) => progOpts.push([String(i), p.name, p.genre]));
    setRow.appendChild(field('Chords', selectEl('The chords to strum', progOpts, s0.prog.song ? 'song' : String(PROGS.indexOf(s0.prog)), (v) => {
      const prog = v === 'song' ? SONG : PROGS[+v];
      segs = [{ prog, strum }]; key = null; stop(); renderList(); renderPick(true);
    }), 'lkf-wide'));
    const strumOpts = STRUMS.filter((x) => x.beats === s0.strum.beats).map((x) => [x.name, x.name, x.genre]);
    setRow.appendChild(field('Strum', selectEl('The strum', strumOpts, s0.strum.name, (v) => {
      const x = STRUMS.find((y) => y.name === v && y.beats === s0.strum.beats);
      if (!x) return;
      strum = x; strumChosen = true; segs = segs.map((y) => ({ ...y, strum: x })); stop(); renderList(); renderPick(true);
    }), 'lkf-wide'));
    setRow.appendChild(field('Instrument', selectEl('What you play it on', INSTS, instNow(), (v) => { inst = v; savePrefs(); const was = player.isPlaying(); stop(); if (was) player.start(); })));
    right.appendChild(setRow);

    // the bars (like a strumming chart), and the chord charts to the right
    const box = h('div', 'lk-card lk-barsbox');
    const tools = h('div', 'lk-tools');
    const tb = (icon, label, title, fn) => { const b = h('button', 'lk-tool'); b.type = 'button'; b.innerHTML = `${icon || ''}${label ? `<span>${label}</span>` : ''}`; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); tools.appendChild(b); return b; };
    undoB = tb(ICONS.undo, '', 'Undo', undo);
    redoB = tb(ICONS.redo, '', 'Redo', redo);
    tools.appendChild(h('span', 'lk-tsep'));
    tb('', '+ Bar', 'Add a bar at the end', addBar);
    tools.appendChild(h('span', 'lk-tsep'));
    onBox = h('div', 'lk-onbars');
    tools.appendChild(onBox);
    tools.appendChild(h('span', 'lk-sp'));
    const ed = h('span', 'lk-edited', 'Changed'); ed.hidden = !edited;
    tools.appendChild(ed);
    box.appendChild(tools);
    barsEl = h('div', 'ug-bars');
    barsEl.title = 'Click an arrow to change it (Down → Up → Chuck → Rest), Shift+click to accent it; click a chord to change it; point at a bar for ‹ › copy and delete, or drag it.';
    box.appendChild(barsEl);
    const split = h('div', 'lk-split');
    chartsEl = h('div', 'lk-card cp-charts');
    split.append(box, chartsEl);
    right.appendChild(split);
    drawBars(); syncEditBtns();

    right.appendChild(player.render());

    const acts = h('div', 'lk-acts');
    const ins = h('button', 'cl-btn small lk-ins');
    ins.type = 'button';
    ins.innerHTML = `${ICONS.insed}<span>Insert Into Editor</span>`;
    ins.title = 'Put the chords and the strum (as a picture) in your notes, where your cursor was';
    ins.addEventListener('click', insertNotes);
    acts.appendChild(ins);
    right.appendChild(acts);
  }

  // ----- Putting it in your notes -----
  function chordLines() {
    const out = [];
    for (let i = 0; i < work.bars.length; i += 4) out.push(work.bars.slice(i, i + 4).map((b) => b.chs.join(' ').padEnd(Math.max(8, b.chs.join(' ').length + 2))).join('').trimEnd());
    return out;
  }
  async function insertNotes() {
    stop();
    const keyName = KEYS[keyNow()].split('/')[0];
    const b0 = work.bars[0];
    const lines = [`[${titleOf()} · ${TIME_NAME[b0.beats]}${allSong() ? '' : ` · ${keyName}`}]`, ...chordLines()];
    overlay.hidden = true;
    caret = E.insertLines(lines, caret);
    if (C.classify) C.classify();
    if (ST.insertPattern) {
      const same = work.bars.every((b) => b.cells.join() === b0.cells.join() && b.acc.join() === b0.acc.join() && b.beats === b0.beats);
      const bars = same ? [b0] : work.bars.filter((b) => b.beats === b0.beats && b.sub === b0.sub).slice(0, 8);
      caret = await ST.insertPattern({ name: titleOf().slice(0, 40), beats: b0.beats, sub: b0.sub, bars: bars.length, cells: bars.flatMap((b) => b.cells), acc: bars.flatMap((b) => b.acc) }, caret, true);
    }
  }

  // ----- Open / close -----
  function open(o = {}) {
    E.closeMenus();
    caret = E.caretRange();
    key = null;
    overlay.hidden = false;
    if (o.mode === 0 || o.mode === 1) mode = o.mode;
    setMode(mode);
    renderPick(true);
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

  window.FretStrumPractice = { open, STRUMS, PROGS, transpose, STRUM_ICON: ICON };
  window.FretChordPractice = { open: () => open({ mode: 1 }), PROGS, STRUMS, transpose };
})();
