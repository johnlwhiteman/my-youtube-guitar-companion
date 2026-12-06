/* My YouTube Guitar Companion · Tools ▸ Guess Lyrics
 *
 * Reads the video's closed captions or subtitles (page-bridge.js gets them from
 * YouTube's player, content.js passes them along) and turns them into lyric
 * lines in the notes, ready for a chord line above each one.
 *
 * Captions someone wrote are used before auto-generated ones. Sound labels
 * like [Music] and ♪ are dropped, lines are split at pauses in the singing,
 * longer pauses start a new verse, and a block that comes back is marked as
 * the chorus. It's a guess: check it against the song.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;

  const ICON = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4M13 10h4M7 14h7M16 14h1"/></svg>';
  const TIMEOUT = 25000;

  // ---------------------------------------------------------------------------
  // Asking the YouTube page for the captions
  // ---------------------------------------------------------------------------
  const pending = new Map();
  if (E.DOCKED) {
    window.addEventListener('message', (e) => {
      if (e.source !== window.parent || e.origin !== E.PARENT_ORIGIN) return;
      const d = e.data || {};
      if (d.mygc !== 'captions' || typeof d.reqId !== 'string') return;
      const done = pending.get(d.reqId);
      if (done) { pending.delete(d.reqId); done(d.result); }
    });
  }
  function requestCaptions(videoId) {
    if (!E.hasChrome) return Promise.resolve({ ok: false, reason: 'error' });
    if (!E.DOCKED) {
      const msg = { type: 'mygc:toTab', tabId: E.getTabId(), msg: { type: 'mygc:captions', videoId } };
      return Promise.race([
        chrome.runtime.sendMessage(msg).catch(() => null),
        new Promise((r) => setTimeout(() => r({ ok: false, reason: 'timeout' }), TIMEOUT)),
      ]).then((r) => (r && typeof r === 'object' && 'ok' in r ? r : { ok: false, reason: 'notab' }));
    }
    return new Promise((resolve) => {
      const reqId = Math.random().toString(36).slice(2);
      const timer = setTimeout(() => { pending.delete(reqId); resolve({ ok: false, reason: 'timeout' }); }, TIMEOUT);
      pending.set(reqId, (r) => { clearTimeout(timer); resolve(r || { ok: false, reason: 'error' }); });
      E.toParent({ mygc: 'captions', reqId, videoId });
    });
  }

  // ---------------------------------------------------------------------------
  // Captions → lyric lines
  // ---------------------------------------------------------------------------
  // Sound labels and other things that aren't sung.
  const NOISE = /\[[^\]]*\]|\((?:music|instrumental|applause|laughter|cheering|cheers|inaudible|singing|vocalizing|humming|guitar|drums|piano|intro|outro)[^)]*\)/gi;
  function cleanText(s) {
    return String(s)
      .replace(NOISE, ' ')
      .replace(/[♪♫♬♩🎵🎶]/g, ' ')
      .replace(/^\s*(>>|-|–|—)\s*/g, '')        // speaker changes
      .replace(/\s+/g, ' ')
      .trim();
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, '').replace(/\s+/g, ' ').trim();

  // Each line: { text, t (start ms), e (end ms) }
  function linesFromWritten(cues) {
    const out = [];
    for (const c of cues) {
      const parts = c.segs.map((s) => s.s).join('').split(/\n+/).map(cleanText).filter(Boolean);
      const end = c.t + (c.d || 0);
      parts.forEach((text) => out.push({ text, t: c.t, e: end || c.t + 2000 }));
    }
    return out;
  }
  // Auto-generated captions come word by word: put the words back into lines
  // at the pauses.
  function linesFromAuto(cues) {
    const words = [];
    for (const c of cues) for (const s of c.segs) {
      const w = cleanText(s.s);
      if (w) words.push({ w, t: s.t });
    }
    const out = [];
    let cur = null;
    words.forEach((x, i) => {
      const next = words[i + 1];
      if (!cur) cur = { words: [], t: x.t, e: x.t };
      cur.words.push(x.w);
      cur.e = x.t + 400;
      const len = cur.words.join(' ').length;
      const gap = next ? next.t - x.t : Infinity;
      if (gap > 1100 || (len > 34 && gap > 350) || len > 46) {
        out.push({ text: cur.words.join(' '), t: cur.t, e: cur.e });
        cur = null;
      }
    });
    return out;
  }

  function guessLyrics(result) {
    let lines = result.auto ? linesFromAuto(result.cues) : linesFromWritten(result.cues);
    // Rolling captions repeat the line before: drop exact repeats that follow at once.
    lines = lines.filter((l, i) => !(i && plain(l.text) === plain(lines[i - 1].text) && l.t - lines[i - 1].e < 1500));
    if (!lines.length) return null;

    // Verses: a long pause (or a much longer one than usual) starts a new block.
    const gaps = lines.slice(1).map((l, i) => Math.max(0, l.t - lines[i].e)).sort((a, b) => a - b);
    const typical = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
    const breakAt = Math.max(3500, typical * 4);
    const blocks = [];
    lines.forEach((l, i) => {
      if (!i || l.t - lines[i - 1].e > breakAt) blocks.push([]);
      blocks[blocks.length - 1].push(cap(l.text));
    });

    // A block of two or more lines that comes back is the chorus.
    const key = (b) => b.map(plain).join('|');
    const counts = new Map();
    blocks.forEach((b) => { if (b.length > 1) counts.set(key(b), (counts.get(key(b)) || 0) + 1); });
    const chorusKey = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1])[0];
    const labelled = !!chorusKey;
    let verse = 0;
    const out = [];
    blocks.forEach((b) => {
      if (out.length) out.push('');
      if (labelled) out.push(key(b) === chorusKey[0] ? '[Chorus]' : `[Verse ${++verse}]`);
      out.push(...b);
    });
    return { lines: out, count: lines.length };
  }

  // ---------------------------------------------------------------------------
  // Tools ▸ Guess Lyrics
  // ---------------------------------------------------------------------------
  let busy = false;
  const REASONS = {
    none: 'Unable to find lyrics.',
    blocked: 'YouTube didn’t share the captions. Turn on CC in the player once, then try again.',
    timeout: 'YouTube took too long to answer. Try again in a moment.',
    novideo: 'Open a YouTube video first.',
    notab: 'The YouTube tab isn’t answering. Reload it and try again.',
    error: 'Couldn’t read the captions. Reload the YouTube tab and try again.',
  };
  async function guess() {
    E.closeMenus();
    if (busy) return;
    const videoId = E.getVideo();
    if (!videoId) { E.toast(REASONS.novideo, true); return; }
    const where = E.caretRange();
    busy = true;
    E.toast('Looking for captions…');
    let result;
    try { result = await requestCaptions(videoId); } finally { busy = false; }
    if (E.getVideo() !== videoId) return;          // switched videos meanwhile
    if (!result || !result.ok) { E.toast(REASONS[result && result.reason] || REASONS.error, true); return; }
    const lyr = guessLyrics(result);
    if (!lyr) { E.toast(REASONS.none, true); return; }   // captions with only [Music] and the like
    // Section labels are short ([...] up to 40 characters), so the track's name goes in the message.
    E.insertLines(['[Lyrics (guessed from captions)]', '', ...lyr.lines, ''], where);
    const from = result.name || result.lang || (result.auto ? 'auto-generated' : 'captions');
    E.toast(`Added ${lyr.count} lyric line${lyr.count === 1 ? '' : 's'} from ${from}`);
  }

  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    menu.append(E.sep(), E.item({ html: `${ICON}<span>Guess Lyrics</span>`, disabled: !E.getVideo(), onPick: guess }));
  };

  window.FretLyrics = { guess, guessLyrics };
})();
