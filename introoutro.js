/* My YouTube Guitar Companion · Edit ▸ Intro & Outro Ideas
 *
 * Ways to start a song before the singing comes in, and ways to end it, worked out
 * from the song in the editor: its key (Guess the Key), its chords, its first line and
 * the end of its chorus, and its style (blues when the I, IV and V are 7th chords).
 * Each idea can be heard (strummed with the song's instrument, tuning and capo, and
 * any lick plucked note by note) and put into the notes: an intro as an [Intro] above
 * the first section, an outro as an [Outro] at the end, with a lick written as tab.
 *
 * The menu item is there once the notes have chords in them.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  const editor = document.getElementById('editor');
  if (!E || !C || !editor) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const FLAT_MAJOR = new Set([5, 10, 3, 8, 1, 6]);          // F Bb Eb Ab Db Gb
  const FLAT_MINOR = new Set([2, 7, 0, 5, 10, 3]);          // Dm Gm Cm Fm Bbm Ebm
  const ICON = '<svg viewBox="0 0 24 24"><path d="M4 18V6M20 18V6"/><path d="M8 12h8"/><path d="M8 9l-3 3 3 3M16 9l3 3-3 3"/></svg>';

  // ---------------------------------------------------------------------------
  // The song
  // ---------------------------------------------------------------------------
  const lineText = (b) => b.textContent.replace(/ /g, ' ');
  const chordsIn = (b) => lineText(b).split(/\s+/).map((t) => t.replace(/[|()[\],]/g, '')).filter((t) => t && C.isChordName(t));
  function readSong() {
    C.classify();
    const g = C.guessKey();
    if (!g) return null;
    const blocks = [...editor.children];
    const lines = blocks.filter((b) => b.classList.contains('fn-chordline'));
    // the first line: the first chord line's chords (two lines if it has fewer than three)
    let first = lines.length ? chordsIn(lines[0]) : [];
    if (first.length < 3 && lines[1]) first = first.concat(chordsIn(lines[1]));
    first = first.slice(0, 4);
    // the end of the chorus: the last chord line before the next label, after [Chorus]
    let chorusEnd = [];
    const ci = blocks.findIndex((b) => /chorus/i.test(lineText(b)) && (b.classList.contains('fn-section') || (window.FretSections && window.FretSections.isLabel(b))) && !/pre/i.test(lineText(b)));
    if (ci >= 0) {
      for (let k = ci + 1; k < blocks.length; k++) {
        const b = blocks[k];
        if (b.classList.contains('fn-section')) break;
        if (b.classList.contains('fn-chordline')) chorusEnd = chordsIn(b);
      }
    }
    const last = lines.length ? chordsIn(lines[lines.length - 1]) : [];
    // style: blues when two or more of I7, IV7, V7 are there
    const parsed = g.chords.map((n) => C.parseChord(n)).filter(Boolean);
    const dom = new Set(parsed.filter((p) => /^(7|9|13|7#9)$/.test(p.type)).map((p) => (p.root - g.key.tonic + 12) % 12));
    const blues = [0, 5, 7].filter((d) => dom.has(d)).length >= 2;
    const flats = parsed.some((p) => p.flat);
    const jazz = !blues && parsed.filter((p) => /^(maj7|m7|m7b5|maj9|m9|13|69|6|dim7)$/.test(p.type)).length >= 2;
    return { key: g.key, sure: g.sure, chords: g.chords, first, chorusEnd, last, blues, jazz, flats };
  }

  // ---------------------------------------------------------------------------
  // The ideas. A chord is [half steps above the key note, chord type]; a bar is a list of
  // chords sharing its four beats. `play` says how it's strummed:
  //   strum (pop eighths) · shuffle (swung, blues) · hit (one strum, let it ring) · slow (ends slower)
  // `lick` is single notes: [half steps above the key note, beats].
  // ---------------------------------------------------------------------------
  const I = (t = '') => [0, t];
  const IDEAS = {
    intro: {
      major: [
        { id: 'first', name: 'The first line', desc: 'Play the chords the singing starts with, once through, so everyone hears the key and the groove before the words come in. The most natural intro there is.', song: 'first', play: 'strum' },
        { id: 'vamp', name: 'Vamp on the home chord', desc: 'Two or four bars of the I chord with the song\'s strum. Simple, sets the tempo, and the singer always knows where they are.', bars: [[I()], [I()], [I()], [I()]], play: 'strum' },
        { id: 'chorusend', name: 'The end of the chorus', desc: 'Start with the chorus\'s last line: the hook, played as a teaser before the verse.', song: 'chorusEnd', play: 'strum' },
        { id: 'pop', name: 'I – V – vi – IV', desc: 'The four chords behind a thousand pop songs: a full, familiar sound that leads straight back to the I.', bars: [[I()], [[7, '']], [[9, 'm']], [[5, '']]], play: 'strum' },
        { id: 'fifties', name: 'Turnaround: I – vi – IV – V', desc: 'The \'50s doo-wop turnaround. Ends on the V, which pulls you into the first verse.', bars: [[I()], [[9, 'm']], [[5, '']], [[7, '']]], play: 'strum' },
        { id: 'sus', name: 'Sus shimmer: Isus4 – I – Isus2 – I', desc: 'Stay on the home chord but move a finger: a gentle, ringing intro (great on acoustic).', bars: [[I('sus4')], [I()], [I('sus2')], [I()]], play: 'strum' },
        { id: 'away', name: 'Start away from home: IV – V – I', desc: 'Begin on the IV and arrive on the I just as the verse starts: a lift into the song.', bars: [[[5, '']], [[7, '']], [I()], [I()]], play: 'strum' },
      ],
      minor: [
        { id: 'first', name: 'The first line', desc: 'Play the chords the singing starts with, once through, so everyone hears the key and the groove before the words come in.', song: 'first', play: 'strum' },
        { id: 'vamp', name: 'Vamp on the home chord', desc: 'A few bars of the i chord with the song\'s strum: dark, steady, and it sets the tempo.', bars: [[I('m')], [I('m')], [I('m')], [I('m')]], play: 'strum' },
        { id: 'aeolian', name: 'i – ♭VII – ♭VI – ♭VII', desc: 'The rock minor walk (think "All Along the Watchtower"): restless and it loops forever.', bars: [[I('m')], [[10, '']], [[8, '']], [[10, '']]], play: 'strum' },
        { id: 'epic', name: 'i – ♭VI – ♭III – ♭VII', desc: 'The big, cinematic minor progression of modern pop.', bars: [[I('m')], [[8, '']], [[3, '']], [[10, '']]], play: 'strum' },
        { id: 'tension', name: 'i – iv – V7', desc: 'The major V (from harmonic minor) leans hard back to the i: classic tension before the verse.', bars: [[I('m')], [[5, 'm']], [[7, '7']], [[7, '7']]], play: 'strum' },
        { id: 'chorusend', name: 'The end of the chorus', desc: 'The chorus\'s last line as a teaser before the verse.', song: 'chorusEnd', play: 'strum' },
      ],
      blues: [
        { id: 'turn', name: 'Turnaround intro (from the V)', desc: 'The most common blues intro: the last four bars of a 12-bar blues, V7 – IV7 – I7 – V7. The band starts on the V and the verse starts on the I.', bars: [[[7, '7']], [[5, '7']], [I('7')], [[7, '7']]], play: 'shuffle' },
        { id: 'walkdown', name: 'Walk-down lick, then the V', desc: 'Over the I7, a line walks down from the high root (8 – ♭7 – 6 – ♭6 – 5) and lands on the V7: the classic blues turnaround lick.', bars: [[I('7')], [[7, '7']]], lick: [[12, 1], [10, 1], [9, 1], [8, 1], [7, 2]], play: 'shuffle' },
        { id: 'quick', name: 'Quick change: I7 – IV7 – I7 – V7', desc: 'A short shuffle that touches every chord of the blues before the verse.', bars: [[I('7')], [[5, '7']], [I('7')], [[7, '7']]], play: 'shuffle' },
        { id: 'vamp', name: 'Shuffle vamp on the I7', desc: 'Two bars of the I7 shuffle and a hit on the V7: simple and swinging.', bars: [[I('7')], [I('7')], [I('7')], [[7, '7']]], play: 'shuffle' },
        { id: 'first', name: 'The first line', desc: 'The chords the singing starts with, once through.', song: 'first', play: 'shuffle' },
      ],
    },
    outro: {
      major: [
        { id: 'ring', name: 'Ring out on the I', desc: 'End the last line on the home chord, strum it once and let it ring. Clean and always right.', bars: [[I()], [I()]], play: 'hit' },
        { id: 'tag', name: 'Tag: the last line three times', desc: 'Repeat the song\'s last line (or the chorus\'s) three times, then land on the I. The audience knows it\'s the end.', song: 'tag', play: 'strum' },
        { id: 'plagal', name: 'Amen: IV – I', desc: 'The plagal cadence: soft, warm, final (the "Amen" at the end of hymns).', bars: [[[5, '']], [I()]], play: 'slow' },
        { id: 'minorfour', name: 'IV – iv – I', desc: 'Turn the IV minor for one bar before the I: bittersweet and very satisfying (Beatles, Radiohead, Elton John).', bars: [[[5, '']], [[5, 'm']], [I()], [I()]], play: 'slow' },
        { id: 'rock', name: 'Rock ending: ♭VI – ♭VII – I', desc: 'Two big chords from outside the key climb to the I: a triumphant finish (it\'s the Mario ending).', bars: [[[8, '']], [[10, '']], [I()]], play: 'hit' },
        { id: 'perfect', name: 'ii – V – I, slowing down', desc: 'The strongest pull home there is. Slow down over the last two bars (a ritardando) and let the I ring.', bars: [[[2, 'm']], [[7, '7']], [I()]], play: 'slow' },
      ],
      minor: [
        { id: 'ring', name: 'Ring out on the i', desc: 'End on the home chord, one strum, let it ring.', bars: [[I('m')], [I('m')]], play: 'hit' },
        { id: 'aeolian', name: '♭VI – ♭VII – i', desc: 'Climb to the i through the two chords just below it: strong and dark.', bars: [[[8, '']], [[10, '']], [I('m')]], play: 'hit' },
        { id: 'picardy', name: 'Picardy third: iv – V7 – I', desc: 'A sad song that ends on a major chord: a ray of light in the very last bar (a Bach favourite).', bars: [[[5, 'm']], [[7, '7']], [I()]], play: 'slow' },
        { id: 'tag', name: 'Tag: the last line three times', desc: 'Repeat the last line three times, then land on the i.', song: 'tag', play: 'strum' },
        { id: 'fade', name: 'Fade on i – ♭VII', desc: 'Keep rocking between the i and the ♭VII and get quieter each time round: a fade-out by hand.', bars: [[I('m')], [[10, '']], [I('m')], [[10, '']], [I('m')], [[10, '']]], play: 'fade' },
      ],
      blues: [
        { id: 'slide', name: 'Slide in from a half step up: ♭II9 – I9', desc: 'The classic blues ending: after the last line, hit the 9th chord a half step above the I and slide it down onto the I9.', bars: [[I('7')], [[1, '9'], I('9')]], play: 'hit' },
        { id: 'walkup', name: 'Walk-up ending', desc: 'Over the last bar the bass walks up from the 5 to the root (5 – ♭6 – 6 – ♭7 – 7 – 8), then everyone hits the I9 together.', bars: [[I('7')], [I('9')]], lick: [[-5, 0.5], [-4, 0.5], [-3, 0.5], [-2, 0.5], [-1, 1], [0, 1]], low: true, play: 'hit' },
        { id: 'v7stop', name: 'Stop on the V, then the I', desc: 'Hit the V7 (the #9 adds grit), stop, then end on the I7: call and answer.', bars: [[[7, '7#9']], [I('7')]], play: 'hit' },
        { id: 'turnstop', name: 'Walk-down lick, end on the I9', desc: 'The turnaround lick walks down (8 – ♭7 – 6 – ♭6 – 5), but instead of going round again it resolves onto the I9.', bars: [[I('7')], [I('9')]], lick: [[12, 1], [10, 1], [9, 1], [8, 1], [7, 2]], play: 'hit' },
      ],
    },
  };

  // ---------------------------------------------------------------------------
  // More styles. Chords are roman numerals in the key: I IV V major, ii vi minor (a small
  // numeral is minor), ♭ / b in front borrows from below (bVII), and a type after it:
  // I7 (dominant), Imaj7, ii7 (m7), ii7b5, I5 (power chord), Isus4, I9, I6 …
  // `play`: groove (the style's strum) · hit (one strum, let it ring) · slow (ends slower)
  //         stops (hits on 1 and 3) · roll (a fast strummed crash) · fade (quieter each time)
  // ---------------------------------------------------------------------------
  const STYLES = {
    pop: { name: 'Pop / Folk', pattern: { count: '1 + 2 + 3 + 4 +', strokes: 'D - D U - U D U' } },
    rock: {
      name: 'Rock', pattern: { count: '1 + 2 + 3 + 4 +', strokes: 'D D D D D D D D' },
      intro: {
        major: [
          { id: 'riff', name: 'Power riff: I5 – ♭VII5 – IV5 – I5', desc: 'Power chords (just the root and fifth), straight eighths, all downstrokes: the sound of classic rock.', bars: [['I5'], ['bVII5'], ['IV5'], ['I5']], play: 'groove' },
          { id: 'drive', name: 'Drive on the I, then the V', desc: 'Three bars chugging on the I and a bar on the V that kicks the verse in.', bars: [['I5'], ['I5'], ['I5'], ['V5']], play: 'groove' },
          { id: 'mixo', name: 'I – ♭III – IV', desc: 'The bluesy rock climb (think "Smoke on the Water" shapes) on power chords.', bars: [['I5'], ['bIII5'], ['IV5'], ['IV5']], play: 'groove' },
          { id: 'first', name: 'The first line, driving', desc: 'The song’s first line with driving eighths.', song: 'first', play: 'groove' },
        ],
        minor: [
          { id: 'riff', name: 'Power riff: i5 – ♭VI5 – ♭VII5 – i5', desc: 'Dark power chords climbing back to the i: hard rock and metal’s favourite.', bars: [['i5'], ['bVI5'], ['bVII5'], ['i5']], play: 'groove' },
          { id: 'gallop', name: 'Chug on the i, hit the ♭VII', desc: 'Three bars of the i and a push on the ♭VII.', bars: [['i5'], ['i5'], ['i5'], ['bVII5']], play: 'groove' },
          { id: 'first', name: 'The first line, driving', desc: 'The song’s first line with driving eighths.', song: 'first', play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'crash', name: 'Big ending: roll on the I', desc: 'Everyone hammers the I as fast as they can and lets it crash: the stadium ending.', bars: [['I5'], ['I']], play: 'roll' },
          { id: 'climb', name: '♭VI – ♭VII – I', desc: 'Two big borrowed chords that climb to the I.', bars: [['bVI'], ['bVII'], ['I']], play: 'hit' },
          { id: 'stops', name: 'Stop-time: I – IV – I hits', desc: 'Short hits on 1 and 3 with silence between, then the I rings.', bars: [['I5'], ['IV5'], ['I5']], play: 'stops' },
        ],
        minor: [
          { id: 'crash', name: 'Big ending: roll on the i', desc: 'Hammer the i and let it crash.', bars: [['i5'], ['i']], play: 'roll' },
          { id: 'climb', name: '♭VI – ♭VII – i', desc: 'Climb to the i through the two chords below it.', bars: [['bVI5'], ['bVII5'], ['i5']], play: 'hit' },
          { id: 'stops', name: 'Stop-time: i – ♭VII – i hits', desc: 'Short hits and silence, then the i rings.', bars: [['i5'], ['bVII5'], ['i5']], play: 'stops' },
        ],
      },
    },
    country: {
      name: 'Country', pattern: { count: '1 + 2 + 3 + 4 +', strokes: 'B - D U B - D U', note: 'B: the chord\'s bass note on its own (boom-chick)' },
      intro: {
        major: [
          { id: 'boom', name: 'Boom-chick: I – IV – I – V', desc: 'Bass note, strum, bass note, strum: the classic country rhythm round the three main chords.', bars: [['I'], ['IV'], ['I'], ['V']], play: 'groove' },
          { id: 'kick', name: 'Kick off from the V: V – IV – I', desc: 'The band comes in on the V and walks home, like a fiddle kick-off.', bars: [['V'], ['IV'], ['I'], ['I']], play: 'groove' },
          { id: 'walk', name: 'Bass walk-up into the I', desc: 'On the V, the bass walks up 5 – 6 – 7 to the root, landing as the verse starts.', bars: [['V'], ['I']], lick: [[-5, 1], [-3, 1], [-1, 1], [0, 1]], low: true, play: 'groove' },
          { id: 'first', name: 'The first line, boom-chick', desc: 'The song’s first line with the boom-chick strum.', song: 'first', play: 'groove' },
        ],
        minor: [
          { id: 'boom', name: 'Boom-chick: i – ♭VII – i – V', desc: 'Outlaw country in a minor key.', bars: [['i'], ['bVII'], ['i'], ['V']], play: 'groove' },
          { id: 'first', name: 'The first line, boom-chick', desc: 'The song’s first line with the boom-chick strum.', song: 'first', play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'shave', name: 'V7 – I with a bass run', desc: 'The V7 and a bass run (5 – 6 – 7 – 8) down into the last I: the "shave and a haircut" of country.', bars: [['V7'], ['I']], lick: [[-5, 1], [-3, 1], [-1, 1], [0, 1]], low: true, play: 'hit' },
          { id: 'tag', name: 'Tag: IV – V – I', desc: 'One last trip round the main chords, then the I rings.', bars: [['IV'], ['V'], ['I']], play: 'slow' },
          { id: 'two', name: 'Two hits: I … I', desc: 'Stop, then two short hits on the I.', bars: [['V'], ['I']], play: 'stops' },
        ],
        minor: [
          { id: 'end', name: 'iv – V – i', desc: 'Home through the iv and the major V.', bars: [['iv'], ['V7'], ['i']], play: 'slow' },
        ],
      },
    },
    ballad: {
      name: 'Ballad', pattern: { count: '1 + 2 + 3 + 4 +', strokes: 'D - - - D - D U' },
      intro: {
        major: [
          { id: 'soft', name: 'Soft I – vi – IV – V', desc: 'The four chords of a slow-dance ballad, strummed gently.', bars: [['I'], ['vi'], ['IV'], ['V']], play: 'groove' },
          { id: 'add9', name: 'Ringing Iadd9 – IV – Iadd9', desc: 'Let the strings ring: the added 9th gives the I a shimmer.', bars: [['Iadd9'], ['IV'], ['Iadd9'], ['Iadd9']], play: 'groove' },
          { id: 'line', name: 'Descending bass: I – V/7 – vi – IV', desc: 'The bass walks down under the chords (the "Let It Be" / "Whiter Shade" move).', bars: [['I'], ['V'], ['vi'], ['IV']], lick: [[0, 4], [-1, 4], [-3, 4], [-5, 4]], low: true, along: true, play: 'groove' },
          { id: 'first', name: 'The first line, gently', desc: 'The song’s first line, slow and gentle.', song: 'first', play: 'groove' },
        ],
        minor: [
          { id: 'soft', name: 'i – ♭VI – ♭III – ♭VII', desc: 'A slow, sad sweep through the minor key.', bars: [['i'], ['bVI'], ['bIII'], ['bVII']], play: 'groove' },
          { id: 'line', name: 'Falling bass: i – i/♭7 – i/6 – ♭VI', desc: 'The root falls a step at a time under the i (the "Stairway" / "Michelle" line).', bars: [['i'], ['i'], ['i'], ['bVI']], lick: [[0, 4], [-2, 4], [-3, 4], [-4, 4]], low: true, along: true, play: 'groove' },
          { id: 'first', name: 'The first line, gently', desc: 'The song’s first line, slow and gentle.', song: 'first', play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'iviv', name: 'IV – iv – I, very slow', desc: 'The bittersweet minor iv, then home.', bars: [['IV'], ['iv'], ['I']], play: 'slow' },
          { id: 'maj7', name: 'ii7 – V7sus4 – Imaj7', desc: 'A soft ending that lingers: the sus4 and the maj7 leave it floating.', bars: [['ii7'], ['V7sus4'], ['Imaj7']], play: 'slow' },
          { id: 'ring', name: 'Iadd9, let it ring', desc: 'One gentle strum of the Iadd9 and silence.', bars: [['IV'], ['Iadd9']], play: 'hit' },
        ],
        minor: [
          { id: 'iv', name: 'iv – i', desc: 'A soft minor plagal ending.', bars: [['iv'], ['i']], play: 'slow' },
          { id: 'picardy', name: 'iv – V – I (Picardy)', desc: 'End the sad song on a major chord.', bars: [['iv'], ['V'], ['I']], play: 'slow' },
        ],
      },
    },
    reggae: {
      name: 'Reggae', pattern: { count: '1 + 2 + 3 + 4 +', strokes: '- - D - - - D -', short: true, note: 'short, choked chops on 2 and 4 (the skank)' },
      intro: {
        major: [
          { id: 'skank', name: 'Skank: I – IV', desc: 'Two chords, chopped short on beats 2 and 4: the heartbeat of reggae.', bars: [['I'], ['I'], ['IV'], ['IV']], play: 'groove' },
          { id: 'pop', name: 'I – V – vi – IV, skanked', desc: 'The pop progression with a reggae chop.', bars: [['I'], ['V'], ['vi'], ['IV']], play: 'groove' },
          { id: 'first', name: 'The first line, skanked', desc: 'The song’s first line on the off-beat chops.', song: 'first', play: 'groove' },
        ],
        minor: [
          { id: 'skank', name: 'Skank: i – iv', desc: 'Roots reggae in a minor key.', bars: [['i'], ['i'], ['iv'], ['iv']], play: 'groove' },
          { id: 'drop', name: 'i – ♭VII', desc: 'A two-chord one-drop groove.', bars: [['i'], ['bVII'], ['i'], ['bVII']], play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'fade', name: 'Fade on the skank', desc: 'Keep the I – IV chop going and get quieter: the dub fade.', bars: [['I'], ['IV'], ['I'], ['IV'], ['I'], ['IV']], play: 'fade' },
          { id: 'stop', name: 'Stop on the I', desc: 'A last bar of the groove and a single hit on the I.', bars: [['IV'], ['I']], play: 'hit' },
        ],
        minor: [
          { id: 'fade', name: 'Fade on i – iv', desc: 'Let it fade out on the groove.', bars: [['i'], ['iv'], ['i'], ['iv'], ['i'], ['iv']], play: 'fade' },
        ],
      },
    },
    funk: {
      name: 'Funk', pattern: { count: '1 e + a 2 e + a 3 e + a 4 e + a', strokes: 'D - X U - U X - D - X U - U X -', short: true, note: 'X: a muted scratch' },
      intro: {
        major: [
          { id: 'nine', name: 'One-chord groove on the I9', desc: 'Funk lives on one chord: sixteenths, scratches, and a 9th chord.', bars: [['I9'], ['I9'], ['I9'], ['I9']], play: 'groove' },
          { id: 'two', name: 'I7 – IV7 vamp', desc: 'Two dominant chords trading bars (James Brown territory).', bars: [['I7'], ['IV7'], ['I7'], ['IV7']], play: 'groove' },
          { id: 'twofive', name: 'ii7 – V7 vamp', desc: 'A smooth two-chord loop (Chic, Earth Wind & Fire).', bars: [['ii7'], ['V7'], ['ii7'], ['V7']], play: 'groove' },
        ],
        minor: [
          { id: 'm7', name: 'One-chord groove on the i7', desc: 'A minor 7 vamp with sixteenth scratches.', bars: [['i7'], ['i7'], ['i7'], ['i7']], play: 'groove' },
          { id: 'dorian', name: 'i7 – IV7 (Dorian)', desc: 'The minor-to-dominant swap behind "Oye Como Va" and countless funk tunes.', bars: [['i7'], ['IV7'], ['i7'], ['IV7']], play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'sharp9', name: 'Hit the I7♯9 and stop', desc: 'The "Hendrix chord": one big hit to finish.', bars: [['I9'], ['I7#9']], play: 'hit' },
          { id: 'fade', name: 'Vamp and fade', desc: 'Keep the groove and fade it out.', bars: [['I9'], ['IV7'], ['I9'], ['IV7'], ['I9'], ['IV7']], play: 'fade' },
        ],
        minor: [
          { id: 'hit', name: 'Hit the i9', desc: 'One last stab on the minor 9.', bars: [['i7'], ['i9']], play: 'hit' },
          { id: 'fade', name: 'Vamp on i7 – IV7 and fade', desc: 'Fade out on the Dorian vamp.', bars: [['i7'], ['IV7'], ['i7'], ['IV7']], play: 'fade' },
        ],
      },
    },
    jazz: {
      name: 'Jazz', pattern: { count: '1 + 2 + 3 + 4 +', strokes: 'D - - D - - - -', short: true, note: 'the Charleston: on 1 and the "and" of 2, short' },
      intro: {
        major: [
          { id: 'twofive', name: 'ii7 – V7 – Imaj7', desc: 'The two-five-one, the backbone of jazz harmony.', bars: [['ii7'], ['V7'], ['Imaj7'], ['Imaj7']], play: 'groove' },
          { id: 'turn', name: 'Turnaround: Imaj7 – vi7 – ii7 – V7', desc: 'The "rhythm changes" turnaround that leads into the head.', bars: [['Imaj7'], ['vi7'], ['ii7'], ['V7']], play: 'groove' },
          { id: 'tritone', name: 'Tritone sub: ii7 – ♭II7 – Imaj7', desc: 'Swap the V7 for the dominant a half step above the I: the bass slides down chromatically.', bars: [['ii7'], ['bII7'], ['Imaj7'], ['Imaj7']], play: 'groove' },
          { id: 'iii', name: 'iii7 – VI7 – ii7 – V7', desc: 'A longer cycle of fifths into the tune.', bars: [['iii7'], ['VI7'], ['ii7'], ['V7']], play: 'groove' },
        ],
        minor: [
          { id: 'twofive', name: 'iiø7 – V7 – i6', desc: 'The minor two-five-one, with the half-diminished ii.', bars: [['ii7b5'], ['V7'], ['i6'], ['i6']], play: 'groove' },
          { id: 'line', name: 'i – i(maj7) – i7 – i6', desc: 'One note falls through the i chord (the "My Funny Valentine" line).', bars: [['i'], ['imaj7'], ['i7'], ['i6']], play: 'groove' },
        ],
      },
      outro: {
        major: [
          { id: 'six', name: 'ii7 – V7 – I6', desc: 'End on the I6: the classic big-band final chord.', bars: [['ii7'], ['V7'], ['I6']], play: 'slow' },
          { id: 'backdoor', name: 'Back door: iv7 – ♭VII7 – Imaj7', desc: 'Come home "through the back door" instead of through the V.', bars: [['iv7'], ['bVII7'], ['Imaj7']], play: 'slow' },
          { id: 'tag', name: 'Tag: iii7 – VI7 – ii7 – V7 – I', desc: 'The turnaround played round once more, then home.', bars: [['iii7'], ['VI7'], ['ii7'], ['V7'], ['Imaj7']], play: 'slow' },
        ],
        minor: [
          { id: 'six', name: 'iiø7 – V7 – i6', desc: 'The minor two-five-one ending on the i6.', bars: [['ii7b5'], ['V7'], ['i6']], play: 'slow' },
        ],
      },
    },
  };
  const STYLE_ORDER = ['pop', 'rock', 'blues', 'country', 'ballad', 'reggae', 'funk', 'jazz'];
  // Roman numeral → [half steps above the key note, chord type]
  const ROMAN = { i: 0, ii: 2, iii: 4, iv: 5, v: 7, vi: 9, vii: 11 };
  function roman(str) {
    const m = /^([b#♭♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/.exec(str);
    if (!m) return [0, ''];
    const d = ROMAN[m[2].toLowerCase()] + (/[b♭]/.test(m[1]) ? -1 : m[1] ? 1 : 0);
    const small = m[2] === m[2].toLowerCase();
    let t = m[3];
    if (small) t = t === '' ? 'm' : t === '5' || t === 'dim' || t === 'dim7' || t.startsWith('m') ? (t === 'maj7' ? 'mmaj7' : t) : t === '7b5' ? 'm7b5' : `m${t}`;
    if (small && m[3] === 'maj7') t = 'mmaj7';
    return [(d + 12) % 12, t];
  }

  // ---------------------------------------------------------------------------
  // Turning an idea into chord names (in the key), bars and notes
  // ---------------------------------------------------------------------------
  let song = null;
  let key = null;                  // { tonic, mode }
  let style = 'auto';
  const useFlats = () => (song && song.flats) || (key.mode === 'major' ? FLAT_MAJOR : FLAT_MINOR).has(key.tonic);
  const spell = (pc) => (useFlats() ? FLAT : SHARP)[((pc % 12) + 12) % 12];
  // a chord borrowed from below (♭II, ♭III, ♭VI, ♭VII in a major key) is spelled with a flat: E♭ in G, not D♯
  const spellDeg = (d) => (([1, 3, 8, 10].includes(((d % 12) + 12) % 12) && (key.mode === 'major' || d % 12 === 1)) ? FLAT : (useFlats() ? FLAT : SHARP))[((key.tonic + d) % 12 + 12) % 12];
  const nameOf = (c) => {
    const [d, t] = typeof c === 'string' ? roman(c) : c;
    const n = spellDeg(d) + t;
    return C.isChordName(n) ? n : spellDeg(d) + (t.startsWith('m') ? 'm' : t === '7#9' || t === '9' ? '7' : '');
  };
  // the style: picked, or guessed from the song's chords (7ths on I, IV and V: blues; lots of maj7 / m7: jazz)
  const styleNow = () => (style === 'auto' ? (song && song.blues ? 'blues' : song && song.jazz ? 'jazz' : 'pop') : style);
  function ideasFor(kind) {
    const st = styleNow();
    if (st === 'blues') return IDEAS[kind].blues;
    if (st === 'pop' || !STYLES[st][kind]) return IDEAS[kind][key.mode];
    return STYLES[st][kind][key.mode] || STYLES[st][kind].major;
  }
  /** bars: list of lists of chord names */
  function barsOf(idea) {
    if (idea.song === 'first') return song.first.length ? song.first.map((n) => [n]) : null;
    if (idea.song === 'chorusEnd') return song.chorusEnd.length ? song.chorusEnd.map((n) => [n]) : null;
    if (idea.song === 'tag') {
      const line = song.chorusEnd.length ? song.chorusEnd : song.last;
      if (!line.length) return null;
      const home = nameOf(I(key.mode === 'minor' && styleNow() !== 'blues' ? 'm' : styleNow() === 'blues' ? '7' : ''));
      return [...line.map((n) => [n]), ...line.map((n) => [n]), ...line.map((n) => [n]), [home]];
    }
    return idea.bars.map((bar) => bar.map(nameOf));
  }
  // Notes of a lick, as MIDI (in the shapes' pitch, before the capo): a register the instrument has
  function lickNotes(idea) {
    if (!idea.lick) return null;
    const tuning = C.getTuning();
    const low = Math.min(...tuning), high = Math.max(...tuning) + 12;
    // the key note: low for a bass line, otherwise around the middle of the neck
    let root = key.tonic;
    const target = idea.low ? low + 7 : (low + high) / 2;
    while (root + 12 <= target) root += 12;
    if (idea.low) { while (root - 5 < low) root += 12; }
    else { while (root + 12 > high) root -= 12; while (root - 5 < low) root += 12; }
    return idea.lick.map(([d, beats]) => ({ m: root + d, beats }));
  }

  // ---------------------------------------------------------------------------
  // Hearing it
  // ---------------------------------------------------------------------------
  let bpm = 90, playingId = null, timers = [], endTimer = 0;
  const S = () => window.FretStrums && window.FretStrums.sound;
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    clearTimeout(endTimer);
    if (S()) S().stop();
    playingId = null;
    render();
  }
  // ---------------------------------------------------------------------------
  // The strum: shown on each idea, played, and put in the notes with it
  // ---------------------------------------------------------------------------
  const BLUES_PATTERN = { count: '1 + 2 + 3 + 4 +', strokes: 'D U D U D U D U', swing: true, note: 'swung eighths (the shuffle)' };
  const timeSig = () => (C.getTimeSig ? C.getTimeSig() : 4);
  const countFor = (tb, sub) => {
    if (tb === 6 || tb === 12) return Array.from({ length: tb }, (_, k) => String(k + 1)).join(' ');
    const per = sub === 4 ? ['', 'e', '+', 'a'] : sub === 2 ? ['', '+'] : [''];
    return Array.from({ length: tb }, (_, k) => per.map((c) => c || String(k + 1)).join(' ')).join(' ');
  };
  /** The strum for an idea: { count, strokes, swing, short, note } (the groove for its style and time signature) */
  function patternFor(idea, part = 'groove') {
    const tb = timeSig(), st = styleNow();
    const play = part === 'last' ? 'hit' : idea.play;
    if (play === 'hit') return { count: '1', strokes: 'D', note: 'one strum, let it ring' };
    if (tb !== 4) {
      // other time signatures: a plain strum that fits the bar
      const swing = st === 'blues';
      if (play === 'slow' || play === 'stops') return { count: countFor(tb, 1), strokes: ['D', ...Array(tb - 1).fill('-')].join(' '), short: play === 'stops', note: play === 'slow' ? 'slowing down' : 'short hits' };
      if (tb === 3) return { count: countFor(3, 2), strokes: 'D - D U D U', swing };
      if (tb === 2) return { count: countFor(2, 2), strokes: 'D - D U', swing };
      if (tb === 6) return { count: countFor(6), strokes: 'D - U D - U' };
      return { count: countFor(12), strokes: 'D - U D - U D - U D - U' };
    }
    if (play === 'slow') return { count: '1 + 2 + 3 + 4 +', strokes: 'D - - - D - - -', note: 'slowing down' };
    if (play === 'stops') return { count: '1 + 2 + 3 + 4 +', strokes: 'D - - - D - - -', short: true, note: 'short hits, silence between' };
    if (play === 'roll') return { count: '1 e + a 2 e + a 3 e + a 4 e + a', strokes: 'D D D D D D D D D D D D D D D D', note: 'as fast as you can' };
    if (st === 'blues' || idea.play === 'shuffle') return BLUES_PATTERN;
    return (STYLES[st] || STYLES.pop).pattern;
  }

  function play(idea) {
    const snd = S();
    if (!snd) { E.toast('The sound isn\'t ready yet.'); return; }
    stop();
    const bars = barsOf(idea);
    if (!bars) return;
    playingId = idea.id;
    render();
    const capo = C.getCapo();
    const beat = 60 / bpm;                         // a quarter note
    // the song's time signature: a bar is this many quarter notes
    const tb = timeSig();
    const eighths = tb === 6 || tb === 12;
    const barQ = eighths ? tb / 2 : tb;
    const t0 = snd.start() + 0.12;
    let t = t0;
    // when each bar starts (slow endings stretch the last two bars)
    const lens = bars.map((_, i) => {
      if (idea.play === 'slow' && i >= bars.length - 2) return barQ * beat * (i === bars.length - 1 ? 1.6 : 1.25);
      return barQ * beat;
    });
    const events = [];
    const starts = [];
    bars.forEach((bar, i) => {
      const len = lens[i], last = i === bars.length - 1;
      starts.push(t);
      // an outro ends on one strum left ringing; an intro keeps going into the verse
      const pat = patternFor(idea, last && kind === 'outro' && idea.play !== 'fade' ? 'last' : 'groove');
      const toks = pat.strokes.split(/\s+/);
      const n = toks.length;
      const stepLen = len / n;
      const beatsInBar = eighths ? tb : tb;           // tokens per beat for swing (8ths: two per beat)
      const level = idea.play === 'fade' ? Math.max(0.15, 1 - i / bars.length) : 1;
      bar.forEach((name, k) => {
        const from = Math.floor((k * n) / bar.length), to = Math.floor(((k + 1) * n) / bar.length);
        for (let s2 = from; s2 < to; s2++) {
          const tok = toks[s2];
          if (tok === '-') continue;
          let at = s2 * stepLen;
          if (pat.swing && n === beatsInBar * 2 && s2 % 2) at = (s2 - 1) * stepLen + stepLen * (4 / 3);   // swung off-beat
          const onBeat = n <= beatsInBar || s2 % Math.round(n / beatsInBar) === 0;
          const acc = (onBeat ? 1 : 0.7) * level;
          events.push({ at: t + at, name, dir: tok.replace('>', ''), acc, short: pat.short ? stepLen * 0.9 : 0 });
        }
        if (pat.strokes === 'D' && k > 0) events.push({ at: t + (k * len) / bar.length, name, dir: 'D', acc: level });   // a hit for each chord in the bar
      });
      t += len;
    });
    // a lick: plucked notes from the first beat (a walk-up: ending just as the last bar starts)
    const notes = lickNotes(idea);
    if (notes) {
      const total = notes.reduce((a, x) => a + x.beats, 0) * beat;
      let lt = idea.low && !idea.along ? starts[starts.length - 1] - total : t0;
      notes.forEach((x) => { events.push({ at: lt, note: x.m + capo, len: x.beats * beat * 1.05 }); lt += x.beats * beat; });
    }
    // Schedule a little ahead with timers (so Stop works at once)
    events.sort((a, b) => a.at - b.at);
    events.forEach((ev) => {
      const ms = Math.max(0, (ev.at - snd.now() - 0.08) * 1000);
      timers.push(setTimeout(() => {
        if (playingId !== idea.id) return;
        if (ev.note != null) { snd.note(ev.note, ev.at, 0.55, ev.len); return; }
        if (ev.dir === 'B') { const ns = snd.chordNotes(ev.name); snd.note(ns[0], ev.at, 0.6 * ev.acc, beat); return; }   // the bass note
        snd.chord(ev.name, ev.at, ev.dir, ev.acc, beat / 2);
        if (ev.short && snd.mute) snd.mute(ev.at + ev.short);
      }, ms));
    });
    endTimer = setTimeout(() => { if (playingId === idea.id) { playingId = null; render(); } }, (t - t0 + 2.5) * 1000);
  }


  // ---------------------------------------------------------------------------
  // Putting it in the notes
  // ---------------------------------------------------------------------------
  // A lick as tab: each note on the string nearest the last one (frets 0–12, from the capo)
  function tabLines(notes) {
    const tuning = C.getTuning();
    const names = C.stringNames ? C.stringNames(tuning) : tuning.map((m) => SHARP[m % 12]);
    const cols = tuning.map(() => '');
    let prevFret = 5;
    notes.forEach((n) => {
      let best = -1, bf = 99;
      tuning.forEach((o, s) => { const f = n.m - o; if (f >= 0 && f <= 12 && Math.abs(f - prevFret) < Math.abs(bf - prevFret)) { best = s; bf = f; } });
      const w = String(bf).length + 1 + (n.beats >= 2 ? 2 : n.beats >= 1 ? 1 : 0);
      tuning.forEach((_, s) => { cols[s] += s === best ? `-${bf}`.padEnd(w + 1, '-') : '-'.repeat(w + 1); });
      if (best >= 0) prevFret = bf;
    });
    const width = Math.max(...names.map((x) => x.length));
    return tuning.map((_, s) => s).reverse().map((s) => `${names[s].padEnd(width)}|${cols[s]}-|`);
  }
  const para = (text, cls) => { const p = document.createElement('p'); if (text) p.textContent = text; else p.appendChild(document.createElement('br')); if (cls) p.className = cls; return p; };
  function insert(idea, kind) {
    const bars = barsOf(idea);
    if (!bars) return;
    const label = kind === 'intro' ? '[Intro]' : '[Outro]';
    const chordLine = bars.map((b) => b.join(' ')).join('   ');
    const notes = lickNotes(idea);
    const lines = [para(label), para(chordLine)];
    const pat = patternFor(idea);
    if (pat.strokes !== 'D') {
      const x = pat.count.split(/\s+/), y = pat.strokes.split(/\s+/), w = x.map((c, k) => Math.max(c.length, (y[k] || '').length));
      lines.push(para(''), para(x.map((c, k) => c.padEnd(w[k])).join(' ').trimEnd(), 'fn-strum'), para(y.map((c, k) => c.padEnd(w[k])).join(' ').trimEnd(), 'fn-strum'));
    }
    if (notes) { lines.push(para('')); tabLines(notes).forEach((l) => lines.push(para(l))); }
    E.asOneStep(() => {
      if (kind === 'intro') {
        // above the first section (or the first chord line), after the title and details
        const kids = [...editor.children];
        let at = kids.find((b) => b.classList.contains('fn-section') || b.classList.contains('fn-chordline'));
        if (!at) at = kids.find((b, i) => i > 0 && !/^H/.test(b.tagName) && !b.classList.contains('fn-details') && !b.classList.contains('fn-blank'));
        const frag = [...lines, para('')];
        if (at) frag.forEach((p) => at.before(p)); else frag.forEach((p) => editor.appendChild(p));
      } else {
        const lastBlock = editor.lastElementChild;
        if (lastBlock && lastBlock.textContent.trim()) editor.appendChild(para(''));
        lines.forEach((p) => editor.appendChild(p));
        editor.appendChild(para(''));
      }
    });
    C.classify();
    lines[0].scrollIntoView({ block: 'center' });
    E.toast(`${label} put in your notes: ${chordLine}`);
  }

  // ---------------------------------------------------------------------------
  // The window
  // ---------------------------------------------------------------------------
  const overlay = h('div', 'cl-overlay io-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win io-win" role="dialog" aria-modal="true" aria-label="Intro & Outro Ideas" tabindex="-1">
      <div class="cl-head"><span class="cl-title">Intro &amp; Outro Ideas</span><button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="io-top">
        <div class="tn-seg io-kind" role="radiogroup" aria-label="Intro or outro">
          <button data-kind="intro" role="radio">Intro</button><button data-kind="outro" role="radio">Outro</button>
        </div>
        <label class="io-field">Key <select class="io-key" aria-label="Key"></select></label>
        <label class="io-field">Style <select class="io-style" aria-label="Style"><option value="auto">Auto</option>${STYLE_ORDER.map((k) => `<option value="${k}">${k === 'blues' ? 'Blues' : STYLES[k].name}</option>`).join('')}</select></label>
        <span class="io-field io-bpm" title="Tempo for listening (beats per minute)">BPM <button data-bpm="-5" aria-label="Slower">−</button><input type="text" inputmode="numeric" aria-label="BPM"><button data-bpm="5" aria-label="Faster">+</button></span>
      </div>
      <div class="io-about"></div>
      <div class="io-list"></div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);
  let kind = 'intro';

  function fillKeys() {
    const sel = $o('.io-key');
    sel.textContent = '';
    for (const mode of ['major', 'minor']) {
      for (let t = 0; t < 12; t++) {
        const o = h('option', null, `${(mode === 'major' ? (FLAT_MAJOR.has(t) ? FLAT : SHARP) : (FLAT_MINOR.has(t) ? FLAT : SHARP))[t]} ${mode}${song && song.key.tonic === t && song.key.mode === mode ? ' (guessed)' : ''}`);
        o.value = `${t}|${mode}`;
        sel.appendChild(o);
      }
    }
    sel.value = `${key.tonic}|${key.mode}`;
  }
  function render() {
    if (overlay.hidden || !key) return;
    overlay.querySelectorAll('[data-kind]').forEach((b) => { const on = b.dataset.kind === kind; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    const inp = $o('.io-bpm input');
    if (document.activeElement !== inp) inp.value = String(bpm);
    const st = styleNow();
    const inst = (C.INSTRUMENTS.find((x) => x.id === C.getInstrument()) || { name: 'Guitar' }).name;
    const p = C.tuningPreset();
    const capo = C.getCapo();
    const stName = st === 'blues' ? 'Blues' : STYLES[st].name;
    const why = style !== 'auto' ? '' : st === 'blues' ? ' (the song\'s 7th chords sound like the blues)' : st === 'jazz' ? ' (the song\'s 7th chords sound like jazz)' : '';
    $o('.io-about').textContent = `${stName} ideas for ${spell(key.tonic)} ${key.mode}${why}. Played on ${inst}, ${p ? p.name.replace(/\s*\([^)]*\)$/, '') : 'your'} tuning${capo ? `, capo ${capo}` : ''}, in ${C.timeName ? C.timeName() : '4/4'}.`;
    const list = $o('.io-list');
    list.textContent = '';
    ideasFor(kind).forEach((idea) => {
      const bars = barsOf(idea);
      if (!bars) return;
      const card = h('div', 'io-card');
      const chips = bars.map((b) => `<span class="io-bar">${b.map((n) => `<span class="io-chord">${esc(n)}</span>`).join('')}</span>`).join('');
      const notes = lickNotes(idea);
      const on = playingId === idea.id;
      card.innerHTML = `
        <div class="io-card-top"><b class="io-name">${esc(idea.name)}</b>
          <button class="cl-btn io-play${on ? ' on' : ''}" type="button">${on ? '■ Stop' : '▶ Play'}</button>
          <button class="cl-btn primary io-insert" type="button" title="${kind === 'intro' ? 'Put it in above the first section, as [Intro]' : 'Put it in at the end, as [Outro]'}">Insert</button></div>
        <div class="io-bars">${chips}</div>
        ${notes ? `<div class="io-lick">${idea.low ? 'Bass' : 'Lick'}: ${notes.map((n) => esc(spell(n.m))).join(' – ')}</div>` : ''}
        ${strumHtml(idea)}
        <div class="io-desc">${esc(idea.desc)}</div>`;
      card.querySelector('.io-play').addEventListener('click', () => (playingId === idea.id ? stop() : play(idea)));
      card.querySelector('.io-insert').addEventListener('click', () => { stop(); insert(idea, kind); });
      list.appendChild(card);
    });
  }
  // the strum, as count and strokes (and the last bar, if it's different)
  function strumHtml(idea) {
    const p = patternFor(idea);
    const lastDiff = kind === 'outro' && idea.play !== 'fade' && idea.play !== 'hit';
    const pad = (a, b) => { const x = a.split(/\s+/), y = b.split(/\s+/); const w = x.map((c, k) => Math.max(c.length, (y[k] || '').length)); return [x.map((c, k) => c.padEnd(w[k])).join(' '), y.map((c, k) => c.padEnd(w[k] || 1)).join(' ')]; };
    const [c, st] = pad(p.count, p.strokes);
    return `<div class="io-strum"><span class="io-strum-lbl">Strum</span><pre class="io-strum-pat">${esc(c)}\n${esc(st)}</pre><span class="io-strum-note">${esc([p.swing ? 'swung' : '', p.note || '', lastDiff ? 'last chord: one strum, let it ring' : ''].filter(Boolean).join(' · '))}</span></div>`;
  }
  overlay.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { stop(); kind = b.dataset.kind; render(); }));
  $o('.io-key').addEventListener('change', (e) => { stop(); const [t, m] = e.target.value.split('|'); key = { tonic: +t, mode: m }; render(); });
  $o('.io-style').addEventListener('change', (e) => { stop(); style = e.target.value; render(); });
  const setBpm = (v) => { if (Number.isFinite(v)) bpm = Math.max(40, Math.min(200, Math.round(v))); render(); };
  overlay.querySelectorAll('[data-bpm]').forEach((b) => b.addEventListener('click', () => setBpm(bpm + +b.dataset.bpm)));
  const bin = $o('.io-bpm input');
  bin.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') bin.blur(); });
  bin.addEventListener('blur', () => setBpm(parseFloat(bin.value)));
  const close = () => { stop(); overlay.hidden = true; };
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });

  function open(which) {
    E.closeMenus();
    song = readSong();
    if (!song) { E.toast('Put the song\'s chords in the editor first: the ideas come from its key and chords.'); return; }
    key = { tonic: song.key.tonic, mode: song.key.mode };
    if (which) kind = which;
    // the tempo: the loop's / metronome's BPM if there is one
    const m = window.FretMetronome && window.FretMetronome.getBpm ? window.FretMetronome.getBpm() : null;
    if (Number.isFinite(m) && m >= 40 && m <= 200) bpm = m;
    style = 'auto'; $o('.io-style').value = 'auto';
    overlay.hidden = false;
    fillKeys();
    render();
    $o('.io-win').focus();
  }
  const songReady = () => { try { return !!C.guessKey(); } catch (_) { return false; } };

  // Edit menu: after the Editors (Chord, Scale, Tab, Strum)
  const prev = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prev) prev(menu);
    const ready = songReady();
    const it = E.item({ html: `${ICON}<span>Intro &amp; Outro Ideas</span>`, disabled: !ready, hint: ready ? '' : 'Needs chords', onPick: () => open() });
    const after = [...menu.children].find((x) => /Strum Editor/.test(x.textContent));
    if (after) after.after(it); else menu.prepend(it);
  };
  window.addEventListener('mygc:tuning-changed', () => { if (!overlay.hidden) { stop(); render(); } });
  window.addEventListener('mygc:time-changed', () => { if (!overlay.hidden) { stop(); render(); } });

  window.FretIntroOutro = { open, close, readSong, ideas: IDEAS, play, stop, insert, tabLines };
})();
