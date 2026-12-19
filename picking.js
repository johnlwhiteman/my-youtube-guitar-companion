/* My YouTube Guitar Companion · Practice ▸ Fingerpicking
 *
 * Fingerpicking patterns to practice, in the same window as the Licks (repeat, speed up,
 * your instrument and tuning, bars you can change, Save As Tab …). Each pattern is a
 * picking pattern played over a chord progression, one bar a chord.
 *
 * A pattern is written with roles, one step each (as the Licks' steps):
 *   B  the chord's bass (root) note        A  the other bass note the thumb goes to
 *   1 2 3 4  that string of the chord (1 = high e)
 *   joined with + to pluck together (a pinch), - nothing new, X a muted slap
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const P = window.FretPracticeLib;
  if (!E || !P) return;

  // Chord shapes (frets, low E string first; null = not played), their bass string and the other bass note
  const S = (f, root, alt, altFret) => ({ f, root, alt, altFret });
  const x = null;
  const SHAPES = {
    C: S([x, 3, 2, 0, 1, 0], 5, 4), G: S([3, 2, 0, 0, 3, 3], 6, 4), Am: S([x, 0, 2, 2, 1, 0], 5, 4),
    F: S([1, 3, 3, 2, 1, 1], 6, 4), D: S([x, x, 0, 2, 3, 2], 4, 5, 0), Em: S([0, 2, 2, 0, 0, 0], 6, 4),
    E: S([0, 2, 2, 1, 0, 0], 6, 4), A: S([x, 0, 2, 2, 2, 0], 5, 4), Dm: S([x, x, 0, 2, 3, 1], 4, 5, 0),
    E7: S([0, 2, 0, 1, 0, 0], 6, 4), A7: S([x, 0, 2, 0, 2, 0], 5, 4), D7: S([x, x, 0, 2, 1, 2], 4, 5, 0),
    G7: S([3, 2, 0, 0, 0, 1], 6, 4), C7: S([x, 3, 2, 3, 1, 0], 5, 4), B7: S([x, 2, 1, 2, 0, 2], 5, 4),
    Am7: S([x, 0, 2, 0, 1, 0], 5, 4), Cmaj7: S([x, 3, 2, 0, 0, 0], 5, 4), Fmaj7: S([x, x, 3, 2, 1, 0], 4, 4),
    Bm: S([x, 2, 4, 4, 3, 2], 5, 4), Em7: S([0, 2, 2, 0, 3, 0], 6, 4),
  };
  const fretOn = (sh, s) => sh.f[6 - s];                    // string s (1 = high e)
  function expand(tok, sh) {
    if (tok === '-' || tok === 'X') return tok;
    const parts = new Map();
    tok.split('+').forEach((role) => {
      let s, f;
      if (role === 'B') { s = sh.root; f = fretOn(sh, s); }
      else if (role === 'A') { s = sh.alt; f = sh.altFret != null ? sh.altFret : fretOn(sh, s); }
      else { s = +role; f = fretOn(sh, s); }
      if (f != null && !parts.has(s)) parts.set(s, f);
    });
    if (!parts.size) return '-';
    return [...parts].sort((a, b) => b[0] - a[0]).map(([s, f]) => `${s}:${f}`).join('+');
  }

  // Chord progressions: [key, chords]
  const PROGS = {
    CGAmF: ['C', ['C', 'G', 'Am', 'F']], GEmCD: ['G', ['G', 'Em', 'C', 'D']], AmFCG: ['A', ['Am', 'F', 'C', 'G']],
    DABmG: ['D', ['D', 'A', 'Bm', 'G']], EAB7E: ['E', ['E', 'A', 'B7', 'E']], AmDmEAm: ['A', ['Am', 'Dm', 'E', 'Am']],
    CAmDmG7: ['C', ['C', 'Am', 'Dm', 'G7']], GCDG: ['G', ['G', 'C', 'D', 'G']], EmCGD: ['E', ['Em', 'C', 'G', 'D']],
    CmajFmaj: ['C', ['Cmaj7', 'Fmaj7', 'Cmaj7', 'Fmaj7']], ADE7A: ['A', ['A', 'D', 'E7', 'A']], CC7FG7: ['C', ['C', 'C7', 'F', 'G7']],
    Am7D7G: ['G', ['Am7', 'D7', 'G', 'Em7']], E7A7: ['E', ['E7', 'A7', 'E7', 'B7']],
  };
  // [name, style, time, steps a beat, steps, progressions]
  const T = (name, genre, time, sub, steps, progs) => ({ name, genre, time, sub, steps, progs });
  const TEMPLATES = [
    T('Basic Travis', 'Travis', '4/4', 2, 'B 2 A 1 B 2 A 1', ['CGAmF', 'GEmCD', 'DABmG', 'EAB7E']),
    T('Travis With Pinch', 'Travis', '4/4', 2, 'B+1 2 A 1 B+1 2 A 1', ['CGAmF', 'GCDG', 'ADE7A', 'CC7FG7']),
    T('Alternating Travis', 'Travis', '4/4', 2, 'B 3 A 2 B 1 A 2', ['GEmCD', 'CAmDmG7', 'Am7D7G', 'EmCGD']),
    T('Off-Beat Pinch Travis', 'Travis', '4/4', 2, 'B 2 A+1 2 B 2 A+1 2', ['CGAmF', 'DABmG', 'GCDG', 'ADE7A']),
    T('Sixteenth Travis', 'Travis', '4/4', 4, 'B - 2 - A 1 - 2 B - 2 - A 1 - 2', ['CGAmF', 'GEmCD', 'EAB7E', 'CC7FG7']),
    T('Thumb-Lead Travis', 'Travis', '4/4', 2, 'B 1 A 2 B 1 A 3', ['GCDG', 'AmFCG', 'Am7D7G', 'E7A7']),
    T('Arpeggio Up', 'Arpeggios', '4/4', 2, 'B 3 2 1 A 3 2 1', ['CGAmF', 'AmFCG', 'EmCGD', 'CmajFmaj']),
    T('Arpeggio Up And Down', 'Arpeggios', '4/4', 2, 'B 3 2 1 2 3 A 3', ['GEmCD', 'AmDmEAm', 'DABmG', 'CAmDmG7']),
    T('Rolling Sixteenths', 'Arpeggios', '4/4', 4, 'B 3 2 1 2 3 A 3 B 3 2 1 2 3 A 3', ['CGAmF', 'EmCGD', 'AmFCG', 'DABmG']),
    T('Broken Chord', 'Arpeggios', '4/4', 2, 'B 3 2 3 1 3 2 3', ['CGAmF', 'GCDG', 'AmDmEAm', 'CmajFmaj']),
    T('Arpeggio Down', 'Arpeggios', '4/4', 2, 'B 1 2 3 A 1 2 3', ['GEmCD', 'AmFCG', 'ADE7A', 'Am7D7G']),
    T('Inside-Out Arpeggio', 'Arpeggios', '4/4', 2, 'B 2 3 1 A 2 3 1', ['CGAmF', 'DABmG', 'EmCGD', 'CC7FG7']),
    T('P-I-M-A', 'Classical', '4/4', 2, 'B 3 2 1 B 3 2 1', ['AmDmEAm', 'CGAmF', 'AmFCG', 'EAB7E']),
    T('P-A-M-I', 'Classical', '4/4', 2, 'B 1 2 3 B 1 2 3', ['AmDmEAm', 'EmCGD', 'CAmDmG7', 'DABmG']),
    T('Tremolo Study', 'Classical', '4/4', 4, 'B 1 1 1 3 1 1 1 A 1 1 1 3 1 1 1', ['AmDmEAm', 'EmCGD', 'AmFCG', 'DABmG']),
    T('Alberti Bass', 'Classical', '4/4', 2, 'B 1 3 1 A 1 3 1', ['CGAmF', 'CAmDmG7', 'GCDG', 'CmajFmaj']),
    T('Waltz Bass And Chord', 'Waltz', '3/4', 2, 'B - 3+2+1 - 3+2+1 -', ['GCDG', 'CGAmF', 'DABmG', 'ADE7A']),
    T('Waltz Arpeggio', 'Waltz', '3/4', 2, 'B 3 2 1 2 3', ['AmDmEAm', 'CGAmF', 'GEmCD', 'AmFCG']),
    T('Waltz Alternating Bass', 'Waltz', '3/4', 2, 'B - 2+1 - A 2+1', ['GEmCD', 'CC7FG7', 'EAB7E', 'Am7D7G']),
    T('Waltz Pinch', 'Waltz', '3/4', 2, 'B+1 3 2 3 2 3', ['AmDmEAm', 'EmCGD', 'GCDG', 'CGAmF']),
    T('Forward Roll', 'Rolls', '4/4', 2, 'B 2 1 A 2 1 B 1', ['GCDG', 'DABmG', 'GEmCD', 'ADE7A']),
    T('Backward Roll', 'Rolls', '4/4', 2, '1 2 B 1 2 A 1 2', ['GCDG', 'CGAmF', 'ADE7A', 'EAB7E']),
    T('Forward-Backward Roll', 'Rolls', '4/4', 2, 'B 2 1 A 1 2 B 1', ['GEmCD', 'DABmG', 'CGAmF', 'GCDG']),
    T('Alternating Thumb Roll', 'Rolls', '4/4', 2, 'B 1 A 2 B 1 A 2', ['GCDG', 'ADE7A', 'CC7FG7', 'E7A7']),
    T('Ballad In 12/8', 'Ballad', '12/8', 3, 'B 3 2 1 2 3 A 3 2 1 2 3', ['CGAmF', 'AmFCG', 'EmCGD', 'DABmG']),
    T('Triplet Roll', 'Ballad', '12/8', 3, 'B 2 1 B 2 1 A 2 1 A 2 1', ['GEmCD', 'CAmDmG7', 'AmFCG', 'CmajFmaj']),
    T('Slow Pinch Ballad', 'Ballad', '12/8', 3, 'B+1 3 2 3 2 3 A+1 3 2 3 2 3', ['CGAmF', 'GEmCD', 'CmajFmaj', 'AmDmEAm']),
    T('Monotonic Thumb', 'Blues', '4/4', 2, 'B 1 B 2 B 1 B 2', ['EAB7E', 'E7A7', 'ADE7A', 'CC7FG7']),
    T('Delta Thumb', 'Blues', '12/8', 3, 'B - 1 B - 2 B - 1 B - 2', ['EAB7E', 'E7A7', 'ADE7A', 'GCDG']),
    T('Thumb And Pinch Blues', 'Blues', '4/4', 2, 'B+1 B B+2 B B+1 B B+2 B', ['E7A7', 'EAB7E', 'CC7FG7', 'ADE7A']),
    T('Bossa Nova Pick', 'Latin', '4/4', 4, 'B - 3+2+1 - - 3+2+1 - A A - 3+2+1 - - 3+2+1 - -', ['CmajFmaj', 'Am7D7G', 'CAmDmG7', 'AmDmEAm']),
    T('Latin Pluck', 'Latin', '4/4', 2, 'B 3+2 1 3+2 A 3+2 1 3+2', ['AmDmEAm', 'CmajFmaj', 'Am7D7G', 'DABmG']),
    T('Habanera Bass', 'Latin', '4/4', 4, 'B - - A 3+2+1 - 3+2+1 - B - - A 3+2+1 - 3+2+1 -', ['AmDmEAm', 'EAB7E', 'AmFCG', 'CGAmF']),
    T('Pop Ballad Pick', 'Pop', '4/4', 4, 'B - 3 2 1 - 2 3 A - 3 2 1 - 2 -', ['CGAmF', 'GEmCD', 'AmFCG', 'DABmG']),
    T('Percussive Slap', 'Pop', '4/4', 2, 'B 2+1 X 2+1 B 2+1 X 2+1', ['EmCGD', 'GEmCD', 'AmFCG', 'CGAmF']),
    T('Syncopated Pick', 'Pop', '4/4', 4, 'B - 1 - 2 A - 1 - 2 B - 1 2 A -', ['CGAmF', 'GEmCD', 'DABmG', 'EmCGD']),
    T('Pinch And Roll', 'Pop', '4/4', 2, 'B+1 3 2 A+1 3 2 B 3', ['GCDG', 'CGAmF', 'CAmDmG7', 'Am7D7G']),
    T('Pinch Pattern', 'Folk', '4/4', 2, 'B+1 3 2 3 B+1 3 2 3', ['CGAmF', 'GEmCD', 'GCDG', 'ADE7A']),
    T('Bass And Pluck', 'Folk', '4/4', 2, 'B - 3+2+1 - A - 3+2+1 -', ['GCDG', 'CGAmF', 'DABmG', 'ADE7A']),
    T('Block Pluck', 'Folk', '4/4', 2, 'B+3+2+1 - - - A+3+2+1 - - -', ['CGAmF', 'AmFCG', 'EmCGD', 'CmajFmaj']),
    T('Clawhammer-Style Bump', 'Folk', '4/4', 2, 'B - 3+2+1 A B - 3+2+1 A', ['GCDG', 'DABmG', 'ADE7A', 'EAB7E']),
    T('Bass And Treble Pairs', 'Folk', '4/4', 2, 'B 2+1 A 3+2 B 2+1 A 3+2', ['GEmCD', 'CC7FG7', 'Am7D7G', 'EmCGD']),
    T('Rockabilly Thumb Slap', 'Rockabilly', '4/4', 2, 'B 2+1 X 2+1 A 2+1 X 2+1', ['EAB7E', 'E7A7', 'ADE7A', 'CC7FG7']),
    T('Rockabilly Swing Pick', 'Rockabilly', '12/8', 3, 'B - 2+1 A - 2+1 B - 2+1 A - 2+1', ['EAB7E', 'E7A7', 'ADE7A', 'GCDG']),
    T('Folk Pinch And Pluck', 'Folk', '4/4', 2, 'B+1 2 A 3 B+1 2 A 3', ['GEmCD', 'CGAmF', 'DABmG', 'AmFCG']),
  ];
  const progName = (chords) => chords.join('–');
  const PATTERNS = [];
  TEMPLATES.forEach((t) => t.progs.forEach((pk) => {
    const [key, chords] = PROGS[pk];
    const steps = chords.map((c) => t.steps.split(/\s+/).map((tok) => expand(tok, SHAPES[c])).join(' ')).join(' | ');
    PATTERNS.push({ genre: t.genre, name: `${t.name} · ${progName(chords)}`, key, scale: progName(chords), time: t.time, sub: t.sub, steps, chords: chords.slice(), about: '' });
  }));
  const GROUPS = [...new Set(PATTERNS.map((p) => p.genre))];

  const ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M3 5h18M3 9.5h18M3 14h18M3 18.5h18" class="ln" stroke-width="1.2"/><circle cx="8" cy="9.5" r="2.3"/><circle cx="16" cy="14" r="2.3"/></svg>';
  // How to fingerpick: holding the guitar, the picking hand, and three ways to play
  const SVG_HOME = `<svg viewBox="0 0 220 92" class="fh-pic" role="img" aria-label="Which finger plays which string">
    ${['e', 'B', 'G', 'D', 'A', 'E'].map((n, r) => `<line x1="34" x2="210" y1="${10 + r * 14}" y2="${10 + r * 14}"/><text x="14" y="${14 + r * 14}">${n}</text>`).join('')}
    ${[['a', 0], ['m', 1], ['i', 2], ['p', 3], ['p', 4], ['p', 5]].map(([f, r]) => `<g class="${f}"><circle cx="${f === 'p' ? 90 : 140}" cy="${10 + r * 14}" r="7"/><text x="${f === 'p' ? 90 : 140}" y="${14 + r * 14}">${f}</text></g>`).join('')}
  </svg>`;
  const HELP_HTML = `
    <p class="fh-lead">Fingerpicking is plucking the strings with your thumb and fingers instead of a pick. The letters come from Spanish: <b>p</b> thumb (pulgar), <b>i</b> index (índice), <b>m</b> middle (medio), <b>a</b> ring (anular). The paw and the fretboard in this window show them as the notes play.</p>
    <h3>Holding the guitar</h3>
    <ul>
      <li>Sit up straight, near the front of the chair, guitar <b>upright</b> and against your body. Don’t tip the top back to look at it: lean your head a little instead.</li>
      <li>Rest your <b>right forearm</b> on the edge of the body, just in front of the elbow. Your hand should fall over the strings between the soundhole and the bridge without reaching.</li>
      <li>Keep the neck a little higher than the body, so your left hand isn’t cramped.</li>
    </ul>
    <h3>The picking hand</h3>
    ${SVG_HOME}
    <ul>
      <li><b>Home position:</b> the thumb looks after the three bass strings (6, 5, 4), <b>i</b> plays the G string, <b>m</b> the B and <b>a</b> the high e. Most patterns here use that.</li>
      <li><b>Wrist</b> slightly raised and relaxed, the back of the hand roughly level with the strings. Fingers gently curled, as if holding a ball.</li>
      <li>Keep the <b>thumb ahead</b> of the fingers (toward the neck), so the thumb and index don’t bump into each other.</li>
      <li>Pluck with the fingers moving from the big knuckle, <b>up into the palm</b> (not pulling the string out from the guitar). The thumb pushes <b>down and through</b>, moving from its base joint, not the tip.</li>
      <li>Let the fingers rest lightly on their strings before they play (planting): it keeps you on the right string and steady.</li>
    </ul>
    <h3>Three ways to play</h3>
    <div class="fh-styles">
      <div class="fh-style"><b>Classical</b>
        <p>Nylon strings; the guitar on the <b>left leg</b>, raised with a footstool or a support, the neck up at about 45°. The wrist is arched a bit more and nothing touches the top: the hand floats. Players often shape their <b>nails</b> to pluck with nail and flesh together.</p>
        <p><b>Free stroke</b>: the finger clears the next string. <b>Rest stroke</b>: it plays through and comes to rest on the next string, for a stronger, fuller note (melodies).</p></div>
      <div class="fh-style"><b>Western (folk, Travis picking)</b>
        <p>Steel strings; the guitar on the <b>right leg</b>. The <b>thumb</b> keeps a steady bass on the beat, often swapping between two strings (6 and 4, or 5 and 4), while <b>i</b> and <b>m</b> pick out notes in between. Many players use bare fingers, some a thumb pick.</p>
        <p>Resting the side of the palm lightly by the bridge <b>mutes the bass</b> for a thumpy sound. Some rest the little finger on the top under the high e to steady the hand; that’s fine here.</p></div>
      <div class="fh-style"><b>Hybrid picking</b>
        <p>Hold a <b>flat pick</b> between the thumb and index as usual, and pluck the higher strings with <b>m</b> and <b>a</b> (sometimes the little finger too). The pick plays the bass and the notes on the low and middle strings.</p>
        <p>It’s the sound of <b>country, chicken picking and rockabilly</b> and lets you switch between strumming and picking in one song. Reading these patterns that way: <b>p</b> is the pick (down), <b>i</b> the pick (up) or the middle finger, <b>m</b> middle, <b>a</b> ring.</p></div>
    </div>
    <h3>Getting started</h3>
    <ul>
      <li>Start <b>slow</b> (the tempo starts at 50 BPM) and get the <b>thumb</b> steady on its own first, then add one finger at a time.</li>
      <li>Aim for every note the <b>same loudness</b>; then let the thumb be a little softer than the melody.</li>
      <li>Stay relaxed: if your hand gets tight, stop, shake it out and go slower. <b>Speed Up</b> raises the tempo a little each time round when it feels easy.</li>
      <li>Follow the <b>Learning Path</b>: it starts with the simplest patterns in each style.</li>
    </ul>`;

  const win = P.makeWindow({
    id: 'picking', title: 'Fingerpicking', icon: ICON, items: PATTERNS, groups: GROUPS, noun: 'pattern', nounPl: 'patterns', find: 'Find A Pattern',
    prefsKey: 'pickPrefs', learnedKey: 'pickLearned', factLabel: 'Chords', keyFromSong: false, fingers: true,
    seenKey: 'pickSeen',
    help: { label: 'How To Fingerpick', title: 'How To Fingerpick', html: HELP_HTML },
    // the path: steadier patterns first; sixteenths, pinches, slaps and barre chords later
    pathScore: (x) => (x.sub === 4 ? 2 : x.sub === 3 ? 1 : 0) + (x.steps.match(/\+/g) || []).length / 10 + (/X/.test(x.steps) ? 1 : 0) + (/\b(F|Bm)\b/.test(x.scale) ? 1 : 0) + (/7|maj/.test(x.scale) ? 0.4 : 0),
  });

  // Practice ▸ Fingerpicking (before Licks)
  const prev = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    menu.append(E.item({ html: `${ICON.replace('class="edicon"', '')}<span>Fingerpicking</span>`, hint: `${PATTERNS.length}`, onPick: () => win.open() }));
    if (prev) prev(menu);
  };
  window.FretPicking = { open: win.open, PATTERNS, TEMPLATES, SHAPES, isLearned: win.isLearned };
})();
