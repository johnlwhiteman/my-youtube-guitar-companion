# My YouTube Guitar Companion · Help

Notes, loops and practice tools for guitar, bass and ukulele players learning songs on YouTube.

## Getting started

- Open a song on YouTube and click the My YouTube Guitar Companion icon (the lucky cat with a guitar) in Chrome's toolbar.
- Each video has its own notes.
- A new video starts with its title at the top. **Edit ▸ Insert ▸ Song Details** (also under **Insert** in the Section dropdown) puts a details line under it: **Guitar, Half step down (Eb Ab Db Gb Bb Eb), Capo None, 4/4, Key Em**. It follows the Instrument, Tuning, Capo and Time signature you pick for the song, and the key (Guess the Key's, from the chords, once there are some; with a capo it adds what it sounds as: *Key G (sounds A)*). Change its words yourself and that song keeps your version. It goes in once; picking it again when the line is there brings it up to date (and shows it). Delete the line like any other if you don’t want it.
- When the companion starts with no songs (a new install, or Chrome's data was cleared) and there's a backup in Downloads (an auto backup, or a file saved with File ▸ Save), it loads the newest one by itself, so you carry on where you left off.
- My YouTube Guitar Companion opens the way you last used it: in its own window, or docked inside the YouTube page.
- The My YouTube Guitar Companion window is a small YouTube page (robots.txt) that holds the editor, so it can close itself if My YouTube Guitar Companion is removed.

## Top row

- **File**: Open, Save, Save As, Export ▸ (PDF, Word Document), Recover…, Preview, Print, Settings…, Exit.
  - **Settings…**: **Microphone (Input)**, every input Chrome can use with a level bar (the one you pick is used by everything that listens), and **Speakers (Output)**, where the companion's sounds play (strums, the tuner, the metronome, Ear Training, Scales), with **▶ Test**. If a sound doesn't play, check the speakers here.
  - **Save** (Ctrl+S) saves everything (every song: video, loops, notes, tabs, strum patterns, Notebooks, and your settings) in one `.json` file. The first time it asks where and what to call it (*My YouTube Guitar Companion.json* to start); after that, Save writes to that same file without asking, and the menu shows its name. Saving doesn’t pop up a message or Chrome’s download bubble. Chrome may ask once to let the companion change the file. **Save As…** (Ctrl+Shift+S) picks a new place or name, which Save then uses. **Open…** (Ctrl+O) reads a saved file back: its songs come back, and songs that aren't in it stay. (Docked inside the YouTube page, Chrome only lets it save through its own Save As window, so Save asks each time there.)
  - **Auto backup** (always on) saves the same backup by itself, a minute or two after your songs change (at most every 10 minutes), to **Downloads ▸ My YouTube Guitar Companion ▸ My YouTube Guitar Companion autosave 2026-12-12.json**. There's one file a day (that day's file is updated) and the last 7 days are kept. It's saved quietly: Chrome's download bubble stays switched off while it saves, and for a few seconds after. Nothing is saved while you have no songs, and a much smaller backup never replaces a bigger one from the same day (it gets its own file, with the time in its name), so a lost library can't overwrite the backup you'd recover it from.
  - **Recover…** (there once a backup exists) lists the auto backups (and files saved to Downloads), newest first. **Recover** reads one back, like Open: the backup's songs come back, and songs that aren't in it stay. If Chrome won't let the companion read the file directly, it asks you to pick it (the window opens in Downloads and shows the file's name). **Back Up Now** makes one straight away, and **Show Folder** opens the folder. If you open the companion with no songs and it couldn't load a backup by itself (or you'd deleted your songs yourself), Recover opens and offers the newest one.
  - **Export ▸ PDF** or **Export ▸ Word Document** saves this song's notes as a `.pdf` or a `.docx` (Word, Google Docs, LibreOffice and Pages open it): chord lines in bold over their lyrics in a fixed-width font, section labels, tabs, and pictures such as the [Chords] charts.
  - **Print** opens Chrome's print window, with its own preview, showing just your notes.
- **View**: Zoom In, Zoom Out (Ctrl+0 resets), **Lyrics Only** (only there when the song has lyrics), **Chords Only** (only there when the song has chords) and **Tabs Only** (only there when it has tabs), **Chord Pop-Ups** and **Chords On The Video** (these two are greyed out until the notes have chords).
- **View ▸ Lyrics Only** (checked when on) hides the chord lines, tabs, strum patterns and pictures, so you see just the words (and the section labels). **Chords Only** shows just the chord lines, chord charts and section labels; **Tabs Only** just the tabs and section labels. Pick the checked one again to show everything; nothing is deleted. A line you type while one of these is on stays in view (a chord line typed in Lyrics Only isn't hidden) until you change the view. Printing, PDFs and Word documents follow what you see.
- **Tools**: Loops (opens its controls), Metronome, Tuner, Mic Tuner and **Note Finder**, then **Editors**: **Chords Editor**, **Scales Editor**, **Tabs Editor**, **Strums Editor** and **Intros/Outros Editor**.
- **Edit ▸ Guess the Key** (greyed out, *Needs chords*, until your notes have chords) works out the song's key from the chords in your notes (which chords belong to which key, how often they're played, and the chord the song starts and ends on), says how sure it is and what else it could be, and with a capo what key it sounds in. **Add To Notes** puts a *Key:* line under the title.
- **Loops** and the **Editor** are always on the page; the arrow on their title rows (or the title) shows or hides their controls.
- The **Metronome**, **Tuner** and **Mic Tuner** each open in their own small window from the **Tools** menu. Move a window by its title row; **×** (or Esc) closes it and stops its sound. **Metronome · Tuner · Mic Tuner** on each one's title row jumps to another (in the same place). Each window remembers where you put it, and always opens fully on screen.
- **Editor**: its own title row, like the other sections: the arrow (or the word Editor) shows or hides the formatting tools and your notes. The Instrument · Tuning · Capo row above it stays, since the Tuner and the chord tools use it too.
- **Tools ▸ Editors ▸ Chords Editor** (or the Chords Editor icon on the row just above the formatting toolbar) opens the chord library.
- The Chords, Scales and Tabs Editors have **Instrument**, **Tuning** and **Capo** on a row under their title bars (the same settings as the row just above the formatting toolbar).
- The row just above the formatting toolbar: **Instrument** (Guitar, Guitar 7, Bass, Ukulele), **Tuning**, **Capo**, **Time signature** (2/4, 3/4, 4/4, 6/8, 12/8; 4/4 to start. It's the whole song's: new strum patterns start in it and the Strums Editor marks it *(song)*, picking one sets the metronome's beats in a bar, and the Intros/Outros Editor plays in it) (each song keeps its own; chord names are the shapes you play from the capo, so with Capo 2 a G shape sounds as A — the chord charts show the capo bar, pointing at a chord name shows where it sounds, and tabs count frets from the capo), the **Chords Editor**, **Scales Editor** and **Tabs Editor** buttons (the same icons are used in the Tools menu and in each editor's title). Point at any of them for its name.
- **Tuning** opens a list of tunings for the instrument. As you point at one (or move through them with the arrow keys), a little card beside the list shows its name and the note of each string, lowest first. Click one (or Enter) to use it; Esc closes the list.
- The **Chords** toolbox has a Diagrams / Tabs switch at the top, next to its title.
- The sidebar icon at the top right of your notes shows or hides the **Chords** toolbox.
- **Guitar 7** tunings: its own (Standard, Drop A, A standard, Drop G, Half step down) first, then every 6-string tuning with a low 7th string.
- **Loops**: shows or hides Loops.
- **Practice**: **Strumming**, **Ear Training** and **Scales**.
- **Notebook**: opens this song's own notebook (each video has one; greyed out until a video is open).
- **Help**: this page, and About.
- At the top right: the **Day / Night / System** icon (colors for every My YouTube Guitar Companion window), **Dock** and **X**.

