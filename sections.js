/* My YouTube Guitar Companion · song sections, for keeping each one on one page.
 *
 * A song section starts at a label line ([Verse 1], [Chorus], Chorus:, (Bridge) …)
 * and runs to the next label, a page break or a heading. Lines before any label are
 * grouped verse by verse (up to an empty line). A chord line always goes with the
 * line under it. Used by Print, Preview, Save ▸ PDF and Save ▸ Word Document.
 */
(() => {
  'use strict';
  const BRACKET_RE = /^\s*\[[^\]]{1,40}\](?:\s.*)?$/;            // [Verse 1] (a comment may follow)
  // Chorus · Verse 2 · Chorus: · (Bridge) · Chorus x2 · Verse II — a label on its own, not a lyric
  const NAMED_RE = /^\s*[[(]?\s*(intro|verse|pre[- ]?chorus|post[- ]?chorus|chorus|bridge|solo|guitar solo|outro|interlude|instrumental|hook|refrain|coda|tag|breakdown|ending|middle 8|riff)(\s*\d+|\s+[ivx]+)?\s*[\])]?\s*:?\s*(\(?\s*[x×]\s*\d+\s*\)?|\(?\s*\d+\s*[x×]\s*\)?)?\s*$/i;
  const text = (b) => (b.textContent || '').replace(/ /g, ' ');
  const isHead = (b) => /^H[1-6]$/.test(b.tagName);
  const isBreak = (b) => b.tagName === 'HR';
  const isBlank = (b) => !isHead(b) && !isBreak(b) && !text(b).trim() && !(b.querySelector && b.querySelector('img, hr'));
  const isLabel = (b) => !isHead(b) && !isBreak(b) && (
    (b.classList && b.classList.contains('fn-section')) || (!(b.querySelector && b.querySelector('img')) && (BRACKET_RE.test(text(b)) || NAMED_RE.test(text(b)))));
  const isChordLine = (b) => b.classList && b.classList.contains('fn-chordline');

  /** The song sections of the notes in root, as lists of its child blocks. */
  function groups(root) {
    const out = [];
    let cur = null, labelled = false;
    const close = () => {
      if (cur) { while (cur.length && isBlank(cur[cur.length - 1])) cur.pop(); if (cur.length) out.push(cur); }
      cur = null; labelled = false;
    };
    for (const b of root.children) {
      if (isBreak(b) || isHead(b)) { close(); continue; }
      if (isLabel(b)) { close(); cur = [b]; labelled = true; continue; }
      if (isBlank(b)) {
        if (!labelled) close();                        // before any label: a verse ends at an empty line
        else if (cur) cur.push(b);
        continue;
      }
      if (!cur) cur = [];
      cur.push(b);
    }
    close();
    return out;
  }
  /** Just the chord lines with the line under them (when sections may split). */
  function pairs(root) {
    return [...root.children].filter(isChordLine).map((c) => [c, c.nextElementSibling]).filter(([, n]) => n && !isBreak(n) && !isHead(n));
  }
  /** keep = true: whole sections; false: only chord + lyric pairs. */
  const blocksToKeep = (root, keep) => (keep ? groups(root) : pairs(root));

  window.FretSections = { groups, pairs, blocksToKeep, isLabel, isBlank };
})();
