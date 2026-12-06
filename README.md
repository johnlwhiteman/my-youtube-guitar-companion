# My YouTube Guitar Companion

<img src="icons/icon128.png" alt="" width="96" align="right">

A Chrome extension for learning guitar, bass and ukulele from YouTube. Loop and slow down any part of a song, write chords over lyrics, and use the built-in tabs, metronome and tuner. Notes are saved per video.

> **Disclaimer:** This is a personal project. It is **not supported**, comes with no warranty, and may stop working if YouTube or Chrome change. **Use it at your own risk.**

## How to use it

1. **Install:** download or clone this repo, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose this folder.
2. **Open a song on YouTube** and click the lucky-cat icon in Chrome's toolbar. The companion opens beside the video (docked, or in its own window).
3. **Take notes:** type chords on one line and the lyrics under it, or use **Tools ▸ Guess Lyrics** to pull them from the video's captions.
4. **Loop a part:** press **Set A** and **Set B**, then **Play**. Change **Speed** to slow it down without changing the pitch.
5. **Keep time:** open **Metronome**, then **Tap** along or **Guess** the BPM. Each loop can keep its own tempo.
6. **Tune up:** **Tools ▸ Tuner** plays each string of your tuning.
7. **Save:** click **Save**. Everything is kept per video. **File ▸ Export** backs it all up to one file.

Press **F1** in the app for the full guide ([HELP.md](HELP.md)).

## Screenshots

| | |
|---|---|
| ![Docked beside a YouTube video](docs/screenshots/docked.png) | ![Chords over lyrics with the Chords toolbox](docs/screenshots/chords.png) |
| Docked beside the video | Chords over lyrics, with chord charts |
| ![Loops and the metronome](docs/screenshots/loops-metronome.png) | ![The tuner](docs/screenshots/tuner.png) |
| A–B loops and the lucky-cat metronome | The tuner |

## Features

- **Notes per video:** chords over lyrics, section labels, fonts, colors, highlighter; save as PDF or print.
- **Loops:** A–B loops, 7–500% speed with pitch kept, delay between loops, speed that rises each loop.
- **Chords, scales and tabs:** chord library and editor, scale library on the fretboard, tab editor; Guitar, Guitar 7, Bass and Ukulele, any tuning, capo.
- **Metronome:** tap tempo, BPM guessing, eight sounds, accents; follows the video's speed.
- **Tuner:** plucked-string or steady-tone reference notes, adjustable A4.
- **Guess Lyrics:** from the video's captions or subtitles.

## Privacy

Everything stays on your computer. Nothing is tracked or uploaded. It only talks to YouTube (video titles, and captions for Guess Lyrics).

## License

MIT, © 2026 John L. Whiteman. See [LICENSE](LICENSE) and [CITATION.cff](CITATION.cff). Uses [pdfmake](https://github.com/bpampuch/pdfmake) (MIT) and fonts under the SIL Open Font License.
