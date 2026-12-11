# 🎸 My YouTube Guitar Companion

<img src="icons/icon128.png" alt="" width="96" align="right">

**Learn songs from YouTube, right beside the video.** Loop the hard part, slow it down, write the chords over the lyrics, and keep the chords, tabs and strum patterns for each song in one place. Made for guitar, bass and ukulele.

> **Disclaimer:** This is a personal project. It is **not supported**, comes with no warranty, and may stop working if YouTube or Chrome change. **Use it at your own risk.**

## ✨ What it does

- 🔁 **Looper:** A–B loops, 7–500% speed with the pitch kept, a pause between loops, and speed that climbs each time round.
- 📝 **Your notes:** chords over lyrics, section labels ([Intro], [Verse 2], [Chorus]), fonts, colors, highlighter. Saved for each video, printable as PDF.
- 💬 **Captions as lyrics:** drop the video's captions or subtitles into your notes as lyric lines.
- 🎼 **Chord Editor:** a big chord library with every fingering, plus your own shapes. Any tuning, any capo.
- 🌈 **Scale Editor:** scales and modes on the fretboard, by position, with the tab underneath.
- 🎚️ **Tab Editor:** write riffs and solos as tab, with bends, slides and hammer-ons. Export to Guitar Pro.
- ↕️ **Strum Editor:** strum patterns as counts with arrows *and* as music notation. Type a pattern like `D DU -U DU` and both follow. 30+ presets you can hear before you pick one, accents, mutes and rests.
- 🐱 **Metronome:** a lucky cat that waves on the beat. Tap or let it guess the BPM, and it follows the video's speed.
- 🎯 **Tuner:** plucked-string or steady-tone notes for guitar, 7-string, bass and ukulele, capo included.
- 🎙️ **Mic Tuner:** tune by listening through your microphone, with a needle and big digital readout, for any instrument and tuning.
- 🔑 **Note Finder:** play any note against the song, or let it play every note in turn, to find the key by ear.
- 🔗 **Song Notes:** your own notes for each song, plus links with your labels (lesson, tabs, cover …) that open in a new window.
- 📺 **Chords on the video:** a small panel over the video with the song's chords and fingerings.
- 💾 **Save, export and import:** a song as PDF or Word, every song to one backup file, and tabs to Guitar Pro (`.gp3`).
- 🛟 **Auto backup:** every song is backed up by itself to your Downloads folder each day (the last 7 days kept), and **File ▸ Recover** brings them back.
- 🎤 **Lyrics only:** hide the chords with one click, and space the lyrics one or two lines apart.
- 🖨️ **Ready to print:** page breaks where you want them (Ctrl+Enter), each song section (verse, chorus …) kept on one page, and **Tidy Up** to clean stray spaces and empty lines.
- 🗝️ **Guess the key:** from the chords in your notes, with what it sounds like with a capo.

![The companion: loops, chords over lyrics and the song's chord charts](docs/screenshots/main.png)

## 🚀 How to use it

1. **Install:** download or clone this repo, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose this folder.
2. **Open a song on YouTube** and click the lucky-cat icon in Chrome's toolbar. The companion opens beside the video.
3. **Take notes:** type chords on one line and the lyrics under it, or use **Edit ▸ Insert Captions/Subtitles**.
4. **Loop a part:** press **Set A** and **Set B**, then **Play**. Lower **Speed** to slow it down without changing the pitch.
5. **Open the tools:** **Edit** has the Chord, Scale, Tab and Strum editors; **Tools** opens Loops, the Metronome, Tuner, Mic Tuner and Note Finder (each in its own little window).
6. **Save:** click **Save** once for a new video; after that, changes save by themselves. **File ▸ Export ▸ All Songs** saves every song to one file (**Import** reads it back); **File ▸ Save** makes a PDF or Word document of a song.

Press **F1** in the app for the full guide ([HELP.md](HELP.md)).

## 📸 A look around

### The editor and the looper
Loops at the top, your notes below. Chord names over the lyrics are found automatically.

<img src="docs/screenshots/editor-looper.png" alt="The looper above the song notes" width="420">

### Chord Editor
Every fingering for a chord, easiest first. Jump between the four editors from the title bar.

![Chord Editor](docs/screenshots/chord-editor.png)

### Scale Editor
Scales and modes across the whole neck or one position at a time, with the tab underneath.

![Scale Editor](docs/screenshots/scale-editor.png)

### Tab Editor
Write tab like text, measure by measure. Insert it into your notes or export it to Guitar Pro.

![Tab Editor](docs/screenshots/tab-editor.png)

### Strum Editor
The counts with arrows above and the same pattern in music notation below. Edit either one and the other follows. Hear it on any chord, at any BPM.

![Strum Editor](docs/screenshots/strum-editor.png)

### Metronome, Tuner and Note Finder
Small windows you can move anywhere and close when you're done.

| 🐱 Metronome | 🎯 Tuner |
|---|---|
| ![Metronome](docs/screenshots/metronome.png) | ![Tuner](docs/screenshots/tuner.png) |

**🔑 Note Finder**

![Note Finder](docs/screenshots/key-finder.png)

## 🔒 Privacy

Everything stays on your computer. Nothing is tracked or uploaded. It only talks to YouTube (video titles and details, and captions for Insert Captions/Subtitles).

## 📄 License

MIT, © 2026 John L. Whiteman. See [LICENSE](LICENSE) and [CITATION.cff](CITATION.cff). Uses [pdfmake](https://github.com/bpampuch/pdfmake) (MIT) and fonts under the SIL Open Font License.
