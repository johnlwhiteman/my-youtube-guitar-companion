/* My YouTube Guitar Companion chords: chord lines over lyrics, a fingering library, diagrams.
 *
 * A line made only of chord names (G  D/F#  Em7 …) is a chord line: bold and
 * one point larger, kept in a monospaced font so each chord stays over the
 * lyric below it (like Ultimate Guitar). Hover a chord to see its fingering;
 * the Chords panel on the right shows every chord in the notes.
 *
 * Fingerings: common open/barre shapes first (the easy ones), then every other
 * playable shape found by searching the fretboard (standard tuning, EADGBE).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const editor = document.getElementById('editor');
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';

  // ---------------------------------------------------------------------------
  // Chord names
  // ---------------------------------------------------------------------------
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

  // Chord types: intervals in semitones from the root. "opt" notes may be left out.
  const TYPES = {
    '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], dim: [0, 3, 6], aug: [0, 4, 8],
    sus2: [0, 2, 7], sus4: [0, 5, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
    7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], mmaj7: [0, 3, 7, 11],
    dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], '7sus4': [0, 5, 7, 10], '7sus2': [0, 2, 7, 10],
    add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2], add11: [0, 4, 7, 5], 9: [0, 4, 7, 10, 2],
    maj9: [0, 4, 7, 11, 2], m9: [0, 3, 7, 10, 2], 11: [0, 7, 10, 2, 5], m11: [0, 3, 7, 10, 5],
    13: [0, 4, 7, 10, 9], maj13: [0, 4, 7, 11, 9], m13: [0, 3, 7, 10, 9], '7b9': [0, 4, 7, 10, 1], '7#9': [0, 4, 7, 10, 3],
    '7b5': [0, 4, 6, 10], '7#5': [0, 4, 8, 10], '9sus4': [0, 5, 7, 10, 2], '7#11': [0, 4, 7, 10, 6], 69: [0, 4, 7, 9, 2], m69: [0, 3, 7, 9, 2], maj7b5: [0, 4, 6, 11], 'maj7#11': [0, 4, 7, 11, 6],
  };
  const ALIASES = {
    maj: '', M: 'm', major: '', min: 'm', minor: 'm', '-': 'm', mi: 'm',
    '°': 'dim', o: 'dim', '+': 'aug', '#5': 'aug', 'aug5': 'aug',
    sus: 'sus4', 2: 'sus2', 4: 'sus4', M7: 'm7', Maj7: 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', ma7: 'maj7',
    min7: 'm7', '-7': 'm7', mi7: 'm7', 'm(maj7)': 'mmaj7', mM7: 'mmaj7', minmaj7: 'mmaj7', 'm/maj7': 'mmaj7',
    '°7': 'dim7', o7: 'dim7', 'ø': 'm7b5', 'ø7': 'm7b5', 'm7(b5)': 'm7b5', 'min7b5': 'm7b5',
    '7sus': '7sus4', add2: 'add9', '(add9)': 'add9', madd2: 'madd9', 'm(add9)': 'madd9', M9: 'm9', Maj9: 'maj9',
    min9: 'm9', '-9': 'm9', min6: 'm6', '-6': 'm6', '6/9': 69, '6add9': 69, 'm6/9': 'm69', '+7': '7#5', aug7: '7#5',
    '7(b9)': '7b9', '7(#9)': '7#9', '7-9': '7b9', '7+9': '7#9', M13: 'm13', Maj13: 'maj13', min11: 'm11', '-11': 'm11', min13: 'm13',
    '7(b5)': '7b5', '7-5': '7b5', '7(#5)': '7#5', '7+5': '7#5', 'sus2sus4': 'sus4', 'sus24': 'sus4',
  };
  const ROOT_RE = /^([A-G])(#|b|♯|♭)?/;

  // Standard spelling of a chord type: AM7 → m7 (a capital M means minor here),
  // MAJ7/Maj7 → maj7, MIN7/Min7 → m7, SUS4 → sus4, DIM → dim …
  function fixSuffix(sfx) {
    let x = sfx;
    if (/^(MAJ|Maj|maJ|mAJ)/.test(x)) x = 'maj' + x.slice(3);
    else if (/^(MIN|Min|mIN)/.test(x)) x = 'm' + x.slice(3);
    else if (/^M(?!aj)/.test(x)) x = 'm' + x.slice(1);
    return x.replace(/SUS|Sus/g, 'sus').replace(/DIM|Dim/g, 'dim').replace(/AUG|Aug/g, 'aug').replace(/ADD|Add/g, 'add');
  }
  // The standard way to write a chord, or null if it's already written that way.
  function canonName(raw) {
    const name = String(raw).trim();
    const m = ROOT_RE.exec(name);
    if (!m) return null;
    let rest = name.slice(m[0].length), bass = '';
    const slash = /\/[A-G](#|b)?$/.exec(rest);
    if (slash) { bass = slash[0]; rest = rest.slice(0, -bass.length); }
    const fixed = fixSuffix(rest);
    const out = m[0] + fixed + bass;
    return out !== name && parseChord(out) ? out : null;
  }

  // "D/F#" → { root: 2, bass: 6, type: '', iv: [...], name: 'D/F#' } or null
  function parseChord(raw) {
    const name = String(raw).trim();
    if (!name || name.length > 14) return null;
    const m = ROOT_RE.exec(name);
    if (!m) return null;
    let rest = name.slice(m[0].length);
    let bass = null;
    const slash = /\/([A-G])(#|b|♯|♭)?$/.exec(rest);
    if (slash) {
      bass = (NOTE[slash[1]] + acc(slash[2]) + 12) % 12;
      rest = rest.slice(0, -slash[0].length);
    }
    let type = rest;
    if (!(type in TYPES)) type = ALIASES[type] !== undefined ? String(ALIASES[type]) : null;
    if (type == null && fixSuffix(rest) !== rest) {                 // AMAJ7, ASUS4 …
      const f = fixSuffix(rest);
      type = f in TYPES ? f : ALIASES[f] !== undefined ? String(ALIASES[f]) : null;
    }
    if (type == null || !(type in TYPES)) return null;
    const root = (NOTE[m[1]] + acc(m[2]) + 12) % 12;
    return { name, root, bass, type, iv: TYPES[type], flat: /b|♭/.test(m[2] || '') };
  }
  function acc(a) { return a === '#' || a === '♯' ? 1 : a === 'b' || a === '♭' ? -1 : 0; }

  // Custom chords (made in Tools ▸ Chords): { id, name, frets[6], fingers[6] }
  let customs = [];
  let customNames = new Set();
  const CUSTOM_NAME = /^[^\s<>&"'`]{1,20}$/;
  const isChordName = (n) => !!parseChord(n) || customNames.has(n);

  // A chord line: chord names plus a few markers (|, x2, N.C., -) and spaces.
  const NEUTRAL = /^(\||\|\||-+|\.+|x\d+|\(x\d+\)|\d+x|N\.?C\.?|\(|\)|%|\/)$/i;
  function chordTokens(text) {
    const out = [];
    const re = /\S+/g;
    let mm;
    while ((mm = re.exec(text))) out.push({ text: mm[0], start: mm.index, end: mm.index + mm[0].length });
    return out;
  }
  function cleanToken(t) { return t.replace(/^\(|\)$/g, '').replace(/[,*]+$/, ''); }
  function isChordLine(text) {
    const toks = chordTokens(text.replace(/ /g, ' '));
    if (!toks.length) return false;
    let chords = 0;
    for (const t of toks) {
      if (isChordName(cleanToken(t.text))) chords++;
      else if (!NEUTRAL.test(t.text)) return false;
    }
    return chords > 0;
  }
  // [Verse 1], [Chorus] … with or without a comment after it on the same line ([Verse 2] softly)
  const SECTION_RE = /^[\s\u00a0]*\[[^\]]{1,40}\](?:[\s\u00a0].*)?$/;
  // Strum, Tab and Solo written without brackets (Strum: D DU UDU, Tab 2, Solo:) are labels too (bold)
  let look = 'all';                                   // View ▸ Lyrics Only / Tabs Only (see setLook)
  const LABEL_RE = /^[\s\u00a0]*(?:strum(?:ming)?(?:[\s\u00a0]+pattern)?|tabs?|solo)(?:[\s\u00a0]*\d+)?[\s\u00a0]*(?::.*)?$/i;
  // A tab line: a string name, then |, frets, dashes and techniques (e|-0--3-|)
  const TAB_RE = /^\s*[A-Ga-g][#b]?\s*\|[-\d|hpbrstx\/\\~^().*\s]*$/;

  // ---------------------------------------------------------------------------
  // Fingering library
  //   shape: frets low E → high e ('x' muted); fingers: 0 = none, 1–4.
  // ---------------------------------------------------------------------------
  const EASY = {
    C: [['x32010', '032010'], ['x35553', '013331'], ['8 10 10 9 8 8', '134211']],
    D: [['xx0232', '000132'], ['x54232', '043121'], ['x57775', '013331']],
    E: [['022100', '023100'], ['x76454', '043121'], ['x79997', '013331']],
    F: [['133211', '134211'], ['xx3211', '003211'], ['x87565', '043121']],
    G: [['320003', '210003'], ['320033', '210034'], ['355433', '134211']],
    A: [['x02220', '001230'], ['577655', '134211'], ['x0765x', '004310']],
    B: [['x24442', '012341'], ['799877', '134211']],
    Bb: [['x13331', '012341'], ['688766', '134211']],
    Eb: [['x68886', '013331'], ['xx1343', '001243']],
    Ab: [['466544', '134211'], ['x 11 13 13 13 11', '013331']],
    Db: [['x46664', '012341'], ['9 11 11 10 9 9', '134211']],
    Gb: [['244322', '134211'], ['xx4322', '004211']],
    Cm: [['x35543', '013421'], ['8 10 10 8 8 8', '134111']],
    Dm: [['xx0231', '000231'], ['x57765', '013421']],
    Em: [['022000', '023000'], ['x79987', '013421']],
    Fm: [['133111', '134111'], ['xx3111', '003111']],
    Gm: [['355333', '134111'], ['xx5333', '003111']],
    Am: [['x02210', '002310'], ['577555', '134111']],
    Bm: [['x24432', '013421'], ['799777', '134111']],
    'C#m': [['x46654', '013421'], ['9 11 11 9 9 9', '134111']],
    'F#m': [['244222', '134111'], ['xx4222', '003111']],
    'G#m': [['466444', '134111'], ['xx6444', '003111']],
    Bbm: [['x13321', '013421'], ['688666', '134111']],
    Ebm: [['x68876', '013421'], ['11 13 13 11 11 11', '134111']],
    C7: [['x32310', '032410'], ['x35353', '013141']],
    D7: [['xx0212', '000213'], ['x57575', '013141']],
    E7: [['020100', '020100'], ['022130', '023140']],
    F7: [['131211', '131211'], ['xx3545', '001324']],
    G7: [['320001', '320001'], ['353433', '131211']],
    A7: [['x02020', '002030'], ['x02223', '001234']],
    B7: [['x21202', '021304'], ['x24242', '013141']],
    Cmaj7: [['x32000', '032000'], ['x35453', '013241']],
    Dmaj7: [['xx0222', '000123'], ['x57675', '013241']],
    Emaj7: [['021100', '031200'], ['xx2444', '001333']],
    Fmaj7: [['xx3210', '003210'], ['1x2210', '103420']],
    Gmaj7: [['320002', '320001'], ['3x443x', '103420']],
    Amaj7: [['x02120', '002130'], ['x07654', '004321']],
    Bbmaj7: [['x13231', '013241']],
    Am7: [['x02010', '002010'], ['575555', '131111']],
    Bm7: [['x20202', '010203'], ['x24232', '013141']],
    Dm7: [['xx0211', '000211'], ['x57565', '013121']],
    Em7: [['022030', '012030'], ['020000', '020000']],
    'F#m7': [['242222', '131111'], ['xx4220', '003110']],
    Gm7: [['353333', '131111']],
    Cm7: [['x35343', '013121']],
    Cadd9: [['x32033', '021034'], ['x32030', '032040']],
    Gadd9: [['300203', '200103']],
    Dadd9: [['x5425x', '032140']],
    Csus2: [['x30013', '030014']],
    Dsus2: [['xx0230', '000130']],
    Dsus4: [['xx0233', '000134']],
    Asus2: [['x02200', '001200']],
    Asus4: [['x02230', '001230']],
    Esus4: [['022200', '023400']],
    Gsus4: [['330013', '230014']],
    Csus4: [['x33011', '034011']],
    A7sus4: [['x02030', '002030']],
    D7sus4: [['xx0213', '000214']],
    E7sus4: [['020200', '020300']],
    E5: [['022xxx', '011000'], ['x79xxx', '013000']],
    A5: [['x022xx', '001100'], ['577xxx', '134000']],
    D5: [['xx023x', '000130'], ['x57xxx', '013000']],
    G5: [['355xxx', '134000'], ['3x0033', '200034']],
    C5: [['x355xx', '013400']],
    F5: [['133xxx', '134000']],
    B5: [['x244xx', '013400']],
    'G/B': [['x20003', '010003']],
    'D/F#': [['200232', '100243']],
    'C/G': [['332010', '342010']],
    'C/B': [['x22010', '023010']],
    'Am/G': [['302210', '302410']],
    'F/C': [['x33211', '034211']],
    'Em/B': [['x22000', '012000']],
    'D/A': [['x00232', '000132']],
    'G/F#': [['220003', '120004']],
    Am6: [['x02212', '002314']],
    Dm6: [['xx0201', '000201']],
    E6: [['022120', '023140']],
    A6: [['x02222', '001111']],
    C6: [['x32210', '042310']],
    G6: [['320000', '210000']],
    Bdim: [['x2343x', '012430']],
    Cdim7: [['x3424x', '021310']],
    Bm7b5: [['x2323x', '013240']],
    Caug: [['x32110', '032110']],
    E9: [['020102', '020103']],
    A9: [['x02423', '001312']],
    D9: [['x5455x', '021340']],
  };

  const TUNING = [4, 9, 2, 7, 11, 4]; // E A D G B E (the easy shapes are for this)

  // ---------------------------------------------------------------------------
  // Tunings (MIDI notes, lowest string first). Each song keeps its own.
  // ---------------------------------------------------------------------------
  const STANDARD = [40, 45, 50, 55, 59, 64];
  // Tunings by guitar type (MIDI notes, lowest string first).
  const TUNINGS = [
    { kind: 'guitar', group: 'Standard and drop' },
    { kind: 'guitar', name: 'Standard (E A D G B E)', notes: STANDARD },
    { kind: 'guitar', name: 'Half step down (Eb)', notes: [39, 44, 49, 54, 58, 63] },
    { kind: 'guitar', name: 'Full step down (D standard)', notes: [38, 43, 48, 53, 57, 62] },
    { kind: 'guitar', name: 'C standard', notes: [36, 41, 46, 51, 55, 60] },
    { kind: 'guitar', name: 'Drop D', notes: [38, 45, 50, 55, 59, 64] },
    { kind: 'guitar', name: 'Drop C#', notes: [37, 44, 49, 54, 58, 63] },
    { kind: 'guitar', name: 'Drop C', notes: [36, 43, 48, 53, 57, 62] },
    { kind: 'guitar', name: 'Drop B', notes: [35, 42, 47, 52, 56, 61] },
    { kind: 'guitar', name: 'Double drop D', notes: [38, 45, 50, 55, 59, 62] },
    { kind: 'guitar', name: 'DADGAD', notes: [38, 45, 50, 55, 57, 62] },
    { kind: 'guitar', name: 'All fourths (E A D G C F)', notes: [40, 45, 50, 55, 60, 65] },
    { kind: 'guitar', name: 'New standard (C G D A E G)', notes: [36, 43, 50, 57, 64, 67] },
    { kind: 'guitar', name: 'Nashville (high-strung)', notes: [52, 57, 62, 67, 59, 64] },
    { kind: 'guitar', group: 'Open tunings' },
    { kind: 'guitar', name: 'Open G (D G D G B D)', notes: [38, 43, 50, 55, 59, 62] },
    { kind: 'guitar', name: 'Open D (D A D F# A D)', notes: [38, 45, 50, 54, 57, 62] },
    { kind: 'guitar', name: 'Open E (E B E G# B E)', notes: [40, 47, 52, 56, 59, 64] },
    { kind: 'guitar', name: 'Open A (E A E A C# E)', notes: [40, 45, 52, 57, 61, 64] },
    { kind: 'guitar', name: 'Open C (C G C G C E)', notes: [36, 43, 48, 55, 60, 64] },
    { kind: 'guitar', name: 'Open D minor (D A D F A D)', notes: [38, 45, 50, 53, 57, 62] },
    { kind: 'guitar', name: 'Open G minor (D G D G Bb D)', notes: [38, 43, 50, 55, 58, 62] },
    { kind: 'guitar', name: 'Open C6 (C A C G C E)', notes: [36, 45, 48, 55, 60, 64] },
    // Guitar 7: its own common tunings first, then every 6-string tuning with a low 7th string
    { kind: 'guitar7', group: '7-string tunings' },
    { kind: 'guitar7', name: 'Standard (B E A D G B E)', notes: [35, 40, 45, 50, 55, 59, 64] },
    { kind: 'guitar7', name: 'Drop A (A E A D G B E)', notes: [33, 40, 45, 50, 55, 59, 64] },
    { kind: 'guitar7', name: 'A standard (A D G C F A D)', notes: [33, 38, 43, 48, 53, 57, 62] },
    { kind: 'guitar7', name: 'Drop G (G D G C F A D)', notes: [31, 38, 43, 48, 53, 57, 62] },
    { kind: 'guitar7', name: 'Half step down (Bb Eb Ab Db Gb Bb Eb)', notes: [34, 39, 44, 49, 54, 58, 63] },
    { kind: 'ukulele', name: 'Standard (G C E A)', notes: [67, 60, 64, 69] },
    { kind: 'ukulele', name: 'Low G (G C E A)', notes: [55, 60, 64, 69] },
    { kind: 'ukulele', name: 'D tuning (A D F# B)', notes: [69, 62, 66, 71] },
    { kind: 'ukulele', name: 'Baritone (D G B E)', notes: [50, 55, 59, 64] },
    { kind: 'bass', name: 'Standard (E A D G)', notes: [28, 33, 38, 43] },
    { kind: 'bass', name: 'Drop D (D A D G)', notes: [26, 33, 38, 43] },
    { kind: 'bass', name: '5-string (B E A D G)', notes: [23, 28, 33, 38, 43] },
    { kind: 'bass', name: '6-string (B E A D G C)', notes: [23, 28, 33, 38, 43, 48] },
  ];
  // Guitar 7 also gets every 6-string tuning, with a 7th string a fourth below
  // where the 6th string would be in standard (B for E A D G B E).
  (() => {
    const seen = new Set(TUNINGS.filter((t) => t.kind === 'guitar7' && t.notes).map((t) => t.notes.join(',')));
    const at = TUNINGS.findIndex((t) => t.kind === 'ukulele');
    const add = [{ kind: 'guitar7', group: '6-string tunings' }];
    for (const t of TUNINGS) {
      if (t.kind !== 'guitar' || !t.notes) continue;
      const notes = [t.notes[1] - 10, ...t.notes];
      const key = notes.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      const names = notes.map((m) => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][m % 12]).join(' ');
      add.push({ kind: 'guitar7', name: `${t.name.replace(/ \(.*\)$/, '')} (${names})`, notes });
    }
    TUNINGS.splice(at, 0, ...add);
  })();

  // Guitar types: which tunings they offer, and how they look.
  const INSTRUMENTS = [
    { id: 'guitar', name: 'Guitar', kind: 'guitar', strings: 'steel' },
    { id: 'guitar7', name: 'Guitar 7', kind: 'guitar7', strings: 'steel' },
    { id: 'bass', name: 'Bass', kind: 'bass', strings: 'steel' },
    { id: 'ukulele', name: 'Ukulele', kind: 'ukulele', strings: 'nylon' },
  ];
  let instrument = 'guitar';
  // Capo (per song). Chord names are the shapes you play, counted from the capo:
  // with Capo 2 a G shape sounds as A.
  let capo = 0;
  // Time signature (per song): beats in a bar, as the Strums Editor counts them (6 and 12 are 6/8 and 12/8)
  const TIME_SIGS = [[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8'], [12, '12/8']];
  let timeSig = 4;
  const timeStoreKey = () => `time:${E.getVideo() || '_general'}`;
  const timeName = (b = timeSig) => (TIME_SIGS.find(([x]) => x === b) || [4, '4/4'])[1];
  // The chord a shape sounds as with the capo on (G → A with capo 2); '' with no capo.
  function soundsAs(name) {
    if (!capo) return '';
    const ch = parseChord(name);
    if (!ch) return '';
    const names = ch.flat ? FLAT_NAMES : SHARP_NAMES;
    const m = ROOT_RE.exec(name);
    let rest = name.slice(m[0].length);
    let bass = '';
    const sl = /\/([A-G])(#|b)?$/.exec(rest);
    if (sl) { rest = rest.slice(0, -sl[0].length); bass = '/' + names[(ch.bass + capo) % 12]; }
    return names[(ch.root + capo) % 12] + rest + bass;
  }

  let tuning = STANDARD.slice();
  const tuningKeyOf = (t) => t.join(',');
  const isStandard = () => tuningKeyOf(tuning) === tuningKeyOf(STANDARD);
  const tuningPreset = () => TUNINGS.find((t) => t.notes && tuningKeyOf(t.notes) === tuningKeyOf(tuning)) || null;
  // Strings that aren't low-to-high (ukulele, Nashville): any string can carry the bass.
  const reentrant = () => tuning.some((m, i) => i && m < tuning[i - 1]);
  const NOTE_NAMES = SHARP_NAMES;
  const midiName = (m) => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);
  // String labels for tab: letters, the top one lower-case if it repeats the bottom (e … E).
  function stringNames(t = tuning) {
    const names = t.map((m) => NOTE_NAMES[m % 12]);
    if (names.length > 1 && names[names.length - 1] === names[0]) names[names.length - 1] = names[0].toLowerCase();
    return names;
  }
  const shapeFrets = (s) => (s.includes(' ') ? s.split(' ') : [...s]).map((c) => (c === 'x' || c === 'X' ? -1 : parseInt(c, 10)));
  const shapeFingers = (s) => [...s].map((c) => (/\d/.test(c) ? +c : 0));

  // Enharmonic key for the easy table (A# → Bb, Gb ↔ F#, …).
  function easyFor(ch) {
    const sufFor = (c) => c.name.slice(ROOT_RE.exec(c.name)[0].length);
    const suffix = sufFor(ch).replace(/\/.*$/, '');
    const bassName = ch.bass != null ? ch.name.slice(ch.name.lastIndexOf('/')) : '';
    const keys = [];
    for (const names of [SHARP_NAMES, FLAT_NAMES]) {
      keys.push(names[ch.root] + suffix + bassName);
      if (ch.type !== suffix) keys.push(names[ch.root] + ch.type + bassName);
    }
    for (const k of keys) if (EASY[k]) return EASY[k];
    return [];
  }

  // Finger assignment for a generated shape (barre with finger 1 if needed).
  function assignFingers(frets) {
    const fretted = frets.map((f, i) => ({ f, i })).filter((x) => x.f > 0);
    const fingers = frets.map(() => 0);
    if (!fretted.length) return fingers;
    const minF = Math.min(...fretted.map((x) => x.f));
    const atMin = fretted.filter((x) => x.f === minF);
    let rest = fretted;
    let next = 1;
    if (atMin.length >= 2) {
      const from = atMin[0].i, to = atMin[atMin.length - 1].i;
      const blocked = frets.slice(from, to + 1).some((f) => f === 0);
      if (!blocked) {
        atMin.forEach((x) => { fingers[x.i] = 1; });
        rest = fretted.filter((x) => x.f !== minF);
        next = 2;
      }
    }
    rest.sort((a, b) => a.f - b.f || a.i - b.i);
    for (const x of rest) {
      if (next > 4) return null;
      fingers[x.i] = next++;
    }
    return fingers;
  }

  // Search the neck for playable shapes of a chord in the current tuning.
  function generate(ch) {
    const T = tuning.map((m) => m % 12), n = T.length;
    const tones = new Set(ch.iv.map((i) => (ch.root + i) % 12));
    if (ch.bass != null) tones.add(ch.bass);
    const want = new Set(ch.iv.filter((i, k) => !(ch.iv.length >= 4 && i === 7 && k > 0)).map((i) => (ch.root + i) % 12));
    const lowest = ch.bass != null ? ch.bass : ch.root;
    const minStrings = Math.min(n, ch.iv.length <= 2 ? 2 : Math.min(4, ch.iv.length + 1));
    // Ukulele chords are often played with another note at the bottom: any order is fine.
    const noBass = instrument === 'ukulele' && ch.bass == null;
    const anyBass = reentrant() || noBass;
    const found = new Map();
    for (let s = 1; s <= 12; s++) {
      const opts = T.map((open) => {
        const o = [-1];
        if (s <= 4 && tones.has(open)) o.push(0);
        for (let f = s; f <= s + 3; f++) if (tones.has((open + f) % 12)) o.push(f);
        return o;
      });
      const cur = new Array(n);
      // state: 0 = nothing sounded yet, 1 = sounding, 2 = finished (no gaps allowed)
      const walk = (k, state, fretted) => {
        if (k === n) { if (state) consider(cur.slice(), s); return; }
        for (const f of opts[k]) {
          let st = state;
          if (f < 0) { if (state === 1) st = 2; }
          else {
            if (state === 2) continue;
            if (state === 0 && !anyBass && (T[k] + f) % 12 !== lowest) continue;   // bass note first
            st = 1;
          }
          const fr = fretted + (f > 0 ? 1 : 0);
          if (fr > 6) continue;
          cur[k] = f;
          walk(k + 1, st, fr);
        }
      };
      walk(0, 0, 0);
    }
    function consider(frets, s) {
      const sounded = frets.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0);
      if (sounded.length < minStrings) return;
      if (!frets.some((f) => f === s)) return;                              // belongs to this window
      const pcs = new Set(sounded.map((i) => (T[i] + frets[i]) % 12));
      for (const w of want) if (!pcs.has(w)) return;
      if (anyBass && !noBass) {                                              // lowest pitch must be the bass
        let lo = Infinity, loPc = null;
        for (const i of sounded) { const m = tuning[i] + frets[i]; if (m < lo) { lo = m; loPc = m % 12; } }
        if (loPc !== lowest) return;
      }
      const fingers = assignFingers(frets);
      if (!fingers) return;
      const used = new Set(fingers.filter(Boolean)).size;
      const opens = frets.filter((f) => f === 0).length;
      const fretted = frets.filter((f) => f > 0);
      const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0;
      const score = s * 1.6 + used * 1.2 + span * 0.8 + (n - sounded.length) * 1.1 - opens * 0.6 + (fingers.filter((x) => x === 1).length > 1 ? 1 : 0);
      const key = frets.join(',');
      if (!found.has(key) || found.get(key).score > score) found.set(key, { frets, fingers, score });
    }
    return [...found.values()].sort((a, b) => a.score - b.score).slice(0, 24);
  }

  const cache = new Map();
  // All fingerings for a chord name: easy shapes first, then the rest, then
  // your custom ones with that name (last, so earlier choices keep their place).
  function voicings(name) {
    const key = `${tuningKeyOf(tuning)}|${name}`;
    if (cache.has(key)) return cache.get(key);
    if (cache.size > 400) cache.clear();       // keep it small (another tuning, many chord names)
    const ch = parseChord(name);
    let list = [];
    const std = isStandard();
    if (ch) {
      const easy = std ? easyFor(ch).map(([s, f]) => ({ frets: shapeFrets(s), fingers: shapeFingers(f) })) : [];
      const seen = new Set(easy.map((v) => v.frets.join(',')));
      list = easy.concat(generate(ch).filter((v) => !seen.has(v.frets.join(','))));
    }
    // your custom chords with this name, made for these strings
    const tk = tuningKeyOf(tuning);
    list = list.concat(customs.filter((c) => c.name === name && tuningKeyOf(c.tuning) === tk)
      .map((c) => ({ frets: c.frets.slice(), fingers: c.fingers.slice(), custom: c.id, root: c.root })));
    if (cache.size > 400) cache.clear();
    cache.set(key, list);
    return list;
  }

  // ---------------------------------------------------------------------------
  // Diagram (SVG built with DOM calls; nothing from the notes becomes markup)
  // ---------------------------------------------------------------------------
  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // Left-handed players see everything mirrored (low string on the right).
  let lefty = false;
  // A chord chart: strings across, frets down. Root notes are marked.
  // Chord charts get wider (more room between strings) as the window gets wider:
  // 1.15× in a narrow docked panel, up to 1.5× in a wide window.
  const widthScale = () => Math.round(Math.max(1.15, Math.min(1.5, window.innerWidth / 700)) * 20) / 20;
  function diagram(v, name) {
    const n = v ? v.frets.length : tuning.length;
    const gap = (n > 6 ? 10 : 12) * widthScale(), left = 20, top = 18, fretH = 15, rows = 5;
    const W = left * 2 + (n - 1) * gap + 4, H = 100;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg', role: 'img' });
    if (!v) { const t = el('text', { x: W / 2, y: H / 2, class: 'ch-none', 'text-anchor': 'middle' }, svg); t.textContent = 'No shape'; return svg; }
    const X = (i) => left + (lefty ? n - 1 - i : i) * gap;
    const ch = name ? parseChord(name) : null;
    const rootPc = v.root != null ? v.root : ch ? ch.root : null;
    const T = v.frets.length === tuning.length ? tuning : STANDARD;
    const isRoot = (i, f) => rootPc != null && f >= 0 && (T[i] + f) % 12 === rootPc;
    const fretted = v.frets.filter((f) => f > 0);
    const maxF = fretted.length ? Math.max(...fretted) : 0;
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const base = maxF <= rows ? 1 : minF;
    for (let i = 0; i < n; i++) el('line', { x1: X(i), y1: top, x2: X(i), y2: top + rows * fretH, class: 'ch-str' }, svg);
    for (let r = 0; r <= rows; r++) el('line', { x1: left, y1: top + r * fretH, x2: left + (n - 1) * gap, y2: top + r * fretH, class: r === 0 && base === 1 ? (capo ? 'ch-capo' : 'ch-nut') : 'ch-fret' }, svg);
    // with a capo the shape is counted from it; the fret number shows where it really is
    if (capo && base === 1) { const t = el('text', { x: left - 8, y: top + 3, 'text-anchor': 'end', class: 'ch-base' }, svg); t.textContent = String(capo); }
    if (base > 1) { const t = el('text', { x: left - 8, y: top + fretH * 0.5 + 3, 'text-anchor': 'end', class: 'ch-base' }, svg); t.textContent = String(base + capo); }
    // barre: same finger on several strings at the same fret
    const byFinger = {};
    v.frets.forEach((f, i) => { const fi = v.fingers[i]; if (f > 0 && fi) (byFinger[`${fi}:${f}`] = byFinger[`${fi}:${f}`] || []).push(i); });
    for (const key in byFinger) {
      const ss = byFinger[key];
      if (ss.length < 2) continue;
      const f = +key.split(':')[1];
      const y = top + (f - base + 0.5) * fretH;
      const xs = ss.map(X);
      el('rect', { x: Math.min(...xs) - 5, y: y - 5, width: Math.max(...xs) - Math.min(...xs) + 10, height: 10, rx: 5, class: 'ch-dot' }, svg);
    }
    v.frets.forEach((f, i) => {
      const x = X(i);
      if (f < 0 || f === 0) {
        const t = el('text', { x, y: top - 4, 'text-anchor': 'middle', class: f < 0 ? 'ch-x' : isRoot(i, f) ? 'ch-open root' : 'ch-open' }, svg);
        t.textContent = f < 0 ? '×' : '○';
        return;
      }
      const y = top + (f - base + 0.5) * fretH;
      el('circle', { cx: x, cy: y, r: 5, class: isRoot(i, f) ? 'ch-dot root' : 'ch-dot' }, svg);
      if (v.fingers[i]) {
        const t = el('text', { x, y: y + 3, 'text-anchor': 'middle', class: 'ch-fing' }, svg);
        t.textContent = String(v.fingers[i]);
      }
    });
    return svg;
  }

  function tabSvg(v, name) {
    const n = v.frets.length, t = tuning, names = stringNames(t);
    const ch = name ? parseChord(name) : null;
    const gap = 13, top = 9, W = 84, H = top * 2 + gap * (n - 1), x0 = 16, x1 = W - 4, col = (x0 + x1) / 2 + 4;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cl-tabv' });
    for (let r = 0; r < n; r++) {
      const i = n - 1 - r, y = top + r * gap;
      const nm = el('text', { x: 6, y: y + 3.5, 'text-anchor': 'middle', class: 'cl-tab-str' }, svg); nm.textContent = names[i] || '';
      el('line', { x1: x0, y1: y, x2: x1, y2: y, class: 'cl-tab-line' }, svg);
      const f = v.frets[i];
      const txt = f < 0 ? 'X' : String(f);
      const w = 6 + txt.length * 6.5;
      el('rect', { x: col - w / 2, y: y - 6, width: w, height: 12, class: 'cl-tab-gap' }, svg);
      const root = (v.root != null || ch) && f >= 0 && (t[i] + f) % 12 === (v.root != null ? v.root : ch.root);
      const num = el('text', { x: col, y: y + 4, 'text-anchor': 'middle', class: f < 0 ? 'cl-tab-x' : root ? 'cl-tab-num root' : 'cl-tab-num' }, svg);
      num.textContent = txt;
    }
    el('line', { x1: x0, y1: top, x2: x0, y2: top + gap * (n - 1), class: 'cl-tab-bar' }, svg);
    el('line', { x1: x1, y1: top, x2: x1, y2: top + gap * (n - 1), class: 'cl-tab-bar' }, svg);
    return svg;
  }

  // ---------------------------------------------------------------------------
  // Which fingering each chord uses
  //   • default per chord name (remembered for all notes)
  //   • or its own, for one chord in the text: <span class="fn-chord" data-v="3">G</span>
  // ---------------------------------------------------------------------------
  let prefs = {};
  // Diagrams or Tabs, everywhere chords are shown
  let view = 'diagrams';
  E.store.get('chordView').then((r) => { if (r && (r.chordView === 'tab' || r.chordView === 'diagrams')) { view = r.chordView; renderPanel(); renderBar(); } markViewSwitch(); }).catch(() => {});
  // Diagrams / Tabs switch in the Chords toolbox header
  function markViewSwitch() {
    document.querySelectorAll('.ch-viewsw button').forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
  }
  document.querySelectorAll('.ch-viewsw button').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => setView(b.dataset.view));
  });
  markViewSwitch();
  function setView(v) {
    view = v === 'tab' ? 'tab' : 'diagrams';
    E.store.set({ chordView: view }).catch(() => {});
    renderPanel(); renderBar(); markViewSwitch();
    window.dispatchEvent(new Event('mygc:chordview'));
  }
  E.store.get('chordPrefs').then((r) => { if (r && r.chordPrefs && typeof r.chordPrefs === 'object') prefs = r.chordPrefs; renderPanel(); }).catch(() => {});
  const count = (name) => voicings(name).length;
  const wrapIdx = (name, i) => { const n = count(name) || 1; return ((i % n) + n) % n; };
  const defaultIdx = (name) => wrapIdx(name, prefs[name] | 0);
  function setDefault(name, i) {
    prefs[name] = wrapIdx(name, i);
    if (!prefs[name]) delete prefs[name];
    const keys = Object.keys(prefs);
    if (keys.length > 500) delete prefs[keys[0]];
    E.store.set({ chordPrefs: prefs }).catch(() => {});
    if (typeof renderPanel === 'function') renderPanel();
  }

  // Every chord in the chord lines, with the fingering it uses.
  function occurrences() {
    const out = [];
    editor.querySelectorAll('.fn-chordline').forEach((block) => {
      const nodes = [];
      const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      let n, pos = 0;
      while ((n = w.nextNode())) { nodes.push({ n, from: pos }); pos += n.data.length; }
      const text = nodes.map((x) => x.n.data).join('').replace(/ /g, ' ');
      for (const t of chordTokens(text)) {
        const name = cleanToken(t.text);
        if (!isChordName(name)) continue;
        const at = nodes.find((x) => t.start >= x.from && t.start < x.from + x.n.data.length);
        if (!at) continue;
        const span = at.n.parentElement && at.n.parentElement.closest('span.fn-chord');
        const own = span && block.contains(span) && cleanToken(span.textContent.trim()) === name ? span : null;
        const local = { node: at.n, start: t.start - at.from, end: t.end - at.from };
        const v = own && /^\d{1,2}$/.test(own.dataset.v || '') ? wrapIdx(name, +own.dataset.v) : defaultIdx(name);
        out.push({ name, v, span: own, local });
      }
    });
    return out;
  }

  // A card: name, diagram, ‹ 1/12 › to choose the fingering.
  function fillCard(card, name, idx, onStep, onEdit, all) {
    card.textContent = '';
    const list = voicings(name);
    const head = document.createElement('div');
    head.className = list[idx] && list[idx].custom ? 'ch-name custom' : 'ch-name';
    head.textContent = name;
    if (list[idx] && list[idx].custom) head.title = 'Custom Chord';
    card.appendChild(head);
    if (capo) head.title = `Capo ${capo}: this shape sounds as ${soundsAs(name) || name}`;
    card.appendChild(view === 'tab' && list[idx] ? tabSvg(list[idx], name) : diagram(list[idx], name));
    const nav = document.createElement('div');
    nav.className = 'ch-nav';
    if (list.length > 1) {
      const btn = (label, title, d) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.title = title;
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', (e) => { e.stopPropagation(); onStep(idx + d); });
        return b;
      };
      const num = document.createElement('span');
      num.textContent = `${idx + 1}/${list.length}`;
      nav.append(btn('‹', 'Previous Fingering', -1), num, btn('›', 'Next Fingering', 1));
    } else if (!list.length) {
      nav.textContent = 'Unknown chord';
    }
    card.appendChild(nav);
    // the pop-up: "Apply to All G" once this chord differs from the others with its name
    if (all && all.label) {
      const ap = document.createElement('button');
      ap.type = 'button';
      ap.className = 'ch-applyall';
      ap.textContent = all.label;
      ap.title = all.title || '';
      ap.addEventListener('mousedown', (e) => e.preventDefault());
      ap.addEventListener('click', (e) => { e.stopPropagation(); all.onApply(); });
      card.appendChild(ap);
    }
    if (onEdit) {
      const ed = document.createElement('button');
      ed.type = 'button';
      ed.className = 'ch-edit';
      ed.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg><span>Chords…</span>';
      ed.title = 'Open Chords: pick another chord or fingering (or make your own) for this one';
      ed.addEventListener('mousedown', (e) => e.preventDefault());
      ed.addEventListener('click', (e) => { e.stopPropagation(); onEdit(); });
      card.appendChild(ed);
    }
  }

  // Changed in the notes: save it (and make it undoable).
  const notesChanged = () => editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'formatSetBlockTextDirection' }));

  // Give one chord in the text its own fingering.
  function setOccurrence(occ, i, quiet) {
    const v = wrapIdx(occ.name, i);
    let span = occ.span;
    if (!span) {
      const { node, start, end } = occ.local;
      if (!node.isConnected || end > node.data.length) return null;
      const r = document.createRange();
      r.setStart(node, start); r.setEnd(node, end);
      span = document.createElement('span');
      span.className = 'fn-chord';
      r.surroundContents(span);
    }
    span.dataset.v = String(v);
    if (!quiet) notesChanged();
    return span;
  }

  // ---------------------------------------------------------------------------
  // [Chords] in the notes: a picture of each chord in the song, one image per
  // chord (so each can be moved, copied or deleted like any picture).
  // ---------------------------------------------------------------------------
  const PIC_STYLE = `
    text { stroke: none; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; }
    .ch-str, .ch-fret { stroke: #8a8a86; stroke-width: 1; }
    .ch-nut { stroke: #1b1b1b; stroke-width: 3.5; }
    .ch-capo { stroke: #c27a12; stroke-width: 4.5; stroke-linecap: round; }
    .ch-dot { fill: #2f80ed; stroke: none; }
    .ch-dot.root { fill: #e5484d; }
    .ch-fing { fill: #fff; font-size: 7.5px; font-weight: 700; }
    .ch-open { fill: #1b1b1b; font-size: 9px; }
    .ch-open.root { fill: #e5484d; font-weight: 700; }
    .ch-x { fill: #1b1b1b; font-size: 11px; font-weight: 700; }
    .ch-base { fill: #6b6b66; font-size: 8px; }
    .ch-none { fill: #999; font-size: 10px; }`;
  /** One chord as a picture: its name over its chart, on white (for the notes, print and PDF). */
  function chordPicture(name, v) {
    const list = voicings(name);
    const svg = diagram(list[v] || list[0] || null, name);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const [, , W, H] = (svg.getAttribute('viewBox') || '0 0 104 100').split(/\s+/).map(Number);
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.textContent = PIC_STYLE;
    svg.insertBefore(st, svg.firstChild);
    svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H));
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const k = 2, nameH = 18, w = Math.round(W * 0.82), h = Math.round(H * 0.82);
        const cv = document.createElement('canvas');
        cv.width = w * k; cv.height = (h + nameH) * k;
        const g = cv.getContext('2d');
        g.scale(k, k);
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h + nameH);
        g.fillStyle = '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 13px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        g.fillText(prettyName(name), w / 2, nameH / 2 + 2);
        g.drawImage(img, 0, nameH, w, h);
        resolve({ src: cv.toDataURL('image/png'), width: w, name });
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }
  /** Pictures of the song's chords, in the order they first appear (each shape once). */
  async function chordPictures() {
    const seen = new Map();
    for (const o of occurrences()) { const k = `${o.name}|${o.v}`; if (!seen.has(k)) seen.set(k, o); }
    const out = [];
    for (const { name, v } of seen.values()) { const p = await chordPicture(name, v); if (p) out.push(p); }
    return out;
  }
  const prettyName = (n) => String(n).replace(/#/g, '♯').replace(/b(?=\d|$|\/|m|M|s|a|d)/g, '♭');

  // ---------------------------------------------------------------------------
  // Chord lines in the notes
  // ---------------------------------------------------------------------------
  const blocks = () => editor.querySelectorAll(':scope > p, :scope > div, :scope > h1, :scope > h2, :scope > h3, :scope > blockquote');
  // A comment after a section label ([Verse 2] softly): bold, in the chord lines' font.
  // It's marked once you've moved off the line (so typing isn't disturbed).
  function unwrapComment(sp) {
    const parent = sp.parentNode;
    while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
    sp.remove();
    parent.normalize();
  }
  function sectionComments() {
    editor.querySelectorAll('.fn-seccomment').forEach((sp) => {
      const b = sp.closest('.fn-section');
      if (!b || b.parentElement !== editor) unwrapComment(sp);
    });
    const sel = getSelection();
    const at = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    editor.querySelectorAll(':scope > .fn-section').forEach((b) => {
      if (at && b.contains(at)) return;                        // you're writing on it
      const text = b.textContent;
      const cut = text.indexOf(']') + 1;
      const rest = text.slice(cut);
      const have = b.querySelectorAll('.fn-seccomment');
      if (have.length === 1 && have[0].textContent === rest && rest.trim()) return;
      have.forEach(unwrapComment);
      if (!rest.replace(/\u00a0/g, ' ').trim()) return;
      // the range from just after "]" to the end of the line
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      let n, pos = 0, start = null;
      while ((n = w.nextNode())) {
        if (pos + n.data.length >= cut) { start = { n, off: cut - pos }; break; }
        pos += n.data.length;
      }
      if (!start) return;
      const r = document.createRange();
      r.setStart(start.n, start.off);
      r.setEnd(b, b.childNodes.length);
      const sp = document.createElement('span');
      sp.className = 'fn-seccomment';
      sp.appendChild(r.extractContents());
      r.insertNode(sp);
      b.querySelectorAll('br').forEach((x) => { if (x.parentNode === sp && !x.nextSibling) x.remove(); });
    });
  }
  function classify() {
    let prevChord = false, prevTab = false;
    for (const b of blocks()) {
      const text = b.textContent;
      const isHeading = /^H[1-3]$/.test(b.tagName);
      // An empty line left after a strum pattern (or a new line typed after one) is an ordinary line again.
      if (b.classList.contains('fn-strum') && !text.trim()) { b.classList.remove('fn-strum'); if (!b.classList.length) b.removeAttribute('class'); }
      if (b.classList.contains('fn-strum')) {        // strum lines: "D   D U" isn't a line of D chords
        ['fn-chordline', 'fn-lyric', 'fn-section', 'fn-tab'].forEach((c) => b.classList.remove(c));
        prevChord = false; prevTab = false;
        continue;
      }
      const chord = !isHeading && isChordLine(text);
      const section = !isHeading && !chord && (SECTION_RE.test(text) || LABEL_RE.test(text));
      if (b.classList.contains('fn-chordsbar')) b.classList.remove('fn-chordsbar');   // (an older version's marker)
      // a tab line, or the ticks under a tab (|   |   |)
      const tabLine = !isHeading && !chord && !section && (TAB_RE.test(text) || (prevTab && /^[\s\u00a0|]*\|[\s\u00a0|]*$/.test(text)));
      const lyric = !isHeading && !chord && !section && !tabLine && prevChord && text.trim() !== '';
      const blank = !isHeading && !text.trim() && !b.querySelector('img, hr');   // an empty line (spacing between lines skips these)
      if (b.classList.contains('fn-blank') !== blank) b.classList.toggle('fn-blank', blank);
      if (b.classList.contains('fn-chordline') !== chord) b.classList.toggle('fn-chordline', chord);
      if (b.classList.contains('fn-lyric') !== lyric) b.classList.toggle('fn-lyric', lyric);
      if (b.classList.contains('fn-section') !== section) b.classList.toggle('fn-section', section);
      if (b.classList.contains('fn-tab') !== tabLine) b.classList.toggle('fn-tab', tabLine);
      if (!b.classList.length) b.removeAttribute('class');
      prevChord = chord;
      prevTab = tabLine;
    }
    sectionComments();
    if (look === 'lyrics') markLyrics();
    // Write chords the standard way (AM7 → Am7) once you've moved past them.
    let fixedAny = false;
    const sel = getSelection();
    const caretNode = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    const caretOff = sel.rangeCount ? sel.getRangeAt(0).startOffset : -1;
    editor.querySelectorAll('.fn-chordline').forEach((b) => {
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      let tn;
      while ((tn = w.nextNode())) {
        const toks = chordTokens(tn.data.replace(/\u00a0/g, ' ')).reverse();
        for (const t of toks) {
          if (tn === caretNode && caretOff >= t.start && caretOff <= t.end) continue;   // still typing it
          const core = cleanToken(t.text);
          const fix = canonName(core);
          if (!fix) continue;
          const at = t.start + t.text.indexOf(core);
          tn.replaceData(at, core.length, fix);
          if (tn === caretNode && caretOff > t.end) {
            const r = document.createRange();
            r.setStart(tn, caretOff + fix.length - core.length); r.collapse(true);
            sel.removeAllRanges(); sel.addRange(r);
          }
          fixedAny = true;
        }
      }
    });
    if (fixedAny) notesChanged();
    // A chord marker that no longer holds one chord (edited) goes back to plain text.
    editor.querySelectorAll('span.fn-chord').forEach((sp) => {
      if (sp.closest('.fn-chordline') && isChordName(cleanToken(sp.textContent.trim())) && !/\s/.test(sp.textContent.trim())) return;
      sp.replaceWith(...sp.childNodes);
    });
  }

  let tidyTimer = 0;
  const tidySoon = () => { clearTimeout(tidyTimer); tidyTimer = setTimeout(() => { classify(); renderPanel(); }, 120); };
  new MutationObserver(tidySoon).observe(editor, { childList: true, subtree: true, characterData: true });

  // ---------------------------------------------------------------------------
  // Hover a chord: its fingering pops up to the right. Move onto the card to
  // choose another fingering for that chord; move away and it's gone.
  // ---------------------------------------------------------------------------
  const popover = document.createElement('div');
  popover.className = 'ch-card ch-pop';
  popover.hidden = true;
  document.body.appendChild(popover);
  let popOcc = null, popRect = null, hideTimer = 0;

  function occAt(x, y) {
    const r = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
    if (!r || r.startContainer.nodeType !== Node.TEXT_NODE) return null;
    const node = r.startContainer;
    const block = node.parentElement && node.parentElement.closest('.fn-chordline');
    if (!block || !editor.contains(block)) return null;
    for (const o of occurrences()) {
      if (o.local.node !== node || r.startOffset < o.local.start || r.startOffset > o.local.end) continue;
      const range = document.createRange();
      range.setStart(node, o.local.start); range.setEnd(node, o.local.end);
      const rect = range.getBoundingClientRect();
      if (x < rect.left - 2 || x > rect.right + 2 || y < rect.top - 2 || y > rect.bottom + 2) return null;
      return { occ: o, rect };
    }
    return null;
  }
  let popEdit = null;          // editing the chord right in the pop-up
  let popSticky = false;       // shown on a chord you just renamed (stays put)
  function hidePop() { clearTimeout(hideTimer); popover.hidden = true; popOcc = null; popEdit = null; popSticky = false; popover.classList.remove('editing'); }
  const hidePopSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hidePop, 200); };
  // The same-name chords, last first (so wrapping one doesn't move the ones before it),
  // with the one being pointed at marked.
  function sameName(occ, name = occ.name) {
    const list = occurrences().filter((o) => o.name === name);
    const me = list.find((o) => (occ.span && o.span === occ.span) || (o.local.node === occ.local.node && o.local.start === occ.local.start));
    return { list: list.reverse(), me };
  }
  // The last chord changed with the Chord Editor: its old name, so the others can follow.
  let lastReplace = null;     // { span, from, to, i }
  // Renamed one chord (G → G6): the others with the old name can follow.
  function renameOffer() {
    if (!(lastReplace && popOcc.span && popOcc.span === lastReplace.span && lastReplace.span.isConnected && popOcc.name === lastReplace.to)) return null;
    const { from, to, i } = lastReplace;
    const rest = occurrences().filter((o) => o.name === from).length;
    if (!rest) return null;
    return {
      label: `Change All ${rest} ${from} → ${to}`,
      title: `Change the other ${rest} ${from} chord${rest === 1 ? '' : 's'} in your notes to ${to} (this fingering)`,
      onApply: () => {
        sameName(popOcc, from).list.forEach((o) => replaceOcc(o, to, i, true));
        notesChanged(); renderPanel();
        lastReplace = null;
        E.toast(`All ${from} → ${to}`);
        drawPop();
      },
    };
  }
  function applyAllOffer() {
    const name = popOcc.name;
    // a fingering picked with ‹ ›: the other chords with this name can use it too
    const others = occurrences().filter((o) => o.name === name && !(popOcc.span ? o.span === popOcc.span : (o.local.node === popOcc.local.node && o.local.start === popOcc.local.start)));
    if (!others.length) return null;                       // the only one with this name
    return {
      label: `Apply to All ${name}`,
      title: others.every((o) => o.v === popOcc.v) ? `All ${others.length + 1} ${name} chords already use this fingering (${popOcc.v + 1})` : `Use this fingering (${popOcc.v + 1}) for all ${others.length + 1} ${name} chords in your notes`,
      onApply: () => {
        const v = popOcc.v;
        const { list, me } = sameName(popOcc);
        let mine = null;
        list.forEach((o) => { const sp = setOccurrence(o, v, true); if (o === me) mine = sp; });
        notesChanged();
        if (mine) popOcc = { ...popOcc, span: mine };
        renderPanel();
        E.toast(`All ${name}: fingering ${v + 1}`);
        drawPop();
      },
    };
  }
  function drawPop() {
    fillCard(popover, popOcc.name, popOcc.v, (i) => {
      const span = setOccurrence(popOcc, i);
      if (span) { popOcc = { ...popOcc, span, v: wrapIdx(popOcc.name, i) }; drawPop(); }
      renderPanel();
    }, window.FretChordLib ? () => {
      // Chord Editor: it opens on this chord; what you pick there replaces it here
      const occ = popOcc;
      hidePop();
      window.FretChordLib.open({ insertAfter: { name: occ.name, fn: (name, i) => insertAfterOcc(occ, name, i) }, replace: { name: occ.name, v: occ.v, onPick: (name, i) => {
        const span = replaceOcc(occ, name, i);
        if (span && name !== occ.name) { lastReplace = { span, from: occ.name, to: name, i }; setTimeout(() => reopenOn(span), 50); }
      } } });
    } : null, applyAllOffer());
    const ren = renameOffer();
    if (ren) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ch-applyall ch-renameall';
      b.textContent = ren.label; b.title = ren.title;
      b.addEventListener('mousedown', (ev) => ev.preventDefault());
      b.addEventListener('click', (ev) => { ev.stopPropagation(); ren.onApply(); });
      popover.insertBefore(b, popover.querySelector('.ch-applyall, .ch-edit'));
    }
    // the chart itself: click to change it
    const svg = popover.querySelector('svg.ch-svg');
    const cur = voicings(popOcc.name)[popOcc.v];
    if (svg && cur) { makeEditable(svg, cur, editAt); svg.title = ''; }
    else if (!cur) {
      // a name the library has no shape for: make one
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'ch-applyall'; add.textContent = 'Add to Library';
      add.title = `Make a ${popOcc.name} shape and keep it in your chords (Mine)`;
      add.addEventListener('mousedown', (ev) => ev.preventDefault());
      add.addEventListener('click', (ev) => {
        ev.stopPropagation();
        newEdit(null);
        drawPopEdit();
      });
      popover.insertBefore(add, popover.querySelector('.ch-edit'));
    }
  }

  // ----- Change the chord right on its chart in the pop-up -----
  // Click a fret: a finger there (again: open). Above the nut: open ○ / muted ×.
  // Nothing is renamed for you: it keeps its name unless you pick another name it
  // could be, or type one. A shape the library doesn't have can be added (Mine).
  function chartGeometry(svg, v) {
    const n = v ? v.frets.length : tuning.length;
    const gap = (n > 6 ? 10 : 12) * widthScale(), left = 20, top = 18, fretH = 15, rows = 5;
    const fretted = v ? v.frets.filter((f) => f > 0) : [];
    const maxF = fretted.length ? Math.max(...fretted) : 0;
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const base = maxF <= rows ? 1 : minF;
    const X = (i) => left + (lefty ? n - 1 - i : i) * gap;
    return { n, gap, top, fretH, rows, base, X };
  }
  // Clickable spots over a chart (the one the pop-up drew)
  function makeEditable(svg, v, onSet) {
    const g = chartGeometry(svg, v);
    for (let i = 0; i < g.n; i++) {
      const x = g.X(i);
      const topHit = el('rect', { x: x - g.gap / 2, y: 0, width: g.gap, height: g.top, class: 'ch-hit' }, svg);
      topHit.addEventListener('click', (e) => { e.stopPropagation(); onSet(i, 'top'); });
      for (let r = 0; r < g.rows; r++) {
        const hit = el('rect', { x: x - g.gap / 2, y: g.top + r * g.fretH, width: g.gap, height: g.fretH, class: 'ch-hit' }, svg);
        hit.addEventListener('click', (e) => { e.stopPropagation(); onSet(i, g.base + r); });
      }
    }
    svg.classList.add('ch-editable');
  }
  function newEdit(cur) {
    const n = tuning.length;
    const ok = cur && cur.frets.length === n;
    popEdit = {
      frets: ok ? cur.frets.slice() : new Array(n).fill(-1),
      fingers: ok ? cur.fingers.slice() : new Array(n).fill(0),
      name: popOcc.name, occ: popOcc,
    };
    popover.classList.add('editing');
  }
  // Click a fret: finger 1 there; click it again: 2, 3, 4, then off (open).
  // Above the nut: open ○ ↔ muted ×.
  function editAt(i, f) {
    if (!popEdit) newEdit(voicings(popOcc.name)[popOcc.v]);
    const { frets, fingers } = popEdit;
    if (f === 'top') { frets[i] = frets[i] < 0 ? 0 : (frets[i] === 0 ? -1 : 0); fingers[i] = 0; }
    else if (frets[i] !== f) {
      frets[i] = f;
      const used = new Set(fingers.filter((x, k) => k !== i && frets[k] > 0));
      fingers[i] = [1, 2, 3, 4].find((x) => !used.has(x)) || 1;
    } else if (fingers[i] < 4) fingers[i] += 1;
    else { frets[i] = 0; fingers[i] = 0; }
    drawPopEdit();
  }
  const sameShape = (x, e) => x.frets.join(',') === e.frets.join(',') && x.fingers.join(',') === e.fingers.join(',');
  function drawPopEdit() {
    const e = popEdit;
    const occName = e.occ.name;
    const nm = () => e.name.trim();
    const v = { frets: e.frets.slice(), fingers: e.fingers.slice() };
    const empty = e.frets.every((f) => f < 0);
    popover.textContent = '';
    const mk = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
    const noFocus = (b) => { b.type = 'button'; b.addEventListener('mousedown', (ev) => ev.preventDefault()); return b; };

    // header: the name, and whether this shape is in the library
    const head = mk('div', 'pe-head');
    const title = mk('div', 'pe-title', nm() || occName);
    const badge = mk('span', 'pe-badge');
    head.append(title, badge);
    popover.appendChild(head);

    // the chart (bigger, clickable)
    const svg = diagram(v, nm() || occName);
    svg.classList.add('pe-chart');
    makeEditable(svg, v, editAt);
    popover.appendChild(svg);

    // move the shape up / down the neck
    const fretted = e.frets.filter((f) => f > 0);
    const move = mk('div', 'pe-move');
    const mv = (label, title2, d) => {
      const b = noFocus(mk('button', 'pe-iconbtn', label));
      b.title = title2;
      b.disabled = !fretted.length || (d < 0 ? Math.min(...fretted) <= 1 : Math.max(...fretted) >= 22);
      b.addEventListener('click', (ev) => { ev.stopPropagation(); e.frets = e.frets.map((f) => (f > 0 ? f + d : f)); drawPopEdit(); });
      return b;
    };
    move.append(mv('‹', 'Move the shape down the neck', -1), mk('span', 'pe-movelbl', 'Move'), mv('›', 'Move the shape up the neck', 1));
    popover.appendChild(move);
    popover.appendChild(mk('div', 'pe-hint', 'Click a fret: finger 1 → 2 → 3 → 4 → off. Above the nut: open ○ / muted ×.'));

    // name
    const nameRow = mk('label', 'pe-field');
    nameRow.appendChild(mk('span', 'pe-lbl', 'Name'));
    const inp = mk('input', 'pe-input');
    inp.maxLength = 20; inp.value = e.name; inp.spellcheck = false;
    inp.setAttribute('aria-label', 'Chord name');
    nameRow.appendChild(inp);
    popover.appendChild(nameRow);
    const could = empty ? [] : namesFor(e.frets, 4);
    const chips = mk('div', 'pe-chips');
    popover.appendChild(chips);
    const msg = mk('div', 'pe-msg');
    popover.appendChild(msg);

    // actions: Use / Add to Library · Apply to All … · Cancel
    const main = noFocus(mk('button', 'pe-btn primary'));
    popover.appendChild(main);
    const sameCount = occurrences().filter((o) => o.name === occName).length;
    let allBtn = null;
    if (sameCount > 1) { allBtn = noFocus(mk('button', 'pe-btn')); popover.appendChild(allBtn); }
    const cancel = noFocus(mk('button', 'pe-link', 'Cancel'));
    popover.appendChild(cancel);

    const refresh = () => {
      const name = nm();
      const valid = !empty && CUSTOM_NAME.test(name);
      const k = valid ? voicings(name).findIndex((x) => sameShape(x, e)) : -1;
      title.textContent = name || occName;
      badge.hidden = !valid;
      badge.textContent = k >= 0 ? 'In library' : 'New shape';
      badge.classList.toggle('new', k < 0);
      chips.textContent = '';
      const others = could.filter((x) => x !== name);
      if (others.length) {
        chips.appendChild(mk('span', 'pe-lbl', 'Could also be'));
        others.forEach((x) => {
          const c = noFocus(mk('button', 'pe-chip', x));
          c.title = `Call it ${x}`;
          c.addEventListener('click', (ev) => { ev.stopPropagation(); e.name = x; inp.value = x; refresh(); });
          chips.appendChild(c);
        });
      }
      msg.classList.toggle('err', !valid);
      msg.textContent = empty ? 'Click the frets to make the chord.'
        : !name ? 'Give it a name.'
        : !CUSTOM_NAME.test(name) ? 'One word, up to 20 letters (no spaces).'
        : k >= 0 ? `${name} fingering ${k + 1} from the library.`
        : `Add to Library keeps this ${name} in your chords (Mine).`;
      main.textContent = k >= 0 || !valid ? 'Use' : 'Add to Library';
      main.title = k >= 0 ? `Put this ${name} here in your notes` : `Keep this shape as ${name || '…'} in your chords (Mine), and put it here in your notes`;
      main.disabled = !valid;
      if (allBtn) {
        allBtn.textContent = `Apply to All ${sameCount} ${occName}`;
        allBtn.title = `Put this ${name || occName} in place of all ${sameCount} ${occName} chords in your notes${k < 0 && valid ? ' (it’s added to the library too)' : ''}`;
        allBtn.disabled = !valid;
      }
    };
    inp.addEventListener('input', () => { e.name = inp.value; refresh(); });
    inp.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); if (!main.disabled) main.click(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); hidePop(); }
    });
    const fail = (err) => { msg.textContent = err.message; msg.classList.add('err'); };
    main.addEventListener('click', (ev) => { ev.stopPropagation(); usePopEdit(false).catch(fail); });
    if (allBtn) allBtn.addEventListener('click', (ev) => { ev.stopPropagation(); usePopEdit(true).catch(fail); });
    cancel.addEventListener('click', (ev) => { ev.stopPropagation(); hidePop(); });
    refresh();
    placePop();
  }
  async function usePopEdit(all = false) {
    const e = popEdit;
    const name = e.name.trim();
    if (!CUSTOM_NAME.test(name) || e.frets.every((f) => f < 0)) return;
    let i = voicings(name).findIndex((x) => sameShape(x, e));
    if (i < 0) {
      await addCustom({ name, frets: e.frets.slice(), fingers: e.fingers.slice(), tuning: tuning.slice() });
      i = voicings(name).findIndex((x) => sameShape(x, e));
      E.toast(`Added ${name} to your chords (Mine)`);
    }
    const occ = e.occ;
    hidePop();
    i = Math.max(0, i);
    if (all) {                                   // every chord named like this one
      const { list } = sameName(occ);
      if (name === occ.name) list.forEach((o) => setOccurrence(o, i, true));
      else list.forEach((o) => replaceOcc(o, name, i, true));
      notesChanged(); renderPanel();
      E.toast(`All ${list.length} ${occ.name} → ${name}${name === occ.name ? ` (fingering ${i + 1})` : ''}`);
      return;
    }
    if (name === occ.name) { setOccurrence(occ, i); renderPanel(); return; }
    const span = replaceOcc(occ, name, i);
    if (span) { lastReplace = { span, from: occ.name, to: name, i }; reopenOn(span); }
  }
  // Put another chord (and fingering) where a chord is in the notes, keeping the columns
  // of the chord line: the spaces after it shrink or grow by the difference.
  function replaceOcc(occ, name, i, quiet) {
    let span = occ.span;
    if (!span || !span.isConnected) {
      const { node, start, end } = occ.local;
      if (!node.isConnected || end > node.data.length) { E.toast('That chord has moved: point at it again', true); return; }
      const r = document.createRange();
      r.setStart(node, start); r.setEnd(node, end);
      span = document.createElement('span');
      span.className = 'fn-chord';
      r.surroundContents(span);
    }
    const diff = name.length - span.textContent.length;
    span.textContent = name;
    span.dataset.v = String(Math.max(0, i));
    const next = span.nextSibling;
    if (next && next.nodeType === Node.TEXT_NODE) {
      if (diff > 0) {
        const m = /^[ \u00a0]*/.exec(next.data)[0].length;
        const cut = Math.min(diff, Math.max(0, m - 1));
        if (cut) next.data = next.data.slice(cut);
      } else if (diff < 0 && next.data.length) {
        const sp = /^[\u00a0]/.test(next.data) || /\u00a0/.test(next.data) ? '\u00a0' : ' ';   // the line's own kind of space
        next.data = sp.repeat(-diff) + next.data;
      }
    }
    if (quiet) return span;
    notesChanged();
    renderPanel();
    return span;
  }
  // Put a chord right after a chord in the notes (Insert from the pop-up, or Insert ▸ Chord
  // while pointing at one). It takes the spaces after that chord when there are enough,
  // so the rest of the line stays where it was.
  function insertAfterOcc(occ, name, i) {
    let span = occ.span;
    if (!span || !span.isConnected) {
      const { node, start, end } = occ.local;
      if (!node.isConnected || end > node.data.length) { E.toast('That chord has moved: point at it again', true); return null; }
      const r = document.createRange();
      r.setStart(node, start); r.setEnd(node, end);
      span = document.createElement('span');
      span.className = 'fn-chord';
      r.surroundContents(span);
    }
    const line = span.closest('.fn-chordline') || span.parentElement;
    const sp = /\u00a0/.test(line ? line.textContent : '') ? '\u00a0' : ' ';
    const add = document.createElement('span');
    add.className = 'fn-chord';
    add.textContent = name;
    if (i > 0) add.dataset.v = String(i);
    const next = span.nextSibling;
    const parent = span.parentNode;
    if (next && next.nodeType === Node.TEXT_NODE) {
      const m = /^[ \u00a0]*/.exec(next.data)[0].length;
      const rest = next.data.length > m;          // more of the line after the spaces
      parent.insertBefore(document.createTextNode(sp), next);
      parent.insertBefore(add, next);
      if (m >= name.length + 2) next.data = next.data.slice(name.length + 1);   // into the gap
      else if (rest || !m) next.data = (m ? '' : sp) + next.data;             // keep a space before what follows
    } else {
      parent.insertBefore(document.createTextNode(sp), next);
      parent.insertBefore(add, next);
      if (next) parent.insertBefore(document.createTextNode(sp), next);
    }
    notesChanged();
    renderPanel();
    E.toast(`${name} inserted after ${occ.name}`);
    return add;
  }
  // Backspace at the start of a chord line stays on that line (it doesn't join it onto the
  // line above, like [Intro]); holding Backspace down stops at the start of a line too.
  editor.addEventListener('keydown', (e) => {
    if (e.key !== 'Backspace' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return;
    const r = sel.getRangeAt(0);
    let block = r.startContainer.nodeType === Node.TEXT_NODE ? r.startContainer.parentElement : r.startContainer;
    while (block && block.parentElement !== editor) block = block.parentElement;
    if (!block) return;
    const before = document.createRange();
    before.setStart(block, 0);
    before.setEnd(r.startContainer, r.startOffset);
    if (before.toString().length) return;                 // not at the start of the line
    const chordLine = block.classList.contains('fn-chordline') && block.textContent.trim();
    if (chordLine || e.repeat) e.preventDefault();
  }, true);
  // The chord you pointed at last (until you click or type in the notes): Insert ▸ Chord goes after it.
  let lastHover = null;
  editor.addEventListener('mousedown', () => { lastHover = null; });
  editor.addEventListener('keydown', () => { lastHover = null; });
  // Show the pop-up on a chord you just renamed (it stays until you click elsewhere,
  // press a key, or move onto it and away), so you can change the others too.
  function reopenOn(span) {
    if (!span || !span.isConnected) return;
    const occ = occurrences().find((o) => o.span === span);
    if (!occ || !renameOfferFor(occ)) return;
    const r = document.createRange();
    r.selectNodeContents(span);
    clearTimeout(hideTimer);
    popEdit = null; popover.classList.remove('editing');
    popOcc = occ; popRect = r.getBoundingClientRect(); lastHover = occ;
    drawPop();
    popover.hidden = false;
    placePop();
    popSticky = true;
  }
  function renameOfferFor(occ) {
    const keep = popOcc; popOcc = occ;
    const x = renameOffer();
    popOcc = keep;
    return x;
  }
  function placePop() {
    if (!popRect) return;
    const pw = popover.offsetWidth, ph = popover.offsetHeight;
    let left = popRect.right + 8;
    if (left + pw > window.innerWidth - 4) left = Math.max(4, popRect.left - pw - 8);
    const top = Math.max(4, Math.min(window.innerHeight - ph - 4, popRect.top + popRect.height / 2 - ph / 2));
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }
  function showPop(hit) {
    if (popEdit) return;                       // editing in it: it stays put
    clearTimeout(hideTimer);
    const same = popOcc && !popover.hidden && popOcc.name === hit.occ.name && popOcc.local.node === hit.occ.local.node && popOcc.local.start === hit.occ.local.start;
    popOcc = hit.occ; popRect = hit.rect;
    lastHover = hit.occ;
    if (!same) drawPop();
    popover.hidden = false;
    const pw = popover.offsetWidth, ph = popover.offsetHeight;
    let left = popRect.right + 8;
    if (left + pw > window.innerWidth - 4) left = Math.max(4, popRect.left - pw - 8);
    const top = Math.max(4, Math.min(window.innerHeight - ph - 4, popRect.top + popRect.height / 2 - ph / 2));
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }
  // View ▸ Chord Pop-Ups: pointing at a chord name shows its chart, after a short wait.
  let popsOn = true;
  const POP_WAIT = 750;
  let showTimer = 0, pending = null;
  const sameOcc = (a, b) => a && b && a.name === b.name && a.local.node === b.local.node && a.local.start === b.local.start;
  let moveRaf = 0;
  document.addEventListener('mousemove', (e) => {
    if (popover.contains(e.target) || popEdit) { clearTimeout(hideTimer); return; }
    if (!popsOn) return;
    const { clientX: x, clientY: y } = e;
    cancelAnimationFrame(moveRaf);
    moveRaf = requestAnimationFrame(() => {
      const hit = editor.contains(document.elementFromPoint(x, y)) ? occAt(x, y) : null;
      if (popSticky && !popover.hidden) {                  // stays until you point at another chord
        if (!hit || sameOcc(popOcc, hit.occ)) { clearTimeout(hideTimer); return; }
        popSticky = false;
      }
      if (hit && !popover.hidden && sameOcc(popOcc, hit.occ)) { showPop(hit); return; }   // already showing it
      if (hit) {
        if (pending && sameOcc(pending.occ, hit.occ)) { pending = hit; return; }        // still waiting on this one
        clearTimeout(showTimer); pending = hit;
        if (!popover.hidden) hidePopSoon();
        showTimer = setTimeout(() => { const h = pending; pending = null; if (h && popsOn) showPop(h); }, POP_WAIT);
      } else {
        clearTimeout(showTimer); pending = null;
        if (!popover.hidden) hidePopSoon();
      }
    });
  });
  const setPops = (v, save = true) => {
    popsOn = !!v;
    if (!popsOn) { clearTimeout(showTimer); pending = null; hidePop(); }
    if (save) E.store.set({ chordPopups: popsOn }).catch(() => {});
  };
  // (Chord pop-ups are always on: you change chords from them. An older "off" setting is cleared.)
  E.store.remove('chordPopups').catch(() => {});
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget && !popover.hidden && !popEdit && !popSticky) hidePopSoon(); });
  window.addEventListener('blur', () => { if (!popEdit) hidePop(); });
  document.addEventListener('keydown', (e) => {
    if (popEdit) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hidePop(); } return; }   // typing its name
    hidePop();
  }, true);
  document.addEventListener('mousedown', (e) => { if (!popover.contains(e.target)) hidePop(); }, true);
  editor.closest('.editor-wrap').addEventListener('scroll', hidePop, { passive: true });

  // ---------------------------------------------------------------------------
  // Chords panel on the right: every chord in the notes, each fingering used
  // ---------------------------------------------------------------------------
  const panel = $('chordPanel');
  let panelOpen = false;
  // In alphabetical order (A, Am, A7, B♭ …), two to a row
  const byName = (list) => list.slice().sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }) || a.v - b.v);
  // Chart size, yours to change with − / + at the top of the panel
  const SIZES = [0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3];
  let chSize = 0.7;
  function sizePanel() {
    const k = widthScale();
    const card = Math.round((44 + 60 * k) * chSize);            // a 6-string chart, at this size
    const root = document.documentElement.style;
    root.setProperty('--ch-card-w', `${card}px`);
    // two cards (+ their padding and borders) + the gap + the panel's padding and a thin scrollbar
    root.setProperty('--ch-panel-w', `${2 * (card + 14) + 6 + 26}px`);
    const minus = panel.querySelector('.ch-size [data-d="-1"]'), plus = panel.querySelector('.ch-size [data-d="1"]');
    if (minus) minus.disabled = chSize <= SIZES[0];
    if (plus) plus.disabled = chSize >= SIZES[SIZES.length - 1];
  }
  {
    const box = document.createElement('div');
    box.className = 'ch-size';
    box.innerHTML = '<button type="button" data-d="-1" title="Smaller charts" aria-label="Smaller charts">−</button><button type="button" data-d="1" title="Larger charts" aria-label="Larger charts">+</button>';
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      const i = Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(chSize) + +b.dataset.d));
      chSize = SIZES[i];
      E.store.set({ chordPanelSize: chSize }).catch(() => {});
      sizePanel();
    }));
    panel.querySelector('.ch-head').appendChild(box);
    E.store.get('chordPanelSize').then((r) => { if (r && SIZES.includes(r.chordPanelSize)) chSize = r.chordPanelSize; sizePanel(); }).catch(() => {});
  }
  function renderPanel() {
    if (!panelOpen) return;
    const p = tuningPreset();
    panel.querySelector('.ch-title').textContent = 'Chords';
    void p;
    const list = $('chordList');
    const occ = occurrences();
    const seen = new Map();
    for (const o of occ) { const k = `${o.name}|${o.v}`; if (!seen.has(k)) seen.set(k, { name: o.name, v: o.v }); }
    list.textContent = '';
    const extra = toolbox.filter((t) => !seen.has(`${t.name}|${wrapIdx(t.name, t.v)}`));
    const heading = (text) => { const h = document.createElement('div'); h.className = 'ch-group'; h.textContent = text; list.appendChild(h); };
    if (!seen.size && !extra.length) {
      const p = document.createElement('p');
      p.className = 'ch-empty';
      p.textContent = 'Type a line of chords (like  G   D   Em   C) above your lyrics.';
      list.appendChild(p);
      return;
    }
    if (seen.size && extra.length) heading('In song');
    for (const { name, v } of byName([...seen.values()])) {
      const card = document.createElement('div');
      card.className = 'ch-card';
      // Changing a card changes every chord in the notes that looks like it.
      fillCard(card, name, v, (i) => {
        let touched = false, usedDefault = false;
        for (const o of occurrences()) {
          if (o.name !== name || o.v !== v) continue;
          if (o.span) { o.span.dataset.v = String(wrapIdx(name, i)); touched = true; } else usedDefault = true;
        }
        if (usedDefault) setDefault(name, i);
        if (touched) notesChanged();
        renderPanel();
      });
      list.appendChild(card);
    }
    // Picked chords that aren't in the song (these can be removed)
    if (extra.length) heading('Unused');
    for (const t of byName(extra)) {
      const card = document.createElement('div');
      card.className = 'ch-card';
      const v = wrapIdx(t.name, t.v);
      fillCard(card, t.name, v, (i) => {
        const k = toolbox.findIndex((x) => x.name === t.name && x.v === t.v);
        if (k >= 0) { toolbox[k] = { name: t.name, v: wrapIdx(t.name, i) }; saveToolbox(); }
        renderPanel();
      });
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'ch-del'; del.title = 'Remove';
      del.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
      del.addEventListener('mousedown', (e) => e.preventDefault());
      del.addEventListener('click', () => removeFromToolbox(t.name, t.v));
      card.appendChild(del);
      list.appendChild(card);
    }
  }
  // The Chords row under Loops: arrow shows/hides the chords beside your notes,
  // plus Instrument, Tuning and Show (Diagrams/Tabs).
  function barSelect(label, options, value, onChange) {
    const sel = document.createElement('select');
    sel.className = 'cb-select';
    sel.title = label;
    sel.setAttribute('aria-label', label);
    for (const [v, text, tip] of options) {
      if (v === null) { const g = document.createElement('optgroup'); g.label = text; sel.appendChild(g); continue; }
      const o = document.createElement('option'); o.value = v; o.textContent = text; if (tip) o.title = tip; if (v === value) o.selected = true;
      (sel.lastElementChild && sel.lastElementChild.tagName === 'OPTGROUP' ? sel.lastElementChild : sel).appendChild(o);
    }
    sel.addEventListener('change', () => onChange(sel.value));
    return sel;
  }
  // The Tuning list: a dropdown of its own, so that the tuning you point at (or move to
  // with the arrow keys) shows a little card with its name and the notes of its strings.
  const tuneLetters = (key, name) => {
    const notes = key.split(',').map(Number);
    const names = /#/.test(name || '') ? SHARP_NAMES : FLAT_NAMES;
    return notes.map((m) => names[((m % 12) + 12) % 12]);
  };
  function tuningPicker(options, value, onChange) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cb-select cb-tunebtn';
    btn.title = 'Tuning';
    btn.setAttribute('aria-label', 'Tuning');
    btn.setAttribute('aria-haspopup', 'listbox');
    const curOpt = options.find(([v]) => v === value);
    btn.textContent = curOpt ? curOpt[1] : 'Tuning';
    btn.addEventListener('click', (e) => { e.stopPropagation(); openTuneList(btn, options, value, onChange); });
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTuneList(btn, options, value, onChange); } });
    return btn;
  }
  let tuneList = null, tunePeek = null;
  function closeTuneList() {
    if (tuneList) tuneList.remove();
    if (tunePeek) tunePeek.remove();
    tuneList = tunePeek = null;
    document.removeEventListener('mousedown', outside, true);
  }
  const outside = (e) => { if (tuneList && !tuneList.contains(e.target)) closeTuneList(); };
  function openTuneList(btn, options, value, onChange) {
    if (tuneList) { closeTuneList(); return; }
    E.closeMenus();
    const list = document.createElement('div');
    list.className = 'menu tune-list';
    list.setAttribute('role', 'listbox');
    list.tabIndex = -1;
    const peek = document.createElement('div');
    peek.className = 'tune-peek';
    peek.hidden = true;
    const rows = [];
    for (const [v, text, tip] of options) {
      if (v === null) { const g = document.createElement('div'); g.className = 'menu-group'; g.textContent = text; list.appendChild(g); continue; }
      const it = document.createElement('div');
      it.className = `menu-item tune-item${v === value ? ' selected' : ''}`;
      it.setAttribute('role', 'option');
      it.textContent = text;
      it.dataset.v = v;
      it.dataset.full = tip || text;
      it.addEventListener('mouseenter', () => show(rows.indexOf(it)));
      it.addEventListener('click', () => { closeTuneList(); if (v !== value) onChange(v); btn.focus(); });
      list.appendChild(it);
      rows.push(it);
    }
    document.body.append(list, peek);
    const r = btn.getBoundingClientRect();
    list.style.left = `${Math.max(4, Math.min(r.left, innerWidth - 230))}px`;
    list.style.top = `${r.bottom + 4}px`;
    list.style.maxHeight = `${Math.max(160, innerHeight - r.bottom - 16)}px`;
    let at = Math.max(0, rows.findIndex((x) => x.dataset.v === value));
    function show(k) {
      if (k < 0 || !rows[k]) return;
      at = k;
      rows.forEach((x, n) => x.classList.toggle('active', n === k));
      const it = rows[k];
      const v = it.dataset.v;
      const letters = v === 'own' ? it.textContent.split(/\s+/) : tuneLetters(v, it.dataset.full);
      peek.innerHTML = `<b></b><span class="tp-strings"></span><span class="tp-hint">low → high</span>`;
      peek.querySelector('b').textContent = v === 'own' ? 'Your own tuning' : it.dataset.full.replace(/\s*\([^)]*\)\s*$/, '');
      const box = peek.querySelector('.tp-strings');
      letters.forEach((l) => { const c = document.createElement('span'); c.textContent = l; box.appendChild(c); });
      peek.hidden = false;
      const lr = list.getBoundingClientRect(), ir = it.getBoundingClientRect();
      const w = peek.offsetWidth || 180;
      const left = lr.right + 6 + w < innerWidth ? lr.right + 6 : Math.max(4, lr.left - w - 6);
      peek.style.left = `${left}px`;
      peek.style.top = `${Math.min(innerHeight - peek.offsetHeight - 6, Math.max(4, ir.top - 6))}px`;
    }
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(Math.max(0, Math.min(rows.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))); rows[at].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); rows[at].click(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeTuneList(); btn.focus(); }
    });
    list.addEventListener('scroll', () => { if (!peek.hidden) show(at); });
    list.addEventListener('mouseleave', () => { /* keep the last one showing */ });
    tuneList = list; tunePeek = peek;
    setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
    list.focus();
    rows[at] && rows[at].scrollIntoView({ block: 'center' });
    show(at);
  }
  window.addEventListener('blur', closeTuneList);

  const edBtn = $('chordEditorBtn');   // kept across rebuilds of the row
  const scBtn = $('scaleEditorBtn');
  const tabBtn = $('tabEditorBtn');
  const tunerBtn = $('tunerBtn');
  const strumBtn = $('strumEditorBtn');
  const overlayBtn = $('overlayBtn');
  function renderBar() {
    const box = $('chordControls');
    if (!box) return;
    box.textContent = '';
    const kind = (INSTRUMENTS.find((x) => x.id === instrument) || INSTRUMENTS[0]).kind;
    const cur = tuningKeyOf(tuning);
    const opts = [];
    let matched = false;
    for (const t of TUNINGS) {
      if (t.kind !== kind) continue;
      if (t.group) { opts.push([null, t.group]); continue; }
      const key = t.notes.join(',');
      if (key === cur) matched = true;
      opts.push([key, t.name.replace(/ \(.*\)$/, ''), t.name]);
    }
    if (!matched) opts.unshift(['own', stringNames().join(' ')]);
    const type = barSelect('Instrument', INSTRUMENTS.map((x) => [x.id, x.name]), instrument, (v) => setInstrument(v));
    const tsel = tuningPicker(opts, matched ? cur : 'own', (v) => { if (v !== 'own') setTuning(v.split(',').map(Number)); });
    const capoSel = barSelect('Capo', [['0', 'No Capo'], ...Array.from({ length: 12 }, (_, k) => [String(k + 1), `Capo ${k + 1}`])], String(capo), (v) => setCapo(+v));
    const timeSel = barSelect('Time signature (the whole song: strum patterns, metronome, intros and outros)', TIME_SIGS.map(([b, n]) => [String(b), n]), String(timeSig), (v) => setTimeSig(+v));
    timeSel.classList.add('cb-time');
    box.append(type, tsel, capoSel, timeSel);   // names are in the tooltips
    if (edBtn) box.appendChild(edBtn);   // Chords, Scales and Tabs Editor buttons after the dropdowns
    if (scBtn) box.appendChild(scBtn);
    if (tabBtn) box.appendChild(tabBtn);
    if (strumBtn) box.appendChild(strumBtn);
    if (tunerBtn) box.appendChild(tunerBtn);
    if (overlayBtn) box.appendChild(overlayBtn);
  }
  window.addEventListener('mygc:tuning-changed', renderBar);
  $('chCollapse').addEventListener('click', () => setPanel(!panelOpen));
  renderBar();

  // Size the Chords toolbox to its (wider) charts, and redraw them when the window's width changes.
  let lastScale = 0;
  function fitChordWidth() {
    const k = widthScale();
    if (k === lastScale) return;
    lastScale = k;
    sizePanel();
    hidePop();
    renderPanel();
  }
  let fitTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitChordWidth, 120); });
  fitChordWidth();

  function setPanel(v, save = true) {
    panelOpen = v;
    panel.hidden = !v;
    $('chCollapse').setAttribute('aria-pressed', String(v));
    renderBar();
    if (save) E.store.set({ chordPanel: v }).catch(() => {});
    renderPanel();
  }
  E.store.get('chordPanel').then((r) => setPanel(!!(r && r.chordPanel), false)).catch(() => {});

  // View ▸ Chords

  // ---------------------------------------------------------------------------
  // Custom chords (saved for all songs)
  // ---------------------------------------------------------------------------
  function cleanCustom(c) {
    if (!c || typeof c !== 'object') return null;
    const name = String(c.name || '').trim();
    if (!CUSTOM_NAME.test(name)) return null;
    // the strings it was made for (older custom chords: standard guitar)
    const t = Array.isArray(c.tuning) && c.tuning.length >= 1 && c.tuning.length <= 9 && c.tuning.every((m) => Number.isInteger(m) && m >= 12 && m <= 96) ? c.tuning.slice() : STANDARD.slice();
    const n = t.length;
    const frets = Array.isArray(c.frets) ? c.frets.slice(0, n).map((f) => (Number.isInteger(f) && f >= -1 && f <= 24 ? f : -1)) : [];
    if (frets.length !== n || frets.every((f) => f < 0)) return null;
    const fingers = Array.isArray(c.fingers) ? c.fingers.slice(0, n).map((f) => (Number.isInteger(f) && f >= 0 && f <= 4 ? f : 0)) : [];
    while (fingers.length < n) fingers.push(0);
    const id = /^c[\w]{1,20}$/.test(String(c.id || '')) ? String(c.id) : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const root = Number.isInteger(c.root) && c.root >= 0 && c.root < 12 ? c.root : null;
    return { id, name, frets, fingers, tuning: t, root };
  }
  function useCustoms(list) {
    customs = (Array.isArray(list) ? list : []).map(cleanCustom).filter(Boolean).slice(0, 500);
    customNames = new Set(customs.map((c) => c.name));
    cache.clear();
  }
  async function saveCustoms() {
    useCustoms(customs);
    await E.store.set({ customChords: customs });
    window.dispatchEvent(new Event('mygc:item-saved'));   // into your file too
    classify(); renderPanel();
    window.dispatchEvent(new Event('mygc:chords-changed'));
  }
  async function addCustom(c) {
    const x = cleanCustom(c);
    if (!x) throw new Error('Give the chord a name (no spaces) and at least one string');
    const i = customs.findIndex((y) => y.id === x.id);
    if (i >= 0) customs[i] = x; else customs.push(x);
    await saveCustoms();
    return x;
  }
  async function deleteCustom(id) { customs = customs.filter((c) => c.id !== id); await saveCustoms(); }
  E.store.get('customChords').then((r) => { useCustoms(r && r.customChords); classify(); renderPanel(); }).catch(() => {});

  // ---------------------------------------------------------------------------
  // Chord toolbox: chords you picked for this song (beyond the ones in it)
  //   toolbox:<videoId> = [{ name, v }]
  // ---------------------------------------------------------------------------
  let toolbox = [];
  const toolboxKey = () => `toolbox:${E.getVideo() || '_general'}`;
  async function loadToolbox() {
    const k = toolboxKey();
    try { const r = await E.store.get(k); toolbox = cleanToolbox(r && r[k]); } catch (_) { toolbox = []; }
    renderPanel();
  }
  function cleanToolbox(list) {
    return (Array.isArray(list) ? list : []).filter((t) => t && typeof t.name === 'string' && t.name.length <= 20 && Number.isInteger(t.v) && t.v >= 0 && t.v < 100)
      .map((t) => ({ name: t.name, v: t.v })).slice(0, 200);
  }
  const saveToolbox = () => E.store.set({ [toolboxKey()]: toolbox }).catch(() => {});
  function addToToolbox(name, v) {
    if (!toolbox.some((t) => t.name === name && t.v === v)) { toolbox.push({ name, v }); saveToolbox(); }
    if (!panelOpen) setPanel(true); else renderPanel();
  }
  function removeFromToolbox(name, v) { toolbox = toolbox.filter((t) => !(t.name === name && t.v === v)); saveToolbox(); renderPanel(); }
  E.onVideo(() => { loadToolbox(); loadTuning(); });
  loadToolbox();

  // Tuning for this song (tuning:<videoId>), and left-handed view (all songs)
  const tuningStoreKey = () => `tuning:${E.getVideo() || '_general'}`;
  function cleanTuning(t) {
    return Array.isArray(t) && t.length >= 1 && t.length <= 9 && t.every((m) => Number.isInteger(m) && m >= 12 && m <= 96) ? t.slice() : null;
  }
  function useTuning(t) {
    tuning = cleanTuning(t) || STANDARD.slice();
    cache.clear();
    classify(); renderPanel();
    window.dispatchEvent(new Event('mygc:tuning-changed'));
  }
  const instrStoreKey = () => `instrument:${E.getVideo() || '_general'}`;
  // Guess the type from the tuning when a song has none saved.
  function guessInstrument(t) {
    const p = TUNINGS.find((x) => x.notes && tuningKeyOf(x.notes) === tuningKeyOf(t));
    if (p) return p.kind === 'guitar' ? 'guitar' : p.kind;
    return t.length === 7 ? 'guitar7' : t.length === 4 && t[0] < 40 ? 'bass' : t.length === 4 ? 'ukulele' : 'guitar';
  }
  const capoStoreKey = () => `capo:${E.getVideo() || '_general'}`;
  function setTimeSig(b) {
    if (!TIME_SIGS.some(([x]) => x === b)) return;
    timeSig = b;
    E.store.set({ [timeStoreKey()]: b }).catch(() => {});
    renderBar();
    window.dispatchEvent(new CustomEvent('mygc:time-changed', { detail: { picked: true } }));
  }
  async function loadTuning() {
    const k = tuningStoreKey(), ik = instrStoreKey(), ck = capoStoreKey(), tk = timeStoreKey();
    let r = null;
    try { r = await E.store.get([k, ik, ck, tk]); } catch (_) {}
    timeSig = TIME_SIGS.some(([x]) => x === (r && r[tk])) ? r[tk] : 4;
    window.dispatchEvent(new Event('mygc:time-changed'));
    const t = cleanTuning(r && r[k]) || STANDARD.slice();
    instrument = INSTRUMENTS.some((x) => x.id === (r && r[ik])) ? r[ik] : guessInstrument(t);
    capo = Number.isInteger(r && r[ck]) && r[ck] >= 0 && r[ck] <= 12 ? r[ck] : 0;
    useTuning(t);
  }
  function setCapo(n) {
    capo = Math.max(0, Math.min(12, n | 0));
    E.store.set({ [capoStoreKey()]: capo }).catch(() => {});
    renderPanel();
    window.dispatchEvent(new Event('mygc:tuning-changed'));
  }
  // Choosing a guitar type switches to its first tuning.
  function setInstrument(id) {
    const ins = INSTRUMENTS.find((x) => x.id === id);
    if (!ins) return;
    instrument = id;
    E.store.set({ [instrStoreKey()]: id }).catch(() => {});
    const first = TUNINGS.find((x) => x.notes && x.kind === ins.kind);
    const cur = TUNINGS.find((x) => x.notes && tuningKeyOf(x.notes) === tuningKeyOf(tuning));
    if (!cur || cur.kind !== ins.kind) setTuning(first.notes);
    else window.dispatchEvent(new Event('mygc:tuning-changed'));
  }
  function setTuning(t) {
    const x = cleanTuning(t);
    if (!x) return;
    useTuning(x);
    E.store.set({ [tuningStoreKey()]: x }).catch(() => {});
  }
  loadTuning();
  // (Left-handed view: not offered for now.)
  function setLefty(v) {
    lefty = !!v;
    E.store.set({ lefty }).catch(() => {});
    renderPanel();
    window.dispatchEvent(new Event('mygc:tuning-changed'));
  }
  // Opened a .json file: reload chords too.
  window.addEventListener('mygc:data-changed', async () => {
    try {
      const r = await E.store.get(['customChords', 'chordPrefs']);
      useCustoms(r && r.customChords);
      prefs = (r && r.chordPrefs) || {};
    } catch (_) {}
    classify();
    loadToolbox();
    loadTuning();
  });

  // Name a set of notes (for custom chords): "G/B", "Am7", …
  // What chord a shape is: the likeliest names first (the bass note as root first), up to `max`.
  function namesFor(frets, max = 4) {
    const snd = frets.map((f, i) => (f >= 0 && tuning[i] != null ? (tuning[i] + f) % 12 : null)).filter((x) => x != null);
    if (!snd.length) return [];
    const pcs = new Set(snd);
    const bass = snd[0];
    const order = ['', 'm', '7', 'm7', 'maj7', 'sus4', 'sus2', '5', '6', 'm6', 'add9', 'madd9', '9', 'm9', 'maj9', 'dim', 'dim7', 'm7b5', 'aug', '7sus4', 'mmaj7', '11', '13', '7b9', '7#9', '7b5', '7#5', '69'];
    const out = [];
    for (const pref of [bass, ...pcs]) {
      for (const t of order) {
        const iv = TYPES[t];
        const tones = new Set(iv.map((x) => (pref + x) % 12));
        const need = iv.filter((x, k) => !(iv.length >= 4 && x === 7 && k > 0)).map((x) => (pref + x) % 12);
        if ([...pcs].every((p) => tones.has(p)) && need.every((p) => pcs.has(p))) {
          const nm = SHARP_NAMES[pref] + t + (bass !== pref ? `/${SHARP_NAMES[bass]}` : '');
          if (!out.includes(nm)) out.push(nm);
          break;                                    // the simplest name for this root
        }
      }
      if (out.length >= max) break;
    }
    return out;
  }
  const nameFor = (frets) => namesFor(frets, 1)[0] || '';

  // A shape's signature, low string first: x32010 (with dashes once a fret goes past 9: x-10-12-…)
  const signature = (v) => { const p = v.frets.map((f) => (f < 0 ? 'x' : String(f))); return p.some((x) => x.length > 1) ? p.join('-') : p.join(''); };

  classify();
  // ---------------------------------------------------------------------------
  // View ▸ Lyrics Only (insert.js puts it in the menu) hides the chord lines, tabs,
  // strum patterns and pictures. Only how the notes look; nothing in them changes.
  // ---------------------------------------------------------------------------
  let lyricsOnly = false;
  const LYR_ICON = '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9"/><path d="M17 15.5c0-1 .7-1.5 1.5-1.5s1.5.6 1.5 1.4c0 1.6-3 1.6-3 4.1h3" stroke-width="1.4"/></svg>';
  // View ▸ Lyrics Only / Tabs Only: one at a time (or everything); look is declared at the top
  const LOOKS = ['all', 'lyrics', 'tabs'];
  // Lyrics Only shows just the parts with words (verses, choruses …) and the [Chords] charts
  // (moved under them); the title, the details, Key: lines, chord lines, tabs, strums and solos are hidden.
  const META_RE = /^[\s\u00a0]*(?:key|capo|tuning|tempo|bpm|time|artist|album|instrument|chords used|difficulty|author|year)[\s\u00a0]*:/i;
  function markLyrics() {
    const ed = document.getElementById('editor');
    if (!ed) return;
    const all = [...ed.children];
    const isLabel = (b) => b.classList.contains('fn-section');
    const words = (b) => !/^H[1-6]$/.test(b.tagName) && !b.classList.contains('fn-chordline') && !b.classList.contains('fn-tab') && !b.classList.contains('fn-strum')
      && !b.classList.contains('fn-section') && !b.classList.contains('fn-details') && !b.classList.contains('fn-blank') && !!b.textContent.trim() && !META_RE.test(b.textContent)
      && !/\|.*-.*\|/.test(b.textContent);
    const show = new Set(), end = new Set();
    if (!all.some(isLabel)) {
      all.forEach((b) => { if (words(b) || b.classList.contains('fn-blank')) show.add(b); });
    } else {
      let i = all.findIndex(isLabel);
      while (i >= 0 && i < all.length) {
        let j = i + 1;
        while (j < all.length && !isLabel(all[j])) j++;
        const part = all.slice(i, j);
        const label = all[i].textContent.trim();
        if (/^\[\s*chords\s*\]/i.test(label)) part.forEach((b) => { if (b === all[i] || b.querySelector('img') || b.classList.contains('fn-blank')) { show.add(b); end.add(b); } });
        else if (part.slice(1).some(words)) part.forEach((b) => { if (b === all[i] || words(b) || b.classList.contains('fn-blank')) show.add(b); });
        i = j;
      }
    }
    all.forEach((b) => {
      if (b.classList.contains('fn-lo') !== show.has(b)) b.classList.toggle('fn-lo', show.has(b));
      if (b.classList.contains('fn-lo-end') !== end.has(b)) b.classList.toggle('fn-lo-end', end.has(b));
      if (!b.classList.length) b.removeAttribute('class');
    });
  }
  function unmarkLyrics() {
    const ed = document.getElementById('editor');
    if (ed) ed.querySelectorAll('.fn-lo, .fn-lo-end').forEach((b) => { b.classList.remove('fn-lo', 'fn-lo-end'); if (!b.classList.length) b.removeAttribute('class'); });
  }
  function setLook(v, save = true) {
    look = LOOKS.includes(v) ? v : 'all';
    lyricsOnly = look === 'lyrics';
    const html = document.documentElement;
    if (look === 'lyrics') markLyrics(); else unmarkLyrics();
    html.classList.toggle('lyrics-only', look === 'lyrics');
    html.classList.remove('chords-only');
    html.classList.toggle('tabs-only', look === 'tabs');
    clearKept();
    if (save) E.store.set({ notesLook: { lyricsOnly, look } }).catch(() => {});
  }
  function setLyricsOnly(v, save = true) { setLook(v ? 'lyrics' : 'all', save); }
  // While Lyrics Only (or Chords / Tabs Only) is on, a line you type stays in view even if it's
  // the kind that view hides (a chord line in Lyrics Only), until the view is changed.
  let keptHint = false;
  function clearKept() { const ed = document.getElementById('editor'); if (ed) ed.querySelectorAll('.fn-keep').forEach((b) => { b.classList.remove('fn-keep'); if (!b.classList.length) b.removeAttribute('class'); }); }
  {
    const ed = document.getElementById('editor');
    if (ed) ed.addEventListener('input', () => {
      if (look === 'all') return;
      const sel = getSelection();
      if (!sel.rangeCount) return;
      let n = sel.getRangeAt(0).startContainer;
      while (n && n.parentNode !== ed) n = n.parentNode;
      if (!n || n.nodeType !== 1 || n.classList.contains('fn-keep')) return;
      n.classList.add('fn-keep');
      if (!keptHint && getComputedStyle(n).display !== 'none') {
        const hides = (look === 'lyrics' && n.classList.contains('fn-chordline')) || (look !== 'lyrics' && n.classList.contains('fn-lyric'));
        if (hides) { keptHint = true; E.toast(`${look === 'lyrics' ? 'Lyrics Only' : 'Tabs Only'} is on: what you type stays in view, but lines like it are hidden. View ▸ ${look === 'lyrics' ? 'Lyrics Only' : 'Tabs Only'} shows everything again.`); }
      }
    }, true);
    E.onVideo(clearKept);
  }
  E.store.get('notesLook').then((r) => { const n = r && r.notesLook; setLook(n && n.look ? n.look : n && n.lyricsOnly ? 'lyrics' : 'all', false); }).catch(() => {});

  // ---------------------------------------------------------------------------
  // Guess the key from the chords in the notes: each of the 24 keys is scored by
  // how many of the song's chords belong to it (and how often they're played),
  // with a bonus when the song starts or ends on that key's home chord.
  // ---------------------------------------------------------------------------
  const KEY_NAMES = { major: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], minor: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'] };
  const MAJOR_FAM = new Set(['', '7', 'maj7', '6', '9', 'maj9', 'add9', '11', '13', '69', '7b9', '7#9', '7b5', '7#5', 'aug', '7sus4']);
  const MINOR_FAM = new Set(['m', 'm7', 'm6', 'm9', 'madd9', 'mmaj7']);
  const DIM_FAM = new Set(['dim', 'dim7', 'm7b5']);
  // the chords that belong to a key: interval from the home note → its kind (M major, m minor, d diminished)
  const DEGREES = {
    major: { 0: 'M', 2: 'm', 4: 'm', 5: 'M', 7: 'M', 9: 'm', 11: 'd' },
    minor: { 0: 'm', 2: 'd', 3: 'M', 5: 'm', 7: 'mM', 8: 'M', 10: 'M' },   // the V can be major (harmonic minor)
  };
  function guessKey() {
    const occ = occurrences();
    const chords = [];
    for (const o of occ) {
      const c = parseChord(o.name);
      if (!c) continue;
      const t = c.type || '';
      const q = DIM_FAM.has(t) ? 'd' : MINOR_FAM.has(t) ? 'm' : MAJOR_FAM.has(t) ? 'M' : 'n';   // n: sus, 5 … either
      chords.push({ root: c.root, q, name: o.name });
    }
    if (!chords.length) return null;
    const weight = new Map();
    chords.forEach((c) => { const k = `${c.root}${c.q}`; weight.set(k, (weight.get(k) || 0) + 1); });
    const first = chords[0], last = chords[chords.length - 1];
    const topKey = [...weight.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const results = [];
    for (const mode of ['major', 'minor']) {
      for (let tonic = 0; tonic < 12; tonic++) {
        let score = 0;
        for (const [k, w] of weight) {
          const root = parseInt(k, 10), q = k.replace(/^\d+/, '');
          const want = DEGREES[mode][(root - tonic + 12) % 12];
          if (want && (q === 'n' || want.includes(q))) score += w;
          else score -= 0.6 * w;
        }
        const home = (c) => c.root === tonic && (c.q === 'n' || c.q === (mode === 'major' ? 'M' : 'm'));
        if (home(first)) score += 1.5;
        if (home(last)) score += 2;
        if (topKey === `${tonic}${mode === 'major' ? 'M' : 'm'}`) score += 1;
        results.push({ tonic, mode, score, name: `${KEY_NAMES[mode][tonic]} ${mode}` });
      }
    }
    results.sort((a, b) => b.score - a.score);
    const used = [...new Set(chords.map((c) => c.name))];
    const best = results[0];
    const sure = results[1] ? Math.max(0, Math.min(1, (best.score - results[1].score + 1) / (used.length + 1))) : 1;
    // with a capo the shapes are played from it: the song sounds that many half steps higher
    const sounds = capo ? `${KEY_NAMES[best.mode][(best.tonic + capo) % 12]} ${best.mode}` : '';
    return { key: best, others: results.slice(1, 3).filter((r) => r.score > best.score - 3), chords: used, count: chords.length, capo, sounds, sure };
  }

  // Shared with the chord library window and tests.
  window.FretChords = {
    parseChord, canonName, voicings, isChordLine, isChordName, classify, diagram, assignFingers, nameFor, namesFor, chordPictures, setLyricsOnly, isLyricsOnly: () => lyricsOnly, setLook, getLook: () => look, LYR_ICON, guessKey, TYPES, TUNING, SHARP_NAMES, FLAT_NAMES,
    customs: () => customs.slice(), addCustom, deleteCustom, useCustoms, cleanCustom,
    toolbox: () => toolbox.slice(), addToToolbox, removeFromToolbox, cleanToolbox,
    defaultIdx, setDefault, signature, tabSvg, getView: () => view, setView, showPanel: (v) => setPanel(v), isPanelOpen: () => panelOpen,
    TIME_SIGS, getTimeSig: () => timeSig, setTimeSig, timeName,
    TUNINGS, STANDARD, INSTRUMENTS, getCapo: () => capo, setCapo, soundsAs, getInstrument: () => instrument, setInstrument, getTuning: () => tuning.slice(), setTuning, tuningPreset, stringNames, midiName, cleanTuning,
    getLefty: () => lefty, setLefty,
    // Insert ▸ Chord: after the chord you pointed at (if you haven't clicked or typed since)
    hoverInsert: () => { const o = lastHover; if (!o || !o.local.node.isConnected) return null; return { name: o.name, fn: (name, i) => insertAfterOcc(o, name, i) }; },
    // The chords in the notes, in order, each with the fingering used (for the video overlay).
    songChords: () => {
      const seen = new Map();
      for (const o of occurrences()) {
        const k = `${o.name}|${o.v}`;
        if (!seen.has(k)) seen.set(k, { name: o.name, shape: voicings(o.name)[o.v] || null });
      }
      return [...seen.values()];
    },
    _easy: EASY, _frets: shapeFrets,
  };
})();
