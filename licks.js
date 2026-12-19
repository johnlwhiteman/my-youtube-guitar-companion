/* My YouTube Guitar Companion · Library ▸ Licks
 *
 * A collection of guitar licks by style (Blues, Rock, Country, Heavy Metal, Jazz,
 * Funk, Folk, Bluegrass, Pop, Reggae, Latin, Neo-Soul, Surf, Gospel). Pick one, hear it
 * on your instrument (guitar, bass or ukulele, any tuning, with a capo), and
 * put it in your notes as tab, or in the Tabs Editor, moved to the song's key.
 *
 * How a lick is written (standard tuning, 6-string guitar; string 1 = high e):
 *   steps, separated by spaces; each step is one count of the lick's grid
 *   (sub: steps per beat, so 2 = eighth notes, 3 = triplets (12/8), 4 = sixteenths)
 *     -            nothing new (the last note rings, or a rest)
 *     |            bar line
 *     3:5          string 3, fret 5
 *     3:5+2:5      two strings at once (a double stop or a chord)
 *     6:x          a muted (dead) note; X: a muted strum on strings 2 to 5
 *     3:5h7        hammer-on: 5, then 7 (two steps)     p: pull-off   /: slide up   \: slide down
 *     3:7b9        bend from 7 up to where 9 sounds (one step)   r7: release back
 *     1:5~         vibrato
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // ---------------------------------------------------------------------------
  // The licks
  // ---------------------------------------------------------------------------
  // L(genre, name, key, scale, time, sub, steps, about)
  const L = (genre, name, key, scale, time, sub, steps, about = '') => ({ genre, name, key, scale, time, sub, steps, about });
  // T(…, techniques): a lick with its techniques named (more are found from its steps)
  const T = (genre, name, key, scale, time, sub, steps, tags) => ({ genre, name, key, scale, time, sub, steps, about: '', tags });
  const LICKS = [
    // ----- Blues -----
    L('Blues', 'Bend And Come Home', 'A', 'minor pentatonic', '4/4', 2, '3:7b9 - 2:5 - 1:5 - 2:8 2:5 | 4:7 - - - - - - -', 'A whole-step bend on the G string, then down to the root.'),
    L('Blues', 'Blue Note Walk', 'A', 'blues scale', '4/4', 2, '4:5 4:7 3:5 3:7 3:8 3:7 3:5 4:7', 'Touches the flat fifth (E♭) and rolls back: instant blues.'),
    L('Blues', 'Shuffle Turnaround', 'A', 'blues', '12/8', 3, '1:5+3:9 - - 1:5+3:8 - - 1:5+3:7 - - 1:5+3:6 - - | 5:7+4:6+3:7+2:5 - - - - - - - - - - -', 'The descending turnaround over a high A, landing on E7.'),
    L('Blues', 'Double-Stop Shuffle', 'A', 'minor pentatonic', '12/8', 3, '2:5+1:5 - 2:5+1:5 2:5+1:5 - 2:5+1:5 3:7+2:8 - 3:7+2:8 3:5+2:5 - -', 'Two strings at once, in a lazy triplet feel.'),
    L('Blues', 'Upper Box Bend', 'A', 'minor pentatonic', '4/4', 2, '2:10b12 - 2:10 1:8 2:10 - 2:8 - | 3:9 - 2:10 - - - - -', 'The little box up at the 10th fret, bend first.'),
    L('Blues', 'Slow Blues Cry', 'A', 'minor pentatonic', '4/4', 2, '1:8b10 - - 1:8 1:5 - 2:8 - | 2:8 2:5 - 1:5~ - - - -', 'A high bend held, then a sigh down to the root.'),
    L('Blues', 'Hammer-On Triplets', 'A', 'minor pentatonic', '12/8', 3, '3:5h7 2:5 3:5h7 2:5 3:5h7 2:5 4:5h7 3:5', 'Rolling hammer-ons in triplets.'),
    L('Blues', 'Major-Minor Mix', 'A', 'mixed pentatonic', '4/4', 2, '3:5 3:6 2:5 - 2:7 2:5 3:6 - | 3:5 4:7 - - - - - -', 'Minor third up to the major third: the sound of the blues.'),
    L('Blues', 'Call And Response', 'A', 'minor pentatonic', '4/4', 2, '1:5 1:8 1:5 - 2:8 - 2:5 - | 3:7b9 - 3:7 3:5 4:7 - - -', 'A question high up, the answer below.'),
    L('Blues', 'Boogie Riff', 'E', 'boogie (open E)', '12/8', 3, '6:0+5:2 - 6:0+5:2 6:0+5:4 - 6:0+5:4 6:0+5:2 - 6:0+5:2 6:0+5:4 - 6:0+5:4', 'The fifth-to-sixth rhythm under every shuffle.'),
    L('Blues', 'Texas Rake', 'A', 'minor pentatonic', '4/4', 4, '4:x+3:x+2:x 1:5 - - 2:8b10 - 2:8 2:5 1:5 - 2:8 2:5 3:7 - - -', 'Rake across the muted strings into a bend.'),
    L('Blues', 'Delta Slide', 'E', 'minor pentatonic (open)', '4/4', 2, '3:0/3 2:0 1:0 2:3 2:0 3:2 3:0 | 4:2 - - - - - - -', 'Open strings and a slide: a country-blues feel.'),

    // ----- Rock -----
    L('Rock', 'Unison Bend', 'A', 'minor pentatonic', '4/4', 2, '3:7b9+2:5 - 3:7b9+2:5 - 2:8 2:5 3:7 - | 4:7 - - - - - - -', 'Bend one string up to the note on the next: a big, wide sound.'),
    L('Rock', 'Pedal Point', 'A', 'natural minor', '4/4', 4, '1:8 1:5 1:7 1:5 1:8 1:5 1:10 1:5 1:12 1:5 1:10 1:5 1:8 1:5 1:7 1:5', 'A melody that keeps coming back to the open A note.'),
    L('Rock', 'Classic Double Stops', 'A', 'minor pentatonic', '4/4', 2, '3:7+2:8 - 3:5+2:5 - 3:7+2:8 3:5+2:5 4:7+3:7 - | 3:5+2:5 - - - - - - -', 'Two-note stabs on the G and B strings.'),
    L('Rock', 'Bend, Release, Pull', 'A', 'minor pentatonic', '4/4', 4, '2:8b10 - 2:8 2:5 1:5 - 2:8 2:5 3:7 - 3:5 - 4:7 - - -', 'A bend that falls back down the box.'),
    L('Rock', 'Power Chord Riff', 'E', 'power chords', '4/4', 2, '6:0+5:2 6:0+5:2 6:3+5:5 - 6:5+5:7 - 6:3+5:5 6:0+5:2 | 6:5+5:7 6:5+5:7 6:3+5:5 - 6:0+5:2 - - -', 'E5, G5, A5: the riff of a thousand songs.'),
    L('Rock', 'Hammer-Pull Roll', 'A', 'minor pentatonic', '4/4', 4, '3:5h7p5 4:7 3:5h7p5 4:7 3:5h7p5 4:7 3:5h7p5 4:7', 'Hammer on, pull off, repeat: a fast-sounding roll that is easy on the hand.'),
    L('Rock', 'Ringing Alternation', 'A', 'minor pentatonic', '4/4', 2, '1:5 2:8 1:5 2:8 1:5 2:8 1:5 2:8 | 1:5~ - - - - - - -', 'Two notes rocked back and forth, then held.'),
    L('Rock', 'Slide Into The Box', 'A', 'minor pentatonic', '4/4', 2, '4:5/7 3:5 3:7 4:7 3:5 - -', 'Slide up into the root and spin round it.'),
    L('Rock', 'Octave Riff', 'A', 'octaves', '4/4', 2, '6:5+4:7 - 6:8+4:10 - 6:10+4:12 - 6:8+4:10 - | 6:5+4:7 - - - - - - -', 'The same note in two octaves: a thick, punchy line.'),
    L('Rock', 'Southern Double Stop Slide', 'E', 'major pentatonic', '4/4', 2, '3:9+2:9 - 3:9+2:9 3:11+2:12 - 3:9+2:9 4:11+3:9 - | 3:9+2:9 - - - - - - -', 'Sweet major-sounding thirds up the neck.'),
    L('Rock', 'Arena Ending', 'E', 'minor pentatonic', '4/4', 2, '1:12b14 - 1:12 2:15 1:12 2:12 3:14 - | 4:14 - - - 5:14~ - - -', 'Big bend at the 12th, down to the low E.'),

    // ----- Country -----
    L('Country', 'Chicken Pickin\u2019 Double Stops', 'A', 'major pentatonic', '4/4', 2, '2:5+1:5 - 2:7+1:7 2:5+1:5 3:6+2:7 - 3:4+2:5 - | 3:2+2:2 - - - - - - -', 'Snappy two-note licks down the top strings.'),
    L('Country', 'Open G Run', 'G', 'major scale (open)', '4/4', 2, '6:3 5:0 5:2 4:0 4:2 4:4 3:0 3:2 | 2:0 2:1 2:3 1:3 - - - -', 'Up through the open position to the high G.'),
    L('Country', 'Country Bend Lick', 'A', 'major pentatonic', '4/4', 2, '3:7b9 2:5 1:5 - 2:7 2:5 3:6 3:4 | 4:7 - - - - - - -', 'Bend up to the root, then a sweet walk down.'),
    L('Country', 'Pedal Steel Bend', 'A', 'major', '4/4', 2, '3:4b6+2:5 - - - 3:4+2:5 - 4:6 - | 4:7 - - - - - - -', 'Bend under a held note, like a pedal steel guitar.'),
    L('Country', 'Boom-Chicka Walk', 'G', 'major (open)', '4/4', 2, '6:3 - 4:0+3:0+2:0 - 5:0 - 5:2 - | 5:3 - 4:2+3:0+2:1 - - - - -', 'Bass note, strum, then walk up from G to C.'),
    L('Country', 'Sixths Slide', 'A', 'major', '4/4', 2, '3:6+1:5 - 3:7+1:7 - 3:9+1:9 - 3:7+1:7 - | 3:6+1:5 - - - - - - -', 'Two strings apart: G and high e, sweet and open.'),
    L('Country', 'Banjo-Style Roll', 'G', 'major (open)', '4/4', 2, '3:0 2:0 1:3 3:0 2:0 1:3 3:0 2:0', 'A rolling three-string pattern that rings like a banjo.'),
    L('Country', 'Twang Tag', 'E', 'major pentatonic', '4/4', 2, '3:1 3:4 2:2 2:5 1:4 1:0 2:5 2:2 | 3:4 3:1 4:2 - - - - -', 'A bright major-pentatonic ending.'),

    // ----- Heavy Metal -----
    L('Heavy Metal', 'Gallop', 'E', 'power chords', '4/4', 4, '6:0 - 6:0 6:0 6:0 - 6:0 6:0 6:0 - 6:0 6:0 6:3+5:5 - 6:5+5:7 -', 'Eighth plus two sixteenths, over and over: the horse-ride rhythm.'),
    L('Heavy Metal', 'Chromatic Chug', 'E', 'chromatic', '4/4', 4, '6:0 6:0 6:1 6:0 6:0 6:2 6:0 6:0 6:3 6:0 6:0 6:4 6:0 6:3 6:2 6:1', 'Palm-muted low E with a climbing note in between.'),
    L('Heavy Metal', 'Tremolo Run', 'E', 'natural minor', '4/4', 4, '1:12 1:12 1:12 1:12 1:15 1:15 1:15 1:15 1:14 1:14 1:14 1:14 1:12 1:12 1:12 1:12', 'Fast picking on each note of a melody.'),
    L('Heavy Metal', 'Pedal Riff', 'E', 'Phrygian', '4/4', 4, '6:0 5:2 6:0 5:3 6:0 5:5 6:0 5:3 6:0 5:2 6:0 4:2 6:0 5:5 6:0 5:3', 'Open low E between every note.'),
    L('Heavy Metal', 'Minor Arpeggio', 'E', 'E minor arpeggio', '4/4', 4, '5:7 4:9 3:9 2:8 1:7 1:12 1:7 2:8 3:9 4:9 5:7 4:9 3:9 2:8 1:7 2:8', 'Up and down an E minor chord, one note a string.'),
    L('Heavy Metal', 'Wide Bend Scream', 'E', 'minor pentatonic', '4/4', 2, '2:15b17 - - - 2:15 1:12 2:15 2:12 | 1:12~ - - - - - - -', 'Push the string a whole step and let it wail.'),
    L('Heavy Metal', 'Thrash Riff', 'E', 'blues scale', '4/4', 4, '6:0 6:0 6:0 6:0 6:3 - 6:0 6:0 6:5 - 6:0 6:0 6:6 6:5 6:3 6:0', 'Fast chugs with the flat fifth.'),
    L('Heavy Metal', 'Harmonic Minor Descent', 'E', 'harmonic minor', '4/4', 4, '1:12 1:11 1:8 1:7 2:8 2:7 2:5 2:4 3:5 3:4 3:2 4:4 4:2 4:1 5:2 5:0', 'An exotic, classical-sounding run down the neck.'),

    // ----- Jazz -----
    L('Jazz', 'ii–V–I In C', 'C', 'chord tones', '4/4', 2, '5:5 4:3 4:7 3:5 3:4 2:3 2:6 3:7 | 3:5 2:5 1:3 1:7 - - - -', 'Dm7 to G7 to Cmaj7, one arpeggio after another.'),
    L('Jazz', 'Enclosure', 'G', 'major', '4/4', 2, '4:7 4:4 4:5 - 3:4 3:7 2:8 -', 'Circle the target note from above and below, then land on it.'),
    L('Jazz', 'Bebop Run', 'G', 'bebop dominant', '4/4', 2, '1:3 1:2 1:1 1:0 2:3 2:1 2:0 3:2 | 3:0 4:3 4:2 4:0 5:3 5:2 5:0 6:3', 'Down the scale with the extra passing note, so chord tones land on the beat.'),
    L('Jazz', 'Chromatic Approach Arpeggio', 'C', 'Cmaj7 + approach notes', '4/4', 2, '5:2 5:3 4:1 4:2 4:4 4:5 3:3 3:4', 'Each chord tone reached from a half step below.'),
    L('Jazz', 'Minor ii–V', 'A', 'chord tones', '4/4', 2, '6:7 5:5 4:3 4:7 4:6 3:4 3:7 2:6 | 2:5 3:5 3:2 - - - - -', 'Bm7♭5 to E7(♭9) resolving to A minor.'),
    L('Jazz', 'Diminished Climb', 'G', 'diminished', '4/4', 4, '6:4 6:7 5:5 5:8 4:6 4:9 3:7 3:10 2:9 2:12 1:10 1:13 1:10 2:12 2:9 3:10', 'Minor thirds stacked up: the sound of G7♭9.'),
    L('Jazz', 'Triad Pairs', 'C', 'Lydian', '4/4', 2, '3:5 2:5 1:3 - 3:7 2:7 1:5 - | 1:3 2:5 3:5 - - - - -', 'A C triad, then a D triad: a bright, modern sound over Cmaj7.'),
    L('Jazz', 'Jazz Octaves', 'G', 'major', '4/4', 2, '6:3+4:5 - 6:5+4:7 - 6:7+4:9 6:8+4:10 6:7+4:9 - | 6:3+4:5 - - - - - - -', 'A melody in octaves, warm and smooth.'),

    // ----- Funk -----
    L('Funk', 'Single-Note Groove', 'E', 'minor pentatonic', '4/4', 4, '6:0 - 6:x 6:3 - 6:0 6:x 5:2 - 5:0 6:x 6:3 6:0 - 6:x -', 'A tight low-string line with dead notes.'),
    L('Funk', 'Double-Stop Stabs', 'A', 'major', '4/4', 4, '3:6+2:7 - 3:6+2:7 - 3:4+2:5 - 3:6+2:7 - - 3:6+2:7 - 3:6+2:7 3:7+2:8 - 3:6+2:7 -', 'Short, choppy two-note stabs.'),
    L('Funk', 'Octave Pop', 'E', 'octaves', '4/4', 4, '4:2+2:5 - 4:x+2:x 4:2+2:5 - 4:2+2:5 4:x+2:x - 4:5+2:8 - 4:x+2:x 4:4+2:7 - 4:2+2:5 - -', 'Octaves with muted hits in between.'),

    // ----- Folk -----
    L('Folk', 'Travis Picking', 'C', 'C and G chords', '4/4', 2, '5:3 2:1 4:2 3:0 5:3 2:1 4:2 3:0 | 6:3 2:0 4:0 3:0 6:3 2:0 4:0 3:0', 'The thumb alternates bass notes while the fingers pick the top.'),
    L('Folk', 'Minor Arpeggio Ballad', 'A', 'A minor chord', '4/4', 2, '5:0 4:2 3:2 2:1 1:0 2:1 3:2 4:2', 'Up and down an open A minor chord.'),
    L('Folk', 'Hammer-On Strum Fill', 'C', 'C chord', '4/4', 2, '4:0h2 3:0 2:1 4:0h2 3:0 2:1', 'The classic C-chord hammer-on.'),
    L('Folk', 'Ringing D Shapes', 'D', 'D, Dsus4, Dsus2', '4/4', 2, '4:0 3:2 2:3 1:3 1:2 1:0 1:2 -', 'Dsus4, D and Dsus2, all ringing together.'),

    // ----- Bluegrass -----
    L('Bluegrass', 'G Run', 'G', 'major pentatonic', '4/4', 2, '2:3 2:0 3:2 3:0 4:2 4:0 5:2 6:3', 'The run every flatpicker ends a phrase with.'),
    L('Bluegrass', 'Crosspicking Roll', 'G', 'G chord', '4/4', 2, '4:0 3:0 2:0 4:0 3:0 2:0 4:0 3:0', 'Three strings, picked in a rolling pattern across the beat.'),
    L('Bluegrass', 'Blue Note Lick', 'G', 'major + blue notes', '4/4', 2, '5:0 5:1 5:2 4:0 4:2 3:0 - -', 'The B♭ that slides into B: bluegrass\u2019s bluesy side.'),
    L('Bluegrass', 'Fiddle-Tune Run', 'D', 'major', '4/4', 2, '4:0 4:2 4:4 3:0 3:2 3:4 2:2 2:3', 'Straight up the D major scale.'),

    // ----- Pop -----
    L('Pop', 'Sus Chord Melody', 'D', 'D, Dsus4, Dsus2', '4/4', 2, '2:3+1:2 - 2:3+1:3 - 2:3+1:0 - 2:3+1:2 -', 'A little melody on top of a held D.'),
    L('Pop', 'Octave Hook', 'C', 'major', '4/4', 2, '5:3+3:5 - 5:5+3:7 - 5:7+3:9 - 5:5+3:7 -', 'A catchy hook in octaves.'),
    L('Pop', 'Arpeggiated Four Chords', 'G', 'G, Em, C, D', '4/4', 2, '6:3 4:0 3:0 2:0 6:0 4:2 3:0 2:0 | 5:3 4:2 3:0 2:1 4:0 3:2 2:3 1:2', 'G, Em, C, D, picked note by note.'),

    // ----- Reggae -----
    L('Reggae', 'Bass-Line Lick', 'A', 'minor pentatonic', '4/4', 2, '5:0 - 5:0 5:3 - 4:2 4:0 5:3 | 5:0 - - - - - - -', 'A low, laid-back line with space in it.'),

    // ----- Latin -----
    L('Latin', 'Flamenco Phrygian Run', 'E', 'Phrygian', '4/4', 4, '1:0 1:1 1:3 1:1 1:0 2:3 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3 5:2 6:0', 'Down the Spanish-sounding Phrygian scale to the low E.'),

    // ----- Neo-Soul -----
    L('Neo-Soul', 'Hammer-On Flourish', 'G', 'Em7 / Gmaj7', '4/4', 4, '4:2+3:4+2:5 - 3:2h4 - 2:3h5 - 1:3 - - - - - - -', 'A chord with little hammer-ons that bloom out of it.'),
    L('Neo-Soul', 'Double-Stop Ladder', 'E', 'minor pentatonic', '4/4', 2, '3:9+2:8 3:7+2:8 - 2:8+1:7 2:10+1:10 - 2:8+1:7 -', 'Thirds and fourths up the top strings.'),
    // ----- More licks -----
    L('Blues', 'Curl Bend Phrase', 'A', 'minor pentatonic', '4/4', 2, '3:5b6 - 3:5 4:7 4:5 - 5:7 - | 4:7~ - - - - - - -'),
    L('Blues', 'Turnaround In E', 'E', 'blues', '12/8', 3, '1:0+3:4 - - 1:0+3:3 - - 1:0+3:2 - - 1:0+3:1 - - | 5:2+4:1+3:2+2:0+1:2 - - - - - - - - - - -'),
    L('Blues', 'Open E Shuffle Lick', 'E', 'minor pentatonic', '12/8', 3, '6:0 - 6:3 5:0 - 5:2 4:0 - 4:2 3:0 - 3:2 | 3:2b4 - 2:0 - - 2:3 1:0 - - - - -'),
    L('Blues', 'Upper Box Vibrato', 'A', 'minor pentatonic', '4/4', 2, '2:10b12 - 2:10 - 1:8 - 2:10~ - | 2:8 - 3:9 - 2:10 - - -'),
    L('Blues', 'Five-Six Boogie', 'A', 'blues', '4/4', 2, '5:0+4:2 5:0+4:2 5:0+4:4 5:0+4:4 5:0+4:5 5:0+4:5 5:0+4:4 5:0+4:4 | 4:0+3:2 4:0+3:2 4:0+3:4 4:0+3:4 4:0+3:5 4:0+3:5 4:0+3:4 4:0+3:4'),
    L('Blues', 'Blues Scale Cascade', 'A', 'blues scale', '4/4', 2, '1:8 1:5 2:8 2:6 2:5 3:7 3:5 - | 4:7 4:5 5:7 5:6 5:5 - 6:5 -'),
    L('Blues', 'Chicago Triplets', 'A', 'minor pentatonic', '12/8', 3, '1:5 2:8 2:5 1:5 2:8 2:5 1:5 2:8 2:5 3:7 - - | 4:7 - - - - - - - - - - -'),
    L('Blues', 'Open Position Major Blues', 'A', 'major pentatonic', '4/4', 2, '3:2/4 2:5 1:5 2:5 3:4 3:2 - | 4:2 - - - - - - -'),
    L('Blues', 'Hammer Up The Box', 'A', 'minor pentatonic', '4/4', 2, '4:5h7 3:5h7 2:5 2:8 1:5 - | 1:8b10 - - - 1:5 - - -'),
    L('Blues', 'Ninth Chord Stabs', 'E', 'dominant 9', '4/4', 2, '- 5:7+4:6+3:7+2:7 - 5:7+4:6+3:7+2:7 - - 5:6+4:5+3:6+2:6 5:7+4:6+3:7+2:7'),
    L('Blues', 'Minor Blues Bend', 'E', 'minor pentatonic', '4/4', 2, '2:15b17 - 2:15 1:12 2:15 2:12 3:14 - | 3:12 - 4:14 - 3:14~ - - -'),
    L('Blues', 'Slow Hand Turnaround', 'G', 'blues', '12/8', 3, '1:3+3:7 - - 1:3+3:6 - - 1:3+3:5 - - 1:3+3:4 - - | 6:3+5:5+4:3+3:4+2:3+1:3 - - - - - - - - - - -'),
    L('Rock', 'Pull-Off Triplet Loop', 'A', 'minor pentatonic', '4/4', 4, '1:8p5 2:8 1:8p5 2:8 1:8p5 2:8 1:8p5 2:8 1:8p5 2:8 -'),
    L('Rock', 'Pentatonic Sixes', 'A', 'minor pentatonic', '4/4', 4, '1:8 1:5 2:8 2:5 3:7 3:5 2:8 2:5 3:7 3:5 4:7 4:5 3:7 3:5 4:7 4:5 | 5:7 5:5 4:7 4:5 5:7 5:5 6:8 6:5 5:7 - - - - - - -'),
    L('Rock', 'Open E Power Riff', 'E', 'minor pentatonic', '4/4', 2, '6:0 6:0 6:3+5:5 6:0 6:5+5:7 6:0 6:3+5:5 - | 6:0 6:0 6:7+5:9 6:5+5:7 6:3+5:5 - 6:0 -'),
    L('Rock', 'Major Pentatonic Melody', 'G', 'major pentatonic', '4/4', 2, '3:2 3:4 2:3 2:5 1:3 1:5 1:3 2:5 | 2:3 3:4 3:2 4:5 4:2 - - -'),
    L('Rock', 'Bend Ladder', 'A', 'minor pentatonic', '4/4', 2, '3:7b9 3:7b9 2:8b10 2:8b10 1:5 2:8 2:5 - | 3:7 - 3:5 - 4:7 - - -'),
    L('Rock', 'Palm Chug Riff', 'E', 'minor pentatonic', '4/4', 4, '6:0 6:0 6:x 6:0 6:0 6:x 6:0 6:0 6:3+5:5 - 6:5+5:7 - 6:3+5:5 - 6:0 -'),
    L('Rock', 'Low A Riff', 'A', 'minor pentatonic', '4/4', 2, '5:0 - 5:3 5:0 4:0 - 5:3 5:0 | 5:0 - 5:3 5:0 4:2 4:0 5:3 -'),
    L('Rock', 'High Pull-Off Phrase', 'A', 'minor pentatonic', '4/4', 4, '1:12p8 1:12p8 2:10 1:12b14 - 1:12 - 2:10 - 3:9 - 2:10 - -'),
    L('Rock', 'High Box Stops', 'E', 'minor pentatonic', '4/4', 2, '2:12+1:12 - 2:12+1:12 - 3:14b16 - 2:12 - | 3:14 - 3:12 - 4:14 - - -'),
    L('Rock', 'Low D Riff', 'D', 'minor pentatonic', '4/4', 2, '4:0 4:3 4:5 4:3 4:0 5:3 4:0 - | 4:0 4:3 4:5 4:7 4:5 4:3 4:0 -'),
    L('Rock', 'Mixolydian Hook', 'D', 'mixolydian', '4/4', 2, '4:0 4:4 3:2 4:4 4:0 5:3 4:0 - | 3:0 3:2 2:3 3:2 3:0 4:4 4:0 -'),
    L('Country', 'Hybrid Pick Snap', 'G', 'major', '4/4', 2, '3:2+1:3 - 3:4+1:5 - 2:3 - 3:4 3:2 | 4:5 4:2 5:5 5:2 6:3 - - -'),
    L('Country', 'B-Bender Style', 'G', 'major', '4/4', 2, '3:4+2:3b5 - 3:4+2:5 - 1:3 - 2:5 - | 2:3 - 3:4 3:2 4:5 - - -'),
    L('Country', 'Open-String Cascade', 'E', 'major', '4/4', 2, '2:5 1:0 2:4 1:0 2:2 1:0 2:0 1:0 | 3:4 2:0 3:2 2:0 3:1 2:0 4:2 -'),
    L('Country', 'Sixth-Note Run', 'A', 'major pentatonic', '4/4', 2, '2:7 1:5 2:5 3:6 3:4 4:7 3:4 - | 4:4 5:7 - - - - - -'),
    L('Country', 'Open A Hot Lick', 'A', 'major', '4/4', 2, '3:2h4 2:2 1:0 2:2 3:4 3:2 - | 4:4 4:2 5:4 5:2 5:0 - - -'),
    L('Country', 'Cascading Roll', 'G', 'major', '4/4', 4, '4:5 2:3 1:0 4:5 2:3 1:0 4:5 2:3 3:4 2:3 1:0 3:4 2:3 1:0 3:4 2:3'),
    L('Country', 'Tag Ending In G', 'G', 'major', '4/4', 2, '1:3 1:3 2:3 2:3 3:4 3:2 4:5 - | 6:3+5:2+4:0+3:0+2:3+1:3 - - - - - - -'),
    L('Country', 'Double-Stop Climb', 'A', 'major', '4/4', 2, '3:2+2:2 3:4+2:3 3:6+2:5 3:7+2:7 3:6+2:5 3:4+2:3 3:2+2:2 -'),
    L('Country', 'Telecaster Bend', 'E', 'major pentatonic', '4/4', 2, '2:7b9 - 1:7 - 2:7b9 - 1:9 - | 2:9 - 3:9 - 2:9 - - -'),
    L('Heavy Metal', 'Reverse Gallop', 'E', 'minor', '4/4', 4, '6:0 6:0 6:0 - 6:0 6:0 6:0 - 6:3+5:5 6:3+5:5 6:3+5:5 - 6:5+5:7 6:5+5:7 6:5+5:7 -'),
    L('Heavy Metal', 'Phrygian Chug', 'E', 'phrygian', '4/4', 4, '6:0 6:1 6:0 6:0 6:3 6:1 6:0 6:0 6:5 6:3 6:1 6:0 6:0 6:1 6:0 -'),
    L('Heavy Metal', 'Neoclassical Sixes', 'E', 'harmonic minor', '4/4', 4, '1:12 1:11 1:12 2:12 1:12 1:11 1:8 1:11 2:12 1:8 2:12 2:10 2:12 2:8 2:10 2:12 | 3:9 3:8 3:9 3:11 2:8 2:10 2:12 1:8 1:12 - - - - - - -'),
    L('Heavy Metal', 'Minor Sweep', 'A', 'minor arpeggio', '4/4', 4, '5:12 4:14 3:14 2:13 1:12 1:17 1:12 2:13 3:14 4:14 5:12 - - - - -'),
    L('Heavy Metal', 'Chromatic Power Climb', 'E', 'chromatic', '4/4', 4, '6:0 6:0 6:1+5:3 6:1+5:3 6:2+5:4 6:2+5:4 6:3+5:5 6:3+5:5 6:0 6:0 6:6+5:8 6:6+5:8 6:5+5:7 - 6:3+5:5 -'),
    L('Heavy Metal', 'Pentatonic Shred Sixes', 'E', 'minor pentatonic', '4/4', 4, '1:15 1:12 2:15 2:12 3:14 3:12 2:15 2:12 3:14 3:12 4:14 4:12 3:14 3:12 4:14 4:12 | 5:14 5:12 4:14 4:12 5:14 5:12 6:15 6:12 6:12 - - - - - - -'),
    L('Heavy Metal', 'Legato Roll', 'E', 'minor', '4/4', 4, '3:12h14 2:12h13h15 1:12h14h15 1:15p14p12 2:15p13p12 3:14p12'),
    L('Heavy Metal', 'Open E Pedal Run', 'E', 'minor', '4/4', 4, '6:0 5:2 6:0 5:3 6:0 5:5 6:0 5:3 6:0 5:2 6:0 5:0 6:0 6:3 6:2 6:1'),
    L('Jazz', 'Bebop Descent', 'C', 'bebop dominant', '4/4', 2, '1:8 1:7 1:6 1:5 2:8 2:6 2:5 3:7 | 3:5 - - - - - - -'),
    L('Jazz', 'Major Seventh Arpeggio', 'C', 'major 7 arpeggio', '4/4', 2, '5:3 4:2 4:5 3:4 3:5 2:5 1:3 1:7 | 1:8 - - - - - - -'),
    L('Jazz', 'Minor Six Arpeggio', 'D', 'minor 6 arpeggio', '4/4', 2, '5:5 4:3 4:7 3:4 3:7 2:6 1:5 - | 1:5 2:6 2:3 3:4 - - - -'),
    L('Jazz', 'Shell Chord Turnaround', 'C', 'I–vi–ii–V', '4/4', 2, '6:8+4:9+3:9 - - - 6:5+4:5+3:6 - - - | 5:5+4:3+3:5 - - - 6:3+4:3+3:4 - - -'),
    L('Jazz', 'Jazz Blues Line', 'F', 'blues with chromatics', '4/4', 2, '4:3 4:7 3:5 3:8 3:7 3:6 3:5 4:7 | 4:3 - - - - - - -'),
    L('Jazz', 'Guide Tone Line', 'C', 'ii–V–I', '4/4', 2, '4:3 - 3:5 - 4:3 - 3:4 - | 4:2 - 3:4 - - - - -'),
    L('Jazz', 'Quartal Voicings', 'D', 'dorian', '4/4', 2, '5:5+4:5+3:5 - - 5:7+4:7+3:7 - - 5:5+4:5+3:5 - | 5:3+4:3+3:3 - - - - - - -'),
    L('Jazz', 'Chromatic Passing Line', 'G', 'bebop major', '4/4', 2, '4:5 4:7 4:9 3:7 3:8 3:9 2:8 2:7 | 3:9 3:7 4:9 4:8 4:7 4:5 - -'),
    L('Funk', 'Low E Groove', 'E', 'minor pentatonic', '4/4', 4, '5:7 - - 5:7 4:5 - 5:7 - 4:7 4:5 - 5:7 - 5:5 6:7 -'),
    L('Funk', 'Open-String Funk Fill', 'E', 'dorian', '4/4', 4, '4:2 - 3:0h2 - 2:0 3:2 - 4:2 - - 4:0h2 - 5:2 -'),
    L('Funk', 'Disco Octaves', 'A', 'minor', '4/4', 4, '6:5+4:7 6:x+4:x 6:5+4:7 6:x+4:x 6:8+4:10 6:x+4:x 6:8+4:10 6:x+4:x 6:10+4:12 6:x+4:x 6:10+4:12 6:x+4:x 6:8+4:10 6:x+4:x 6:7+4:9 6:x+4:x'),
    L('Funk', 'Clav-Style Riff', 'D', 'minor pentatonic', '4/4', 4, '3:7 - 3:7 3:5 - 3:7 - 4:7 - 4:5 - 3:7 - 3:5 - -'),
    L('Funk', 'High String Ghost Notes', 'E', 'minor pentatonic', '4/4', 4, '1:12 1:x 1:10 1:12 1:x 1:15 1:12 1:x 1:10 1:x 1:12 - 1:15 1:12 1:10 -'),
    L('Funk', 'Sixteenth Hammer Riff', 'A', 'minor pentatonic', '4/4', 4, '4:5h7 - 4:7 3:5 - 4:7 - 4:5h7 - 5:7 - 5:5 6:5 -'),
    L('Folk', 'Thumb Melody Strum', 'G', 'major', '4/4', 2, '6:3 3:0+2:0+1:3 5:2 3:0+2:0+1:3 4:0 3:0+2:0+1:3 5:2 3:0+2:0+1:3'),
    L('Folk', 'Pinch Pattern In C', 'C', 'major', '4/4', 2, '5:3+1:0 3:0 4:2+2:1 3:0 5:3+1:0 3:0 4:2+2:1 3:0'),
    L('Folk', 'Am Hammer-On Pattern', 'A', 'minor', '4/4', 2, '5:0 3:0h2 2:1 3:2 4:2 3:2 2:1'),
    L('Folk', 'G To Em Walk-Down', 'G', 'major', '4/4', 2, '6:3 3:0+2:0 6:2 3:0+2:0 6:0 3:0+2:0 6:0 -'),
    L('Folk', 'Celtic D Run', 'D', 'major', '4/4', 2, '4:0 4:2 4:4 3:0 3:2 2:0 2:2 2:3 | 2:2 2:0 3:2 3:0 4:4 4:2 4:0 -'),
    L('Folk', 'Waltz Arpeggios', 'C', 'major', '3/4', 2, '5:3 4:2 3:0 2:1 3:0 4:2 | 6:3 4:0 3:0 2:0 3:0 4:0'),
    L('Folk', 'Em Ballad Fill', 'E', 'minor', '4/4', 2, '6:0 4:2 3:0 2:0 1:0 2:0 3:0 4:2 | 6:0 5:2 4:2 3:0h2 - - -'),
    L('Folk', 'Banjo-Style Fingerpicking', 'C', 'major', '4/4', 4, '5:3 3:0 2:1 1:0 4:2 3:0 2:1 1:0 5:3 3:0 2:1 1:0 4:2 3:0 2:1 1:0'),
    L('Bluegrass', 'Kickoff Run', 'G', 'major', '4/4', 2, '3:0 3:2 2:0 2:3 1:0 1:3 1:0 2:3 | 2:0 3:2 3:0 4:2 4:0 5:2 6:3 -'),
    L('Bluegrass', 'Hammer And Pull Bass Run', 'G', 'major', '4/4', 2, '5:0h2 4:0 4:2p0 5:2 6:3 -'),
    L('Bluegrass', 'Fiddle Double Stops', 'D', 'major', '4/4', 2, '3:2+2:3 - 3:2+2:3 3:4+2:3 3:2+2:3 - 4:4+3:2 4:0+3:2'),
    L('Bluegrass', 'Closing Tag', 'G', 'major', '4/4', 2, '1:3 2:3 3:0 4:0 5:2 6:3 - - | 6:3+5:2+4:0+3:0+2:0+1:3 - - - - - - -'),
    L('Bluegrass', 'Drone String Melody', 'G', 'major', '4/4', 2, '3:0 2:0+1:3 3:2 2:0+1:3 3:4 2:0+1:3 3:2 2:0+1:3'),
    L('Pop', 'Add9 Ringing Arpeggio', 'G', 'major', '4/4', 2, '5:3 4:2 3:0 2:3 1:3 2:3 3:0 4:2 | 6:3 5:2 3:0 2:3 1:3 2:3 3:0 5:2'),
    L('Pop', 'Pop-Punk Eighths', 'C', 'power chords', '4/4', 2, '5:3+4:5 5:3+4:5 5:3+4:5 5:3+4:5 6:3+5:5 6:3+5:5 6:3+5:5 6:3+5:5 | 5:0+4:2 5:0+4:2 5:0+4:2 5:0+4:2 6:1+5:3 6:1+5:3 6:1+5:3 6:1+5:3'),
    L('Pop', 'Hammered Hook', 'A', 'minor', '4/4', 2, '3:5h7 2:5 3:7 2:8 2:5 3:7 -'),
    L('Pop', 'Dotted-Eighth Echo', 'D', 'triads', '4/4', 4, '1:7 - - 2:7 - - 3:7 - - 1:7 - - 2:7 - 3:7 -'),
    L('Pop', 'Four-Chord Picking', 'C', 'major', '4/4', 2, '5:0 4:2 3:2 4:2 4:3 3:2 2:1 3:2 | 5:3 4:2 3:0 4:2 6:3 5:2 3:0 5:2'),
    L('Reggae', 'Rockers Bass Riff', 'E', 'minor', '4/4', 4, '6:0 - 6:0 - 4:2 - 5:2 - 6:0 - 6:3 - 5:0 - 5:2 -'),
    L('Reggae', 'Octave Melody Line', 'B', 'minor', '4/4', 4, '5:2+3:4 - - 5:5+3:7 - - 5:7+3:9 - 5:5+3:7 - - - 5:2+3:4 - - -'),
    L('Latin', 'Montuno Pattern', 'C', 'major', '4/4', 4, '2:5+1:8 - 3:5+2:5 2:5+1:8 - 3:5+2:5 - 2:5+1:8 - 3:5+2:5 2:5+1:8 - 3:5+2:5 - 2:5+1:8 -'),
    L('Latin', 'Andalusian Cadence', 'A', 'phrygian', '4/4', 2, '5:0+4:2+3:2+2:1 - - - 6:3+5:2+4:0+3:0 - - - | 6:1+5:3+4:3+3:2+2:1+1:1 - - - 6:0+5:2+4:2+3:1+2:0+1:0 - - -'),
    L('Latin', 'Harmonic Minor Line', 'A', 'harmonic minor', '4/4', 2, '4:7 4:6 4:7 3:4 3:5 3:7 2:5 2:6 | 2:5 3:7 3:5 3:4 4:6 4:7 - -'),
    L('Neo-Soul', 'Chord Hammer Embellishment', 'A', 'major', '4/4', 2, '4:7+3:6+2:7 - 3:4h6 2:5h7 - 1:5 | 2:7 1:5 2:5 3:6 - - - -'),
    L('Neo-Soul', 'Sliding Major Pentatonic', 'A', 'major pentatonic', '4/4', 2, '3:4/6 2:5 3:6 2:5/7 1:5 -'),
    L('Neo-Soul', 'Minor Nine Arpeggio', 'A', 'minor 9 arpeggio', '4/4', 2, '5:0 4:5 3:5 2:5 1:7 2:5 3:5 4:5'),
    L('Neo-Soul', 'Diatonic Thirds', 'C', 'major', '4/4', 2, '3:5+2:5 3:7+2:6 3:9+2:8 3:10+2:10 3:12+2:12 3:10+2:10 3:9+2:8 3:7+2:6'),
    L('Neo-Soul', 'Pull-Off Turn', 'A', 'minor pentatonic', '4/4', 2, '1:10p8 2:10 1:8 2:10p8 3:9 -'),
    L('Neo-Soul', 'Climbing Seventh Chords', 'D', 'major', '4/4', 2, '4:0+3:2+2:2 - 4:2+3:4+2:3 - 4:4+3:6+2:5 - 4:2+3:4+2:3 -'),
    L('Neo-Soul', 'Grace Note Phrase', 'A', 'minor pentatonic', '4/4', 2, '2:8h10 1:8 2:10 3:9 3:7h9 4:7'),
    L('Surf', 'Surf Tremolo Melody', 'E', 'phrygian dominant', '4/4', 4, '1:0 1:0 1:0 1:0 1:1 1:1 1:1 1:1 1:4 1:4 1:4 1:4 1:1 1:1 1:1 1:1'),
    L('Surf', 'Low String Surf Riff', 'E', 'minor', '4/4', 2, '6:0 6:0 6:3 6:0 6:5 6:0 6:3 6:0 | 6:0 6:0 6:7 6:6 6:5 6:3 6:0 -'),
    L('Surf', 'Double-Picked Surf Line', 'E', 'phrygian dominant', '4/4', 4, '4:2 4:2 3:1 3:1 4:2 4:2 3:2 3:2 4:2 4:2 3:1 3:1 4:2 4:2 4:0 4:0'),
    L('Gospel', 'Gospel Sixths', 'C', 'major', '4/4', 2, '3:5+1:5 3:7+1:7 3:9+1:8 3:10+1:10 3:9+1:8 3:7+1:7 3:5+1:5 -'),
    L('Gospel', 'Gospel Turnaround', 'C', 'major', '4/4', 2, '3:5+2:5 3:4+2:6 3:5+2:5 3:7+2:8 3:9+2:8 3:7+2:6 3:5+2:5 -'),
    // ----- By technique: double stops, chicken picking, open-string pull-offs, arpeggios, chromatic lines, legato, bends, turnarounds -----
    T("Blues", "Rock And Roll Double-Stop Bends", "A", "minor pentatonic", "4/4", 2, "3:7b9+2:5 3:7b9+2:5 3:7b9+2:5 3:7b9+2:5 2:5+1:5 2:5+1:5 2:5+1:5 2:5+1:5 | 3:7+2:8 - 3:5+2:5 - 4:7+3:7 - 4:5+3:5 -", ["double stops", "bends"]),
    T("Neo-Soul", "Soul Sixths", "A", "A major sixths", "4/4", 2, "3:6+1:5 - 3:7+1:7 3:6+1:5 - 3:4+1:4 3:2+1:2 - | 3:2+1:2 - - - - - - -", ["double stops"]),
    T("Country", "Country Thirds Run", "G", "G major thirds", "4/4", 2, "3:12+2:12 3:11+2:10 3:9+2:8 3:7+2:7 3:5+2:5 3:4+2:3 3:5+2:5 3:7+2:7 | 3:4+2:3 - - 4:5 - - 6:3 -", ["double stops"]),
    T("Blues", "Shuffle Double Stops", "A", "minor pentatonic", "12/8", 3, "2:8+1:8 - 2:5+1:5 2:8+1:8 - 2:5+1:5 3:7+2:8 - 3:5+2:5 4:7+3:7 - - | 4:5+3:5 - - 5:7 - 4:5 4:7 - - - - -", ["double stops"]),
    T("Rock", "Chromatic Thirds Over Open E", "E", "E major", "4/4", 2, "3:9+2:9 1:0 3:8+2:8 1:0 3:7+2:7 1:0 3:6+2:6 1:0 | 3:4+2:5 - 1:0 - 4:2+3:1 - 6:0 -", ["double stops", "chromatic"]),
    T("Country", "Chicken Pickin’ Cluck", "A", "major pentatonic", "4/4", 2, "4:x 4:7 4:x 4:7 3:x 3:6 3:x 3:4 | 4:7 - 3:6 3:4 4:7 - 5:7 -", ["chicken picking"]),
    T("Country", "Muted Snap Run", "E", "major pentatonic", "4/4", 4, "2:x 2:5 3:x 3:4 3:x 3:6 4:x 4:6 4:x 4:4 5:x 5:7 5:x 5:4 6:x 6:7 | 5:4 - 5:7 - 6:0 - - - - - - - - - - -", ["chicken picking"]),
    T("Country", "Pedal Steel Chicken Pick", "G", "major", "4/4", 2, "3:x 3:4+2:3 3:x 3:4+2:3 3:x 3:5+2:5 3:x 3:7+2:7 | 2:8 2:x 1:7 1:x 2:8 3:7 3:4 -", ["chicken picking", "double stops"]),
    T("Country", "Hybrid-Picked Snaps", "D", "major", "4/4", 2, "5:x 4:0+2:3 5:x 4:0+2:3 5:x 4:0+2:2 4:0+2:3 - | 3:4 3:x 3:2 3:x 4:4 - 4:0 -", ["chicken picking", "double stops"]),
    T("Country", "Tele Bend And Cluck", "A", "major", "4/4", 2, "3:4b6 3:x 2:5 1:5 3:4b6 3:x 2:5 1:5 | 2:5 - 3:6 3:4 4:7 - - -", ["chicken picking", "bends"]),
    T("Rock", "Cascading Pull-Offs In E", "E", "minor", "4/4", 4, "1:12p0 1:10p0 1:8p0 1:7p0 2:12p0 2:10p0 2:8p0 2:7p0 | 3:9p0 3:7p0 3:5p0 3:4p0 4:7p0 4:5p0 4:2p0 4:0 -", ["open-string pull-offs", "legato"]),
    T("Heavy Metal", "Pedal Pull-Offs", "E", "minor", "4/4", 4, "1:7p0 1:8p0 1:10p0 1:8p0 1:7p0 1:5p0 1:3p0 1:5p0", ["open-string pull-offs", "legato"]),
    T("Country", "Open-String Roll Down", "G", "major", "4/4", 2, "2:3p0 3:4p0 3:2p0 4:4p0 | 4:2 4:0 5:2 5:0 6:3 - - -", ["open-string pull-offs", "legato"]),
    T("Blues", "Open E Pull-Off Lick", "E", "blues", "12/8", 3, "2:3p0 3:2p0 3:0 4:2p0 4:0 5:2 - - - | 6:3 6:0 - - - - - - - - - -", ["open-string pull-offs"]),
    T("Folk", "Pull-Off Trill Over Open G", "A", "mixolydian", "4/4", 4, "3:9p0 3:7p0 3:9p0 3:7p0 3:6p0 3:4p0 3:2p0 3:4p0", ["open-string pull-offs", "legato"]),
    T("Rock", "Am Triad Arpeggio", "A", "minor arpeggio", "4/4", 2, "4:7 3:5 2:5 1:5 1:8 1:5 2:5 3:5 | 4:7 3:5 2:5 1:5 1:8 1:12 1:8 1:5", ["arpeggios"]),
    T("Blues", "Dominant Seven Arpeggio", "A", "A7 arpeggio", "4/4", 2, "6:5 5:4 5:7 4:5 4:7 3:6 2:5 2:8 | 1:5 2:8 2:5 3:6 4:7 4:5 5:7 5:4", ["arpeggios"]),
    T("Jazz", "Minor Seven Arpeggio", "A", "Am7 arpeggio", "4/4", 2, "6:5 6:8 5:7 4:5 3:5 2:5 2:8 1:5 | 1:8 1:5 2:8 2:5 3:5 4:5 5:7 6:5", ["arpeggios"]),
    T("Pop", "G Triad Inversions", "G", "G major triads", "4/4", 2, "3:4 2:3 1:3 3:7 2:8 1:7 3:12 2:12 | 1:10 1:15 1:10 2:12 3:12 - - -", ["arpeggios"]),
    T("Heavy Metal", "Em To C Sweep", "E", "minor arpeggios", "12/8", 3, "5:7 4:9 3:9 2:8 1:7 2:8 3:9 4:9 5:7 4:9 3:9 2:8 | 5:3 4:5 3:5 2:5 1:3 2:5 3:5 4:5 5:3 - - -", ["arpeggios"]),
    T("Jazz", "ii–V Arpeggios", "C", "Dm7 G7 arpeggios", "4/4", 2, "5:5 4:3 4:7 3:5 2:6 1:5 1:8 1:5 | 6:3 5:2 4:3 4:5 3:4 2:3 2:6 2:3", ["arpeggios"]),
    T("Blues", "Chromatic Blues Line", "A", "blues with passing tones", "4/4", 2, "5:5 5:6 5:7 4:5 4:6 4:7 3:5 3:6 | 3:7 - 2:5 - 1:5 - - -", ["chromatic"]),
    T("Jazz", "Bebop Chromatic Descent", "C", "bebop dominant", "4/4", 2, "1:8 1:7 1:6 1:5 2:8 2:7 2:6 2:5 | 3:5 - - - - - - -", ["chromatic"]),
    T("Rock", "Chromatic Walk-Up", "E", "blues", "4/4", 2, "6:0 - 6:2 6:3 6:4 - 5:0 - | 5:0 - 5:2 5:3 5:4 - 4:0 -", ["chromatic"]),
    T("Heavy Metal", "Chromatic Pentatonic Descent", "E", "minor pentatonic with passing tones", "4/4", 4, "1:12 1:11 1:10 2:12 2:11 2:10 3:12 3:11 3:9 4:12 4:11 4:9 5:12 5:11 5:10 5:7 | 6:12 - - - - - - - - - - - - - - -", ["chromatic"]),
    T("Rock", "Three-Note-Per-String Legato", "A", "natural minor", "4/4", 4, "6:5h7h8 5:5h7h8 4:5h7h9 3:5h7h9 2:6h8h10 1:5 | 1:8p7p5 2:10p8p6 3:9p7p5 4:9p7p5 5:8p7p5 6:5", ["legato"]),
    T("Rock", "Trill And Bend", "E", "minor pentatonic", "4/4", 4, "2:12h15p12 2:12h15p12 1:12h15p12 1:12h15p12 1:15b17 - - -", ["legato", "bends"]),
    T("Neo-Soul", "Legato Slide Run", "A", "minor", "4/4", 4, "3:5h7/9 2:8p5 2:5h8/10 1:8p5 1:5h8p5 2:8 - - | 1:5~ - - - - - - - - - - - - - - -", ["legato", "slides"]),
    T("Blues", "Pre-Bend And Release", "A", "minor pentatonic", "4/4", 2, "2:10b12 - 2:10b12r10 - 1:8 2:10 1:10 - | 2:10b12 - - - 3:9 - 2:10 -", ["bends"]),
    T("Rock", "Stacked Unison Bends", "E", "minor pentatonic", "4/4", 2, "3:14b16+2:12 - 3:14b16+2:12 - 2:15b17+1:12 - 2:15b17+1:12 - | 1:12 2:15 2:12 3:14b16 - - - -", ["bends", "double stops"]),
    T("Blues", "Oblique Bends", "A", "minor pentatonic", "4/4", 2, "2:8b10+1:5 - 2:8b10+1:5 - 2:8b10+1:5 2:8 1:5 - | 2:5 3:7 2:5 3:5 4:7 - - -", ["bends", "double stops"]),
    T("Blues", "Bend Targets: Whole And Half", "A", "minor pentatonic", "4/4", 2, "3:7b9 - 3:7b8 - 3:7b9 - 2:5 - | 3:7b9r7 3:5 4:7 - - - - -", ["bends"]),
    T("Blues", "Overbend Cry", "E", "minor pentatonic", "12/8", 3, "2:15b19 - - 2:15b17 - - 1:12 - - 2:15 2:12 - | 3:14b16 - - 3:12 - - 4:14 - - - - -", ["bends"]),
    T("Gospel", "Gospel Bend Into The Third", "C", "major", "4/4", 2, "3:7b9 2:8 1:8 2:8 3:7b9 3:5 4:7 - | 3:5 - 4:5 - 5:3 - - -", ["bends"]),
    T("Blues", "Contrary Motion Turnaround", "A", "blues", "12/8", 3, "5:0+2:8 - - 5:1+2:7 - - 5:2+2:6 - - 5:3+2:5 - - | 6:0+5:2+4:0+3:1 - - - - - - - - - - -", ["turnarounds", "chromatic", "double stops"]),
    T("Blues", "Triplet Turnaround In G", "G", "blues", "12/8", 3, "1:3 2:3 3:4 1:3 2:3 3:3 1:3 2:3 3:2 1:3 2:3 3:1 | 4:0+3:2+2:1+1:2 - - - - - - - - - - -", ["turnarounds", "chromatic"]),
    T("Jazz", "I–vi–ii–V Line", "C", "chord tones", "4/4", 2, "2:5 2:8 1:7 1:5 3:6 2:5 2:8 1:5 | 2:6 1:5 1:8 1:10 1:7 1:3 2:6 2:3 | 2:5 - - - - - - -", ["turnarounds", "arpeggios"]),
    T("Country", "Country Walk-Down Turnaround", "G", "major", "4/4", 2, "4:5 3:4 2:3 3:4 4:5 4:4 4:3 4:2 | 4:0 3:2 2:1 1:2 - - - -", ["turnarounds", "chromatic"]),
    T("Blues", "Minor Blues Turnaround", "A", "minor blues", "12/8", 3, "1:5+3:5 - - 1:5+3:4 - - 1:5+3:3 - - 1:5+3:2 - - | 6:0+5:2+4:2+3:1+2:0+1:0 - - - - - - - - - - -", ["turnarounds", "chromatic", "double stops"]),
    T("Country", "Bluegrass Crosspick With Open Strings", "G", "major", "4/4", 4, "4:5 3:0 2:3 4:5 3:0 2:3 4:5 3:0 4:4 3:0 2:3 4:4 3:0 2:3 4:4 3:0", ["arpeggios"]),
    T("Rock", "Hammer-On From Nowhere", "A", "minor pentatonic", "4/4", 4, "1:5h8 2:5h8 3:5h7 4:5h7 1:5h8 2:5h8 3:5h7 4:5h7", ["legato"]),
    T("Funk", "Funky Double-Stop Slides", "E", "E dominant", "4/4", 4, "- 3:9+2:9 - 3:9+2:9 3:x+2:x - 3:7+2:7 - 3:9+2:9 - 3:x+2:x 3:9+2:9 - 3:7+2:7 3:6+2:6 -", ["double stops", "chromatic"]),
    T("Country", "Chicken Pickin’ Pedal Run", "E", "major", "4/4", 2, "1:x 1:0 2:x 2:5 1:x 1:0 2:x 2:4 | 1:0 2:5 2:4 2:2 3:4 - - -", ["chicken picking"]),
    T("Country", "Cluckin’ Sixths", "G", "G major sixths", "4/4", 2, "3:x 3:4+1:3 3:x 3:5+1:5 3:x 3:7+1:7 3:x 3:9+1:8 | 3:7+1:7 - 3:5+1:5 - 3:4+1:3 - - -", ["chicken picking", "double stops"]),
    T("Country", "Snap And Bend", "A", "major pentatonic", "4/4", 2, "3:x 3:7b9 2:x 2:5 3:x 3:7b9 2:5 1:5 | 2:7 2:5 3:6 3:4 4:7 - - -", ["chicken picking", "bends"]),
    T("Bluegrass", "Banjo Snaps", "D", "major", "4/4", 2, "4:0 3:x 3:2 2:x 2:3 1:x 1:2 1:x | 1:2 2:3 3:2 4:4 4:0 - - -", ["chicken picking"]),
    T("Rock", "Open A Pull-Off Riff", "A", "minor pentatonic", "4/4", 2, "3:2p0 4:2 4:0 3:2p0 4:2 - | 5:0 - 4:2p0 5:2 5:0 - -", ["open-string pull-offs", "legato"]),
    T("Neo-Soul", "Open-String Shimmer", "E", "major", "4/4", 4, "1:7p0 2:9p0 1:5p0 2:7p0 1:4p0 2:5p0 1:2p0 2:4p0", ["open-string pull-offs", "legato"]),
    // ----- Flatpicking (bluegrass) -----
    T("Bluegrass", "G Run Variation", "G", "major", "4/4", 2, "2:3 2:0 3:2 3:0 4:0h2 5:2 - | 6:3 - - - - - - -", ["flatpicking", "legato"]),
    T("Bluegrass", "Fiddle Tune Phrase In G", "G", "major", "4/4", 2, "4:0 4:2 4:4 3:0 3:2 2:0 2:1 2:3 | 2:0 3:2 3:0 4:4 4:2 4:0 5:2 6:3", ["flatpicking"]),
    T("Bluegrass", "Crosspicked Arpeggio In C", "C", "major", "4/4", 2, "4:2 3:0 2:1 4:2 3:0 2:1 4:2 3:0 | 5:3 3:0 2:1 5:3 3:0 2:1 5:3 3:0", ["flatpicking", "arpeggios"]),
    T("Bluegrass", "Bluesy Bluegrass Lick", "G", "major with blue notes", "4/4", 2, "3:0 3:2 3:3 3:4 2:3 2:0 3:4 3:2 | 3:0 4:2 4:0 5:2 5:1 5:0 6:3 -", ["flatpicking", "chromatic"]),
    T("Bluegrass", "Hammer-On Kickoff", "G", "major", "4/4", 2, "4:0h2 3:0 3:0h2 2:0 2:3 2:0 | 3:0 4:2 4:0 5:2 6:3 - - -", ["flatpicking", "legato"]),
    T("Bluegrass", "Open-String D Run", "D", "major", "4/4", 2, "2:3 2:0 3:2 3:0 4:4 4:2 4:0 5:4 | 5:2 5:0 6:2 - 4:0 - - -", ["flatpicking"]),
    T("Bluegrass", "Tag Lick In A", "A", "major", "4/4", 2, "3:2 3:4 2:2 2:3 2:5 2:2 3:4 3:2 | 4:2 4:4 3:2 - 5:0 - - -", ["flatpicking", "turnarounds"]),
    T("Bluegrass", "Waltz Flatpicking Line", "G", "major", "3/4", 2, "3:0 3:2 2:0 2:3 2:0 3:2 | 3:0 4:2 4:0 5:2 6:3 -", ["flatpicking"]),
    T("Bluegrass", "Banjo-Roll Flatpick", "G", "major", "4/4", 2, "3:0 2:0 1:3 3:0 2:0 1:3 3:0 2:0 | 3:2 2:1 1:0 3:2 2:1 1:0 3:2 2:1", ["flatpicking", "arpeggios"]),
    T("Bluegrass", "Pentatonic Run Up And Back", "G", "major pentatonic", "4/4", 2, "6:3 5:0 5:2 4:0 4:2 3:0 3:2 2:0 | 2:3 1:0 1:3 1:0 2:3 2:0 3:2 3:0", ["flatpicking"]),
    T("Bluegrass", "Double-Stop Fiddle Shuffle", "D", "major", "4/4", 2, "3:2+2:3 3:2+2:3 3:4+2:3 3:2+2:3 3:2+2:2 3:2+2:2 3:0+2:2 3:2+2:3 | 4:0+3:2 - 4:4+3:2 - 4:0+3:2 - - -", ["flatpicking", "double stops"]),
    T("Bluegrass", "Walking G To C Lick", "G", "major", "4/4", 2, "6:3 6:3 5:0 5:2 5:3 - 4:0 4:2 | 5:3 3:0 2:1 3:0 5:3 - - -", ["flatpicking"]),
    // ----- Rockabilly, and more Folk -----
    T("Rockabilly", "Rockabilly Sixths Walk-Down", "E", "E major sixths", "4/4", 2, "3:9+1:9 - 3:8+1:8 - 3:7+1:7 - 3:6+1:6 - | 3:4+1:4 - 6:0 - 6:0 - - -", ["double stops", "chromatic"]),
    T("Rockabilly", "Rockabilly Boogie Riff", "E", "E major", "12/8", 3, "6:0 - 6:4 6:7 - 6:9 6:10 - 6:9 6:7 - 6:4 | 5:0 - 5:4 5:7 - 5:9 5:10 - 5:9 5:7 - 5:4", []),
    T("Rockabilly", "Open E Pull-Off Shuffle", "E", "E blues", "12/8", 3, "1:3p0 2:0 1:3p0 2:0 2:3p0 3:2 3:0 4:2 - | 6:0 - - - - - - - - - - -", ["open-string pull-offs"]),
    T("Rockabilly", "Bend Over A Pedal", "E", "E major", "4/4", 2, "2:7b9+1:7 - 2:7b9+1:7 - 2:5 3:6 3:4 - | 4:6 4:4 5:7 - 6:0 - - -", ["bends", "double stops"]),
    T("Rockabilly", "Chromatic Run Down In E", "E", "E with passing tones", "4/4", 4, "1:5 1:4 1:3 1:2 1:0 2:3 2:2 2:0 3:4 3:3 3:2 3:1 4:2 4:1 4:0 - | 5:2 - 6:0 - - - - - - - - - - - - -", ["chromatic"]),
    T("Rockabilly", "Slapback Hybrid Lick", "A", "A major", "4/4", 2, "5:0+3:2 - 4:2 3:2 5:0+2:2 - 4:2 3:2 | 5:0+3:2 3:4 2:2 2:5 3:2 - 5:0 -", ["double stops"]),
    T("Rockabilly", "Rockabilly Turnaround", "E", "E blues", "12/8", 3, "1:0+2:5 - - 1:0+2:4 - - 1:0+2:3 - - 1:0+2:2 - - | 5:2+4:1+3:2+2:0+1:2 - - - - - - - - - - -", ["turnarounds", "chromatic", "double stops"]),
    T("Rockabilly", "Low-String Twang", "E", "E major", "4/4", 2, "6:0 6:3 6:4 - 5:2 5:4 5:2 - | 6:4 6:3 6:0 - 6:0 - - -", ["chromatic"]),
    T("Rockabilly", "Double-Stop Stomp", "A", "A major", "4/4", 2, "3:6+2:5 3:6+2:5 3:6+2:5 3:6+2:5 3:5+2:5 3:5+2:5 3:4+2:5 3:4+2:5 | 3:2+2:2 - - - 4:2+3:2 - - -", ["double stops", "chromatic"]),
    T("Rockabilly", "Hammer-On Twang", "E", "E major", "4/4", 2, "3:0h1 2:0 1:0 3:0h1 2:0 1:0 | 4:0h2 3:1 2:0 - 6:0 - -", ["legato"]),
    T("Rockabilly", "Train Rhythm Lick", "E", "E major", "4/4", 4, "6:0 6:x 6:0 6:x 6:0 6:x 6:0 6:x 6:3 6:x 6:4 6:x 5:2 - 6:0 -", ["chicken picking"]),
    T("Rockabilly", "Rockabilly Bend Run", "A", "A major", "4/4", 2, "3:4b6 2:5 3:4b6 2:5 3:2 3:4 2:2 2:5 | 2:2 3:4 3:2 4:4 4:2 - 5:0 -", ["bends"]),
    T("Folk", "Hammer-On G Lick", "G", "G major", "4/4", 2, "4:0h2 3:0 2:0 2:3 2:0 3:0 4:2 | 5:0h2 4:0 6:3 - - - -", ["legato"]),
    T("Folk", "Suspended D Flourish", "D", "D major", "4/4", 2, "4:0 3:2 2:3 1:2 1:3 1:2 1:0 1:2 | 4:0 3:2 2:3 1:0h2 - - -", ["legato", "arpeggios"]),
    T("Folk", "C Walk-Down Bass Line", "C", "C major", "4/4", 2, "5:3 3:0 4:2 3:0 5:2 3:0 4:2 3:0 | 5:0 3:0 4:2 3:0 6:3 3:0 4:0 3:0", ["chromatic"]),
    T("Folk", "Celtic Hammer Ornament", "D", "D major", "4/4", 2, "3:2h4p2 2:3 3:4 3:2 4:4 4:0 | 4:0 - 3:2 - 4:4 - 4:0 -", ["legato"]),
    T("Folk", "Folk Ballad Melody In Em", "E", "E minor", "4/4", 2, "1:0 2:3 2:0 3:2 3:0 3:2 2:0 2:3 | 1:0 - 1:2 1:3 1:2 1:0 2:3 -", []),
    T("Folk", "Pull-Off Hammer Fill In A", "A", "A major", "4/4", 2, "3:2p0 4:2 3:0h2 2:2 3:2 4:2 | 5:0 4:2p0 5:2 5:0 - - -", ["legato", "open-string pull-offs"]),
  ];

  const GENRES = [...new Set(LICKS.map((x) => x.genre))];
  // Techniques: named on a lick (T) or found in its steps; you can look for licks by them
  const TECHS = ['Flatpicking', 'Double Stops', 'Chicken Picking', 'Open-String Pull-Offs', 'Arpeggios', 'Chromatic', 'Legato', 'Bends', 'Slides', 'Vibrato', 'Turnarounds'];
  function techsOf(lick) {
    if (lick._techs) return lick._techs;
    const t = new Set();
    (lick.tags || []).forEach((x) => { const k = TECHS.find((y) => y.toLowerCase() === String(x).toLowerCase()); if (k) t.add(k); });
    const st = lick.steps, nm = `${lick.name} ${lick.scale}`;
    if (st.split(/\s+/).some((tok) => tok.split('+').length === 2)) t.add('Double Stops');
    if (/b\d/.test(st)) t.add('Bends');
    if (/[hp]\d/.test(st)) t.add('Legato');
    if (/p0(?!\d)/.test(st)) t.add('Open-String Pull-Offs');
    if (/[\/\\]\d/.test(st)) t.add('Slides');
    if (/~/.test(st)) t.add('Vibrato');
    if (/turnaround|ending|\btag\b/i.test(nm)) t.add('Turnarounds');
    if (lick.genre === 'Bluegrass') t.add('Flatpicking');
    if (/arpeggio|sweep|triad/i.test(nm)) t.add('Arpeggios');
    if ((lick.genre === 'Country' && /:x/.test(st)) || /chicken|cluck/i.test(lick.name)) t.add('Chicken Picking');
    // chromatic: three notes in a row a half step apart, the same way
    try {
      const ns = read(lick).events.filter((e) => e.notes && e.notes.length === 1).map((e) => e.notes[0]);
      for (let i = 2; i < ns.length; i++) { const a = ns[i - 1] - ns[i - 2], b = ns[i] - ns[i - 1]; if (Math.abs(a) === 1 && a === b) { t.add('Chromatic'); break; } }
    } catch (_) {}
    lick._techs = TECHS.filter((x) => t.has(x));
    return lick._techs;
  }
  const KEYS = ['C', 'C♯/D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const STD = [64, 59, 55, 50, 45, 40];       // the six strings, high e first (MIDI)
  const timeBeats = (t) => (t === '12/8' ? 4 : +t.split('/')[0]);

  // ---------------------------------------------------------------------------
  // Reading a lick: the steps, then where each note goes on your instrument
  // ---------------------------------------------------------------------------
  const NOTE = /^(\d{1,2}|x)((?:[hp\/\\]\d{1,2}|b\d{1,2}|r\d{1,2}|~)*)$/;
  const TECH = /[hp\/\\]\d{1,2}|b\d{1,2}|r\d{1,2}|~/g;
  /** The steps as items: { bar } | { rest } | { X } | { notes: [{ s, f (null: muted), tech: [{ op, to }] }] } */
  function parse(lick) {
    return lick.steps.trim().split(/\s+/).map((tok) => {
      if (tok === '|') return { bar: true };
      if (tok === '-') return { rest: true };
      if (tok === 'X') return { X: true };
      const notes = tok.split('+').map((p) => {
        const m = /^([1-6]):(.+)$/.exec(p);
        const n = m && NOTE.exec(m[2]);
        if (!n) throw new Error(`"${tok}" in ${lick.name}`);
        return { s: +m[1] - 1, f: n[1] === 'x' ? null : +n[1], tech: (n[2].match(TECH) || []).map((t) => ({ op: t[0], to: t[0] === '~' ? null : +t.slice(1) })) };
      });
      return { notes, single: notes.length === 1 };
    });
  }

  // Your instrument: { inst: 'guitar' | 'bass' | 'ukulele', tune: [MIDI, lowest string first], capo }
  const STD_SETUP = { inst: 'guitar', tune: [40, 45, 50, 55, 59, 64], capo: 0 };
  const isStd = (st) => st.inst === 'guitar' && st.tune.length === 6 && st.tune.every((m, i) => m === STD[5 - i]) && !st.capo;
  const topFret = (st) => (st.inst === 'ukulele' ? 15 : st.inst === 'bass' ? 20 : 22) - (st.capo || 0);

  /** Where each note goes, as written (standard guitar): the same strings, moved `shift` frets. */
  function placeAsWritten(items, shift) {
    return items.map((it) => it.notes && it.notes.map((n) => ({
      r: n.s,
      f: n.f == null ? null : n.f + shift,
      p: n.f == null ? null : STD[n.s] + n.f + shift,
      tech: n.tech.map((t) => ({ op: t.op, f: t.to == null ? null : t.to + shift, p: t.to == null ? null : STD[n.s] + t.to + shift })),
    })));
  }
  /** Where each note goes on another instrument or tuning, or with a capo: the same notes
   *  (moved `off` half steps), on the strings and frets that keep your hand in one place. */
  function placeOn(items, off, st, asIs = off) {
    const open = st.tune.slice().reverse();                  // high string first, like the tab
    const n = open.length, capo = st.capo || 0, top = topFret(st);
    // the string that matches each written string best (the same string, where the tuning has it)
    const home = STD.map((m) => {
      const want = m + (off - asIs);
      let best = 0;
      open.forEach((o, r) => { if (Math.abs(o - want) < Math.abs(open[best] - want)) best = r; });
      return best;
    });
    const fretFor = (r, p) => p - open[r] - capo;
    const ok = (f) => f >= 0 && f <= top;
    let folds = 0;
    const cands = items.map((it) => {
      if (!it.notes) return null;
      // more notes than strings (a big chord on a ukulele): the top notes
      let pitched = it.notes.map((x, i) => ({ x, i, p: STD[x.s] + x.f })).filter((o) => o.x.f != null).sort((a, b) => b.p - a.p).slice(0, n);
      const out = [];
      const pick = (k, used, acc) => {
        if (out.length > 600) return;
        if (k === pitched.length) { out.push(acc.slice()); return; }
        const { x } = pitched[k];
        const base = STD[x.s] + x.f + off;
        for (const fold of [0, 12, -12, 24, -24, 36, -36]) {             // a note that won't fit: the same note an octave away
          let any = false;
          for (let r = 0; r < n; r++) {
            if (used.has(r)) continue;
            const f = fretFor(r, base + fold);
            if (!ok(f)) continue;
            const tech = x.tech.map((t) => (t.to == null ? { op: t.op, f: null, p: null } : { op: t.op, p: STD[x.s] + t.to + off + fold, f: fretFor(r, STD[x.s] + t.to + off + fold) }));
            if (tech.some((t) => t.f != null && !ok(t.f))) continue;
            any = true;
            used.add(r); acc.push({ i: pitched[k].i, r, f, p: base + fold, tech, fold: fold !== 0 });
            pick(k + 1, used, acc);
            acc.pop(); used.delete(r);
          }
          if (any) break;
        }
      };
      pick(0, new Set(), []);
      while (!out.length && pitched.length > 1) { pitched = pitched.slice(0, -1); pick(0, new Set(), []); }   // still no room: fewer notes
      const dropped = it.notes.filter((x) => x.f != null).length - pitched.length;
      return out.map((a) => {
        const fr = a.flatMap((o) => [o.f, ...o.tech.map((t) => t.f)]).filter((f) => f != null && f > 0);
        const lo = fr.length ? Math.min(...fr) : 0, hi = fr.length ? Math.max(...fr) : 0;
        const span = hi - lo;
        const pos = fr.length ? fr.reduce((s, f) => s + f, 0) / fr.length : null;
        // keep the strings in the same order as written (low notes on low strings)
        let order = 0;
        a.forEach((o1) => a.forEach((o2) => { if (it.notes[o1.i].s < it.notes[o2.i].s && o1.r > o2.r) order += 2; }));
        // as written where it can be: the same strings, the same shape
        const moved = a.filter((o) => o.r !== home[it.notes[o.i].s]).length * 10;
        // no bends or slides from an open string
        const openTech = a.filter((o) => o.f === 0 && o.tech.some((t) => '/\\bh'.includes(t.op))).length * 6;
        const cost = (span > 4 ? (span - 4) * 3 : 0) + span * 0.3 + (pos || 0) * 0.04 + a.filter((o) => o.fold).length * 12 + order + moved + openTech + (dropped + pitched.length - a.length) * 15;
        return { a, pos, cost };
      }).sort((x, y) => x.cost - y.cost).slice(0, 14);
    });
    // the path through the notes that moves the hand least
    let prev = [{ cost: 0, pos: null, path: [] }];
    cands.forEach((cs, k) => {
      if (!cs) return;
      if (!cs.length) { prev = prev.map((p) => ({ ...p, path: p.path.concat([[k, null]]), cost: p.cost + 50 })); return; }
      prev = cs.map((c) => {
        let best = null;
        prev.forEach((p) => {
          const move = p.pos != null && c.pos != null ? Math.abs(p.pos - c.pos) : 0;
          const t = p.cost + c.cost + move * 0.6 + (move > 4 ? 1.5 : 0);
          if (!best || t < best.t) best = { t, p };
        });
        return { cost: best.t, pos: c.pos != null ? c.pos : best.p.pos, path: best.p.path.concat([[k, c]]) };
      });
    });
    const best = prev.reduce((a, b) => (b.cost < a.cost ? b : a));
    const byItem = new Map(best.path);
    const placed = items.map((it, k) => {
      if (!it.notes) return null;
      const c = byItem.get(k);
      const used = new Set(c ? c.a.map((o) => o.r) : []);
      return it.notes.map((x, i) => {
        const o = c && c.a.find((y) => y.i === i);
        if (o) { if (o.fold) folds++; return o; }
        if (x.f != null) return null;                         // a note left out (no string for it)
        // a muted note: the string in about the same place
        let r = Math.round((x.s * (n - 1)) / 5);
        for (let d = 0; used.has(r) && d < n; d++) r = (r + 1) % n;
        used.add(r);
        return { r, f: null, p: null, tech: [] };
      });
    });
    return { placed, cost: best.cost, folds };
  }
  /** Tab columns and the notes in time, for the items placed on `n` strings.
   *  cols: [{ c: [cells, high string first], at (step) } | { bar: true }] · events: [{ at, notes: [MIDI], glide?, len }] */
  function render(items, placed, n) {
    const cols = [], events = [];
    let step = 0;
    const blank = () => ({ c: Array(n).fill(''), at: step });
    const cell = (f) => (f == null ? 'x' : String(f));
    items.forEach((it, k) => {
      if (it.bar) { cols.push({ bar: true }); return; }
      if (it.rest) { cols.push(blank()); step++; return; }
      if (it.X) {
        const c = blank();
        for (let r = (n > 4 ? 1 : 0); r < (n > 4 ? n - 1 : n); r++) c.c[r] = 'x';
        cols.push(c); events.push({ at: step, mute: true }); step++; return;
      }
      const pl = placed[k];
      if (it.single && it.notes[0].tech.length) {
        // one string with hammer-ons, pull-offs, slides, bends, vibrato: a column for each part
        const o = pl[0];
        if (!o) { cols.push(blank()); step++; return; }
        const c0 = blank(); c0.c[o.r] = cell(o.f); cols.push(c0);
        events.push({ at: step, notes: o.p == null ? [] : [o.p], mute: o.p == null });
        step++;
        o.tech.forEach((t) => {
          const glide = t.op === 'b' || t.op === 'r';
          const sym = blank(); if (!glide && t.op !== '~') sym.at = step; else sym.at = step - 1;
          sym.c[o.r] = t.op; cols.push(sym);
          if (t.op === '~') return;
          const nc = blank(); if (glide) nc.at = step - 1;
          nc.c[o.r] = cell(t.f); cols.push(nc);
          if (glide) { events[events.length - 1].glide = t.p; return; }        // the same note, bent
          events.push({ at: step, notes: [t.p], soft: true });
          step++;
        });
        return;
      }
      const c = blank();
      const notes = [], bends = [];
      it.notes.forEach((x, i) => {
        const o = pl[i];
        if (!o) return;
        c.c[o.r] = cell(o.f);
        if (o.p != null) notes.push(o.p);
        const b = o.tech.find((t) => t.op === 'b');
        if (b) bends.push([o.r, b.f]);
      });
      cols.push(c);
      // a bend inside a double stop: shown as the bent note after it
      if (bends.length) {
        const sym = blank(), to = blank();
        bends.forEach(([r, f]) => { sym.c[r] = 'b'; to.c[r] = cell(f); });
        cols.push(sym, to);
      }
      events.push({ at: step, notes, mute: !notes.length });
      step++;
    });
    events.forEach((e, i) => { e.len = (i + 1 < events.length ? events[i + 1].at : step) - e.at; });
    return { cols, events, steps: step };
  }
  /** { cols, events, steps } for a lick moved `shift` half steps, as written for standard guitar. */
  function read(lick, shift = 0) {
    const items = parse(lick);
    return render(items, placeAsWritten(items, shift), 6);
  }
  /** How far to move a lick so it's in `key` (half steps), keeping it on the neck. */
  function shiftFor(lick, key) {
    const from = PC[lick.key], to = typeof key === 'number' ? key : PC[key];
    if (from == null || to == null) return 0;
    const d = ((to - from) % 12 + 12) % 12;
    const frets = [...lick.steps.matchAll(/\d:(\d{1,2})/g)].map((m) => +m[1]);
    const lo = Math.min(...frets), hi = Math.max(...frets);
    const ok = (x) => lo + x >= 0 && hi + x <= 22;
    const tries = [d, d - 12].filter(ok).sort((a, b) => Math.abs(a) - Math.abs(b));
    return tries.length ? tries[0] : d;
  }
  /** A lick in `key` on your instrument: { cols, events, steps, strings } */
  function readOn(lick, key, st) {
    const items = parse(lick);
    const asIs = shiftFor(lick, key);
    if (isStd(st)) return render(items, placeAsWritten(items, asIs), 6);
    // the octave that sits best: guitar and ukulele as written, bass an octave down
    const want = asIs + (st.inst === 'bass' ? -12 : 0);
    let best = null;
    for (let k = -3; k <= 2; k++) {
      const off = asIs + 12 * k;
      const r = placeOn(items, off, st, asIs);
      const score = r.cost + r.folds * 20 + (Math.abs(off - want) / 12) * 6;
      if (!best || score < best.score) best = { score, r };
    }
    return render(items, best.r.placed, st.tune.length);
  }
  // The song's key, as a root (0 to 11), from its chords; else null.
  function songRoot() {
    try { const g = C.guessKey && C.guessKey(); if (g && g.key) return g.key.tonic; } catch (_) {}
    return null;
  }

  // ---------------------------------------------------------------------------
  // The practice line: one lick, or several combined, each moved to the key
  // ---------------------------------------------------------------------------
  // Beats in a bar for a time signature (counted as the lick counts: 12/8 licks in 4 dotted beats)
  const barBeats = (t, compound) => ({ '2/4': 2, '3/4': 3, '4/4': 4, '6/8': compound ? 2 : 3, '12/8': compound ? 4 : 6 }[t] || 4);
  /** { cols, events: [{ beat, len, notes, glide, mute, soft }], beats, perBar } (times in beats)
   *  time: null keeps the bars as written; else the bar lines are put where that time has them. */
  function lineOf(seq, key, st = STD_SETUP, time = null) {
    const cols = [], events = [];
    let off = 0;
    const compound = seq[0].sub === 3;
    const perBar = time ? barBeats(time, compound) : timeBeats(seq[0].time);
    let nextBar = perBar;
    seq.forEach((lick, n) => {
      const r = readOn(lick, key, st);
      const u = 1 / lick.sub;                                // a step, in beats
      if (!time) cols.push(...r.cols.map((c) => (c.bar ? c : { ...c, u })), { bar: true });
      else {
        r.cols.forEach((c) => {
          if (c.bar) return;
          const beat = off + c.at / lick.sub;
          if (beat >= nextBar - 1e-6) { cols.push({ bar: true }); while (beat >= nextBar - 1e-6) nextBar += perBar; }
          cols.push({ ...c, u });
        });
      }
      r.events.forEach((e) => events.push({ ...e, beat: off + e.at / lick.sub, len: e.len / lick.sub, lick: n }));
      off += r.steps / lick.sub;
    });
    if (time) cols.push({ bar: true });
    return { cols, events, beats: Math.round(off * 1000) / 1000, perBar };
  }

  // ---------------------------------------------------------------------------
  // Hearing it, like the looper: round and round (forever, or a number of times),
  // and, if you like, starting slower and speeding up a little each time round
  // ---------------------------------------------------------------------------
  const S = () => window.FretStrums && window.FretStrums.sound;
  let playing = false, loopT = 0, uiTimers = [], runId = 0, onNoteNow = null;
  /** The speed for time round `pass` (0 first): BPM, or from `start` up by `step`% (of the start) each time, up to BPM. */
  function bpmFor(pass, o) {
    if (!o.rampOn) return o.bpm;
    const start = Math.min(o.rampStart, o.bpm);
    return Math.min(o.bpm, Math.round(start * (1 + (pass * o.rampStep) / 100)));
  }
  /** The notes in time from tab columns, as they're written (so edits are heard):
   *  a column with a fret is a step (its own length, col.u beats); a blank column a rest;
   *  a column of only symbols (h p b / …) takes no time, and the note after b or r is the bend. */
  function eventsOf(cols, open, capo = 0) {
    const ev = [];
    let t = 0, pending = null;
    cols.forEach((col, i) => {
      if (col.bar) return;
      const cells = col.c;
      const notes = [];
      let has = false;
      cells.forEach((v, r) => {
        const m = /(\d{1,2})/.exec(v || '');
        if (m) { notes.push(open[r] + capo + +m[1]); has = true; } else if (/^x$/i.test(v || '')) has = true;
      });
      if (!has) {
        const sym = cells.find((v) => v);
        if (sym) { pending = sym[0]; return; }                // symbols only: no time
        t += col.u || 0.5; pending = null; return;           // a rest
      }
      if ((pending === 'b' || pending === 'r' || pending === '^') && ev.length && notes.length) { const last = ev[ev.length - 1]; last.glide = notes[0]; last.cols.push(i); pending = null; return; }
      ev.push({ beat: t, notes, mute: !notes.length, soft: !!pending && 'hp/\\s'.includes(pending), col: i, cols: [i] });
      pending = null;
      t += col.u || 0.5;
    });
    ev.forEach((e, i) => { e.len = (i + 1 < ev.length ? ev[i + 1].beat : t) - e.beat; });
    return { events: ev, beats: t };
  }
  /** Plays round and round; getLine() is asked again each time round, so changes are heard. */
  function play(getLine, opts, onPass, onEnd) {
    const snd = S();
    if (!snd) return;
    stopPlay();
    snd.stop();                                    // anything still ringing (a chord played in the notes …)
    snd.setInstrument(opts.sound || 'guitar');
    let passAt = snd.start() + 0.1, pass = 0;
    playing = true;
    const run = ++runId;
    onNoteNow = opts.onNote || null;
    const later = (fn, at) => { uiTimers.push(setTimeout(() => { if (run === runId && playing) fn(); }, Math.max(0, (at - snd.now()) * 1000))); };
    const schedule = () => {
      if (!playing) return;
      while (passAt < snd.now() + 0.3) {
        if (opts.reps && pass >= opts.reps) {             // done: stop when the last time round ends
          clearInterval(loopT); loopT = 0;
          later(() => { stopPlay(); if (onEnd) onEnd(); }, passAt);
          return;
        }
        const line = getLine();
        const len = Math.max(0.5, Math.ceil(line.beats - 1e-6));
        const bpm = bpmFor(pass, opts), spb = 60 / bpm;
        const at0 = passAt;
        line.events.forEach((e) => {
          const t = at0 + e.beat * spb;
          const dur = Math.max(0.1, Math.min(e.len, len - e.beat) * spb);
          if (e.chord) snd.chord(e.chord, t, e.kind || 'D', e.acc ? 1.35 : 1, spb / (e.sub || 2));   // a strum
          else if (e.mute) snd.mute(t);
          else {
            e.notes.forEach((m) => snd.note(m, t, e.soft ? 0.38 : 0.5, dur));
            if (e.glide) snd.note(e.glide, t + Math.min(0.14, spb * 0.3), 0.36, Math.max(0.1, dur - 0.1));
          }
          if (opts.onNote) later(() => opts.onNote(e), t);          // show the note(s) as they play
        });
        pass++;
        const shown = pass;
        later(() => { if (onPass) onPass(shown, bpm); }, at0);
        if (opts.onNote) later(() => opts.onNote(null), at0 + len * spb);   // (quiet during the pause)
        passAt += len * spb + (opts.pause || 0);
      }
      uiTimers = uiTimers.slice(-400);
    };
    schedule();
    loopT = setInterval(schedule, 40);
  }
  function stopPlay() {
    clearInterval(loopT); loopT = 0;
    uiTimers.forEach(clearTimeout); uiTimers = [];
    if (playing) { const snd = S(); if (snd) { snd.stop(); snd.setInstrument(null); } }
    playing = false;
    runId++;
    if (onNoteNow) { const f = onNoteNow; onNoteNow = null; try { f(null); } catch (_) {} }
    if (stopPlay.onStop) { const f = stopPlay.onStop; stopPlay.onStop = null; try { f(); } catch (_) {} }
  }

  // ---------------------------------------------------------------------------
  // The practice window (Licks, Fingerpicking): one look, one set of controls
  // ---------------------------------------------------------------------------
  const TIMES = ['2/4', '3/4', '4/4', '6/8', '12/8'];
  const INSTS = [['guitar', 'Guitar'], ['bass', 'Bass'], ['ukulele', 'Ukulele']];
  const STRING_COUNTS = { guitar: [6, 7], bass: [4, 5, 6], ukulele: [4] };
  const SYMBOLS = [['h', 'Hammer On'], ['p', 'Pull Off'], ['b', 'Bend'], ['r', 'Release'], ['/', 'Slide Up'], ['\\', 'Slide Down'], ['s', 'Slide'], ['~', 'Vibrato'], ['t', 'Tap'], ['x', 'Muted'], ['*', 'Harmonic'], ['(', 'Ghost Note (Open)'], [')', 'Ghost Note (Close)'], ['^', 'Bend Up'], ['.', 'Staccato']];
  const SYM_KEYS = new Set(SYMBOLS.map(([k]) => k));
  const clampN = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24"${extra}>${d}</svg>`;
  const ICONS = {
    play: SVG('<path class="fill" d="M8 5.5v13l10.5-6.5z"/>'),
    stop: SVG('<rect class="fill" x="6.5" y="6.5" width="11" height="11" rx="1.5"/>'),
    insed: SVG('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/>'),
    tab: SVG('<path d="M2 5h20M2 10h20M2 15h20" stroke-width="1.4"/><path d="M7 20l1-4 7-7 3 3-7 7z"/>'),
    save: SVG('<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>'),
    // combine: two blocks joined (put this one after)
    // add after: an arrow going in after the bar line
    combine: SVG('<path d="M3 12h11M10 7.5l4.5 4.5-4.5 4.5"/><path d="M19.5 5v14" stroke-width="2.2"/>'),
    left: SVG('<path d="M14.5 6l-6 6 6 6"/>'),
    right: SVG('<path d="M9.5 6l6 6-6 6"/>'),
    dup: SVG('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    del: SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    undo: SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
    redo: SVG('<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
    grip: SVG('<circle cx="9" cy="6" r="1.3" class="fill"/><circle cx="15" cy="6" r="1.3" class="fill"/><circle cx="9" cy="12" r="1.3" class="fill"/><circle cx="15" cy="12" r="1.3" class="fill"/><circle cx="9" cy="18" r="1.3" class="fill"/><circle cx="15" cy="18" r="1.3" class="fill"/>'),
    restart: SVG('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>'),
    eye: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  };
  const songOn = () => !!E.getVideo();
  // the tunings for an instrument with that many strings: [{ name, notes, group }]
  function tuningsFor(inst, n) {
    const kind = inst === 'guitar' ? (n === 7 ? 'guitar7' : 'guitar') : inst;
    const out = [];
    let group = null;
    (C.TUNINGS || []).forEach((t) => {
      if (t.kind !== kind) return;
      if (t.group) { group = t.group; return; }
      if (t.notes.length === n) out.push({ ...t, group });
    });
    if (!out.length && inst === 'guitar' && n === 6) out.push({ name: 'Standard (E A D G B E)', notes: STD.slice().reverse() });
    return out;
  }
  function songSetup() {
    const i = C.getInstrument ? C.getInstrument() : 'guitar';
    const inst = i === 'guitar7' ? 'guitar' : (['guitar', 'bass', 'ukulele'].includes(i) ? i : 'guitar');
    let tune = C.getTuning ? C.getTuning() : STD.slice().reverse();
    if (!STRING_COUNTS[inst].includes(tune.length)) tune = tuningsFor(inst, STRING_COUNTS[inst][0])[0].notes.slice();
    return { inst, tune, capo: C.getCapo ? C.getCapo() : 0, time: null };
  }
  const sameTune = (a, b) => a.length === b.length && a.every((m, i) => m === b[i]);
  const soundOf = (st) => (st.inst === 'guitar' ? (st.tune.length === 7 ? 'guitar7' : 'guitar') : st.inst);
  const stringNamesOf = (st) => (C.stringNames ? C.stringNames(st.tune) : st.tune.map((m) => KEYS[m % 12].split('/')[0])).slice().reverse();
  // which finger plucks a string (fingerpicking): the top three strings a m i, the rest the thumb p
  const fingerOf = (r) => ['a', 'm', 'i'][r] || 'p';

  // ----- A fretboard, upright like a chord chart (the low string on the left) -----
  //  o: { open: [MIDI, high string first], capo, spots: [[row, fret]], root: pitch class }
  const SVGNS = 'http://www.w3.org/2000/svg';
  const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  function fretboard(o) {
    const sv = (tag, attrs, parent) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
    const n = o.open.length, capo = o.capo || 0;
    const frets = o.spots.map(([, f]) => f).filter((f) => f > 0);
    const lo = frets.length ? Math.min(...frets) : 1, hi = frets.length ? Math.max(...frets) : 4;
    const start = lo <= 4 ? 1 : lo - 1;
    const end = Math.min(24, Math.max(hi + 1, start + 4));
    const gap = n > 6 ? 19 : 22, fh = 26, left = 30, top = 34;
    const W = left + (n - 1) * gap + 24, H = top + (end - start + 1) * fh + 10;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'fb-svg', role: 'img', style: `width:${W}px;height:${H}px` });
    const xOf = (r) => left + (n - 1 - r) * gap;
    const names = C.stringNames ? C.stringNames(o.open.slice().reverse()) : [];
    // inlays
    for (let f = start; f <= end; f++) {
      const y = top + (f - start + 0.5) * fh, mid = left + ((n - 1) * gap) / 2;
      if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) sv('circle', { cx: mid, cy: y, r: 4.5, class: 'fb-inlay' }, svg);
      if (f === 12 || f === 24) { sv('circle', { cx: mid - gap, cy: y, r: 4.5, class: 'fb-inlay' }, svg); sv('circle', { cx: mid + gap, cy: y, r: 4.5, class: 'fb-inlay' }, svg); }
    }
    // frets, the nut (or the first fret's number), strings and their names
    for (let k = 0; k <= end - start + 1; k++) sv('line', { x1: left, x2: left + (n - 1) * gap, y1: top + k * fh, y2: top + k * fh, class: k === 0 && start === 1 ? 'fb-nut' : 'fb-fretline' }, svg);
    if (start > 1) { const t = sv('text', { x: left - 8, y: top + fh / 2 + 4, class: 'fb-num', 'text-anchor': 'end' }, svg); t.textContent = String(start + capo); }
    for (let r = 0; r < n; r++) {
      sv('line', { x1: xOf(r), x2: xOf(r), y1: top, y2: top + (end - start + 1) * fh, class: 'fb-string' }, svg);
      const t = sv('text', { x: xOf(r), y: 12, class: 'fb-name', 'text-anchor': 'middle' }, svg); t.textContent = names[n - 1 - r] || '';
    }
    // the notes: blue, the root red (open strings above the nut)
    o.spots.forEach(([r, f]) => {
      if (f > 0 && (f < start || f > end)) return;
      const x = xOf(r), y = f === 0 ? top - 10 : top + (f - start + 0.5) * fh;
      const pc = (((o.open[r] + capo + f) % 12) + 12) % 12;
      const g = sv('g', { class: `fb-dot${pc === o.root ? ' root' : ''}`, 'data-rf': `${r}:${f}` }, svg);
      sv('circle', { cx: x, cy: y, r: f === 0 ? 7 : 9 }, g);
      const t = sv('text', { x, y: y + 3.2, 'text-anchor': 'middle' }, g); t.textContent = NOTE_NAMES[pc];
    });
    const box = document.createElement('div');
    box.className = 'fb-box';
    box.appendChild(svg);
    return box;
  }

  // ----- A fretboard turned like the tab (the high string on top), left-handed: mirrored -----
  //  o: { open: [MIDI, high string first], capo, from, to, root, lefty, scale: [[row, fret]] (faint), box: [[row, fret]] (solid) }
  //  → { el, play(spots) } (play: the notes now; [] or null clears them)
  const boardLefty = false;
  function makeBoard(o) {
    const sv = (tag, attrs, parent) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
    const n = o.open.length, capo = o.capo || 0;
    const from = o.from || 0, to = o.to;
    const fw = 40, sg = 18, left = 26, top = 10, openW = from === 0 ? 24 : 0;
    const cols = to - Math.max(1, from) + 1;
    const W = left + openW + cols * fw + 14, H = top + (n - 1) * sg + 26;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fbh-svg', role: 'img', preserveAspectRatio: 'xMinYMin meet' });
    const mir = (x) => (o.lefty ? W - x : x);
    const start = Math.max(1, from);
    const nutX = left + openW;
    const xOf = (f) => mir(f === 0 ? left + openW / 2 : nutX + (f - start + 0.5) * fw);
    const yOf = (r) => top + r * sg;
    // inlays, frets, nut, strings, names, fret numbers
    for (let f = start; f <= to; f++) {
      const mid = top + ((n - 1) * sg) / 2;
      if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) sv('circle', { cx: xOf(f), cy: mid, r: 4.5, class: 'fb-inlay' }, svg);
      if (f === 12 || f === 24) { sv('circle', { cx: xOf(f), cy: mid - sg, r: 4.5, class: 'fb-inlay' }, svg); sv('circle', { cx: xOf(f), cy: mid + sg, r: 4.5, class: 'fb-inlay' }, svg); }
    }
    for (let k = 0; k <= cols; k++) { const x = mir(nutX + k * fw); sv('line', { x1: x, x2: x, y1: top, y2: yOf(n - 1), class: k === 0 && from === 0 ? 'fb-nut' : 'fb-fretline' }, svg); }
    const names = C.stringNames ? C.stringNames(o.open.slice().reverse()) : [];
    for (let r = 0; r < n; r++) {
      sv('line', { x1: mir(from === 0 ? left + 4 : nutX), x2: mir(nutX + cols * fw), y1: yOf(r), y2: yOf(r), class: 'fb-string' }, svg);
      const t = sv('text', { x: mir(10), y: yOf(r) + 3.5, class: 'fb-name', 'text-anchor': 'middle' }, svg); t.textContent = names[n - 1 - r] || '';
    }
    for (let f = start; f <= to; f++) if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(f)) { const t = sv('text', { x: xOf(f), y: H - 4, class: 'fb-num', 'text-anchor': 'middle' }, svg); t.textContent = String(f + capo); }
    const dot = (r, f, cls, parent) => {
      if (f > 0 && (f < start || f > to)) return;
      const pc = (((o.open[r] + capo + f) % 12) + 12) % 12;
      const g = sv('g', { class: `fb-dot ${cls}${pc === o.root ? ' root' : ''}`, 'data-rf': `${r}:${f}` }, parent);
      sv('circle', { cx: xOf(f), cy: yOf(r), r: 7.6 }, g);
      const t = sv('text', { x: xOf(f), y: yOf(r) + 3, 'text-anchor': 'middle' }, g); t.textContent = o.labelOf ? o.labelOf(r, f) : NOTE_NAMES[pc];
      if (o.labelOf) g.classList.add('finger');
    };
    const still = sv('g', {}, svg);
    const boxKeys = new Set((o.box || []).map(([r, f]) => `${r}:${f}`));
    (o.scale || []).forEach(([r, f]) => { if (!boxKeys.has(`${r}:${f}`)) dot(r, f, 'faint', still); });
    (o.box || []).forEach(([r, f]) => dot(r, f, '', still));
    const live = sv('g', {}, svg);
    const el = document.createElement('div');
    el.className = 'fbh-box';
    el.appendChild(svg);
    return {
      el,
      play(spots) {
        live.textContent = '';
        still.querySelectorAll('.play').forEach((x) => x.classList.remove('play'));
        (spots || []).forEach(([r, f]) => { const d = still.querySelector(`.fb-dot[data-rf="${r}:${f}"]`); if (d) d.classList.add('play'); else dot(r, f, 'play', live); });
      },
    };
  }

  // A chord name moved d half steps (flats in flat keys)
  const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  function moveChord(name, d, toKey) {
    if (!d) return name;
    const names = [5, 10, 3, 8, 1].includes(((toKey % 12) + 12) % 12) ? FLATS : SHARPS;
    const mv = (r) => names[((PC[r] + d) % 12 + 12) % 12];
    const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(name);
    if (!m || PC[m[1]] == null) return name;
    return mv(m[1]) + m[2] + (m[3] ? `/${mv(m[3])}` : '');
  }
  // A picking hand, a bit like the cat's paw: fingers with toe beans (p thumb, i index, m middle,
  // a ring, and the little finger); light(fingers) shows the ones playing
  function makeHand() {
    const el = document.createElement('div');
    el.className = 'hand-box';
    el.innerHTML = `<svg viewBox="0 0 120 124" class="hand-svg paw" role="img" aria-label="Picking hand">
      <g class="pw-fur">
        <ellipse class="hf" data-f="i" cx="37" cy="36" rx="11" ry="19" transform="rotate(-10 37 36)"/>
        <ellipse class="hf" data-f="m" cx="58" cy="28" rx="11.5" ry="21"/>
        <ellipse class="hf" data-f="a" cx="79" cy="34" rx="11" ry="19" transform="rotate(10 79 34)"/>
        <ellipse class="hf hf-pinky" cx="97" cy="50" rx="9" ry="14" transform="rotate(24 97 50)"/>
        <ellipse class="hf" data-f="p" cx="20" cy="80" rx="10.5" ry="17" transform="rotate(-48 20 80)"/>
        <path class="hpalm" d="M24 62C24 50 40 46 60 46s39 4 39 18c0 22-9 40-22 48v6H45v-7C32 103 24 84 24 62z"/>
      </g>
      <path class="pw-pad" d="M43 92c0-7 5-9 8-13 3-5 5-9 9-9s6 4 9 9c3 4 8 6 8 13 0 6-7 8-17 8s-17-2-17-8z"/>
      <ellipse class="pw-bean hf-pinky" cx="97" cy="46" rx="4.6" ry="5.4" transform="rotate(24 97 46)"/>
      <g class="ht" data-f="p"><ellipse cx="14" cy="74" rx="7" ry="8" transform="rotate(-48 14 74)"/><text x="14" y="77.5">p</text></g>
      <g class="ht" data-f="i"><ellipse cx="36" cy="27" rx="7" ry="8.2"/><text x="36" y="30.5">i</text></g>
      <g class="ht" data-f="m"><ellipse cx="58" cy="18" rx="7" ry="8.4"/><text x="58" y="21.5">m</text></g>
      <g class="ht" data-f="a"><ellipse cx="80" cy="25" rx="7" ry="8.2"/><text x="80" y="28.5">a</text></g>
    </svg>`;
    return {
      el,
      light(fs) {
        const on = new Set(fs || []);
        el.querySelectorAll('[data-f]').forEach((n) => n.classList.toggle('on', on.has(n.dataset.f)));
      },
    };
  }

  // ----- A learning path: a style's items from easiest to hardest, in three steps -----
  //  o: { groups, items, genre, score(x), learned: Set, seen: Set, current(x), onGenre(g), onPick(x), onPlay(x), noun, nounPl }
  const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  function pathView(o) {
    const box = document.createElement('div');
    box.className = 'lp-path';
    const meter = (got, n) => { const m = h('span', 'ps-meter lp-meter'); const f = h('span', 'ps-fill'); f.style.width = `${n ? Math.round((got / n) * 100) : 0}%`; m.appendChild(f); return m; };
    if (!o.groups.includes(o.genre)) {
      // every style's path, with how far along you are
      box.appendChild(h('div', 'lp-intro', `Pick a style to follow its path, from the easiest ${o.nounPl} to the hardest.`));
      o.groups.forEach((g) => {
        const its = o.items.filter((x) => x.genre === g);
        const got = its.filter((x) => o.learned.has(x.name)).length;
        const b = h('button', 'lp-style');
        b.type = 'button';
        b.append(h('span', 'lp-sname', g), meter(got, its.length), h('span', 'lp-count', `${got} of ${its.length}`));
        b.title = `Follow the ${g} path`;
        b.addEventListener('click', () => o.onGenre(g));
        box.appendChild(b);
      });
      return box;
    }
    const its = o.items.filter((x) => x.genre === o.genre).map((x, i) => ({ x, sc: o.score(x), i })).sort((a, b) => a.sc - b.sc || a.i - b.i).map((y) => y.x);
    const got = its.filter((x) => o.learned.has(x.name)).length;
    const next = its.find((x) => !o.learned.has(x.name));
    const head = h('div', 'lp-head');
    head.append(h('div', 'lp-title', `${o.genre} Path`), h('div', 'lp-sub', `${got} of ${its.length} learned`), meter(got, its.length));
    if (next) {
      const nb = h('button', 'cl-btn small primary lp-next');
      nb.type = 'button';
      nb.innerHTML = `<span>Next Up: ${next.name.replace(/[<&>]/g, '')}</span>`;
      nb.title = `Practice the next one you haven’t learned (double-click a step to play it)`;
      nb.addEventListener('click', () => o.onPick(next));
      head.appendChild(nb);
    } else head.appendChild(h('div', 'lp-done', `You’ve learned every ${o.noun} in this path.`));
    box.appendChild(head);
    const per = Math.ceil(its.length / 3);
    its.forEach((x, i) => {
      if (i % per === 0) box.appendChild(h('div', 'lp-level', `Step ${i / per + 1} · ${LEVELS[Math.min(2, i / per)]}`));
      const row = h('button', `lp-step${o.current(x) ? ' on' : ''}${o.learned.has(x.name) ? ' done' : ''}${x === next ? ' next' : ''}`);
      row.type = 'button';
      row.append(h('span', 'lp-n', o.learned.has(x.name) ? '✓' : String(i + 1)), h('span', 'lp-name', x.name));
      if (!o.learned.has(x.name) && o.seen && o.seen.has(x.name)) { const ey = h('span', 'lk-seenmark'); ey.innerHTML = ICONS.eye; row.appendChild(ey); }
      row.title = 'Click: practice it · double-click: play it';
      row.addEventListener('click', () => o.onPick(x));
      row.addEventListener('dblclick', (e) => { e.preventDefault(); o.onPlay(x); });
      box.appendChild(row);
    });
    return box;
  }
  // How hard a lick is (for the paths): faster notes, harder techniques, more notes, higher up
  const TECH_WEIGHT = { Flatpicking: 0.6, 'Double Stops': 0.5, 'Chicken Picking': 1.5, 'Open-String Pull-Offs': 1, Arpeggios: 1.3, Chromatic: 0.5, Legato: 1, Bends: 1, Slides: 0.5, Vibrato: 0.3, Turnarounds: 0.5 };
  function lickScore(x) {
    if (x._score != null) return x._score;
    let sc = x.sub === 4 ? 2 : x.sub === 3 ? 1 : 0;
    techsOf(x).forEach((t) => { sc += TECH_WEIGHT[t] || 0; });
    if (/sweep/i.test(x.name)) sc += 1.5;
    try {
      const ev = read(x).events.filter((e) => e.notes && e.notes.length);
      sc += ev.length / 14;
      const fr = [...x.steps.matchAll(/\d:(\d{1,2})/g)].map((m) => +m[1]);
      if (fr.length && fr.reduce((a, b) => a + b, 0) / fr.length > 11) sc += 0.6;
    } catch (_) {}
    x._score = sc;
    return sc;
  }
  const SCALE_EASE = { 'Minor Pentatonic': 0, 'Major Pentatonic': 0.3, Blues: 0.6, 'Major Blues': 0.8, Major: 1, 'Natural Minor': 1, Dorian: 1.6, Mixolydian: 1.6, 'Harmonic Minor': 2, 'Melodic Minor': 2.2, Phrygian: 1.8, Lydian: 1.8, Locrian: 2.4 };
  const scaleScore = (x) => (SCALE_EASE[x.scaleName] ?? 2.6) + (/Thirds/.test(x.name) ? 1 : /Four/.test(x.name) ? 2 : 0);

  // ----- Small controls (shared) -----
  const field = (label, ctl, cls = '') => { const f = h('label', `lkf ${cls}`.trim()); f.append(h('span', 'lkf-l', label), ctl); return f; };
  function selectEl(title, opts, value, onChange) {
    const sEl = h('select', 'cl-select lkf-sel');
    sEl.title = title;
    let grp = null, grpName = null;
    opts.forEach(([v, t, g]) => {
      const o = h('option', null, t); o.value = String(v); o.selected = String(v) === String(value);
      if (g) { if (g !== grpName) { grp = h('optgroup'); grp.label = g; grpName = g; sEl.appendChild(grp); } grp.appendChild(o); } else sEl.appendChild(o);
    });
    sEl.addEventListener('change', () => onChange(sEl.value));
    return sEl;
  }
  function numEl(title, value, lo, hi, step, onChange, unit) {
    const w = h('span', 'lkn');
    const i = h('input', 'lkn-in'); i.type = 'number'; i.min = String(lo); i.max = String(hi); i.step = String(step); i.value = String(value); i.title = title;
    const set = (v) => { v = Math.max(lo, Math.min(hi, Math.round(v / step) * step)); i.value = String(v); onChange(v); };
    i.addEventListener('change', () => set(+i.value || lo));
    i.addEventListener('keydown', (e) => e.stopPropagation());
    w.append(i);
    if (unit) w.append(h('span', 'lkn-u', unit));
    w.input = i;
    return w;
  }
  function stepper(title, value, lo, hi, onChange, unit) {
    const w = h('span', 'lks');
    const minus = h('button', 'lks-b', '−'), plus = h('button', 'lks-b', '+');
    minus.type = plus.type = 'button';
    minus.title = `Slower (Shift: 5)`; plus.title = `Faster (Shift: 5)`;
    const n = numEl(title, value, lo, hi, 1, onChange, unit);
    const bump = (d) => (e) => { n.input.value = String(Math.max(lo, Math.min(hi, (+n.input.value || value) + d * (e.shiftKey ? 5 : 1)))); n.input.dispatchEvent(new Event('change')); };
    minus.addEventListener('click', bump(-1)); plus.addEventListener('click', bump(1));
    w.append(minus, n, plus);
    return w;
  }

  // ---------------------------------------------------------------------------
  // The player: Play · Tempo · Repeat · Pause, and Speed Up (Licks, Fingerpicking, Tabs)
  // ---------------------------------------------------------------------------
  const PRAC_DEFAULTS = { reps: 0, lastReps: 4, bpm: 50, pause: 0, rampOn: false, rampStart: 40, rampStep: 5, v: 2 };   // starting out: slow
  function cleanPrac(p, into) {
    p = p || {};
    // (before v2 the start was 80 BPM, speeding up from 60: left as it was, that's now the slow start)
    const old = p.v !== 2;
    into.bpm = old && (p.bpm == null || +p.bpm === 80) ? 50 : clampN(p.bpm, 30, 240, 50);
    into.v = 2;
    into.reps = clampN(p.reps, 0, 99, 0);
    into.lastReps = clampN(p.lastReps, 1, 99, 4);
    into.pause = Math.max(0, Math.min(10, Math.round((+p.pause || 0) * 2) / 2));
    into.rampOn = !!p.rampOn;
    into.rampStart = old && (p.rampStart == null || +p.rampStart === 60) ? 40 : clampN(p.rampStart, 30, 240, 40);
    into.rampStep = clampN(p.rampStep, 1, 50, 5);
    return into;
  }
  /** cfg: { prac (state), save(), getLine() → { events, beats }, sound() → instrument, onNote(event | null), noun }
   *  → { render() → the card, toggle(), stop(), isPlaying() } */
  function makePlayer(cfg) {
    const prac = cfg.prac;
    let mine = false, look = () => {}, countEl = null, startNow = null;
    const isPlaying = () => playing && mine;
    function start() {
      stopPlay();
      mine = true;
      look(true);
      play(cfg.getLine, { ...prac, sound: cfg.sound(), onNote: cfg.onNote }, (n, bpm) => {
        if (countEl) countEl.textContent = `${prac.reps ? `${n} of ${prac.reps}` : `Time ${n}`}${prac.rampOn ? ` · ${bpm} BPM` : ''}`;
      }, () => look(false));
      stopPlay.onStop = () => { mine = false; look(false); };
    }
    startNow = start;
    const toggle = () => { if (isPlaying()) stopPlay(); else start(); };
    function render() {
      const box = h('div', 'lk-card lk-prac');
      const row1 = h('div', 'lk-pracrow');
      const playBtn = h('button', 'lk-play');
      playBtn.type = 'button';
      playBtn.title = 'Play it, round and round (Space)';
      countEl = h('span', 'lk-count');
      const cEl = countEl;
      const paint = (on) => { playBtn.classList.toggle('on', on); playBtn.innerHTML = `${on ? ICONS.stop : ICONS.play}<span>${on ? 'Stop' : 'Play'}</span>`; if (!on) cEl.textContent = ''; };
      paint(isPlaying());
      look = paint;                         // (the newest card follows the player)
      playBtn.addEventListener('click', toggle);
      const restart = () => { cfg.save(); if (isPlaying()) start(); };
      row1.append(playBtn);
      row1.appendChild(field('Tempo', stepper('Speed in beats per minute', prac.bpm, 30, 240, (v) => { prac.bpm = v; restart(); syncRamp(); }, 'BPM')));
      // repeat: Forever, or a number you type
      const rep = h('span', 'lkr');
      const forever = h('button', `lkr-f${prac.reps ? '' : ' on'}`, '∞ Forever');
      forever.type = 'button';
      forever.title = 'Round and round until you stop it';
      const times = numEl('How many times round', prac.reps || prac.lastReps, 1, 99, 1, (v) => { prac.reps = v; prac.lastReps = v; syncRep(); restart(); }, 'Times');
      times.classList.add('lkr-n');
      times.input.addEventListener('focus', () => { if (!prac.reps) { prac.reps = +times.input.value || prac.lastReps; syncRep(); restart(); } });
      forever.addEventListener('click', () => { if (prac.reps) { prac.lastReps = prac.reps; prac.reps = 0; } else prac.reps = prac.lastReps; syncRep(); restart(); });
      function syncRep() { forever.classList.toggle('on', !prac.reps); times.classList.toggle('off', !prac.reps); forever.setAttribute('aria-pressed', String(!prac.reps)); }
      syncRep();
      rep.append(forever, times);
      row1.appendChild(field('Repeat', rep));
      row1.appendChild(field('Pause', numEl('A pause between times round, in seconds', prac.pause, 0, 10, 0.5, (v) => { prac.pause = v; restart(); }, 'sec')));
      if (window.FretStrums && window.FretStrums.volumeControl) row1.appendChild(field('Volume', window.FretStrums.volumeControl()));
      row1.appendChild(countEl);
      // speed up, like the loops: start slower and add a little each time round
      const row2 = h('div', 'lk-pracrow lk-ramprow');
      const sw = h('button', 'lp-loop lk-ramp');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.innerHTML = '<span class="lp-switch" aria-hidden="true"></span><span>Speed Up</span>';
      sw.title = 'Start slower and get a little faster each time round';
      const startF = field('Start At', numEl('The speed the first time round', prac.rampStart, 30, 240, 1, (v) => { prac.rampStart = v; restart(); syncRamp(); }, 'BPM'));
      const stepF = field('Add Each Time', numEl('How much faster each time round (a % of the start speed)', prac.rampStep, 1, 50, 1, (v) => { prac.rampStep = v; restart(); syncRamp(); }, '%'));
      const upTo = h('span', 'lk-upto');
      row2.append(sw, startF, stepF, upTo);
      function syncRamp() {
        sw.setAttribute('aria-checked', String(prac.rampOn));
        [startF, stepF, upTo].forEach((el) => el.classList.toggle('off', !prac.rampOn));
        startF.querySelector('input').disabled = stepF.querySelector('input').disabled = !prac.rampOn;
        const st = Math.min(prac.rampStart, prac.bpm);
        const steps = Math.ceil(((prac.bpm / st) - 1) * 100 / prac.rampStep);
        upTo.textContent = prac.rampStart >= prac.bpm ? `Already at ${prac.bpm} BPM` : `Reaches ${prac.bpm} BPM on time ${steps + 1}`;
      }
      sw.addEventListener('click', () => { prac.rampOn = !prac.rampOn; syncRamp(); restart(); });
      syncRamp();
      box.append(row1, row2);
      return box;
    }
    return { render, toggle, start: () => startNow(), stop: () => { if (isPlaying()) stopPlay(); }, isPlaying };
  }

  /** A practice window. cfg: { id, title, icon, items, groups, noun, find, prefsKey, learnedKey, factLabel, keyFromSong, fingers } */
  function makeWindow(cfg) {
    // modes: lists in one window (Licks: Licks | Scales), each { label, items, groups, techs, techOf, find, factLabel }
    const MODES = cfg.modes || [{ label: '', items: cfg.items, groups: cfg.groups, techs: cfg.techs, techOf: cfg.techOf, find: cfg.find, factLabel: cfg.factLabel }];
    let mode = 0;
    let ITEMS = MODES[0].items;
    let GROUPS = MODES[0].groups;
    const anyTechs = MODES.some((m) => m.techs);
    const Noun = cfg.noun[0].toUpperCase() + cfg.noun.slice(1);
    const overlay = h('div', `cl-overlay lk-overlay lk-${cfg.id}`);
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="cl-win" role="dialog" aria-modal="true" aria-label="${cfg.aria || cfg.title}">
        <div class="cl-head">
          <span class="cl-title">${cfg.icon}Practice · ${cfg.title}</span>
          <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
        <div class="cl-body">
          <div class="cl-left lk-left">
            ${MODES.length > 1 ? `<div class="cl-seg lk-modes" role="tablist">${MODES.map((m, i) => `<button type="button" data-mode="${i}" class="${i ? '' : 'on'}">${m.label}</button>`).join('')}</div>` : ''}
            <input class="cl-search" type="search" placeholder="${MODES[0].find || cfg.find}" aria-label="${MODES[0].find || cfg.find}" maxlength="40" spellcheck="false">
            ${anyTechs ? '<label class="lk-techrow"><span>Technique</span><select class="cl-select lk-techsel" aria-label="Technique"></select></label>' : ''}
            <div class="lk-genres"></div>
            ${cfg.pathScore || MODES.some((m) => m.pathScore) ? `<button type="button" class="lk-pathbtn" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 19h4v-4h4v-4h4V7h4"/><circle cx="4" cy="19" r="1.4" class="fill"/></svg><span>Learning Path</span></button>` : ''}
            <div class="cl-results lk-list"></div>
            ${cfg.help ? `<button type="button" class="lk-helpbtn"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.8" r=".9" class="fill"/></svg><span>${cfg.help.label}</span></button>` : ''}
          </div>
          <div class="cl-right lk-right"></div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const $o = (s) => overlay.querySelector(s);
    // a help page over the window (cfg.help: { label, title, html })
    if (cfg.help) {
      const hb = $o('.lk-helpbtn');
      hb.title = cfg.help.title;
      hb.addEventListener('click', () => {
        const pop = h('div', 'lk-helpov');
        pop.innerHTML = `<div class="lk-helpwin" role="dialog" aria-label="${cfg.help.title}"><div class="lk-helphead"><b>${cfg.help.title}</b><button type="button" class="icon-btn lk-helpx" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="lk-helpbody">${cfg.help.html}</div></div>`;
        const shut = () => pop.remove();
        pop.querySelector('.lk-helpx').addEventListener('click', shut);
        pop.addEventListener('mousedown', (e) => { if (e.target === pop) shut(); });
        overlay.appendChild(pop);
        pop.querySelector('.lk-helpx').focus();
      });
    }
    const list = $o('.lk-list'), right = $o('.lk-right'), search = $o('.cl-search'), genresEl = $o('.lk-genres');
    let genre = 'All', pick = ITEMS[0], key = null, toTab = false, caret = null, tech = '';
    const techMode = MODES.find((m) => m.techOf);
    const techOf = (x) => (techMode && !x.iv ? techMode.techOf(x) : []);
    const techSel = $o('.lk-techsel');
    const fillTechs = () => {
      if (!techSel) return;
      techSel.closest('.lk-techrow').hidden = !MODES[mode].techs;
      if (!MODES[mode].techs) return;
      techSel.textContent = '';
      const all = h('option', null, `Any (${ITEMS.length})`); all.value = ''; techSel.appendChild(all);
      MODES[mode].techs.forEach((t) => { const n = ITEMS.filter((x) => techOf(x).includes(t)).length; const o = h('option', null, `${t} (${n})`); o.value = t; o.selected = t === tech; techSel.appendChild(o); });
    };
    if (techSel) { fillTechs(); techSel.addEventListener('change', () => { tech = techSel.value; renderList(); }); }
    // switching lists (Licks | Scales)
    function setMode(i) {
      mode = i; ITEMS = MODES[i].items; GROUPS = MODES[i].groups; genre = 'All'; tech = '';
      overlay.querySelectorAll('.lk-modes button').forEach((b) => b.classList.toggle('on', +b.dataset.mode === i));
      search.placeholder = MODES[i].find || cfg.find; search.setAttribute('aria-label', search.placeholder);
      fillTechs(); renderGenres(); renderList();
    }
    overlay.querySelectorAll('.lk-modes button').forEach((b) => b.addEventListener('click', () => setMode(+b.dataset.mode)));
    // the learning path (each style from the easiest to the hardest)
    let pathOn = false;
    const pathBtn = $o('.lk-pathbtn');
    const scoreFn = () => MODES[mode].pathScore || cfg.pathScore;
    if (pathBtn) pathBtn.addEventListener('click', () => { pathOn = !pathOn; pathBtn.setAttribute('aria-pressed', String(pathOn)); pathBtn.classList.toggle('on', pathOn); renderList(); });
    const syncModes = () => overlay.querySelectorAll('.lk-modes button').forEach((b) => { b.hidden = !MODES[+b.dataset.mode].items.length; });
    syncModes();
    // seen: the ones you've opened before
    let seen = new Set();
    const saveSeen = () => { clearTimeout(saveSeen.t); saveSeen.t = setTimeout(() => E.store.set({ [cfg.seenKey]: [...seen].slice(-4000) }).catch(() => {}), 400); };
    if (cfg.seenKey) E.store.get(cfg.seenKey).then((r) => { const a = r && r[cfg.seenKey]; if (Array.isArray(a)) a.forEach((x) => typeof x === 'string' && seen.add(x)); if (!overlay.hidden) renderList(); }).catch(() => {});
    const markSeen = () => { if (!cfg.seenKey) return; let n = false; seq.forEach((x) => { if (!seen.has(x.name)) { seen.add(x.name); n = true; } }); if (n) saveSeen(); };
    let seq = [ITEMS[0]];                    // the line: the one picked, plus any combined after it
    // practice: repeat (0 = forever) · BPM · pause between times round (s) · speed up from a start BPM by a % each time round
    const prac = { ...PRAC_DEFAULTS };
    let setup = null;                        // your instrument, or null: like the song
    let learned = new Set();
    // which bars the looper plays, for each lick / pattern ({ 'licks|Name': [0, 2] })
    let barsOn = {};
    E.store.get(`${cfg.id}BarsOn`).then((r) => {
      const m = r && r[`${cfg.id}BarsOn`];
      if (m && typeof m === 'object') barsOn = m;
      if (work && !edited) { loadOn(); if (!overlay.hidden) drawBars(); }
    }).catch(() => {});
    E.store.get([cfg.prefsKey, cfg.learnedKey]).then((r) => {
      const p = r && r[cfg.prefsKey];
      if (p) {
        if (GROUPS.includes(p.genre) || p.genre === 'Learned') genre = p.genre;
        cleanPrac(p, prac);
        const s = p.setup;
        if (s && Array.isArray(s.tune) && s.tune.length >= 4 && s.tune.length <= 7 && s.tune.every((m) => Number.isInteger(m) && m >= 16 && m <= 90) && ['guitar', 'bass', 'ukulele'].includes(s.inst)) {
          setup = { inst: s.inst, tune: s.tune.slice(), capo: clampN(s.capo, 0, 12, 0), time: TIMES.includes(s.time) ? s.time : null };
        }
      }
      if (Array.isArray(r && r[cfg.learnedKey])) learned = new Set(r[cfg.learnedKey].filter((x) => typeof x === 'string').slice(0, 3000));
      if (cfg.alsoLearned) E.store.get(cfg.alsoLearned).then((q) => { const a = q && q[cfg.alsoLearned]; if (Array.isArray(a)) a.forEach((x) => typeof x === 'string' && learned.add(x)); }).catch(() => {});
    }).catch(() => {});
    const savePrefs = () => E.store.set({ [cfg.prefsKey]: { genre, ...prac, setup } }).catch(() => {});
    const saveLearned = () => E.store.set({ [cfg.learnedKey]: [...learned] }).catch(() => {});
    const cur = () => setup || songSetup();
    const songRootNow = () => (songOn() ? songRoot() : null);
    const keyNow = () => (key != null ? key : ((cfg.keyFromSong ? songRootNow() : null) ?? PC[seq[0].key]));
    const seqName = () => seq.map((x) => x.name).join(' + ');

    // ----- The bars: built from the line, then yours to change -----
    let work = null, hist = [], fut = [], edited = false, sel = { m: 0, k: 0, r: 0 }, typed = { v: '', at: 0, where: '' };
    function rebuild() {
      const st = cur();
      const line = lineOf(seq, keyNow(), st, st.time);
      const measures = [];
      let m = [];
      line.cols.forEach((c) => { if (c.bar) { if (m.length) measures.push(m); m = []; } else m.push({ c: c.c.slice(), u: c.u || 0.5 }); });
      if (m.length) measures.push(m);
      work = { measures, strings: stringNamesOf(st), open: st.tune.slice().reverse(), capo: st.capo || 0, perBar: line.perBar };
      // the chord of each bar (Fingerpicking: one chord a bar), moved to the key
      if (!st.time && seq.every((x) => x.chords)) {
        const k = keyNow();
        const labels = seq.flatMap((x) => x.chords.map((c) => moveChord(c, ((k - PC[x.key]) % 12 + 12) % 12, k)));
        if (labels.length === measures.length) work.labels = labels;
      }
      hist = []; fut = []; edited = false;
      loadOn();
      sel = { m: 0, k: 0, r: Math.min(sel.r, st.tune.length - 1) };
    }
    const flatCols = () => work.measures.flatMap((ms) => [...ms, { bar: true }]);
    // The looper plays only the bars that are on (the first one to start with); which ones is
    // remembered for each lick / pattern.
    function playCols() {
      const cols = [], at = [];
      let flat = 0;
      work.measures.forEach((ms, mi) => {
        if (work.on[mi]) { ms.forEach((c, k) => { cols.push(c); at.push(flat + k); }); cols.push({ bar: true }); at.push(flat + ms.length); }
        flat += ms.length + 1;
      });
      return { cols, at };
    }
    const lineNow = () => {
      const { cols, at } = playCols();
      const line = eventsOf(cols, work.open, work.capo);
      line.events.forEach((e) => { e.col = at[e.col]; e.cols = e.cols.map((i) => at[i]); });
      return line;
    };
    const onKey = () => `${cfg.id}|${seqName()}`;
    function loadOn() {
      const saved = barsOn[onKey()];
      work.on = work.measures.map((_, i) => (Array.isArray(saved) ? saved.includes(i) : i === 0));
      if (!work.on.some(Boolean)) work.on[0] = true;
    }
    function saveOn() {
      barsOn[onKey()] = work.on.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      E.store.set({ [`${cfg.id}BarsOn`]: barsOn }).catch(() => {});
    }
    function fitOn() {                                   // after undo / redo: same places, at least one on
      work.on = work.measures.map((_, i) => !!work.on[i]);
      if (!work.on.some(Boolean)) work.on[0] = true;
    }
    function asTab() {
      return { name: seqName(), strings: work.strings.slice(), cols: flatCols().map((c) => (c.bar ? { bar: true } : { c: c.c.slice() })) };
    }
    const snap = () => JSON.stringify(work.measures);
    function mutate(fn, keepSel) {
      hist.push(snap()); if (hist.length > 100) hist.shift();
      fut = [];
      const was = new Map(work.measures.map((m, i) => [m, work.on[i]]));
      fn();
      work.on = work.measures.map((m) => !!was.get(m));     // the bars keep on / off as they move; new ones are off
      if (!work.on.some(Boolean)) work.on[0] = true;
      saveOn();
      edited = true;
      if (!keepSel) clampSel();
      drawBars(); syncEditBtns();
    }
    function undo() { if (!hist.length) return; fut.push(snap()); work.measures = JSON.parse(hist.pop()); fitOn(); edited = true; clampSel(); drawBars(); syncEditBtns(); }
    function redo() { if (!fut.length) return; hist.push(snap()); work.measures = JSON.parse(fut.pop()); fitOn(); edited = true; clampSel(); drawBars(); syncEditBtns(); }
    function clampSel() {
      const M = work.measures;
      if (!M.length) { sel = { m: 0, k: 0, r: 0 }; return; }
      sel.m = Math.max(0, Math.min(M.length - 1, sel.m));
      sel.k = Math.max(0, Math.min(M[sel.m].length - 1, sel.k));
      sel.r = Math.max(0, Math.min(work.strings.length - 1, sel.r));
    }
    // changing the lick, key or setup starts the bars over (fitting the new one)
    function guard(fn) { edited = false; fn(); }

    // ----- Your instrument -----
    function change(part) {
      guard(() => {
        setup = { ...cur(), ...part };
        savePrefs();
        const was = playing;
        stopPlay();
        renderPick(true);
        if (was && renderPick.start) renderPick.start();
      });
    }

    function renderGenres() {
      genresEl.textContent = '';
      ['All', ...GROUPS, 'Learned'].forEach((g) => {
        const n = g === 'All' ? ITEMS.length : g === 'Learned' ? ITEMS.filter((x) => learned.has(x.name)).length : ITEMS.filter((x) => x.genre === g).length;
        const b = h('button', `lk-genre${g === genre ? ' on' : ''}${g === 'Learned' ? ' learned' : ''}`, g === 'Learned' ? '✓ Learned' : g);
        b.type = 'button';
        b.title = g === 'Learned' ? `The ${cfg.nounPl} you’ve learned: ${n}` : `${g}: ${n} ${n === 1 ? cfg.noun : cfg.nounPl}`;
        b.addEventListener('click', () => { genre = g; savePrefs(); renderGenres(); renderList(); });
        genresEl.appendChild(b);
      });
    }
    function renderList() {
      list.textContent = '';
      if (pathOn && scoreFn()) {
        const pickIt = (x) => guard(() => { stopPlay(); pick = x; seq = [x]; renderList(); renderPick(true); });
        list.appendChild(pathView({
          groups: GROUPS, items: ITEMS, genre, score: scoreFn(), learned, seen, noun: cfg.noun, nounPl: cfg.nounPl,
          current: (x) => seq.includes(x),
          onGenre: (g) => { genre = g; renderGenres(); renderList(); },
          onPick: pickIt,
          onPlay: (x) => { if (!(seq.length === 1 && seq[0] === x)) pickIt(x); player.start(); },
        }));
        return;
      }
      const q = search.value.trim().toLowerCase();
      const shown = ITEMS.filter((x) => (genre === 'All' || x.genre === genre || (genre === 'Learned' && learned.has(x.name))) && (!tech || techOf(x).includes(tech)) && (!q || `${x.name} ${x.genre} ${x.scale} ${techOf(x).join(' ')}`.toLowerCase().includes(q)));
      shown.slice(0, 400).forEach((x) => {
        const row = h('div', `lk-row-item${x === pick ? ' on' : ''}${seq.includes(x) && x !== pick ? ' in' : ''}`);
        const b = h('button', 'lk-item');
        b.type = 'button';
        const nm = h('span', 'lk-name', x.name);
        if (learned.has(x.name)) { const ck = h('span', 'lk-learnedmark', '✓'); ck.title = 'Learned'; nm.appendChild(ck); }
        else if (seen.has(x.name)) { const ey = h('span', 'lk-seenmark'); ey.innerHTML = ICONS.eye; ey.title = 'You’ve seen this one'; nm.appendChild(ey); }
        if (seen.has(x.name)) row.classList.add('seen');
        const inName = x.name.includes(x.scale);
        const tq = techOf(x);
        b.append(nm, h('span', 'lk-tag', tq.length ? `${genre === 'All' || genre === 'Learned' ? `${x.genre} · ` : ''}${tq.join(', ')}` : inName ? x.genre : genre === 'All' || genre === 'Learned' ? `${x.genre} · ${x.scale}` : x.scale));
        b.title = `Practice this ${cfg.noun} (double-click: play it)`;
        b.addEventListener('click', () => { if (pick === x && seq.length === 1) return; guard(() => { stopPlay(); pick = x; seq = [x]; renderList(); renderPick(true); }); });
        b.addEventListener('dblclick', (e) => { e.preventDefault(); if (pick !== x || seq.length !== 1) { stopPlay(); pick = x; seq = [x]; renderList(); renderPick(true); } player.start(); });
        const add = h('button', 'lk-add');
        add.type = 'button';
        add.innerHTML = ICONS.combine;
        add.title = `Combine: play “${x.name}” after ${seq.length > 1 ? 'the others' : `“${seq[0].name}”`}`;
        add.setAttribute('aria-label', add.title);
        add.addEventListener('click', () => {
          if (seq.length >= 8) { E.toast(`Up to 8 ${cfg.nounPl} in a row.`); return; }
          guard(() => { stopPlay(); seq.push(x); renderList(); renderPick(true); });
        });
        row.append(b, add);
        list.appendChild(row);
      });
      if (!shown.length) list.appendChild(h('p', 'cl-none', genre === 'Learned' ? `Tick “I Learned It” on a ${cfg.noun} and it shows here.` : `No ${cfg.nounPl} found.`));
    }
    search.addEventListener('input', renderList);

    // ----- Small controls -----
    function learnBox(x, label) {
      const l = h('label', `lk-learn${learned.has(x.name) ? ' on' : ''}`);
      const cb = h('input'); cb.type = 'checkbox'; cb.checked = learned.has(x.name);
      cb.addEventListener('change', () => {
        if (cb.checked) learned.add(x.name); else learned.delete(x.name);
        l.classList.toggle('on', cb.checked);
        saveLearned(); renderGenres(); renderList();
      });
      l.append(cb);
      if (label) l.append(h('span', null, label));
      l.title = cb.checked ? 'You’ve learned this one' : 'Tick it when you can play it';
      return l;
    }
    // ----- The bars, shown and edited like the Tabs -----
    let barsEl = null, symSel = null, undoB = null, redoB = null, restartB = null, onBox = null;
    function syncEditBtns() {
      if (undoB) undoB.disabled = !hist.length;
      if (redoB) redoB.disabled = !fut.length;
      if (restartB) restartB.disabled = !edited;
      const note = right.querySelector('.lk-edited');
      if (note) note.hidden = !edited;
    }
    function drawOn() {
      if (!onBox) return;
      onBox.textContent = '';
      const lb = h('span', 'lk-onlbl', 'Loop'); lb.title = 'The bars the looper plays: click a number to turn that bar on or off';
      onBox.appendChild(lb);
      work.measures.forEach((_, mi) => {
        const b = h('button', `lk-onb${work.on[mi] ? ' on' : ''}`, String(mi + 1));
        b.type = 'button';
        b.setAttribute('aria-pressed', String(!!work.on[mi]));
        b.title = work.on[mi] ? `Bar ${mi + 1} plays: click to leave it out` : `Bar ${mi + 1} is left out: click to play it`;
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', () => {
          if (work.on[mi] && work.on.filter(Boolean).length === 1) { E.toast('At least one bar has to play.'); return; }
          work.on[mi] = !work.on[mi];
          saveOn(); drawBars();
        });
        onBox.appendChild(b);
      });
      if (work.measures.length > 1) {
        const all = work.on.every(Boolean);
        const b = h('button', 'lk-onb lk-onall', all ? 'First' : 'All');
        b.type = 'button';
        b.title = all ? 'Just the first bar' : 'Play all the bars';
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', () => { work.on = work.measures.map((_, i) => (all ? i === 0 : true)); saveOn(); drawBars(); });
        onBox.appendChild(b);
      }
    }
    function fingersFor(col) {
      const f = col.c.map((v, r) => (/\d/.test(v || '') ? fingerOf(r) : '')).filter(Boolean);
      return [...new Set(f)].reverse().join('');
    }
    function drawBars() {
      if (!barsEl) return;
      const hadFocus = document.activeElement === barsEl;
      barsEl.textContent = '';
      const M = work.measures;
      let flat = 0;
      M.forEach((ms, mi) => {
        const base = flat;
        flat += ms.length + 1;                               // (and its bar line)
        const card = h('div', `lkm${mi === sel.m ? ' cur' : ''}${work.on[mi] ? '' : ' off'}`);
        card.draggable = true;
        card.dataset.m = String(mi);
        const head = h('div', 'lkm-head');
        const grip = h('span', 'lkm-grip'); grip.innerHTML = ICONS.grip; grip.title = 'Drag to move this bar';
        head.append(grip, h('span', 'lkm-n', `Bar ${mi + 1}`));
        if (work.labels && work.labels[mi]) head.appendChild(h('span', 'lkm-chord', work.labels[mi]));
        head.appendChild(h('span', 'lk-sp'));
        const mb = (icon, title, fn, off) => { const b = h('button', 'lkm-b'); b.type = 'button'; b.innerHTML = icon; b.title = title; b.setAttribute('aria-label', title); b.disabled = !!off; b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); barsEl.focus(); }); head.appendChild(b); };
        mb(ICONS.left, 'Move this bar left', () => mutate(() => { M.splice(mi - 1, 0, M.splice(mi, 1)[0]); sel.m = mi - 1; }), mi === 0);
        mb(ICONS.right, 'Move this bar right', () => mutate(() => { M.splice(mi + 1, 0, M.splice(mi, 1)[0]); sel.m = mi + 1; }), mi === M.length - 1);
        mb(ICONS.dup, 'Repeat this bar (a copy after it)', () => mutate(() => { M.splice(mi + 1, 0, JSON.parse(JSON.stringify(ms))); sel.m = mi + 1; }));
        mb(ICONS.del, 'Delete this bar', () => mutate(() => { M.splice(mi, 1); if (sel.m >= mi) sel.m = Math.max(0, sel.m - 1); }), M.length < 2);
        card.appendChild(head);
        const g = h('div', 'lkm-grid');
        const lab = h('div', 'lkm-col lkm-labels');
        work.strings.forEach((s) => lab.appendChild(h('span', 'lkm-cell lkm-label', s)));
        if (cfg.fingers) lab.appendChild(h('span', 'lkm-cell lkm-fing lkm-label', ''));
        g.appendChild(lab);
        ms.forEach((col, k) => {
          const cEl = h('div', 'lkm-col');
          cEl.dataset.i = String(base + k);
          col.c.forEach((v, r) => {
            const on = mi === sel.m && k === sel.k && r === sel.r;
            const cell = h('span', `lkm-cell${on ? ' sel' : ''}${v && !/\d/.test(v) && v !== 'x' ? ' sym' : ''}${r === 0 ? ' s-top' : r === col.c.length - 1 ? ' s-bot' : ''}`);
            if (v) cell.appendChild(h('span', null, v));
            cell.addEventListener('mousedown', (e) => {
              e.preventDefault();
              if (on) {                                     // click again: 0, 1 … 12, then empty
                const n = /^\d+$/.test(v) ? +v : -1;
                setCell(n >= 12 ? '' : String(n + 1));
              } else { sel = { m: mi, k, r }; typed.v = ''; drawBars(); }
              barsEl.focus();
            });
            cEl.appendChild(cell);
          });
          if (cfg.fingers) { const f = fingersFor(col); const fc = h('span', 'lkm-cell lkm-fing', f); if (f) fc.title = { p: 'Thumb', i: 'Index', m: 'Middle', a: 'Ring' }[f[0]] + (f.length > 1 ? ' and more (pinch)' : ''); cEl.appendChild(fc); }
          g.appendChild(cEl);
        });
        // the bar line at the end, from the top string to the bottom one (like the Tabs)
        const barEl = h('div', 'lkm-col lkm-barcol');
        work.strings.forEach((_, r) => barEl.appendChild(h('span', `lkm-cell lkm-bar${r === 0 ? ' s-top' : r === work.strings.length - 1 ? ' s-bot' : ''}`)));
        if (cfg.fingers) barEl.appendChild(h('span', 'lkm-cell lkm-fing'));
        g.appendChild(barEl);
        card.appendChild(g);
        // drag a bar to move it
        card.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-lk-bar', String(mi)); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
        card.addEventListener('dragend', () => { card.classList.remove('dragging'); barsEl.querySelectorAll('.drop-l,.drop-r').forEach((x) => x.classList.remove('drop-l', 'drop-r')); });
        card.addEventListener('dragover', (e) => {
          if (![...e.dataTransfer.types].includes('text/x-lk-bar')) return;
          e.preventDefault();
          const r = card.getBoundingClientRect();
          const after = e.clientX > r.left + r.width / 2;
          card.classList.toggle('drop-r', after); card.classList.toggle('drop-l', !after);
        });
        card.addEventListener('dragleave', () => card.classList.remove('drop-l', 'drop-r'));
        card.addEventListener('drop', (e) => {
          const from = +e.dataTransfer.getData('text/x-lk-bar');
          if (!Number.isInteger(from)) return;
          e.preventDefault();
          const r = card.getBoundingClientRect();
          let to = mi + (e.clientX > r.left + r.width / 2 ? 1 : 0);
          if (from < to) to--;
          if (to === from) { drawBars(); return; }
          mutate(() => { M.splice(to, 0, M.splice(from, 1)[0]); sel.m = to; });
        });
        barsEl.appendChild(card);
      });
      const add = h('button', 'lkm-add');
      add.type = 'button';
      add.innerHTML = '<span>+</span>Add Bar';
      add.title = 'Add an empty bar at the end';
      add.addEventListener('mousedown', (e) => e.preventDefault());
      add.addEventListener('click', () => { addBar(); barsEl.focus(); });
      barsEl.appendChild(add);
      if (hadFocus) barsEl.focus({ preventScroll: true });
      drawOn();
      drawFret();
    }
    // The fretboard under the tab, turned the same way: a lick shows just the notes playing (or the
    // spot you've picked); a scale shows the whole scale on the neck, its pattern solid, the roots red
    let fretEl = null, board = null, hand = null;
    const fingersOfSpots = (sp) => [...new Set(sp.map(([r]) => fingerOf(r)))];
    const spotsOf = (col) => (col && col.c ? col.c.map((v, r) => { const m = /(\d{1,2})/.exec(v || ''); return m ? [r, +m[1]] : null; }).filter(Boolean) : []);
    function drawFret() {
      if (!fretEl || !work) return;
      const box = [];
      work.measures.forEach((ms) => ms.forEach((col) => box.push(...spotsOf(col))));
      const maxF = Math.max(0, ...box.map(([, f]) => f));
      const isScale = !!(seq[0] && seq[0].iv);
      const to = Math.min(24, Math.max(12, maxF + 2));
      const o = { open: work.open, capo: work.capo, from: 0, to, root: keyNow(), lefty: boardLefty };
      if (cfg.fingers) o.labelOf = (r) => fingerOf(r);            // fingerpicking: the finger that plays it
      if (isScale) {
        const set = new Set(seq[0].iv.map((d) => (d + keyNow()) % 12));
        o.scale = [];
        work.open.forEach((m, r) => { for (let f = 0; f <= to; f++) if (set.has((m + work.capo + f) % 12)) o.scale.push([r, f]); });
        o.box = box;
      }
      board = makeBoard(o);
      const wrap = fretEl.querySelector('.fbh-wrap');
      wrap.textContent = '';
      wrap.appendChild(board.el);
      idleBoard();
    }
    // stopped: a lick shows the notes in the spot you've picked
    function idleBoard() {
      if (!board || player.isPlaying()) return;
      if (seq[0] && seq[0].iv) { board.play([]); return; }
      const ms = work.measures[sel.m];
      const sp = spotsOf(ms && ms[sel.k]);
      board.play(sp);
      if (hand) hand.light(fingersOfSpots(sp));
    }
    const curCol = () => work.measures[sel.m] && work.measures[sel.m][sel.k];
    function setCell(v) {
      const col = curCol();
      if (!col) return;
      mutate(() => { col.c[sel.r] = v; }, true);
    }
    function addBar() {
      const last = work.measures[work.measures.length - 1];
      const u = (last && last[last.length - 1] && last[last.length - 1].u) || 0.5;
      const n = Math.max(1, Math.round(work.perBar / u));
      mutate(() => { work.measures.push(Array.from({ length: n }, () => ({ c: work.strings.map(() => ''), u }))); sel = { m: work.measures.length - 1, k: 0, r: sel.r }; });
    }
    function addStep() { const col = curCol(); if (!col) return; mutate(() => { work.measures[sel.m].splice(sel.k + 1, 0, { c: work.strings.map(() => ''), u: col.u }); sel.k++; }); }
    function removeStep() {
      const ms = work.measures[sel.m];
      if (!ms) return;
      if (ms.length < 2) { E.toast('That’s the last step in the bar: delete the bar instead.'); return; }
      mutate(() => { ms.splice(sel.k, 1); });
    }
    function move(dm, dk, dr) {
      const M = work.measures;
      if (dr) sel.r = Math.max(0, Math.min(work.strings.length - 1, sel.r + dr));
      if (dk) {
        let { m, k } = sel;
        k += dk;
        if (k < 0) { if (m > 0) { m--; k = M[m].length - 1; } else k = 0; }
        else if (k >= M[m].length) { if (m < M.length - 1) { m++; k = 0; } else k = M[m].length - 1; }
        sel.m = m; sel.k = k;
      }
      if (dm) { sel.m = Math.max(0, Math.min(M.length - 1, sel.m + dm)); sel.k = 0; }
      typed.v = '';
      drawBars();
    }
    function onBarsKey(e) {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); redo(); return; }
      if (mod || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowLeft') { e.preventDefault(); move(0, -1, 0); return; }
      if (k === 'ArrowRight') { e.preventDefault(); move(0, 1, 0); return; }
      if (k === 'ArrowUp') { e.preventDefault(); move(0, 0, -1); return; }
      if (k === 'ArrowDown') { e.preventDefault(); move(0, 0, 1); return; }
      if (k === 'Tab') { e.preventDefault(); if (!e.shiftKey && sel.m === work.measures.length - 1) addBar(); else move(e.shiftKey ? -1 : 1, 0, 0); return; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); setCell(''); typed.v = ''; return; }
      if (k === '+' || k === '=') { e.preventDefault(); addStep(); return; }
      if (k === '-' || k === '_') { e.preventDefault(); removeStep(); return; }
      if (/^\d$/.test(k)) {
        e.preventDefault();
        const where = `${sel.m}:${sel.k}:${sel.r}`;
        const now = Date.now();
        const two = typed.v && typed.where === where && now - typed.at < 900 ? typed.v + k : '';
        if (two && +two <= 24) { setCell(String(+two)); typed.v = ''; return; }
        setCell(k);
        typed = { v: k === '1' || k === '2' ? k : '', at: now, where };
        return;
      }
      if (SYM_KEYS.has(k) || SYM_KEYS.has(k.toLowerCase())) { e.preventDefault(); setCell(SYM_KEYS.has(k) ? k : k.toLowerCase()); typed.v = ''; }
    }

    // ----- The window's right side -----
    function renderPick(fresh) {
      if (fresh || !work) rebuild();
      right.textContent = '';
      if (!seq.length) { right.appendChild(h('p', 'cl-none', `Pick a ${cfg.noun} on the left.`)); return; }
      const st = cur();
      const k = keyNow();

      // name (the ones in a row, each removable) · I Learned It · facts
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
          del.addEventListener('click', () => guard(() => { stopPlay(); seq.splice(n, 1); pick = seq[0]; renderList(); renderPick(true); }));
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
      fact((MODES.find((m) => m.items.includes(seq[0].base || seq[0])) || MODES[0]).factLabel || cfg.factLabel, [...new Set(seq.map((x) => x.scale))].join(' · '));
      const tq = [...new Set(seq.flatMap((x) => techOf(x)))];
      if (tq.length) fact('Technique', tq.join(', '));
      head.appendChild(facts);
      right.appendChild(head);

      // setup: key · instrument · strings · tuning · capo · time
      const setRow = h('div', 'lk-card lk-setup');
      const sr = songRootNow();
      const toKey = (v) => guard(() => { const was = player.isPlaying(); key = ((v % 12) + 12) % 12; stopPlay(); renderPick(true); if (was) player.start(); });
      setRow.appendChild(field('Key', selectEl('The key to play it in', KEYS.map((name, i) => [i, `${name}${i === sr ? ' (this song)' : ''}`]), k, (v) => toKey(+v))));
      // Pitch: a half step down or up (from the key it's written in)
      const off = ((k - PC[seq[0].key]) % 12 + 18) % 12 - 6;
      const pitch = h('span', 'lks lk-pitch');
      const pDown = h('button', 'lks-b', '−'), pUp = h('button', 'lks-b', '+');
      pDown.type = pUp.type = 'button';
      pDown.title = 'Pitch: a half step down'; pUp.title = 'Pitch: a half step up';
      const pv = h('span', 'lk-pitchv', off ? `${off > 0 ? '+' : '−'}${Math.abs(off)}` : '0');
      pv.title = 'Half steps from the key it’s written in';
      pDown.addEventListener('click', () => toKey(k - 1)); pUp.addEventListener('click', () => toKey(k + 1));
      pitch.append(pDown, pv, pUp);
      setRow.appendChild(field('Pitch', pitch));
      setRow.appendChild(field('Instrument', selectEl('What you play it on', INSTS, st.inst, (v) => {
        const sg = songSetup();
        change({ inst: v, tune: sg.inst === v ? sg.tune : tuningsFor(v, STRING_COUNTS[v][0])[0].notes.slice(), capo: v === 'bass' ? 0 : st.capo });
      })));
      setRow.appendChild(field('Strings', selectEl('How many strings', STRING_COUNTS[st.inst].map((n) => [n, String(n)]), st.tune.length, (v) => {
        const n = +v, sg = songSetup();
        change({ tune: sg.inst === st.inst && sg.tune.length === n ? sg.tune : tuningsFor(st.inst, n)[0].notes.slice() });
      })));
      const tunes = tuningsFor(st.inst, st.tune.length);
      const topts = tunes.map((t, i) => [i, t.name, t.group]);
      let tv = tunes.findIndex((t) => sameTune(t.notes, st.tune));
      if (tv < 0) { topts.unshift(['own', `Your Tuning (${stringNamesOf(st).slice().reverse().join(' ')})`]); tv = 'own'; }
      setRow.appendChild(field('Tuning', selectEl('How the strings are tuned', topts, tv, (v) => { if (v !== 'own') change({ tune: tunes[+v].notes.slice() }); }), 'lkf-wide'));
      setRow.appendChild(field('Capo', selectEl('Capo: the frets are counted from it', Array.from({ length: 13 }, (_, i) => [i, i ? `Fret ${i}` : 'None']), st.capo || 0, (v) => change({ capo: +v }))));
      const written = [...new Set(seq.map((x) => x.time))];
      const songT = songOn() && C.timeName ? C.timeName() : null;
      const tag = (t) => (t === songT ? ' (this song)' : '');
      setRow.appendChild(field('Time', selectEl('Where the bar lines go', [['', written.map((t) => t + tag(t)).join(', ')], ...TIMES.filter((t) => !written.includes(t)).map((t) => [t, t + tag(t)])], st.time && !written.includes(st.time) ? st.time : '', (v) => change({ time: v || null }))));
      if (setup && songOn()) {
        const like = h('button', 'lk-link', 'Like This Song');
        like.type = 'button';
        like.title = 'Go back to this song’s instrument, tuning and capo';
        like.addEventListener('click', () => guard(() => { setup = null; savePrefs(); const was = playing; stopPlay(); renderPick(true); if (was) renderPick.start(); }));
        setRow.appendChild(like);
      }
      if (cfg.setupExtra) {                 // (a window's own field: Scales' licks in the scale)
        const el = cfg.setupExtra({ seq: () => seq.slice(), keyNow, replace: (x) => guard(() => { const was = player.isPlaying(); stopPlay(); seq[0] = x; renderPick(true); if (was) player.start(); }), add: (x) => guard(() => { if (seq.length >= 8) { E.toast(`Up to 8 in a row.`); return; } stopPlay(); seq.push(x); renderList(); renderPick(true); }) });
        if (el) setRow.appendChild(el);
      }
      right.appendChild(setRow);

      // the bars: toolbar, then a card for each bar
      const confirm = h('div', 'lk-confirm'); confirm.hidden = true;
      right.appendChild(confirm);
      const barsBox = h('div', 'lk-card lk-barsbox');
      const tools = h('div', 'lk-tools');
      const tb = (icon, label, title, fn) => { const b = h('button', 'lk-tool'); b.type = 'button'; b.innerHTML = `${icon || ''}${label ? `<span>${label}</span>` : ''}`; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', () => { fn(); barsEl.focus(); }); tools.appendChild(b); return b; };
      undoB = tb(ICONS.undo, '', 'Undo (Ctrl+Z)', undo);
      redoB = tb(ICONS.redo, '', 'Redo (Ctrl+Y)', redo);
      tools.appendChild(h('span', 'lk-tsep'));
      tb('', '− Step', 'Remove the selected step (−)', removeStep);
      tb('', '+ Step', 'Add a step after the selected one (+)', addStep);
      symSel = h('select', 'cl-select lk-symsel');
      symSel.title = 'Put a symbol in the selected spot';
      symSel.appendChild(h('option', null, 'Symbol…'));
      SYMBOLS.forEach(([v, t]) => { const o = h('option', null, `${v}  ${t}`); o.value = v; symSel.appendChild(o); });
      symSel.addEventListener('change', () => { if (symSel.value && symSel.selectedIndex > 0) setCell(symSel.value); symSel.selectedIndex = 0; barsEl.focus(); });
      tools.appendChild(symSel);
      tools.appendChild(h('span', 'lk-tsep'));
      tb('', '+ Bar', 'Add an empty bar at the end', addBar);
      tools.appendChild(h('span', 'lk-tsep'));
      // Loop: which bars play (click a number to turn that bar on or off)
      onBox = h('div', 'lk-onbars');
      tools.appendChild(onBox);
      tools.appendChild(h('span', 'lk-sp'));
      const editedNote = h('span', 'lk-edited', 'Changed'); editedNote.hidden = !edited;
      tools.appendChild(editedNote);
      barsBox.appendChild(tools);
      barsEl = h('div', 'lk-bars');
      barsEl.tabIndex = 0;
      barsEl.setAttribute('aria-label', 'The bars: arrows move, type a fret or a symbol');
      barsEl.addEventListener('keydown', onBarsKey);
      barsBox.appendChild(barsEl);
      barsEl.title = 'Click a spot and type a fret (two digits for 10–24) or a symbol (h p b r / \\ ~ x …); click it again to count up. Arrows move, Tab goes to the next bar, + / − add or remove a step, Backspace clears. Drag a bar by its handle to move it.';
      if (st.capo) barsBox.appendChild(h('div', 'lk-note', `Capo on fret ${st.capo}: the frets are counted from the capo.`));
      // the fretboard under the bars
      fretEl = h('div', 'lk-fretrow');
      const fh = h('div', 'lk-frethead');
      fh.append(h('span', 'lkf-l', seq[0] && seq[0].iv ? 'Fretboard · the whole scale, this pattern solid' : cfg.fingers ? 'Your Picking Hand · The Fretboard Shows The Finger For Each Note' : 'Fretboard · the notes playing'), h('span', 'lk-sp'));
      if (cfg.fingers) {
        hand = makeHand();
        const row = h('div', 'lk-handrow');
        row.append(hand.el, h('div', 'fbh-wrap'));
        fretEl.append(fh, row);
      } else fretEl.append(fh, h('div', 'fbh-wrap'));
      barsBox.appendChild(fretEl);
      right.appendChild(barsBox);
      drawBars(); syncEditBtns();
      markSeen();

      // practice: Play · Tempo · Repeat · Pause, and Speed Up
      right.appendChild(player.render());

      // Insert Into Editor · Open In Tabs · Save As Tab (all on the left)
      const acts = h('div', 'lk-acts');
      const ab = (cls, icon, label, title, fn) => { const b = h('button', `cl-btn small ${cls}`); b.type = 'button'; b.innerHTML = `${icon}<span>${label}</span>`; b.title = title; b.addEventListener('click', fn); return b; };
      const ins = ab('lk-ins', ICONS.insed, 'Insert Into Editor', 'Put this in your notes as tab, where your cursor was', () => insertNotes());
      const intoTab = toTab && window.FretTabs && window.FretTabs.isOpen();
      const otb = ab('lk-totab', ICONS.tab, intoTab ? 'Put In The Tab' : 'Open In Tabs', intoTab ? 'Put it in the tab you’re editing, after the cursor' : 'Start a new tab in Tabs with this', () => toTabsEditor());
      const sv = ab('lk-saveas', ICONS.save, 'Save As Tab', 'Keep it in Tabs (this song’s tabs), as it is here', () => saveAsTab(acts));
      acts.append(...(toTab ? [otb, ins, sv] : [ins, otb, sv]));
      right.appendChild(acts);
    }
    // the player, showing each note in the bars as it plays
    const player = makePlayer({
      prac, save: savePrefs, sound: () => soundOf(cur()),
      getLine: () => lineNow(),
      onNote: (e) => {
        if (!barsEl) return;
        barsEl.querySelectorAll('.lkm-col.play').forEach((x) => x.classList.remove('play'));
        if (e) e.cols.forEach((i) => { const c = barsEl.querySelector(`.lkm-col[data-i="${i}"]`); if (c) c.classList.add('play'); });
        // and on the fretboard
        if (board) {
          if (e) { const fc = flatCols(); const sp = e.cols.flatMap((i) => spotsOf(fc[i])); board.play(sp); if (hand) hand.light(fingersOfSpots(sp)); }
          else { board.play([]); if (hand) hand.light([]); setTimeout(idleBoard, 0); }
        }
      },
    });
    renderPick.start = () => player.start();

    // ----- Putting it in -----
    function label() {
      const st = cur();
      const extra = [st.inst !== 'guitar' || st.tune.length !== 6 ? INSTS.find(([v]) => v === st.inst)[1] + (st.inst === 'guitar' ? ` ${st.tune.length}` : '') : '', st.capo ? `Capo ${st.capo}` : ''].filter(Boolean);
      return `${seqName()} · ${KEYS[keyNow()].split('/')[0]}${extra.length ? ` · ${extra.join(' · ')}` : ''}`;
    }
    function insertNotes() {
      if (!window.FretTabs) return;
      stopPlay();
      const t = asTab();
      t.name = label();
      const lines = window.FretTabs.linesFor(t);
      close();
      caret = E.insertLines(lines, caret);
      E.toast(`${seqName()} inserted`);
    }
    async function toTabsEditor() {
      if (!window.FretTabs) return;
      stopPlay();
      const t = asTab();
      const into = toTab && window.FretTabs.isOpen();
      overlay.hidden = true;
      const ok = await window.FretTabs.addLick(into ? t.cols.slice(0, -1) : t.cols, seqName().slice(0, 40), t.strings);
      if (ok === false && into) overlay.hidden = false;
    }
    function saveAsTab(acts) {
      if (!window.FretTabs || !window.FretTabs.saveNew) return;
      acts.textContent = '';
      const nm = h('input', 'cl-name lk-savename'); nm.maxLength = 40; nm.value = seqName().slice(0, 40); nm.setAttribute('aria-label', 'Tab name');
      const ok = h('button', 'cl-btn small primary', 'Save'), no = h('button', 'cl-btn small', 'Cancel');
      ok.type = no.type = 'button';
      const done = async () => {
        const name = nm.value.trim().slice(0, 40) || seqName().slice(0, 40);
        const t = asTab(); t.name = name;
        const saved = await window.FretTabs.saveNew(t);
        E.toast(saved ? `Saved in Tabs as ${saved.name}` : 'Couldn’t save the tab', !saved);
        renderPick(false);
      };
      ok.addEventListener('click', done);
      no.addEventListener('click', () => renderPick(false));
      nm.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') done(); if (e.key === 'Escape') renderPick(false); });
      acts.append(h('span', 'lkf-l', 'Tab Name'), nm, ok, no);
      nm.focus(); nm.select();
    }

    // ----- Open / close -----
    function open(opts = {}) {
      E.closeMenus();
      toTab = !!opts.toTab;
      if (!toTab) caret = E.caretRange();
      key = null;
      if (!seq.length) seq = [pick];
      overlay.hidden = false;
      renderGenres(); renderList(); renderPick(true);
      search.focus({ preventScroll: true });
    }
    function close() { stopPlay(); const hp = overlay.querySelector('.lk-helpov'); if (hp) hp.remove(); overlay.hidden = true; }
    $o('.cl-close').addEventListener('click', close);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    overlay.addEventListener('keydown', (e) => {
      if (e.key === ' ' && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); player.toggle(); }
      e.stopPropagation();
    });
    document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const hp = overlay.querySelector('.lk-helpov'); if (hp) hp.remove(); else close(); } }, true);
    E.onVideo(() => { if (!overlay.hidden && !edited) renderPick(true); });
    return { open, close, isLearned: (name) => learned.has(name), isOpen: () => !overlay.hidden, refreshModes: () => { syncModes(); if (!overlay.hidden) { renderGenres(); renderList(); } }, setMode };
  }

  const LICK_ICON = '<svg viewBox="0 0 24 24" class="edicon"><path d="M4 5h4v14H4zM10 5h4v14h-4z" class="ln"/><path d="M16 6l3.5-1 3 13.5-3.5 1z" class="ln"/><circle cx="6" cy="9" r="1.9" class="dot root"/><circle cx="12" cy="14" r="1.9" class="dot"/></svg>';
  // Practice ▸ Licks: the licks, and the scales (from scalelib.js) in one window
  const SCALE_MODE = { label: 'Scales', items: [], groups: [], find: 'Find A Scale', factLabel: 'Notes', pathScore: scaleScore };
  let licksIn = null;
  const win = makeWindow({
    id: 'licks', title: 'Licks', icon: LICK_ICON, noun: 'lick', nounPl: 'licks',
    modes: [{ label: 'Licks', items: LICKS, groups: GENRES, techs: TECHS, techOf: techsOf, find: 'Find A Lick Or Technique', factLabel: 'Scale', pathScore: lickScore }, SCALE_MODE],
    items: LICKS, groups: GENRES, find: 'Find A Lick Or Technique',
    prefsKey: 'lickPrefs', learnedKey: 'lickLearned', alsoLearned: 'scaleLibLearned', seenKey: 'lickSeen', factLabel: 'Scale', keyFromSong: true, fingers: false,
    // a scale picked: the licks whose notes are all in it, to add after it
    setupExtra: (ctx) => {
      const first = ctx.seq()[0];
      if (!first || !first.iv || !licksIn) return null;
      const frag = document.createDocumentFragment();
      const SL = window.FretScaleLib;
      if (SL && SL.inPattern) {
        const pats = SL.patternNames(first.iv);
        const ps = selectEl('Where on the neck: each pattern starts on another note of the scale, on the low string', pats.map((t, i) => [i, t]), first.pos || 0, (v) => ctx.replace(SL.inPattern(first.base || first, +v)));
        frag.appendChild(field('Pattern', ps));
      }
      const fits = licksIn(first.iv);
      const sel = h('select', 'cl-select lkf-sel');
      sel.title = `Add a lick whose notes are all in the ${first.scaleName} scale, after it (in the same key)`;
      const o0 = h('option', null, fits.length ? `Add One After… (${fits.length})` : 'None fit this scale'); o0.value = ''; sel.appendChild(o0);
      let grp = null, gName = null;
      fits.forEach((lk, i) => {
        if (lk.genre !== gName) { grp = h('optgroup'); grp.label = lk.genre; gName = lk.genre; sel.appendChild(grp); }
        const o = h('option', null, lk.name); o.value = String(i); grp.appendChild(o);
      });
      sel.disabled = !fits.length;
      sel.addEventListener('change', () => { const lk = fits[+sel.value]; sel.value = ''; if (lk) ctx.add(lk); });
      frag.appendChild(field('Licks In This Scale', sel, 'lkf-wide'));
      return frag;
    },
  });
  function addScales(items, groups, fit) {
    SCALE_MODE.items = items; SCALE_MODE.groups = groups; licksIn = fit;
    win.refreshModes();
  }

  // Practice (on the menu bar) ▸ Licks; the Library keeps Chords, Scales, Tabs, Strums
  E.builders.libraryMenu = (menu) => { if (E.libraryItems) menu.append(...E.libraryItems()); };
  const prevPractice = E.builders.practiceMenu;
  E.builders.practiceMenu = (menu) => {
    if (prevPractice) prevPractice(menu);
    menu.append(E.item({ html: `${LICK_ICON}<span>Licks</span>`, hint: `${LICKS.length}`, onPick: () => win.open() }));
  };

  window.FretLicks = { open: (o = {}) => { win.open(o); if (o.mode != null) win.setMode(o.mode); }, addScales, LICKS, TECHS, techsOf, read, readOn, shiftFor, timeBeats, lineOf, eventsOf, GENRES, isLearned: win.isLearned };
  window.FretPracticeLib = { board: makeBoard, playLine: play, isPlaying: () => playing, makeWindow, makePlayer, fretboard, pathView, cleanPrac, PRAC_DEFAULTS, eventsOf, stopPlay, parse, shiftFor, KEYS, PC, ICONS, field, selectEl, numEl, songOn, songRoot, clampN };
})();