## Formatting

- Undo and Redo.
- Font and size.
- Heading (H), Bold, Italic.
- More text styles (T): strikethrough, code, superscript, subscript.
- Font color and highlighter.
- **Highlighter, one-time:** select text, then pick a color.
- **Highlighter, pen:** with nothing selected, pick a color. Everything you select gets highlighted until you click the highlighter again (or press Esc).
- **Tab** inserts four spaces, for lining up tabs.

## Notebook

- Every video (song) has its own **Notebook**. Click **Notebook** on the menu bar (between Tools and Help) to open it for the song that's open. It's greyed out until a video is open. Everything is saved as you type.
- At the top: when the song was **Saved** (first kept with the Save button; not shown before that) and when it was **Last updated** (its notes, notebook notes or links).
- **Notes**: one page for the song. Write anything; it's saved as you type (it says *Saved*). Notes you'd written before as separate notes are put together on this page, in order.
- **Links**: a **Name** (pick Lesson, Tabs, Chords, Cover, Live, Original, Acoustic, Backing track, Lyrics or Other, or type your own), the **Link** and a **Comment** if you like, then **Save Link**. **Cancel** clears the form. A YouTube link without a name gets the video's title. Drag a link (by the ⋮⋮ handle or anywhere on it) to move it up or down the list.
- At the bottom, on one row: **Include Links** (put the links in, after the notes), **Print**, and **Save As ▾** (**PDF**, **Word** or **Text**): the song's title, the notes and the links.
- Click a link's name (or **Open**) to open it in a new window. **Edit** puts a link back in its form (save it again, or Cancel to leave it as it was); **Delete** asks first. **Close** (or × or Esc) closes the window. Everything you save is kept straight away.
- A long song title wraps onto more lines at the top of the notebook. Notebooks go into **File ▸ Save** and come back with **Open**, and they're deleted with the video. Saving a note or a link for a video you haven’t saved yet saves the video too (the same goes for saving a tab or a strum pattern).

## Videos

- Always shown above Loops.
- Picking a saved video in the Videos list opens it **paused**, at the start: it waits for you to press Play (in the companion or on YouTube).
- **A new video** isn't kept until you press **Save** (next to Videos); after that its changes save by themselves.
- **Once a video is saved, it saves itself**: every change is kept a moment after you make it, and the button just says **Saved**. There are no Save / Don't save questions when you switch videos.
- **List**: saved videos. Pick one to open it; the pencil renames it (Enter to keep, Esc to cancel); trash deletes it.
- **File ▸ Save / File ▸ Open**: all your songs (videos, loops, notes …) in one `.json` file.

## Loops

- **Play / Pause** (light green / light red) plays the video. **To A** and **To B** jump to the loop's ends.
- The **On/Off** switch next to the Loops title turns repeating on or off.
- The arrow before **Loops** (or the word Loops) shows or hides the loop controls. The Loops title row (On/Off, status, time) always stays.
- **Set A** and **Set B** mark the current time, in either order. Unset ones have a light blue outline, and their box shows the live time in grey. Press either again to move it. A must be before B; if not, the status line says so.
- **− / +** fine-tune A or B by 0.1 s (Shift: 1 s), or type a time like `1:23.5`.
- Icons after Set B: **save**, **trash** delete, **new loop** (after saving).
- **Save** on the loop row (enabled once A and B make a new loop) saves it as a loop, then selects its name so you can rename it: type and press Enter, or Esc to keep the name. Changes to a saved loop are kept automatically once the video is saved.
- **Saved loops:** pick them from the list, which starts with the video's title. Each has its own trash icon. Double-click a loop's name to rename it.
- A saved loop keeps A, B, Loop, Speed, Delay and Increment.
- **Loops in your notes:** **Edit ▸ Insert ▸ Loop** (or right-click in the notes ▸ **My YouTube Guitar Companion ▸ Insert Loop**) ▸ pick a saved loop. It appears as a small chip with its name and times; click it to play that loop from the start (Loop switches on); click again to stop. Chips follow renames, and show "Loop deleted" if the loop is gone.
- **Speed** (after To B; the box is labeled SPEED): 7%–500%, without changing the pitch. Works any time, with or without a loop.
- **Pitch** (after Speed): moves the video's sound up or down in half steps without changing its speed. It starts at **0**; **+** and **−** go a half step at a time (… −2, −1, 0, +1, +2 …, from −12 to +12; Shift+click jumps 5), or type a number. For a song played tuned a half step down, **+1** brings it up to standard tuning so you can play along without retuning (**−1** the other way round). It's kept with the song, and a saved loop doesn't change it. Chrome only lets a page's sound be changed after you've clicked that page, so if Loops says *Click the YouTube video once*, click the video and the pitch changes. At **0** the sound is left exactly as it was. The video keeps playing at the same speed; only its pitch moves. It works straight away, also after the extension is updated (the very first time after installing this version, a YouTube tab that was already open may need one reload: Loops says so).
- **Delay** (the box labeled DELAY): seconds to wait before each loop, the first one too.
- **Increment** (↗): off until you switch it on (needs A and B set). Changes the speed each loop, from → to, by a step. Stops at the goal; **repeat** starts it over. Pausing doesn't reset it.
- Top right: the time, and while looping **Loop 3 · 45% done · 75% speed**.
- If the video isn't actually playing at your speed (during an ad, or because another extension controls the speed on that tab), a red note under the time says so.
- Uninstalling or turning off My YouTube Guitar Companion frees the speed, puts the video back to 100% and closes the My YouTube Guitar Companion window.

