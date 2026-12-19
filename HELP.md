# My YouTube Guitar Companion · Help

Notes, loops and practice tools for guitar, bass and ukulele players learning songs on YouTube.

## Getting started

- Open a song on YouTube and click the My YouTube Guitar Companion icon (the lucky cat with a guitar) in Chrome's toolbar.
- Each video has its own notes.
- A new video starts with its title at the top. **Edit ▸ Insert ▸ Song Details** (under More) (also under **Insert** in the Section dropdown) puts a details line under it: **Guitar, Half step down (Eb Ab Db Gb Bb Eb), Capo None, 4/4, Key Em**. It follows the Instrument, Tuning, Capo and Time signature you pick for the song, and the key (Guess the Key's, from the chords, once there are some; with a capo it adds what it sounds as: *Key G (sounds A)*). Change its words yourself and that song keeps your version. It goes in once; picking it again when the line is there brings it up to date (and shows it). Delete the line like any other if you don’t want it.
- When the companion starts with no songs (a new install, or Chrome's data was cleared) and there's a backup in Downloads (an auto backup, or a file saved with File ▸ Save), it loads the newest one by itself, so you carry on where you left off.
- My YouTube Guitar Companion opens the way you last used it: in its own window, or docked inside the YouTube page.
- The My YouTube Guitar Companion window is a small YouTube page (robots.txt) that holds the editor, so it can close itself if My YouTube Guitar Companion is removed.

## Top row

- **File**: Open, Save, Save As, Export ▸ (PDF, Word Document), Preview, Print, Settings…, Exit.
  - Default file names have no spaces (words joined by dashes): *My-YouTube-Guitar-Companion.json*, *My-Song.pdf*, *My-Song-Notebook.txt*, and the auto backups. A name you choose is kept exactly as you typed it (case, spaces, dashes). After **Open**, **Save** writes back to the file you opened, under its own name.
  - **Settings…**: **Microphone (Input)**, every input Chrome can use with a level bar (the one you pick is used by everything that listens), and **Speakers (Output)**, where the companion's sounds play (strums, the tuner, the metronome, Ear Training, Scales), with **▶ Test**. If a sound doesn't play, check the speakers here.
  - **Save** (Ctrl+S) saves everything (every song: video, loops, notes, tabs, strum patterns, Notebooks, and your settings) in one `.json` file. If you've never opened or saved a file, it brings up the file explorer to choose where and what to call it (*My-YouTube-Guitar-Companion.json* to start). After that, Save writes over the file your songs came from, without asking: the file you last **opened** (File ▸ Open), the backup loaded by itself at start-up, or the file you last saved. A file in your **Downloads** folder (the auto backups, and files saved there) is simply written over, with no prompt at all. A file somewhere else: Chrome asks once, at the first Save, to let the companion change it (choose **Save changes** / **Allow**); if you say no, Save tells you instead of picking a new file. Saving doesn’t pop up a message or Chrome’s download bubble. **Save As…** (Ctrl+Shift+S) opens the file explorer to pick a new place or name, which Save then uses. **Open…** (Ctrl+O) reads a saved file back: its songs come back, and songs that aren't in it stay. It works the same docked inside the YouTube page (the docked editor remembers its own last file, separately from the editor in its own window).
  - **Auto backup** (always on) saves the same backup by itself, a minute or two after your songs change (at most every 10 minutes), to **Downloads ▸ My-YouTube-Guitar-Companion ▸ My-YouTube-Guitar-Companion-autosave-2026-12-12.json** (older backups saved with spaces in their names are still found). There's one file a day (that day's file is updated) and the last 7 days are kept. It's saved quietly: Chrome's download bubble stays switched off while it saves, and for a few seconds after. Nothing is saved while you have no songs, and a much smaller backup never replaces a bigger one from the same day (it gets its own file, with the time in its name), so a lost library can't overwrite the backup you'd recover it from.
  - **Backups:** to load an auto backup, **Open** it from **Downloads ▸ My-YouTube-Guitar-Companion**. If you open the companion with no songs, the newest backup is loaded by itself (or offered, if Chrome won't let it read the file directly).
  - **Export ▸ PDF** or **Export ▸ Word Document** saves this song's notes as a `.pdf` or a `.docx` (Word, Google Docs, LibreOffice and Pages open it): chord lines in bold over their lyrics in a fixed-width font, section labels, tabs, and pictures such as the [Chords] charts.
  - **Print** opens Chrome's print window, with its own preview, showing just your notes.
- **View**: Zoom In, Zoom Out (Ctrl+0 resets), **Lyrics Only** (only there when the song has lyrics), **Chords Only** (only there when the song has chords) and **Tabs Only** (only there when it has tabs).
- **View ▸ Lyrics Only** (checked when on) hides the chord lines, tabs, strum patterns and pictures, so you see just the words (and the section labels). **Chords Only** shows just the chord lines, chord charts and section labels; **Tabs Only** just the tabs and section labels. Pick the checked one again to show everything; nothing is deleted. A line you type while one of these is on stays in view (a chord line typed in Lyrics Only isn't hidden) until you change the view. Printing, PDFs and Word documents follow what you see.
- **Library**: **Chords**, **Scales**, **Tabs** and **Strums** (the same as the four icons on the row above the formatting toolbar).
- The menu bar after View: **Library**, **Tools**, **Practice**, **Notebook**.
- **Tools**: Loops (opens its controls), Metronome, Tuner, Mic Tuner and **Note Finder**, then **Guess Key** (greyed out, *Needs chords*, until your notes have chords; the same as Edit ▸ Guess the Key).
- **Edit ▸ Guess the Key** (greyed out, *Needs chords*, until your notes have chords) works out the song's key from the chords in your notes (which chords belong to which key, how often they're played, and the chord the song starts and ends on), says how sure it is and what else it could be, and with a capo what key it sounds in. **Add To Notes** puts a *Key:* line under the title.
- **Loops** and the **Editor** are always on the page; the arrow on their title rows (or the title) shows or hides their controls.
- The **Metronome**, **Tuner** and **Mic Tuner** each open in their own small window from the **Tools** menu. Move a window by its title row; **×** (or Esc) closes it and stops its sound. **Metronome · Tuner · Mic Tuner** on each one's title row jumps to another (in the same place). Each window remembers where you put it, and always opens fully on screen.
- **Editor**: its own title row, like the other sections: the arrow (or the word Editor) shows or hides the formatting tools and your notes. The Instrument · Tuning · Capo row above it stays, since the Tuner and the chord tools use it too.
- **Library ▸ Chords** (or the Chords icon on the row just above the formatting toolbar) opens the chord library.
- The Chords, Scales and Tabss have **Instrument**, **Tuning** and **Capo** on a row under their title bars (the same settings as the row just above the formatting toolbar).
- The row just above the formatting toolbar: **Instrument** (Guitar, Guitar 7, Bass, Ukulele), **Tuning**, **Capo**, **Time signature** (2/4, 3/4, 4/4, 6/8, 12/8; 4/4 to start. It's the whole song's: new strum patterns start in it and the Strums marks it *(song)*, and picking one sets the metronome's beats in a bar) (each song keeps its own; chord names are the shapes you play from the capo, so with Capo 2 a G shape sounds as A — the chord charts show the capo bar, pointing at a chord name shows where it sounds, and tabs count frets from the capo), the **Chords**, **Scales** and **Tabs** buttons (the same icons are used in the Tools menu and in each editor's title). Point at any of them for its name.
- **Tuning** opens a list of tunings for the instrument. As you point at one (or move through them with the arrow keys), a little card beside the list shows its name and the note of each string, lowest first. Click one (or Enter) to use it; Esc closes the list.
- The **Chords** toolbox has a Diagrams / Tabs switch at the top, next to its title.
- The sidebar icon at the top right of your notes shows or hides the **Chords** toolbox.
- **Guitar 7** tunings: its own (Standard, Drop A, A standard, Drop G, Half step down) first, then every 6-string tuning with a low 7th string.
- **Loops**: shows or hides Loops.
- **Practice**: **Ear Training**, **Fingerpicking**, **Licks** (licks and scales), **Strumming** (strums and chord progressions), then **Statistics**.
- **Notebook**: **Editor** opens this song's own notebook (each video has one; greyed out until a video is open). Under **Links**, the song's saved links by name (with their categories): click one to open it.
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

- Every video (song) has its own **Notebook**. On the menu bar (between Practice and Help), **Notebook ▸ Editor** opens it for the song that's open (greyed out until a video is open). Below Editor, **Links** lists the links saved in it by name: click one to open it in a new window. Everything is saved as you type.
- At the top: when the song was **Saved** (first kept with the Save button; not shown before that) and when it was **Last updated** (its notes, notebook notes or links).
- **Notes**: one page for the song. Write anything; it's saved as you type (it says *Saved*). Notes you'd written before as separate notes are put together on this page, in order.
- **Links**: a **Name** (anything you like), the **Link**, **Categories** (tick any number: Lesson, Tabs, Chords, Cover, Live, Original, Acoustic, Backing Track, Lyrics, Other, or **+ Category** to add your own; **Edit Categories** lets you rename one (this song's links follow) or delete it (✕; links keep it)), and a **Comment** if you like, then **Save Link**. **Cancel** clears the form. A YouTube link without a name gets the video's title. A link shows its categories next to its name. Drag a link (by the ⋮⋮ handle or anywhere on it) to move it up or down the list. Categories are kept for every song.
- At the bottom, on one row: **Include Links** (put the links in, after the notes), **Print**, and **Save As ▾** (**PDF**, **Word** or **Text**): the song's title, the notes and the links.
- Click a link's name (or **Open**) to open it in a new window. **Edit** puts a link back in its form (save it again, or Cancel to leave it as it was); **Delete** asks first. **Close** (or × or Esc) closes the window. Everything you save is kept straight away.
- A long song title wraps onto more lines at the top of the notebook. Notebooks go into **File ▸ Save** and come back with **Open**, and they're deleted with the video. Saving a note or a link for a video you haven’t saved yet saves the video too (the same goes for saving a tab or a strum pattern).

## Videos

- Always shown above Loops.
- Picking a saved video in the Videos list opens it **paused**, at the start: it waits for you to press Play (in the companion or on YouTube).
- **A new video** isn't kept until you press **Save** (next to Videos); after that its changes save by themselves.
- **Once a video is saved, it saves itself**: every change is kept a moment after you make it, and the button just says **Saved**. There are no Save / Don't save questions when you switch videos.
- **List**: saved videos. Pick one to open it; the **link** icon replaces its video link (paste the new YouTube link and press Enter: the notes, loops, Notebook, tabs, strums, tuning, capo and its name all move to the new video, and if it's the one you're on, the new video opens); the pencil renames it (Enter to keep, Esc to cancel); trash deletes it.
- **File ▸ Save / File ▸ Open**: all your songs (videos, loops, notes …) in one `.json` file.

## Loops

- **Play / Pause** (light green / light red) plays the video. **To A** and **To B** jump to the loop's ends.
- The **On/Off** switch next to the Loops title turns repeating on or off.
- The arrow before **Loops** (or the word Loops) shows or hides the loop controls. The Loops title row (On/Off, status, time) always stays.
- **Set A** and **Set B** mark the current time, in either order. Unset ones have a light blue outline, and their box shows the live time in grey. Press either again to move it. A must be before B; if not, the status line says so.
- **Timeline** (under Set A / Set B): the whole video with **every loop on it**, its name on top. The loop you're on is **green** (with its **A** and **B** flags under the track); the others are gray: click a gray name to go to that loop. Drag the knob (or click anywhere on the track) to move the video forward or back; hold **Shift** while dragging for fine moves. Hover to see the time under the mouse. Drag the **A** or **B** flag to move that end of the loop (it plays from there when you let go). With the timeline selected (Tab to it), **← →** move 1 s (Shift: 5 s).
- **− / +** fine-tune A or B by 0.1 s (Shift: 1 s), or type a time like `1:23.5`.
- Icons after Set B: **save** (always on once a video is chosen), **trash** delete, **new loop** (always on: it leaves what's there and starts over with A and B cleared; your saved loops stay).
- **Save** on the loop row: a new loop (once A and B are set) shows the name it will get, **Loop 1**, **Loop 2** …; Save keeps it and selects the name so you can rename it: type and press Enter, or Esc to keep it. **Editing a saved loop:** change its A, B, speed or anything else and its name shows *(changed)* and Save lights up; Save keeps the changes in that loop (until then the loop itself stays as it was). Save on a loop with no changes just says it's saved; without A and B it tells you what to set first.
- **Saved loops:** pick them from the list, which starts with the video's title. Each has **↑ ↓** to move it up or down the list (or drag it), and its own trash icon. Double-click a loop's name to rename it. Deleting the loop you have loaded clears Set A and Set B, ready for a new one.
- A saved loop keeps A, B, Loop, Speed, Delay and Increment.
- **Loops in your notes:** **Edit ▸ Insert ▸ More ▸ Loop** (or right-click in the notes ▸ **My YouTube Guitar Companion ▸ Insert Loop**) ▸ pick a saved loop. It appears as a small chip with its name and times; click it to play that loop from the start (Loop switches on); click again to stop. Chips follow renames, and show "Loop deleted" if the loop is gone.
- **Speed** (after To B; the box is labeled SPEED): 7%–500%, without changing the pitch. Works any time, with or without a loop.
- **Pitch** (after Speed): moves the video's sound up or down in half steps without changing its speed. It starts at **0**; **+** and **−** go a half step at a time (… −2, −1, 0, +1, +2 …, from −12 to +12; Shift+click jumps 5), or type a number. For a song played tuned a half step down, **+1** brings it up to standard tuning so you can play along without retuning (**−1** the other way round). It's kept with the song, and a saved loop doesn't change it. Chrome only lets a page's sound be changed after you've clicked that page, so if Loops says *Click the YouTube video once*, click the video and the pitch changes. At **0** the sound is left exactly as it was. The video keeps playing at the same speed; only its pitch moves. It works straight away, also after the extension is updated (the very first time after installing this version, a YouTube tab that was already open may need one reload: Loops says so).
- **Delay** (the box labeled DELAY): seconds to wait before each loop, the first one too.
- **Increment** (↗): off until you switch it on (needs A and B set). Changes the speed each loop, from → to, by a step. Stops at the goal; **repeat** starts it over. Pausing doesn't reset it.
- Top right: the time, and while looping **Loop 3 · 45% done · 75% speed**.
- If the video isn't actually playing at your speed (during an ad, or because another extension controls the speed on that tab), a red note under the time says so.
- Uninstalling or turning off My YouTube Guitar Companion frees the speed, puts the video back to 100% and closes the My YouTube Guitar Companion window.

## Metronome

- **Tools ▸ Metronome** opens it in its own window (move it by the title row, × closes it). Click the **lucky cat** to start or stop it; the controls are below.
- Click the cat to start or stop it (the controls say so too); the cat's paw waves on every beat, and the dots show where you are in the bar (the first beat is red).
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
- **Your microphone** is the one chosen in **Settings ▸ Microphone (Input)** (the same one everything that listens uses). Until you've chosen one, a button at the top left says **No microphone chosen yet · Choose In Settings** and opens Settings; meanwhile it listens to the computer's default microphone. **Listen** starts it. In Settings:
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
- **Edit ▸ Insert ▸ Captions/Subtitles** (under More) reads the video's closed captions or subtitles and puts them in your notes as lyric lines, at the cursor (or at the end), under a `[Lyrics (from captions)]` label. While it works, a note at the bottom says *Extracting subtitles/captions…* and the menu item is greyed out (*Extracting…*). It's only on when the video has captions or subtitles (it says *Checking…* for a moment after a video opens, and *None* when there aren't any). Captions someone wrote are used before auto-generated ones, in your language when there is a choice. Sound labels like [Music] and ♪ are left out, lines are split where the singing pauses, longer pauses start a new verse, and a block that comes back is labelled `[Chorus]` (the others `[Verse 1]`, `[Verse 2]`…). It's a guess, so check it against the song. If YouTube won't share them, turn on CC in the player once and try again.
- Chords are written the standard way once you move past them: **AM7** becomes **Am7** (a capital M is read as minor), **CMAJ7** becomes **Cmaj7**, **DSUS4** becomes **Dsus4**.
- Hover a chord to see how to play it. Move onto the card and use **‹ ›** to choose another fingering for that chord in the text; the same chord name elsewhere can use a different fingering. When a chord name appears more than once, its card shows **Apply to All G** (for example), changed or not: click it and every G in your notes uses the fingering shown. **Change it right on the chart**: click a fret to put finger **1** there; click it again for **2**, **3**, **4**, then off (open). Click above the nut for open ○ / muted ×, and **‹ Move ›** shifts the shape up or down the neck. It keeps its name (nothing is renamed for you); a badge says **In library** or **New shape**. Type another name if you like, or pick one under **Could also be**. **Use** puts a library shape in your notes; a new one says **Add to Library**, which keeps it in your chords (**Mine**) and puts it in your notes. **Apply to All 3 G** (when there are others with that name) does the same for every one. Esc or **Cancel** leaves it as it was. A chord name the library has no shape for shows **Add to Library** to make one. **Chords…** (at the bottom of the card) opens Chords on that chord: click any chord's fingering to put it there instead (the spaces after it adjust so the line stays lined up), or **Customize** a fingering and **Save** to use your own variation. A bar at the top says what you're changing; **Cancel** leaves it as it was. **Insert After G** (under + New Chord there) adds the chord you're looking at right after the chord you pointed at instead. After you change a chord to another name (say G to Gmaj7, from the chart or Chords), the card stays open on the new chord with **Change All 2 G → Gmaj7**: click it and the other G chords become Gmaj7 too (or just carry on; it's also there when you point at that chord again).
- The **Chords** toolbox (the sidebar icon at the top right of your notes) shows every chord in your notes, including each fingering version used. They're in alphabetical order, two to a row; **−** and **+** at the top make the charts smaller or larger (remembered). Its chord charts get wider as the window gets wider. Changing a card there changes every chord that uses it.
- **Chord pop-ups**: point at a chord name in your notes and, after a moment, its chart pops up (they're always on: you change chords from them).
- **Library ▸ Chords** opens the chord library:
  - **Find a Chord** (Am7, Gsus4, D/F#, or your custom chord names) and **All · Triads · Library · Mine** on the left, with every chord type for the root grouped as Triads, Suspended & Added, Sevenths and Extended. **Triads** lists just the three-note chords (major, minor, diminished, augmented, sus2, sus4) and switches to the Triads view.
  - **Root**, **Instrument** (Guitar, Guitar 7, Bass, Ukulele) and **tuning** at the top; **Diagrams** or **Tabs** shows the shapes as chord charts or as tab (thinnest string on top, the frets stacked, X = don't play). **Triads** shows the chord as three notes on three strings next to each other, for each set of strings (6–4, 5–3, 4–2, 3–1), in root position and both inversions, from low on the neck up; click one to put the chord's name in your notes.
  - The chord's name, then a card for every shape, with its signature under it (like x02010, low string first). Blue dots are fingers, red ones the root, a blue bar a barre.
  - Click a card to choose it (your songs show that shape). If your cursor was in the notes when you opened Chords, the chord's name is typed there too. The chosen card has buttons:
    - **Insert** (+) adds it to the Chords panel (under **Unused**; the trash icon there removes it).
    - **Edit** opens the chord editor (Diagrams/Tabs are paused while you edit). Name it (one word) and pick the **Fret** it starts at (up to fret 12). Change the **diagram** (click a fret for finger 1, again for 2, 3, 4, then off; above the nut: ○ / ×) or type in the **tab** (a fret, or x for a string not played); each follows the other. **Save** keeps it as your custom chord; the original chord is never overwritten.
    - **Delete** (custom chords only).
  - Chords, Scales, Tabs and Strums all have the same bar at the top left: **+ New Chord** (Scale, Tab, Strum), **Insert Into Editor** (puts what's shown in your notes where your cursor was; for a scale pick **As A Picture** or **As Tab**), then three icons: **Save**, **Delete** and **Make A Copy**. In Chords and Scales, Make A Copy starts your own copy of the shape or scale to change (on one of yours it edits it), Save saves it while you're changing it, and Delete removes one of yours. In Tabs and Strums, Make A Copy starts an unsaved copy of the one you're on. The menus (Library, Tools, Practice, Notebook) sit right after each window's name.
  - **+ New Chord** creates a chord of your own, and is handy for finding out what chord you're playing: click the diagram or type the tab, and it names the chord as you go (the likeliest name in large, other names it goes by under **Also**, click one to use it), with its notes. It fills in the name for you until you type your own; next to the name it says **(already in library)** if that exact shape is already a library chord (or *(already in Mine)*), otherwise **New**. **Cancel** or **Save** (Save keeps it under **Mine**).
  - Custom chords have **purple** names and dashed cards, and are listed under **Mine**. Use their names in your chord lines like any chord.
  - Esc or × closes the window.
- The easy built-in shapes are for standard tuning; other tunings use shapes worked out for your strings. Custom chords are for standard tuning.

## Library ▸ Tabs

- Open it with the tab button on the row just above the formatting toolbar, or **Library ▸ Tabs**. **+ New Tab** (top right) starts a new one.
- **This tab fits** (under the tab, as you write): the likely **Key** (and the next likeliest), the **Notes** used, the **Scales** that hold all of them (the key's own first), the chords **Played** as chords in the tab, and the **Chords** of the key (I to VII) that go with it.
- Your saved tab sections for this song are listed on the left by name (**Find A Tab** is greyed out until you have some), each with **+** (insert into your notes), **✎** (edit) and **trash** (delete); double-click a name to rename it (Enter or clicking away keeps it, Esc cancels). Instrument, Tuning and Capo are on the row under the title; the tab follows them (string names change with the tuning, a different instrument keeps the lowest strings lined up, and the capo is shown above the strings). It opens on a new tab of two bars; a new tab shows in the list once it is saved.
- Name it (Solo, Intro, Riff …), then click a spot in the grid (click it again to step through 0, 1 … 12, then empty) and type: a fret (two digits for 10–24), or a symbol: type its key or pick it from **Symbol…** (h Hammer On, p Pull Off, b Bend, r Release, / Slide Up, \ Slide Down, s Slide, ~ Vibrato, t Tap, x Muted, * Harmonic, ( ) Ghost Note, ^ Bend Up, . Staccato). Arrows or Space move, **Tab** / **Shift+Tab** jump to the next / previous measure (Tab on the last measure adds a new one), Backspace clears, **|** adds a bar line. **Undo** / **Redo** (first on the toolbar, or Ctrl+Z / Ctrl+Y), **+** / **−** add or remove a step, and the measure buttons insert a measure (8 steps) before or after the one your cursor is in, or delete it.
- **Bars** look like the Licks: each bar is a card with a header (**Bar 1** …): **‹ ›** move it left or right, the copy button repeats it right after, the trash deletes it, and dragging the header moves it; clicking the header highlights it (Shift: a run, Ctrl: add one). **Add Bar** (the last tile) adds an empty bar. The tools are on the card's top row, like the Licks. **Bar Lines** shows or hides the bar line at the end of each bar (and in your notes); **Ticks** shows or hides the little lines under the notes (off to start; also when you put the tab in your notes).
- **Play it** like the Licks, with the same controls under the tab: **Play**, **Tempo** (− / +), **Repeat** (∞ Forever or a number of times), **Pause** between times round, and **Speed Up**. It plays the tab as it is (also while you change it) on the song's instrument and tuning, and the notes light up green as they play. Closing Tabs or opening another tab stops it.
- **Highlight measures:** drag across them, Shift+click or Shift+arrows for a run, Ctrl+click or Ctrl+Enter to add or remove one, Ctrl+A (or click the string names) for all. With measures highlighted, **Delete** (or the delete-measure button) removes them (with none highlighted, the button deletes the measure your cursor is in) and **Backspace** (or **Clear**) empties them; those two buttons are only on while something is highlighted.
- Strings are drawn as dashes, like text tab, and the grid wraps its bars to fit the window.
- **Chord…** (or press **C**) puts a chord in the selected step: Chords comes up; click a fingering and its notes go on the strings, with the chord's name above the step. Click a chord name above the tab to change it or take it off (**Remove**; the notes stay).
- A short **tick** under every step with a note (like printed tab), in the editor and in your notes.
- **Bar Lines** switches the bar lines between measures on or off (the measures stay; the end of the tab always has one).
- **Even Out** spaces the notes of the highlighted measures (or the one you're in) evenly, using the gap between the first two notes: say the first two are 2 steps apart, every note goes 2 steps after the one before. A measure grows if it needs the room. Undo puts it back.
- Next to the name: **Save**, **Delete** and **New Tab** (the same icons as the Loops row). Save keeps it (switching tabs or closing keeps your changes too; use **Undo** to take changes back).
- **+** in the list (or **Edit ▸ Insert ▸ Tab**) puts the tab in your notes where your cursor was, under a **[Name]** line, in rows that fit the page: each row has its chord names above it and the ticks under it.
- Tab lines in your notes always use a fixed-width font so the strings line up.

## Practice ▸ Licks

- Two lists at the top left: **Licks** and **Scales** (the scale exercises: 27 scales as Up And Down, In Thirds and Groups Of Four; their **Notes** fact shows the scale's notes, and **Licks In This Scale** adds a lick whose notes all fit it, after the scale).
- **Double-click** a name to pick it and play it straight away.
- An eye next to a name means you've seen it before (names you haven't opened yet are bold); a green ✓ means you ticked I Learned It.
- **Pitch** − / + moves it a half step down or up (the number is how far from the key it's written in); the tab, the fretboard and the sound all follow, and it keeps playing.
- **The fretboard** under the bars is turned the same way as the tab (the high string on top). For a lick it shows just the notes playing (green), and when it's stopped, the notes in the spot you've picked in the bars. For a scale it shows the whole scale along the neck like Library ▸ Scales (the roots red), with the pattern you're playing solid and the rest faint, and the notes light up as they play.
- **Pattern** (for a scale): **Pattern 1** starts on the root on the low E string, **Pattern 2** on the scale's 2nd note, and so on up the neck: the exercise, the tab and the fretboard follow.
- **Practice** on the menu bar ▸ **Licks** opens a collection of 232 licks by style: **Blues**, **Rock**, **Country**, **Heavy Metal**, **Jazz**, **Funk**, **Folk**, **Bluegrass**, **Pop**, **Reggae**, **Latin**, **Neo-Soul**, **Surf**, **Gospel** and **Rockabilly**. Click a style to see its licks, or **Find A Lick Or Technique** by name, scale or technique. **Technique** (under the search box) shows only the licks that use one: **Flatpicking** (every Bluegrass lick: G runs, fiddle-tune lines, crosspicking, kickoffs, tags), **Double Stops**, **Chicken Picking**, **Open-String Pull-Offs**, **Arpeggios**, **Chromatic** (passing tones), **Legato** (hammer-ons and pull-offs), **Bends**, **Slides**, **Vibrato** or **Turnarounds** (each with how many there are). The list shows each lick's techniques under its name, and the lick shows them as **Technique**.
- Each lick shows its name, style and scale, then the setup row, its bars, the practice controls and the buttons to put it somewhere.
- **Key**: with a video open, the lick starts in the song's key (marked **(this song)**; worked out from your chords), in the same shape on the neck; pick any other key.
- **Instrument** (Guitar, Bass, Ukulele), **Strings** (guitar 6 or 7, bass 4, 5 or 6), **Tuning** and **Capo** start as the song has them. The lick is worked out again for them: the same notes, kept in the same shape where it can be (drop D, a capo or a 7-string guitar changes only what it must), otherwise on the strings and frets that keep your hand in one place. Bass plays it an octave down; a chord with more notes than strings keeps its top notes. With a capo, the frets are counted from the capo. **Like This Song** (with a video open) goes back to the song's setup; otherwise your choices are remembered.
- **Time**: the time it's written in first, then 2/4, 3/4, 4/4, 6/8, 12/8: the bar lines move to fit. **(this song)** marks the song's time when a video is open.
- **The bars** are yours to change, like in Tabs: click a spot and type a fret (two digits for 10–24) or a symbol (h p b r / \ s ~ t x * ( ) ^ .), or pick one from **Symbol…**; click the spot again to count up 0, 1 … 12. Arrows move, **Tab** / **Shift+Tab** go to the next / previous bar (Tab on the last bar adds one), **+** / **−** add or remove a step, Backspace clears, **Ctrl+Z** / **Ctrl+Y** undo and redo (also on the toolbar). Each bar has **‹ ›** to move it, a copy button that repeats it right after, and the trash; or drag a bar by its handle (⋮⋮) to another place. **+ Bar** (or the **Add Bar** tile) adds an empty bar at the end. What you hear follows the bars as they are. A **Changed** badge shows when you've changed them; **Start Over** goes back to the lick as it was (Undo brings your changes back). Changing the lick, key or setup starts the bars over, so when you've changed them it asks first (**Start Over** or **Keep My Changes**).
- **I Learned It**: tick it when you can play a lick. It gets a green ✓ in the list, and **✓ Learned** (no count) (after the styles) shows just those. With licks combined, each has its own tick.
- **Combine licks:** point at another lick in the list and click its **add after** button (an arrow going into a bar line, on the right): it's added after the one you're on, in the same key (up to 8 in a row). They show at the top joined by +; **×** takes one out. Clicking a lick's name starts over with just that one.
- **Practice:** the big **Play** button (or Space) plays it round and round on the instrument you picked; the note (or notes) playing light up green in the bars as it goes. **Tempo**: type the BPM or use **−** / **+** (Shift: 5 at a time). **Repeat**: **∞ Forever**, or type how many **Times** (1–99; clicking the number switches Forever off), then it stops by itself. **Pause**: seconds of quiet between times round (0–10, in halves). The green count shows which time round it's on.
- The **Tempo** starts slow (50 BPM, with Speed Up starting from 40) until you change it; your own tempo is remembered.
- **Speed Up** (like Loops' increment): it starts at **Start At** BPM and gets faster by **Add Each Time** % (of the start speed) each time round, until it reaches the Tempo, then stays there. The line beside it says on which time round it gets there; the count shows the speed.
- The buttons, all on the left: **Insert Into Editor** puts the bars in your notes as tab (with ticks under the notes when Ticks is on in Tabs) where your cursor was, under a bold **[Lick name · Key]** line (plus the instrument and capo when they aren't a 6-string guitar without one). **Open In Tabs** starts a new tab with them (with your instrument's strings), to change and save. **Save As Tab** asks for a name and keeps them in Tabs straight away (this song's tabs).
- In **Tabs**, **Lick…** opens the Licks with **Put In The Tab**: the bars go into the tab you're editing, after the cursor (Strings in Licks must match the tab's).

## Practice ▸ Fingerpicking

- **Practice ▸ Fingerpicking** opens more than 160 fingerpicking patterns in the same window as the Licks, with all the same controls: Key, Instrument, Strings, Tuning, Capo, Time; bars you can change, move, repeat or delete; Play with Tempo, Repeat, Pause and Speed Up; I Learned It; combine patterns; Insert Into Editor, Open In Tabs and Save As Tab.
- Styles: **Travis**, **Arpeggios**, **Classical**, **Waltz** (3/4), **Rolls**, **Ballad** (12/8), **Blues**, **Latin**, **Pop**, **Folk** and **Rockabilly**. Each pattern is played over a chord progression, one bar a chord (C–G–Am–F, G–Em–C–D, Am–Dm–E–Am, Cmaj7–Fmaj7 and more), and the same pattern comes over several progressions, so you can practice it over different chord changes.
- Under the bars, the **fingers** for each step: **p** thumb, **i** index, **m** middle, **a** ring (the thumb takes the bass strings; a pinch shows two letters).
- **How To Fingerpick** (at the bottom of the list on the left) opens a short guide: holding the guitar, the picking hand's home position (p on the bass strings, i, m and a on G, B and e), and the three ways to play: **Classical**, **Western** (folk and Travis picking) and **Hybrid** (a pick plus the middle and ring fingers). Esc or ✕ closes it.
- Each bar shows its **chord** (moved with the key). Under the bars, **your picking hand** (drawn a bit like the cat's paw: p thumb, i index, m middle, a ring) lights up the fingers playing, and the fretboard beside it marks each note with the finger that plays it (p, i, m or a) instead of the note name; stopped, they show the spot you've picked.
- **Key** starts as the pattern is written (open chord shapes); moving it to another key moves the shapes up the neck, so a capo is often the easier way.

## Library ▸ Strums

- The list at the left: **All**, **Library** or **Mine**. **Library** has the common strums by style (Pop, Rock, Folk, Country, Reggae, Funk, Blues, Latin, Punk, Waltz & 6/8, Ballad), each with its time and pattern: click one to start a new strum from it (save it to keep it in **Mine**).
- Open it with the strum button on the row just above the formatting toolbar, or **Library ▸ Strums**. It looks and works like Tabs: this song's saved strums are listed on the left (**Find A Strum**), each with **+** (insert into your notes), **✎** (edit) and the trash; double-click a name to rename it.
- A new one is called **Strum 1**, **Strum 2** … and shows **Unsaved** next to its name until you **Save** it (Ctrl+S). The bar at the top left: **+ New Strum**, **Insert Into Editor**, then **Save**, **Delete** and **Make A Copy**, then the name. Switching strums or closing keeps your changes.
- The pattern is drawn the way strumming is taught: **arrows** for the strokes (↓ down, ↑ up) over the **count** (1 & 2 & …), **✕** for a muted strum (a chuck), nothing for a rest, and **>** above an accented strum. The **time signature** is in front, from the song (Time signature on the row above the toolbar).
- Click a step to pick it; click it again to go Down → Up → Mute → Rest. Or use the buttons: **Down**, **Up**, **Mute**, **Rest**, **Accent** (Shift+click a step accents it too). Keys: **D**, **U**, **X**, **-** (rest), **>** (accent), ← → to move, Space to play.
- **Time**: 2/4, 3/4, 4/4, 6/8 or 12/8 (the song's is marked). **Steps**: Quarter, Eighth or Sixteenth Notes (Eighth or Sixteenth in 6/8 and 12/8). **Bars**: 1 to 4. **View**: **Arrows** (as above), **Score** (music notation: slashes, ✕ heads for mutes, rests, ⊓ for a down strum and V for an up strum, accents under), or **Tab** (the chord you hear on the strings at each strum, x for a mute). Insert Into Editor puts it in drawn the way you're viewing it. **Common patterns…** starts you from one of 33 well-known patterns in this time. **D/U Letters** shows D, U and X under the arrows (in your notes too).
- **Play** strums it round and round until **Stop**, on a **guitar** or **ukulele** (your pick; a ukulele song starts on ukulele), on the song's **key chord** (or any chord you choose), at the **BPM** you set. The cat next to it strums along: paw down on a down strum, up on an up strum.
- **Insert Into Editor** puts it in your notes where your cursor was: a bold **[Strum 1 · 4/4]** line and the pattern as a picture under it.

## Practice windows

- **Practice** on the menu bar: **Chords**, **Ear Training**, **Fingerpicking**, **Licks**, **Scales**, **Strumming**.
- Every Practice window, every Library window (Chords, Scales, Tabs, Strums), the Notebook and every tool window (Metronome, Tuner, Mic Tuner, Note Finder) has the same small menu bar on its title row: **Library**, **Tools**, **Practice**, **Notebook** (the same menus as the menu bar; the window you're in is ticked). Picking another window closes the one you're in.
- Licks, Fingerpicking and Strumming all work the same way: the list on the left by style (**Find**, **✓ Learned**), **I Learned It**, the add-after arrow to play another one after it, the bars as cards you can change, move (‹ › or drag), repeat or delete (**Undo**, **Start Over**), the player (**Play**, **Tempo**, **Repeat**, **Pause**, **Speed Up**, with what's playing lit up green) and **Insert Into Editor**. Picking another one, or another key or setup, starts the bars over to fit it.
- **Learning Path** (the button under the styles, in Licks, Fingerpicking and Strumming): pick a style and its items are put in order from the easiest to the hardest, in three steps (**Beginner**, **Intermediate**, **Advanced**), each numbered. The top shows how many you've learned and **Next Up**, the first one you haven't ticked **I Learned It** on; learned steps get a green ✓. Click a step to practice it, double-click to play it. With **All** picked, every style's path is listed with how far along you are. (Easier means steadier notes, fewer and easier techniques, fewer notes and lower on the neck; for scales, pentatonics first and Up And Down before In Thirds and Groups Of Four; for strums, eighths before sixteenths and fewer chucks and off-beats; for progressions, fewer and simpler chords.)

## Practice ▸ Strumming

- Strums and chord progressions together. Two lists at the top left: **Strums** (patterns by style: Pop, Rock, Folk, Country, Reggae, Funk, Blues, Latin, Punk, Waltz & 6/8, Ballad, Rockabilly) and **Chords** (progressions by style, plus **Intros** and **Outros**). Picking a strum plays it over the chords; picking a progression plays it with the strum (each style starts with one that suits it). **Double-click** to pick and play.
- **Key** (this song's key when a video is open), **Pitch** − / +, **Time** (2/4, 3/4, 4/4, 6/8, 12/8: the strum changes to one in that time), **Chords** (a progression, or **This Song's Chords**), **Strum** and **Instrument**.
- The bars look like a strumming chart: the chord over a row of arrows (↓ down, ↑ up, ✕ chuck, a dot for a rest, **>** an accent), the beats spaced apart and a bar line after each bar. Click an arrow to change it (Down → Up → Chuck → Rest), **Shift+click** to accent it, click a chord to change it (two in a bar: type both, like *C G*). Point at a bar for its number, **‹ ›** (move), copy and delete, or drag it; **+** adds a bar.
- The **chord charts** to the right show each chord once; the one playing lights up, with the arrow playing and its chord name.
- **I Learned The Chords** / **I Learned The Strum**, the eye for ones you've seen, the add-after arrow, the player (Tempo, Repeat, Pause, Speed Up) and **Insert Into Editor** (the chords as a chord line, the strum as a picture).

## Practice ▸ Statistics

- **Today**, **This Week**, **All Time** and your **Day Streak** (days in a row with at least a minute), the last 7 days as bars, and for each practice its time today, this week and all time, and how many you've ticked as learned. A practice counts while its window is open and the page is in front (up to 2 hours at a time).
- The all-time Ear Training and Scale Check counts, and the buttons **Open Timing Check** (strum along while the microphone marks each strum on time, early, late or missed) and **Open Scale Check** (play a scale while the microphone checks each note). **Reset Practice Times** asks first.

## Tools ▸ Circle of Fifths

- The 12 major keys round the outside (clockwise: one more sharp each step; counter-clockwise: one more flat), their relative minors inside, and each key signature by the hub. Click a key (major or minor), or use ← →.
- For the key: its **Key Signature** (and which notes are sharp or flat), **Scale**, **Relative** major or minor and its two **Neighbours** (click to go there), and the **Chords In This Key** with their numbers (I ii iii IV V vi vii°); click a chord to hear it. The six chords that go together light up on the circle. **Common** progressions in the key (click to hear), **▶ Scale**, **▶ I–IV–V–I**, **Use This Song's Key** (from the chords in your notes) and **Insert Into Editor** (the key and its chords, where your cursor was).
- **How To Use It** at the bottom explains what the circle is for: finding a song's key, chords that go together, transposing and soloing.

## Note Finder

- **Tools ▸ Note Finder** shows where a note is on your fretboard (your Instrument, Tuning and Capo). It listens to the microphone chosen in **Settings**; until you've chosen one, **Choose your microphone in Settings** next to **Listen** opens Settings (meanwhile it listens to the computer's default microphone).
- **Listen** and play a note, or pick a **Note** and **Octave**, or type a frequency in **Or Hz** (then Enter). It shows the note (like *G3*), its **frequency** (*196.00 Hz*; when listening, what it heard and how many cents off), and marks **every place that plays exactly that note** on the fretboard (up to fret 15), listed underneath. **Also show the note in other octaves** adds the same letter higher and lower, faintly. **Play** plays it; click a string to hear it.

## Practice ▸ Ear Training

- **Practice ▸ Ear Training**: one row: **Instrument** (Guitar, Ukulele or Bass), **Play / Pause** (or Space) and **Plays** (how many times each note plays, 1 to 10).
- Press **Play** and it keeps going on its own: a random note from anywhere on the instrument, played again every couple of seconds (the dots show how many plays are left). Pick its letter with the buttons (or type it; Shift for a sharp). Right: it shows in green and the next note plays. A wrong pick just flashes red and you keep listening (it won't count as right). If the plays run out, it counts as wrong, shows the answer, and goes on to the next.
- The score line counts how many you got right and your streak.

## Scale Check (from Statistics)

- **Scale Check** (open it from **Practice ▸ Statistics**; the microphone listens while you play a scale): pick a **Root** and **Scale**, the **Frets** (from … to), and **Use Strings**: click the string buttons (1 is the highest), **All**, **Low 3** or **High 3**, or click strings on the fretboard to use them or not. The fretboard shows the scale's notes on those strings (the root in red); the other strings are dimmed. **Show Fretboard** shows or hides it.
- **Play**: **Free** (any note of the scale, in any order), **Low To High** or **High To Low** (every note of the scale on those strings, one after another: the chips show where you are, the next note glows orange on the fretboard), or **Random Order** (it shows a note of the scale; play it, then it shows another). **Hear It** plays the note it wants (in Free, the scale on your strings, low to high).
- **Start** listens through the microphone chosen in **Settings** (until you've chosen one, **Choose your microphone in Settings** opens Settings; meanwhile it uses the computer's default microphone). Your **Instrument**, **Tuning** and **Capo** (on the row above the notes) have to match what you're playing. Each note you play: **Good ✓** (in the scale, on your strings, and the one it wanted), or what was wrong: *not in the scale*, *not on the strings and frets you chose* (it can tell when the note can't be played there), or *not the note it wanted*. **Buzz When Wrong** adds a short buzz. The stats count good notes, each kind of mistake, your streak and the runs you've finished: **This time**, for this **scale**, and for **All scales** (kept from day to day). **Reset Stats** starts them again (click twice to be sure). No sound? Check File ▸ Settings ▸ Speakers.

## Library ▸ Scales

- **Library ▸ Scales** opens the scale library: Major & Minor (Major, Natural/Harmonic/Melodic Minor), Pentatonic & Blues, the seven Modes, and more (Phrygian Dominant, Lydian Dominant, Altered, Hungarian Minor, Double Harmonic, Bebop Dominant, Whole Tone, both Diminished scales, Hirajoshi, In Sen, Chromatic). **Find A Scale** filters them (type a root first to change it, e.g. "D dorian"); **All · Library · Mine**.
- Choose the **Root**, **Instrument**, **Tuning**, **Position** (**Whole Neck**, or one position: the usual 2-notes-per-string boxes for pentatonic scales, 3 notes per string for 6–8-note scales) and **Labels** (Note Names, Intervals, No Labels). The root is red, the other notes blue; the notes and formula are shown, and the position as tab underneath. With a capo, frets count from the capo.
- **Fretboard**: **Horizontal** or **Vertical** (upright, the nut at the top). The **Low E** button flips it, so the low string is at the bottom or the top (Horizontal), or on the left or the right (Vertical); its name follows your tuning. Both are remembered, and a picture inserted with Insert As Image is drawn the same way.
- **Modes**: under the notes, a row of the scale's modes: the same notes starting on each one (C major gives D Dorian, E Phrygian, F Lydian …). Click one to see it: the row stays the one you started from (the first, dashed, takes you back to it), and the Root, Labels and Fretboard stay as they are. With a **Position** chosen, the mode opens on the position nearest the same frets, so you stay on the same part of the neck. Point at a mode for what it sounds like.
- **+ New Scale** (top right) makes one of your own: pick its notes from the **Root** (on the interval buttons or the fretboard) and it names the scale as you go: **(already in library)** if it is one, otherwise **New** (with the library scales it's close to), and the scales and modes with the same notes on another root. Name it and **Save** (it goes under **Mine**).
- **Insert Into Editor ▸ As A Picture** puts a picture of the fretboard (with the scale's name) in your notes where your cursor was; **As Tab** puts the position in as tab under a **[Name · Position]** line. Pictures are kept inside your notes and print/save to PDF like the rest.
- **Make A Copy** (the copy icon) makes your own copy: name it, then add or remove notes with the interval buttons (1 ♭2 2 … 7) or by clicking spots on the fretboard. **Save** keeps it under **Mine** (the library scale is never changed); on one of your scales the copy icon edits it, and **Delete** removes it.

## Edit menu and right-click

- The Edit menu is in groups: **Select All**, **Find…**, **Find and Replace…**; then **Insert** (Chord, Scale, Loop, Tab, Strum, Chorus, Verse, Song Details, Section, Page Break, Captions/Subtitles); **Format** (Lines Between, Tidy, Transformations, Renumber Verses); and **Song** (Guess the Key, Keep Sections Intact).

- **Edit ▸ Select All** (Ctrl+A) selects everything in your notes.
- **Edit ▸ Find…** (Ctrl+F) opens a bar above your notes: type, and every match is highlighted, with how many there are (*2 of 5*). **Enter** (or ↓) goes to the next one, **Shift+Enter** (or ↑) the previous one, **Esc** closes it. **Whole Word** finds whole words only (*red* finds *red* and *Red* but not *bored*); with it off it finds any text, inside words too. **Aa** (Match Case) makes capitals count. Selected text is what it looks for when it opens.
- **Edit ▸ Find and Replace…** (Ctrl+H) adds a **Replace with** line: **Replace** changes the highlighted match and moves to the next (Enter does the same), **Replace All** changes every match at once (Ctrl+Enter). One Undo puts a Replace All back.
- **The Edit menu**: Select All, Find, Find and Replace; then **Insert ▸** (**Chord**, **Lick**, **Scale**, **Strum ▸**, **Tab ▸**, and under **More**: This Song’s Chorus, This Song’s Verse ▸, Loop ▸, Song Details, Page Break, Captions/Subtitles); **Section ▸**; **From Another Video ▸**; then Format and Song.
- **Edit ▸ Insert ▸ This Song’s Chorus** puts a copy of the chorus (its label and every line under it, down to the next label) at the cursor, on its own lines. **This Song’s Verse ▸** lists your verses (Verse 1, Verse 2 …) and puts a copy of the one you pick. They're greyed out until the chorus, or a verse, has been written (a label with at least one line under it).
- **Edit ▸ Lines Between ▸** spaces the whole song evenly. Under **Lyrics**: None / One Line / Two Lines (the empty lines between lines of lyrics). Under **Sections**: None / One Line / Two Lines / Three Lines (the empty lines before each section label). One and Two to start, with one under the title’s details line. Both are remembered and used together: picking one applies both. A chord line stays right over its lyric, a label right over its part, and tabs, strum patterns and rows of pictures stay together. One Undo puts it back.
- **Edit ▸ Tidy ▸** cleans up the song. **All** does all four below in one go; each one is also there on its own. One Undo puts it all back.
  - **Remove Leading Spaces**: spaces at the start of lines. Lines that line up with each other (a chord line and the lyric under it, the lines of a tab or a strum pattern) only lose the spaces they all have, so they stay lined up.
  - **Remove Trailing Spaces**: spaces at the end of lines. An empty line is left alone, unless it has spaces on it: then the spaces go and the empty line stays.
  - **Align Chords**: each chord sits on the start of a word in the lyric under it. A chord over a space, or a column or two off the start of a word, moves onto the word; chords never run into each other; a chord placed in the middle of a word (on a syllable) stays put. In All this only happens while the chords are showing (not in Lyrics Only); the chords are lined up before the leading spaces go, so a lyric and its chords lose their spaces together.
  - **Remove Extra Empty Lines At The End**: one empty line at the end of the song is fine; any more go.
- **Edit ▸ Insert ▸ Page Break** (under More) (Ctrl+Enter) puts a dashed **Page break** line at the cursor: when you print or save as PDF or Word, a new page starts there. Delete it like any line.
- **Edit ▸ Keep Sections Intact** (checked when on; on to start): when you **Print**, **Preview**, or **Save** as PDF or Word, a song section that would be split between two pages starts on a new page instead. A song section runs from its label (**[Verse 2]**, **[Chorus]**, and also plain **Chorus**, **Verse 2:**, **(Bridge)**, **Chorus x2**) down to the next label; before the first label, each verse up to its empty line counts as one. A section longer than a whole page still breaks. With it off, a chord line still stays with its lyric.
- **Cut and paste:** cutting a word at the start of a line doesn't leave a space in front of the rest; cutting whole lines and pasting them before another line doesn't add an empty line; a stray space at the start of pasted text is dropped. Spaces that line a lyric up under its chords are kept.
- **Backspace** at the start of a chord line stays on that line (it doesn't join it onto the line above, such as [Intro]); holding Backspace down stops at the start of a line too.
- **Edit ▸ Insert ▸ Chord** opens Chords: click a chord to put its name at the cursor, and the window closes. If you were pointing at a chord in the notes (and haven't clicked or typed since), it goes **right after that chord** instead, using the spaces after it when there's room so the rest of the line stays put.
- **Edit ▸ Insert ▸ Scale** opens Scales: **Insert Into Editor** (As A Picture or As Tab) puts the scale where your cursor was.
- **Edit ▸ Section ▸** (or the **Section** dropdown on the formatting toolbar, before the font) puts a section label on its own line at the cursor, like Ultimate Guitar: **[Intro]**, **[Verse]**, **[Verse #]** (the next verse number in your notes: [Verse 2], [Verse 3] …), **[Chorus]**, and also [Pre-Chorus], [Bridge], [Solo], [Outro]. Putting in a verse label numbers the verses again in order (the one you put in gets its place, and the ones after it move up); so does **Insert ▸ Verse** (a copy of a verse).
- A section label can have a **comment** after it on the same line: *[Verse 2] softly, fingerpicked*. The whole line stays bold; the comment is set in the chord lines' font once you move off the line.
- **[Chords]** (also in that list) puts a picture of every chord in the song at the top of your notes, under a **[Chords]** label, five to a row. You can also type **[Chords]** on a line of its own anywhere and press **Enter**: the pictures go under it. Each chord is its own picture, so you can move it, copy it, delete it, or put lines between them like any other picture; one Undo takes them all out again. They print and save to PDF too. (They're a snapshot: add [Chords] again after you change the song's chords.)
- **Edit ▸ From Another Video ▸** copies from another of your saved songs, at your cursor: **Chorus ▸** (its chorus), **Verses ▸** (all its verses; your verses are numbered in order again) or **Everything ▸** (all its notes; its title stays with it). Each lists the songs that have one. Nothing changes in that song; Undo takes the copy out again.
- **Edit ▸ Insert ▸ Lick** opens **Library ▸ Licks** to put a lick in at your cursor.
- **Edit ▸ Renumber Verses** (also in the Section dropdown) numbers every verse label from the top: [Verse 1], [Verse 2] … Unnumbered ones ([Verse]) and wrongly numbered ones are fixed. One Undo puts them back.
- **Edit ▸ Transformations ▸ Lowercase · Uppercase · Capitalize** change the selected text, or all your notes when nothing is selected (the menu says which). Bold, colors and the rest stay as they are. Chord lines and tab lines keep their case, because chord names depend on it (Am is not AM). Capitalize makes the first letter of each word a capital and the rest small. Each one is a single Undo.
- **Edit ▸ Insert ▸ Loop ▸** a saved loop of this video, **Tab ▸** a saved tab of this song, and **Strum ▸** a saved strum pattern. Each is greyed out when there is nothing to insert.
- Right-click in the notes: **My YouTube Guitar Companion ▸ Insert Chord · Insert Loop ▸ · Insert Tab ▸** (the same three). Chrome groups an extension's right-click items under its name.
- The **Section** dropdown has the same **Insert** items under its own **Insert** heading, after the section labels and [Chords].
- **Tools:** Loops (opens its controls), Metronome, Tuner and Mic Tuner (each in its own window), Note Finder, and Guess Key. Chords, Scales, Tabs and Strums are under **Library**; Fingerpicking and Licks under **Practice**.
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
- Your songs are safe either way: they're kept in Chrome, and backed up to **Downloads ▸ My-YouTube-Guitar-Companion** by themselves (to get one back, **File ▸ Open** it from that folder).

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