## Metronome

- **Tools ▸ Metronome** opens it in its own window (move it by the title row, × closes it). Click the **lucky cat** to start or stop it; the controls are below.
- Click the cat to start or stop it; the cat's paw waves on every beat, and the dots show where you are in the bar (the first beat is red).
- **BPM**: − / + (hold to keep going; Shift: 5 at a time), or type a number from 20 to 300 (↑/↓ change it too).
- **Tap**: tap along with the song, 4 taps or more. The BPM follows your taps, and while the metronome is on its clicks line up with them. A 2-second pause starts over.
- **Guess**: My YouTube Guitar Companion listens to the video for about 15 seconds of playing (it starts the video if it's paused, and pauses it again after) and finds the beat. Click it again to stop listening. The message says how sure it is and what else it could be (half or double time is the usual mix-up; the settings menu has **Half time** and **Double time**). It listens only to a copy of the sound; nothing is recorded or sent anywhere.
- The **settings** button at the end of the row: **Sound** (Beep, Click, Woodblock, Drums, Cowbell, Hi-hat, Rimshot, Clave — click one to hear it), **Volume**, **Beats per bar** (the first beat is accented; Drums plays a bass drum and snare beat), **Follow the video's speed** (at 75% speed a 120 BPM song clicks at 90; the box then shows both), **Only while the video plays**.
- The **BPM and beats per bar are saved with the song**, and **each saved loop keeps its own**: pick a loop and the metronome switches to its tempo. Changing the BPM is saved like any other change. The loop list shows each loop's BPM. Sound, volume and the two options are the same for every song. Export / Open include the BPMs.
- Loops saved before the metronome existed keep whatever the metronome is set to until you save them again.

## Tuner

- While a string plays, the line under the fretboard gives its note and **frequency** (like *E2 · 82.41 Hz*), and the fretboard marks **every place that sounds the same note** (the same frequency), with the list of strings and frets.
- **Tools ▸ Tuner** (or the tuning-fork button) opens it in its own window: **TUNER**, what's playing (like *String 4 · D3*), and × to close.
- It plays the strings of the **Instrument**, **Tuning** and **Capo** picked on the row below, for **Guitar**, **Guitar 7**, **Bass** and **Ukulele**. **Capo** raises every string: with Capo 2 the strings show (and play) F♯ B E A C♯ F♯.
- The **fretboard** at the top shows the strings (the highest on top, like tab, with each string's note at the nut, and the capo if there is one); the string that's playing vibrates and glows. Click a string on it, or one of the buttons under it (or press its number), to hear it. Click it again (or close the window) to stop.
- The row under the strings:
  - **String** (sounds like the string being plucked) or **Tone** (a steady note that keeps going until you stop it).
  - **Repeat** (the arrows): pluck the string again every few seconds. Only for String.
  - **Loop**: every string in turn, low to high, over and over. **Pause** is the silence between strings; **Hold** (Tone) how long each sounds; **Plucks** (String) how many times each is plucked.
  - **A4** (concert pitch, 440 Hz unless you change it, 415–466) and the **volume**.
- Keys (after clicking in the Tuner): **1–7** a string, **← →** the next string, **Space** on/off, **T** String / Tone, **R** Repeat, **L** Loop.

## Mic Tuner

- **Tools ▸ Mic Tuner** opens it in its own window. It listens through a microphone and shows how close each string is to its note.
- **Your microphone:** the button at the top left shows the microphone it listens to (click it to change). When the Mic Tuner opens, the chooser lists your inputs (the one in use marked **Using**): pick one, or just press **Listen** to keep it. Until you've chosen one, the button says **Choose a microphone**:
  - The first time, press **Allow Microphone** and choose **Allow** when Chrome asks. Nothing is recorded.
  - Then every microphone and input Chrome can use is listed (USB microphones, audio interfaces, webcams, virtual inputs, and the computer's default), each with a level bar: play a string, and the bar that moves is the one that hears you. **Use This** picks it; it's remembered.
  - **Blocked?** If the microphone was once blocked, Chrome won't ask again, so the chooser shows where to turn it back on: **Open Settings** goes straight to the companion's page in Chrome's settings (or copy the address it shows, *chrome://settings/content/siteDetails?site=…*, into the address bar), where you set **Microphone** to **Allow**. It's also under Chrome ▸ Settings ▸ Privacy and security ▸ Site settings ▸ Microphone. Come back and it carries on by itself.
  - **No sound getting through?** If Chrome is allowed but the computer blocks it, it shows where to fix that: on Windows, Settings ▸ Privacy & security ▸ Microphone (turn on **Microphone access** and **Let desktop apps access your microphone**; quick way: Windows+R, *ms-settings:privacy-microphone*); on a Mac, System Settings ▸ Privacy & Security ▸ Microphone ▸ Google Chrome. Also: stop any other program recording from it (a DAW, Audacity), or turn off exclusive mode.
  - If Chrome can't ask inside the panel docked in YouTube, **Open Tab To Allow** opens a tab where it can.
- **Listen** starts (a thin green bar shows the level); **Stop** (or closing the window) turns the microphone off. The sound is measured on your computer, never recorded or sent.
- Under the big note: the **frequency** it hears, the note's exact frequency, and how many cents off you are (like *108.9 Hz · A2 is 110.0 Hz · −17 cents*).
- **Analog** is a needle (green in the middle when it's in tune); **Digital** is just the string's letter in large, with **Tune up ↑**, **Tune down ↓** or **In tune ✓** under it. **Both** shows them side by side. Notes are letters only (no octave numbers).
- The strings are your song's **Instrument** and **Tuning** (standard tuning for the instrument if you haven't picked one; the capo isn't counted, since you tune the open strings). **Auto** follows whichever string you play; click a string to tune just that one, again to go back to Auto. The string you're on turns red, and green when it's in tune (within 5 cents).
- The **fretboard** under the needle shows where you're probably playing: a big dot (orange, green when in tune, with the note's letter) on the likeliest place (the string you're tuning, or else the lowest fret that has the note), and small dots on the other places the same note can be played (up to the 12th fret, from the capo up). Its string vibrates while the note sounds. Click a string on it to tune just that one.

## Chords over lyrics

- Type a line of chord names above a lyric line, spacing them so each sits over its syllable (like Ultimate Guitar):
  `G        Cadd9      D`
  The chord line turns bold and one point larger, and both lines use a fixed-width font so the chords stay in place. Pasting chords and lyrics copied from a chords site works too.
- Lines like `[Verse]` or `[Chorus]` become section labels.
- **Edit ▸ Insert ▸ Captions/Subtitles** reads the video's closed captions or subtitles and puts them in your notes as lyric lines, at the cursor (or at the end), under a `[Lyrics (from captions)]` label. While it works, a note at the bottom says *Extracting subtitles/captions…* and the menu item is greyed out (*Extracting…*). It's only on when the video has captions or subtitles (it says *Checking…* for a moment after a video opens, and *None* when there aren't any). Captions someone wrote are used before auto-generated ones, in your language when there is a choice. Sound labels like [Music] and ♪ are left out, lines are split where the singing pauses, longer pauses start a new verse, and a block that comes back is labelled `[Chorus]` (the others `[Verse 1]`, `[Verse 2]`…). It's a guess, so check it against the song. If YouTube won't share them, turn on CC in the player once and try again.
- Chords are written the standard way once you move past them: **AM7** becomes **Am7** (a capital M is read as minor), **CMAJ7** becomes **Cmaj7**, **DSUS4** becomes **Dsus4**.
- Hover a chord to see how to play it. Move onto the card and use **‹ ›** to choose another fingering for that chord in the text; the same chord name elsewhere can use a different fingering.
- The **Chords** toolbox (the sidebar icon at the top right of your notes) shows every chord in your notes, including each fingering version used. They're in alphabetical order, two to a row; **−** and **+** at the top make the charts smaller or larger (remembered). Its chord charts get wider as the window gets wider. Changing a card there changes every chord that uses it.
- **Chord pop-ups**: point at a chord name in your notes and, after a moment, its chart pops up. **View ▸ Chord Pop-Ups** turns them on or off.
- **Chords on the video:** **View ▸ Chords On The Video** shows this song's chords with their fingerings in a small see-through panel over the YouTube video (in full screen too). It follows your notes, the fingering you picked for each chord, the tuning and the capo (with a capo, each name has the chord it sounds as beside it, in amber). Drag the panel by its title to move it; × or the menu item again hides it. Its size follows the video's.
- **Tools ▸ Editors ▸ Chords Editor** opens the chord library:
  - **Find a Chord** (Am7, Gsus4, D/F#, or your custom chord names) and **All · Triads · Library · Mine** on the left, with every chord type for the root grouped as Triads, Suspended & Added, Sevenths and Extended. **Triads** lists just the three-note chords (major, minor, diminished, augmented, sus2, sus4) and switches to the Triads view.
  - **Root**, **Instrument** (Guitar, Guitar 7, Bass, Ukulele) and **tuning** at the top; **Diagrams** or **Tabs** shows the shapes as chord charts or as tab (thinnest string on top, the frets stacked, X = don't play). **Triads** shows the chord as three notes on three strings next to each other, for each set of strings (6–4, 5–3, 4–2, 3–1), in root position and both inversions, from low on the neck up; click one to put the chord's name in your notes.
  - The chord's name, then a card for every shape, with its signature under it (like x02010, low string first). Blue dots are fingers, red ones the root, a blue bar a barre.
  - Click a card to choose it (your songs show that shape). If your cursor was in the notes when you opened Chords, the chord's name is typed there too. The chosen card has buttons:
    - **Insert** (+) adds it to the Chords panel (under **Unused**; the trash icon there removes it).
    - **Edit** opens the chord editor (Diagrams/Tabs are paused while you edit). Name it (one word) and pick the **Fret** it starts at (up to fret 12). Change the **diagram** (click a fret for finger 1, again for 2, 3, 4, then off; above the nut: ○ / ×) or type in the **tab** (a fret, or x for a string not played); each follows the other. **Save** keeps it as your custom chord; the original chord is never overwritten.
    - **Delete** (custom chords only).
  - Under **+ New Chord** (top right), **Insert Into Editor** puts the chord shown into your notes, where your cursor was (it's greyed out until a chord is shown). The Scales, Tabs and Strums Editors have the same pair: **+ New Scale** / **+ New Tab** / **+ New Strum**, with **Insert Into Editor** under it (the scale as a picture, the tab, or the strum pattern as a picture).
  - **+ New Chord** creates a chord of your own, and is handy for finding out what chord you're playing: click the diagram or type the tab, and it names the chord as you go (the likeliest name in large, other names it goes by under **Also**, click one to use it), with its notes. It fills in the name for you until you type your own; next to the name it says **(already in library)** if that exact shape is already a library chord (or *(already in Mine)*), otherwise **New**. **Cancel** or **Save** (Save keeps it under **Mine**).
  - Custom chords have **purple** names and dashed cards, and are listed under **Mine**. Use their names in your chord lines like any chord.
  - Esc or × closes the window.
- The easy built-in shapes are for standard tuning; other tunings use shapes worked out for your strings. Custom chords are for standard tuning.

## Tabs Editor

- Open it with the tab button on the row just above the formatting toolbar, or **Tools ▸ Editors ▸ Tabs Editor**. **+ New Tab** (top right) starts a new one.
- **This tab fits** (under the tab, as you write): the likely **Key** (and the next likeliest), the **Notes** used, the **Scales** that hold all of them (the key's own first), the chords **Played** as chords in the tab, and the **Chords** of the key (I to VII) that go with it.
- Your saved tab sections for this song are listed on the left by name (**Find A Tab** is greyed out until you have some), each with **+** (insert into your notes), **✎** (edit) and **trash** (delete); double-click a name to rename it (Enter or clicking away keeps it, Esc cancels). Instrument, Tuning and Capo are on the row under the title; the tab follows them (string names change with the tuning, a different instrument keeps the lowest strings lined up, and the capo is shown above the strings). It opens on a new tab of two bars; a new tab shows in the list once it is saved.
- Name it (Solo, Intro, Riff …), then click a spot in the grid (click it again to step through 0, 1 … 12, then empty) and type: a fret (two digits for 10–24), or a symbol: type its key or pick it from **Symbol…** (h Hammer On, p Pull Off, b Bend, r Release, / Slide Up, \ Slide Down, s Slide, ~ Vibrato, t Tap, x Muted, * Harmonic, ( ) Ghost Note, ^ Bend Up, . Staccato). Arrows or Space move, **Tab** / **Shift+Tab** jump to the next / previous measure (Tab on the last measure adds a new one), Backspace clears, **|** adds a bar line. **Undo** / **Redo** (first on the toolbar, or Ctrl+Z / Ctrl+Y), **+** / **−** add or remove a step, and the measure buttons insert a measure (8 steps) before or after the one your cursor is in, or delete it.
- **Highlight measures:** drag across them, Shift+click or Shift+arrows for a run, Ctrl+click or Ctrl+Enter to add or remove one, Ctrl+A (or click the string names) for all. With measures highlighted, **Delete** (or the delete-measure button) removes them (with none highlighted, the button deletes the measure your cursor is in) and **Backspace** (or **Clear**) empties them; those two buttons are only on while something is highlighted.
- Strings are drawn as dashes, like text tab, and the grid wraps its bars to fit the window.
- Next to the name: **Save**, **Delete** and **New Tab** (the same icons as the Loops row). Save keeps it (switching tabs or closing keeps your changes too; use **Undo** to take changes back).
- **+** in the list (or **Edit ▸ Insert ▸ Tab**) puts the tab in your notes where your cursor was, under a **[Name]** line, in rows that fit the page.
- Tab lines in your notes always use a fixed-width font so the strings line up.

## Strums Editor

- Open it with the strum button on the row just above the formatting toolbar, or **Tools ▸ Editors ▸ Strums Editor**. Your saved patterns for this song are listed on the left, each with **+** (insert), **✎** (edit) and **trash** (delete); double-click a name to rename it. It strums the Instrument, Tuning and Capo set for the song.
- Next to the name, like the Tabs Editor: **Save**, **Delete** and **New Pattern**. A new pattern shows in the list once it is saved; switching patterns or closing keeps your changes too.
- **Preset** lists 33 common patterns by time signature. Click a name to use it; click the pattern to its right (↓ ↑, ✕ mute, · rest, accents underlined) to hear it twice through at the BPM below, and click again to stop. The list has: Old Faithful, all downstrokes, all upstrokes, up-down eighths and sixteenths, rock, punk, pop ballad, push, chuck strums, country, reggae, ska, Bo Diddley, funk and disco sixteenths, gallops, polka, march, waltzes, 6/8 and a 12/8 shuffle feel. **Time** is the time signature (2/4, 3/4, 4/4, 6/8, 12/8), **Notes** the shortest strum (quarter, 8th or 16th notes). The measure buttons (the same as the Tabs Editor's) insert a bar before or after the one with the selected step, or delete it (up to 8 bars). The volume is at the end of the Play row.
- The pattern is shown in one card, two ways, one above the other:
  - **The numbers**: the counts with arrows, and **D** or **U** over each down or up arrow. A rest is **-**, a mute **X**, an accent **>** above.
  - **The music**: a staff with the time signature, slash notes (an X notehead for a mute), rests, beams, **⊓** (down) and **V** (up) above, and the counts underneath.
- Edit in either one and the other follows: click a step (or a note on the staff) to pick it, then click it again to change it (Down → Up → Mute → Rest), use the **Down**, **Up**, **Mute**, **Rest** and **Accent** buttons (along the bottom of the card, for the selected step), or type **D**, **U**, **X**, **-** for a rest and **>** for an accent. Arrows move, Space plays.
- **Play** strums the pattern on the chosen **Chord** at the **BPM** (it starts at the song's tempo if the metronome has one, otherwise 80; after you change it, **Song: 96** puts the song's tempo back). **Click** adds a metronome click. The step being played is highlighted.
- **Insert As Picture** puts in both, the numbers above the music. **Insert As Text** puts it in as text under a **[Strum: Name]** line (accents, counts, then D U X with - for rests) in a fixed-width font. **Edit ▸ Insert ▸ Strum ▸** inserts a saved pattern as a picture.

## Practice ▸ Strumming

- **Practice ▸ Strumming** (or **Practice** in the Strums Editor, which brings the pattern you're editing) lets you strum along over chord changes.
- **Chords · Bars · Strum**: the progression, one row each: the **chord**, how many **Bars** it lasts, and its **strum** (the one from the Strums Editor, this song's saved patterns, or any preset, so rows can use different patterns). **+ Add Bars** adds a row (like the last one); each row can be moved with **↑ ↓** (or dragged by its handle), copied (**⧉**) or deleted (**✕**), and edited in place. **Use Song's Chords** starts again from the chords in your notes; **Same Strum For All…** gives every row one pattern. It goes round and round.
- **Sound**: the song's instrument, or **Guitar (6 String)**, **Guitar (7 String)**, **Ukulele** or **Bass** (strummed in standard tuning). Each string is made to sound like the real instrument: the string's two slightly different vibrations, where it's plucked, how its highs fade, the wooden body's resonances (a guitar's, a ukulele's smaller and softer one, a bass's) and the pick's click, plus a little room. The Tuner and Ear Training use the same sound.
- **BPM**, and **Speed**: **Steady**, or a little faster each time through (+2 every loop, +5 every 2 loops …) up to the **Goal**. **Guitar + Click**, **Click Only** (you play the strums) or **Guitar Only**. **Count-In** clicks one bar first.
- **Start** (or Space) plays. The rows are shown as chips (the one playing lit), the chord big with the **Next** one beside it (it lights up on the last beat before the change); each row's pattern has **D** / **U** over the arrows, and the step being played lights up. Under it: Bar · Loop · BPM. **Stop** (Space, Esc or closing) stops it.
- **Check My Timing** first lists your microphone inputs, each with a level bar (the one in use marked): **Use This** (or **Use This One** for the one in use) starts listening. It then marks each strum under its arrow: **green** on time (within 35 ms), **amber** a little early or late, **red** missed. The box underneath keeps score: how many were on time, how many off or missed, extra strums where there's a rest, and whether you're rushing (early) or dragging (late) on average, with the last time round. Headphones work best, so it hears your guitar and not the click.
- **Calibrate** (with Check My Timing on, while stopped): strum or clap on each of 8 clicks. It measures how much your microphone and speakers delay the sound and allows for it from then on (remembered).

## Note Finder

- **Tools ▸ Note Finder** shows where a note is on your fretboard (your Instrument, Tuning and Capo). When it opens, your microphone inputs are listed, each with a level bar: **Use This** picks one and starts listening (**Microphone…** shows the list again).
- **Listen** and play a note, or pick a **Note** and **Octave**, or type a frequency in **Or Hz** (then Enter). It shows the note (like *G3*), its **frequency** (*196.00 Hz*; when listening, what it heard and how many cents off), and marks **every place that plays exactly that note** on the fretboard (up to fret 15), listed underneath. **Also show the note in other octaves** adds the same letter higher and lower, faintly. **Play** plays it; click a string to hear it.

## Practice ▸ Ear Training

- **Practice ▸ Ear Training**: **New Note** (or N, or Space) plays a note from anywhere on the instrument, without showing which. Answer with the note buttons (or type its letter; Shift for a sharp), or tick **Use Microphone** and play or sing it (the buttons still work too).
- **Instrument**: Guitar, Guitar (7 String), Ukulele or Bass. **Notes**: the 7 natural notes or all 12. **Tries**: how many answers you get (1, 2, 3, 5, or Until I Get It); a wrong answer is crossed out and you try again. **Repeat**: the note plays once, 2, 3 or 5 times, or Until I Get It; it stops as soon as you're right.
- **Correct ✓** (and on which try) or, when the tries run out, the answer. **Show Me** gives up and shows it. **Play Again** (R) plays it again. The note is shown on the fretboard after. The score counts right answers, first tries, ones shown, and your streak.

## Practice ▸ Scales

- **Practice ▸ Scales**: pick a **Root** and **Scale**, the **Frets** (from … to), and **Use Strings**: click the string buttons (1 is the highest), **All**, **Low 3** or **High 3**, or click strings on the fretboard to use them or not. The fretboard shows the scale's notes on those strings (the root in red); the other strings are dimmed. **Show Fretboard** shows or hides it.
- **Play**: **Free** (any note of the scale, in any order), **Low To High** or **High To Low** (every note of the scale on those strings, one after another: the chips show where you are, the next note glows orange on the fretboard), or **Random Order** (it shows a note of the scale; play it, then it shows another). **Hear It** plays the note it wants (in Free, the scale on your strings, low to high).
- **Start** listens through your microphone (your inputs are listed when it opens; **Microphone…** shows them again). Your **Instrument**, **Tuning** and **Capo** (on the row above the notes) have to match what you're playing. Each note you play: **Good ✓** (in the scale, on your strings, and the one it wanted), or what was wrong: *not in the scale*, *not on the strings and frets you chose* (it can tell when the note can't be played there), or *not the note it wanted*. **Buzz When Wrong** adds a short buzz. The stats count good notes, each kind of mistake, your streak and the runs you've finished: **This time**, for this **scale**, and for **All scales** (kept from day to day). **Reset Stats** starts them again (click twice to be sure). No sound? Check File ▸ Settings ▸ Speakers.

## Scales Editor

- **Tools ▸ Editors ▸ Scales Editor** opens the scale library: Major & Minor (Major, Natural/Harmonic/Melodic Minor), Pentatonic & Blues, the seven Modes, and more (Phrygian Dominant, Lydian Dominant, Altered, Hungarian Minor, Double Harmonic, Bebop Dominant, Whole Tone, both Diminished scales, Hirajoshi, In Sen, Chromatic). **Find A Scale** filters them (type a root first to change it, e.g. "D dorian"); **All · Library · Mine**.
- Choose the **Root**, **Instrument**, **Tuning**, **Position** (**Whole Neck**, or one position: the usual 2-notes-per-string boxes for pentatonic scales, 3 notes per string for 6–8-note scales) and **Labels** (Note Names, Intervals, No Labels). The root is red, the other notes blue; the notes and formula are shown, and the position as tab underneath. With a capo, frets count from the capo.
- **Fretboard**: **Horizontal** or **Vertical** (upright, the nut at the top). The **Low E** button flips it, so the low string is at the bottom or the top (Horizontal), or on the left or the right (Vertical); its name follows your tuning. Both are remembered, and a picture inserted with Insert As Image is drawn the same way.
- **Modes**: under the notes, a row of the scale's modes: the same notes starting on each one (C major gives D Dorian, E Phrygian, F Lydian …). Click one to see it: the row stays the one you started from (the first, dashed, takes you back to it), and the Root, Labels and Fretboard stay as they are. With a **Position** chosen, the mode opens on the position nearest the same frets, so you stay on the same part of the neck. Point at a mode for what it sounds like.
- **+ New Scale** (top right) makes one of your own: pick its notes from the **Root** (on the interval buttons or the fretboard) and it names the scale as you go: **(already in library)** if it is one, otherwise **New** (with the library scales it's close to), and the scales and modes with the same notes on another root. Name it and **Save** (it goes under **Mine**).
- **Insert As Image** puts a picture of the fretboard (with the scale's name) in your notes where your cursor was; **Insert As Tab** puts the position in as tab under a **[Name · Position]** line. Pictures are kept inside your notes and print/save to PDF like the rest.
- **✎ Customize** makes your own copy: name it, then add or remove notes with the interval buttons (1 ♭2 2 … 7) or by clicking spots on the fretboard. **Save** keeps it under **Mine** (the library scale is never changed); your scales have **Edit** and **Delete**.

## Intros/Outros Editor

- **Tools ▸ Editors ▸ Intros/Outros Editor** suggests ways to start the song before the singing comes in, and ways to end it. It's greyed out (*Needs chords*) until the song's chords are in your notes, because the ideas come from them: the song's key (as Guess the Key works it out), its first line, the end of its chorus, its last line, and its style.
- **Intro / Outro** at the top switches between the two lists. **Key** starts on the guessed key (marked *guessed*); pick another if it's wrong. **BPM** is the tempo you hear them at (it starts at the metronome's BPM).
- **Style** picks the kind of song, each with its own ideas and strum: **Pop / Folk** (D - D U - U D U), **Rock** (power chords, straight eighths, all downstrokes), **Blues** (the shuffle, swung eighths), **Country** (boom-chick: the bass note, then a strum), **Ballad** (slow, ringing), **Reggae** (short chops on 2 and 4), **Funk** (sixteenths with muted scratches, 7th and 9th chords) and **Jazz** (the Charleston rhythm, ii–V–I's and maj7 chords). **Auto** picks Blues when the I, IV and V are 7th chords, Jazz when the song is full of maj7 and m7 chords, otherwise Pop / Folk.
- Pop / Folk intros include the song's own first line, a vamp on the home chord, the end of the chorus, I–V–vi–IV and the I–vi–IV–V turnaround; outros include ringing out on the I, a tag (the last line three times), IV–I (Amen), IV–iv–I, ♭VI–♭VII–I and ii–V–I slowing down. Every style has its own: power riffs and a crash ending for Rock, the turnaround from the V and the ♭II9–I9 slide for Blues, a bass walk-up and run for Country, a falling bass line for Ballad, a dub fade for Reggae, a one-chord groove and a ♯9 hit for Funk, tritone subs and the back-door ending for Jazz, and minor-key versions of most.
- Each idea shows its chords bar by bar, its **Strum** as count and strokes (like 1 + 2 + 3 + 4 + over D - D U - U D U; **B** is a bass note, **X** a muted scratch), any lick or bass line as note names, and what it is. An outro's last chord is one strum left ringing. **▶ Play** plays it on your song's **Instrument**, **Tuning** and **Capo**, in its **time signature** (other than 4/4 the strum is a plain one that fits the bar); **■ Stop** stops it.
- **Insert** puts it in your notes: an intro as **[Intro]** with its chord line and strum above the first section; an outro as **[Outro]** at the end. A lick goes in as tab under them. The window stays open, so you can put in an outro too.

## Edit menu and right-click

- The Edit menu is in groups: **Select All**, **Find…**, **Find and Replace…**; then **Insert** (Chord, Scale, Loop, Tab, Strum, Chorus, Verse, Song Details, Section, Page Break, Captions/Subtitles); **Format** (Lines Between, Tidy, Transformations, Renumber Verses); and **Song** (Guess the Key, Keep Sections Intact).

- **Edit ▸ Select All** (Ctrl+A) selects everything in your notes.
- **Edit ▸ Find…** (Ctrl+F) opens a bar above your notes: type, and every match is highlighted, with how many there are (*2 of 5*). **Enter** (or ↓) goes to the next one, **Shift+Enter** (or ↑) the previous one, **Esc** closes it. **Whole Word** finds whole words only (*red* finds *red* and *Red* but not *bored*); with it off it finds any text, inside words too. **Aa** (Match Case) makes capitals count. Selected text is what it looks for when it opens.
- **Edit ▸ Find and Replace…** (Ctrl+H) adds a **Replace with** line: **Replace** changes the highlighted match and moves to the next (Enter does the same), **Replace All** changes every match at once (Ctrl+Enter). One Undo puts a Replace All back.
- **Edit ▸ Insert ▸ Chorus** puts a copy of the chorus (its label and every line under it, down to the next label) at the cursor, on its own lines. **Edit ▸ Insert ▸ Verse ▸** lists your verses (Verse 1, Verse 2 …) and puts a copy of the one you pick. They're greyed out until the chorus, or a verse, has been written (a label with at least one line under it).
- **Edit ▸ Lines Between ▸** spaces the whole song evenly. Under **Lyrics**: None / One Line / Two Lines (the empty lines between lines of lyrics). Under **Sections**: None / One Line / Two Lines / Three Lines (the empty lines before each section label). One and Two to start, with one under the title’s details line. Both are remembered and used together: picking one applies both. A chord line stays right over its lyric, a label right over its part, and tabs, strum patterns and rows of pictures stay together. One Undo puts it back.
- **Edit ▸ Tidy ▸** cleans up the song. **All** does all four below in one go; each one is also there on its own. One Undo puts it all back.
  - **Remove Leading Spaces**: spaces at the start of lines. Lines that line up with each other (a chord line and the lyric under it, the lines of a tab or a strum pattern) only lose the spaces they all have, so they stay lined up.
  - **Remove Trailing Spaces**: spaces at the end of lines. An empty line is left alone, unless it has spaces on it: then the spaces go and the empty line stays.
  - **Align Chords**: each chord sits on the start of a word in the lyric under it. A chord over a space, or a column or two off the start of a word, moves onto the word; chords never run into each other; a chord placed in the middle of a word (on a syllable) stays put. In All this only happens while the chords are showing (not in Lyrics Only); the chords are lined up before the leading spaces go, so a lyric and its chords lose their spaces together.
  - **Remove Extra Empty Lines At The End**: one empty line at the end of the song is fine; any more go.
- **Edit ▸ Insert ▸ Page Break** (Ctrl+Enter) puts a dashed **Page break** line at the cursor: when you print or save as PDF or Word, a new page starts there. Delete it like any line.
- **Edit ▸ Keep Sections Intact** (checked when on; on to start): when you **Print**, **Preview**, or **Save** as PDF or Word, a song section that would be split between two pages starts on a new page instead. A song section runs from its label (**[Verse 2]**, **[Chorus]**, and also plain **Chorus**, **Verse 2:**, **(Bridge)**, **Chorus x2**) down to the next label; before the first label, each verse up to its empty line counts as one. A section longer than a whole page still breaks. With it off, a chord line still stays with its lyric.
- **Cut and paste:** cutting a word at the start of a line doesn't leave a space in front of the rest; cutting whole lines and pasting them before another line doesn't add an empty line; a stray space at the start of pasted text is dropped. Spaces that line a lyric up under its chords are kept.
- **Edit ▸ Insert ▸ Chord** opens the Chords Editor: click a chord to put its name at the cursor, and the window closes.
- **Edit ▸ Insert ▸ Scale** opens the Scales Editor: **Insert As Image** or **Insert As Tab** puts the scale where your cursor was.
- **Edit ▸ Insert ▸ Section ▸** (or the **Section** dropdown on the formatting toolbar, before the font) puts a section label on its own line at the cursor, like Ultimate Guitar: **[Intro]**, **[Verse]**, **[Verse #]** (the next verse number in your notes: [Verse 2], [Verse 3] …), **[Chorus]**, and also [Pre-Chorus], [Bridge], [Solo], [Outro].
- **[Chords]** (also in that list) puts a picture of every chord in the song at the top of your notes, under a **[Chords]** label, five to a row. You can also type **[Chords]** on a line of its own anywhere and press **Enter**: the pictures go under it. Each chord is its own picture, so you can move it, copy it, delete it, or put lines between them like any other picture; one Undo takes them all out again. They print and save to PDF too. (They're a snapshot: add [Chords] again after you change the song's chords.)
- **Edit ▸ Renumber Verses** (also in the Section dropdown) numbers every verse label from the top: [Verse 1], [Verse 2] … Unnumbered ones ([Verse]) and wrongly numbered ones are fixed. One Undo puts them back.
- **Edit ▸ Transformations ▸ Lowercase · Uppercase · Capitalize** change the selected text, or all your notes when nothing is selected (the menu says which). Bold, colors and the rest stay as they are. Chord lines and tab lines keep their case, because chord names depend on it (Am is not AM). Capitalize makes the first letter of each word a capital and the rest small. Each one is a single Undo.
- **Edit ▸ Insert ▸ Loop ▸** a saved loop of this video, **Tab ▸** a saved tab of this song, and **Strum ▸** a saved strum pattern. Each is greyed out when there is nothing to insert.
- Right-click in the notes: **My YouTube Guitar Companion ▸ Insert Chord · Insert Loop ▸ · Insert Tab ▸** (the same three). Chrome groups an extension's right-click items under its name.
- The **Section** dropdown has the same **Insert** items under its own **Insert** heading, after the section labels and [Chords].
- **Tools:** Loops (opens its controls), Metronome, Tuner and Mic Tuner (each in its own window), Note Finder, and **Editors** (Chords, Scales, Tabs, Strums, Intros/Outros).
- **Metronome:** its own window, from Tools (lucky cat, BPM, Tap, Guess, settings).
- **Chord · Scale · Tab · Strum:** each editor's title bar has buttons for all four, to jump straight to another one (the one you leave keeps its changes).

## Keyboard

- **Ctrl+O** Open, **Ctrl+S** Save, **Ctrl+Shift+S** Save As, **Ctrl+P** Print, **F1** Help.
- **Ctrl+Enter** Insert Page Break, **Ctrl+F** Find, **Ctrl+H** Find and Replace.
- **Ctrl+Z / Ctrl+Y** Undo / Redo, **Ctrl+B / Ctrl+I** Bold / Italic.
- **Ctrl+=** / **Ctrl+−** Zoom In / Zoom Out.

## Updating, and when something isn't working

- **After updating (or reloading) the extension**, close the My YouTube Guitar Companion window and reload any YouTube tabs that were open, or simply restart Chrome. Tabs and windows that were already open keep running the old copy until then, which can make things like Pitch, Loops or the video not showing up act strangely.
- **If something seems stuck or wrong** (no video shown, the speed or pitch not changing, a window not opening), do the same: close the My YouTube Guitar Companion window, reload the YouTube tab, and open it again. If that doesn't help, restart Chrome.
- Your songs are safe either way: they're kept in Chrome, and backed up to **Downloads ▸ My YouTube Guitar Companion** by themselves (see **File ▸ Recover**).

## Privacy

- Everything stays on your computer. Nothing is uploaded and nothing is tracked.
- It only talks to YouTube: for a video's title the first time you open it, for its captions when you use Insert Captions/Subtitles (and to see whether a video has any), and for a YouTube link's title in the Notebook. Guess (BPM) listens to the video's sound on your computer, and Pitch changes it there; nothing is recorded or sent.
- Backups are saved to your Downloads folder, and read back from there (that's why it may read files on your computer: only its own backup files).

## Install (developer mode)

- Open `chrome://extensions` and turn on **Developer mode**.
- Click **Load unpacked** and choose the extension's folder.

## License and credits

- MIT License, © 2026 John L. Whiteman. See `LICENSE`, and `CITATION.cff` for how to cite.
- PDF creation: [pdfmake](https://github.com/bpampuch/pdfmake) (MIT).
- Fonts: Roboto Mono, Roboto, Patrick Hand, Inconsolata, Courier Prime, Gelasio (SIL Open Font License).
