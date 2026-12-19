/* My YouTube Guitar Companion · Tools ▸ Circle of Fifths
 *
 * The 12 major keys round the outside, their relative minors inside, and the key
 * signature (how many sharps or flats) by each. Click a key: its scale, key signature
 * and chords (I ii iii IV V vi vii°), with the chords that go together lit up on the
 * circle. Hear the scale or I–IV–V–I, click a chord to hear it, or put the key's
 * chords in your notes. How To Use It explains what the circle is for.
 */
(() => {
  'use strict';
  const E = window.FretEditor, C = window.FretChords;
  if (!E || !C) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const sound = () => (window.FretStrums && window.FretStrums.sound) || null;
  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const pretty = (s) => s.replace(/#/g, '♯').replace(/b(?=$|[^a-z])/g, '♭');

  // clockwise from the top: each step is up a fifth (one more sharp, or one less flat)
  const MAJ = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MIN = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const SIG = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];          // + sharps, − flats
  const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'], FLATS = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
  const LETTERS = 'CDEFGAB', NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pcOf = (n) => (NAT[n[0]] + (n.includes('♯') ? 1 : 0) - (n.includes('♭') ? 1 : 0) + 12) % 12;
  const IV = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const QUAL = { major: ['', 'm', 'm', '', '', 'm', 'dim'], minor: ['m', 'dim', '', 'm', 'm', '', ''] };
  const ROMAN = { major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] };
  // the scale spelled with one of each letter
  function spell(root, mode) {
    const L = LETTERS.indexOf(root[0]), rpc = pcOf(root);
    return IV[mode].map((x, i) => {
      const letter = LETTERS[(L + i) % 7];
      let d = ((rpc + x) - NAT[letter] + 24) % 12; if (d > 6) d -= 12;
      return letter + (d === 2 ? '𝄪' : d === 1 ? '♯' : d === -1 ? '♭' : d === -2 ? '♭♭' : '');
    });
  }

  // ----- The window -----
  const ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21"/></svg>';
  const ov = h('div', 'cl-overlay fd-overlay cf-overlay');
  ov.hidden = true;
  ov.innerHTML = `<div class="cl-win fd-win cf-win" role="dialog" aria-modal="true" aria-label="Circle of Fifths">
    <div class="cl-head"><span class="cl-title">${ICON}Circle of Fifths</span><button class="icon-btn cl-close" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fd-body">
      <div class="cf-main"><div class="cf-wheel"></div><div class="cf-info"></div></div>
      <details class="cf-help"><summary>How To Use It</summary><div class="cf-helpbody"></div></details>
    </div></div>`;
  document.body.appendChild(ov);
  const $ = (s) => ov.querySelector(s);
  let sel = { k: 0, minor: false };              // k: the place on the circle

  // How To Use It: what a fifth is, why it's a circle, and what to do with it
  const STEP = (x) => `<span class="cf-k">${x}</span>`;
  const HELP_HTML = `
    <div class="cf-hintro">
      <div class="cf-hblock">
        <h4><span class="cf-hn">1</span>What’s a fifth?</h4>
        <p>Count up the scale from any note, five letters including the first: ${STEP('C')} D E F ${STEP('G')}. G is the <b>fifth</b> of C. On the guitar it’s <b>7 frets</b> up the same string (or one string over, two frets up: the top note of a power chord).</p>
        <p>Two notes a fifth apart sound like they belong together, more than any other pair. That pull is what the circle is built on.</p>
      </div>
      <div class="cf-hblock">
        <h4><span class="cf-hn">2</span>Why a circle?</h4>
        <p>Start on C and keep going up a fifth: ${['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].map(STEP).join(' → ')} → ${STEP('C')}. After 12 steps you’re back where you began, having met every key once, so the line closes into a ring.</p>
        <p>Each step <b>clockwise</b> adds <b>one sharp</b> to the key. Each step <b>counter-clockwise</b> (up a fourth) adds <b>one flat</b>. At the bottom, F♯ and G♭ are the same key spelled two ways.</p>
      </div>
    </div>
    <h4 class="cf-hsub">Reading it</h4>
    <ul class="cf-hlist">
      <li><b>Outside ring:</b> the 12 major keys. <b>Inside ring:</b> each one’s <b>relative minor</b>, which uses exactly the same notes and chords (C major and A minor). Only the home chord, where the song feels finished, is different.</li>
      <li><b>Small numbers</b> by the middle: how many sharps (♯) or flats (♭) the key has. Click a key and the panel lists which notes they are.</li>
      <li><b>Blue:</b> the key you picked, darker; the six chords that belong to it, lighter.</li>
    </ul>
    <h4 class="cf-hsub">What to do with it</h4>
    <div class="cf-hgrid">
      <div class="cf-hcard"><b>Chords that go together</b><p>A key, its two neighbours and the three minors under them are the key’s six main chords: in G, that’s <b>G C D</b> and <b>Em Am Bm</b>. Most pop, rock, folk and country songs use only these. Click a chord in the panel to hear it.</p></div>
      <div class="cf-hcard"><b>Find a song’s key</b><p>Look up the song’s chords on the circle: they’ll sit side by side in one spot. The one in the middle, or the chord the song keeps coming back to, is usually the key. <b>Use This Song’s Key</b> works it out from the chords in your notes.</p></div>
      <div class="cf-hcard"><b>Write and jam</b><p>The strongest move in music is one step clockwise and back: V to I (D to G in G). Try I–IV–V (G C D), I–V–vi–IV (G D Em C) or ii–V–I (Am D G). The <b>Common</b> buttons play them in the key you picked.</p></div>
      <div class="cf-hcard"><b>Change key (transpose)</b><p>Keep the numbers, move the letters: I–IV–V in G is G C D; in A it’s A D E. Turn the whole circle the same number of steps and every chord comes with it. A capo does it on the guitar: capo 2 on G shapes sounds in A.</p></div>
      <div class="cf-hcard"><b>Solo over it</b><p>The key’s scale (in the panel) holds the safe notes. The relative minor’s pentatonic fits the major key too: <b>A minor pentatonic</b> over a song in C.</p></div>
      <div class="cf-hcard"><b>Key signatures</b><p>The sharps always come in the order <b>F C G D A E B</b> and the flats in the reverse, <b>B E A D G C F</b>. A key with 2 sharps (D) has the first two: F♯ and C♯.</p></div>
    </div>`;
  $('.cf-helpbody').innerHTML = HELP_HTML;

  // ----- The circle -----
  function wheel() {
    const S = 400, c = S / 2, rO = 190, rM = 128, rI = 78, rC = 40;
    // the six chords of the key: majors at k-1, k, k+1 and the minors under them (A minor shares C's)
    const key6 = new Set([(sel.k + 11) % 12, sel.k, (sel.k + 1) % 12]);
    const seg = (r1, r2, i) => {
      const a1 = ((i - 0.5) * 30 - 90) * Math.PI / 180, a2 = ((i + 0.5) * 30 - 90) * Math.PI / 180;
      const p = (r, a) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
      return `M${p(r1, a1)}A${r1} ${r1} 0 0 1 ${p(r1, a2)}L${p(r2, a2)}A${r2} ${r2} 0 0 0 ${p(r2, a1)}Z`;
    };
    const at = (r, i) => { const a = (i * 30 - 90) * Math.PI / 180; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
    const o = [];
    for (let i = 0; i < 12; i++) {
      const inKey = key6.has(i);
      const mOn = !sel.minor && i === sel.k, nOn = sel.minor && i === sel.k;
      o.push(`<path class="cf-seg maj${inKey ? ' inkey' : ''}${mOn ? ' on' : ''}" data-k="${i}" data-m="0" d="${seg(rO, rM, i)}"/>`);
      o.push(`<path class="cf-seg min${inKey ? ' inkey' : ''}${nOn ? ' on' : ''}" data-k="${i}" data-m="1" d="${seg(rM, rI, i)}"/>`);
      const [x1, y1] = at((rO + rM) / 2, i), [x2, y2] = at((rM + rI) / 2, i), [x3, y3] = at((rI + rC) / 2 + 2, i);
      o.push(`<text class="cf-t maj${mOn ? ' on' : ''}" x="${x1}" y="${y1 + (i === 6 ? 3 : 7)}">${MAJ[i]}</text>`);
      if (i === 6) o.push(`<text class="cf-t alt" x="${x1}" y="${y1 + 21}">G♭</text>`);
      o.push(`<text class="cf-t min${nOn ? ' on' : ''}" x="${x2}" y="${y2 + 5}">${MIN[i]}m</text>`);
      const sg = SIG[i];
      o.push(`<text class="cf-t sig" x="${x3}" y="${y3 + 4}">${sg === 0 ? '–' : i === 6 ? '6♯' : `${Math.abs(sg)}${sg > 0 ? '♯' : '♭'}`}</text>`);
    }
    o.push(`<circle class="cf-hub" cx="${c}" cy="${c}" r="${rC - 2}"/>`);
    o.push(`<text class="cf-t hub" x="${c}" y="${c + 5}">${sel.minor ? `${MIN[sel.k]}m` : MAJ[sel.k]}</text>`);
    const box = $('.cf-wheel');
    box.innerHTML = `<svg viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="Circle of Fifths">${o.join('')}</svg>`;
    box.querySelectorAll('.cf-seg').forEach((p) => p.addEventListener('click', () => { sel = { k: +p.dataset.k, minor: p.dataset.m === '1' }; render(); }));
  }

  // ----- The key: signature, scale, chords -----
  function keyInfo() {
    const mode = sel.minor ? 'minor' : 'major';
    const root = sel.minor ? MIN[sel.k] : MAJ[sel.k];
    const sg = SIG[sel.k];
    const notes = spell(root, mode);
    const chords = notes.map((n, i) => n + QUAL[mode][i]);
    return { mode, root, sg, notes, chords, roman: ROMAN[mode], name: `${root} ${mode === 'major' ? 'Major' : 'Minor'}` };
  }
  const soundName = (ch) => { const m = /^([A-G](?:𝄪|♯|♭♭|♭)?)(.*)$/.exec(ch); return m ? SHARP[pcOf(m[1].replace('𝄪', '♯♯'))] + (m[2] === 'dim' ? 'dim' : m[2]) : ch; };
  function playChord(ch, t) { const s = sound(); if (!s) return; s.chord(soundName(ch), t == null ? s.start() + 0.05 : t, 'D', 1, 0.3); }
  function playScale() {
    const s = sound(); if (!s) return;
    const k = keyInfo(); const r = pcOf(k.root); const base = 48 + r;
    let t = s.start() + 0.05;
    [...IV[k.mode], 12].forEach((x) => { s.note(base + x, t, 0.55, 0.9); t += 0.36; });
  }
  function playProg() {
    const s = sound(); if (!s) return;
    const k = keyInfo(); let t = s.start() + 0.05;
    [0, 3, 4, 0].forEach((d) => { playChord(k.chords[d], t); t += 1.1; });
  }
  function info() {
    const k = keyInfo();
    const box = $('.cf-info');
    box.textContent = '';
    box.appendChild(h('div', 'cf-name', k.name));
    const sigNotes = k.sg > 0 ? SHARPS.slice(0, k.sg).map((x) => `${x}♯`) : k.sg < 0 ? FLATS.slice(0, -k.sg).map((x) => `${x}♭`) : [];
    const sigTxt = k.sg === 0 ? 'No sharps or flats' : `${Math.abs(k.sg)} ${k.sg > 0 ? 'sharp' : 'flat'}${Math.abs(k.sg) > 1 ? 's' : ''}: ${sigNotes.join(' ')}`;
    const rel = sel.minor ? `${MAJ[sel.k]} Major` : `${MIN[sel.k]} Minor`;
    const row = (lbl, val) => { const r = h('div', 'cf-row'); r.append(h('span', 'fd-lbl', lbl), h('span', 'cf-val', val)); box.appendChild(r); return r; };
    row('Key Signature', sigTxt + (sel.k === 6 ? (sel.minor ? ' (or E♭ minor: 6 flats)' : ' (or G♭ major: 6 flats)') : ''));
    row('Scale', k.notes.join('  '));
    const relRow = row('Relative', '');
    const relBtn = h('button', 'cf-link', rel); relBtn.type = 'button'; relBtn.title = 'Same notes and chords; go to it';
    relBtn.addEventListener('click', () => { sel = { k: sel.k, minor: !sel.minor }; render(); });
    relRow.querySelector('.cf-val').appendChild(relBtn);
    const nb = row('Neighbours', '');
    const left = (sel.k + 11) % 12, right = (sel.k + 1) % 12;
    [[left, 'IV side (one flat more)'], [right, 'V side (one sharp more)']].forEach(([i, t]) => {
      const b = h('button', 'cf-link', sel.minor ? `${MIN[i]}m` : MAJ[i]); b.type = 'button'; b.title = t;
      b.addEventListener('click', () => { sel = { k: i, minor: sel.minor }; render(); });
      nb.querySelector('.cf-val').appendChild(b);
    });
    box.appendChild(h('div', 'fd-lbl cf-chlbl', 'Chords In This Key (click to hear)'));
    const grid = h('div', 'cf-chords');
    k.chords.forEach((ch, i) => {
      const b = h('button', `cf-chord${i === 0 ? ' home' : ''}`);
      b.type = 'button';
      b.append(h('span', 'cf-rn', k.roman[i]), h('span', 'cf-cn', ch));
      b.addEventListener('click', () => playChord(ch));
      grid.appendChild(b);
    });
    box.appendChild(grid);
    const pr = sel.minor
      ? [['i–iv–v', [0, 3, 4]], ['i–VI–III–VII', [0, 5, 2, 6]], ['i–VII–VI–VII', [0, 6, 5, 6]]]
      : [['I–IV–V', [0, 3, 4]], ['I–V–vi–IV', [0, 4, 5, 3]], ['ii–V–I', [1, 4, 0]], ['I–vi–IV–V', [0, 5, 3, 4]]];
    const pBox = h('div', 'cf-progs');
    pBox.appendChild(h('span', 'fd-lbl', 'Common'));
    pr.forEach(([lbl, ds]) => {
      const b = h('button', 'cf-prog'); b.type = 'button';
      b.innerHTML = `<b>${lbl}</b> ${ds.map((d) => k.chords[d]).join(' ')}`;
      b.title = 'Hear it';
      b.addEventListener('click', () => { const s = sound(); if (!s) return; let t = s.start() + 0.05; ds.forEach((d) => { playChord(k.chords[d], t); t += 1.1; }); });
      pBox.appendChild(b);
    });
    box.appendChild(pBox);
    const acts = h('div', 'fd-row cf-acts');
    const btn = (label, title, fn, primary) => { const b = h('button', `tn-btn${primary ? ' primary' : ''}`, label); b.type = 'button'; b.title = title; b.addEventListener('click', fn); acts.appendChild(b); return b; };
    btn('▶ Scale', 'Hear the scale', playScale, true);
    btn(sel.minor ? '▶ i–iv–v–i' : '▶ I–IV–V–I', 'Hear the key', playProg);
    const songKey = btn('Use This Song’s Key', 'Find the key from the chords in your notes', () => {
      const g = C.guessKey && C.guessKey();
      if (!g) { E.toast('No chords in your notes yet.'); return; }
      const minor = g.key.mode === 'minor';
      const list = minor ? MIN : MAJ;
      const k2 = list.findIndex((n) => pcOf(n) === g.key.tonic);
      if (k2 >= 0) { sel = { k: k2, minor }; render(); E.toast(`This song looks like ${pretty(g.key.name)}`); }
    });
    songKey.disabled = !(C.songChords && C.songChords().length);
    btn('Insert Into Editor', 'Put this key and its chords in your notes, where your cursor was', () => {
      close();
      E.insertLines([`[${k.name} · ${k.chords.map((c, i) => `${k.roman[i]} ${c}`).join(' · ')}]`, ''], E.caretRange());
      E.toast(`${k.name} inserted`);
    });
    if (window.FretStrums && window.FretStrums.volumeControl) acts.appendChild(window.FretStrums.volumeControl());
    box.appendChild(acts);
  }
  function render() { wheel(); info(); }

  function open() {
    E.closeMenus();
    ov.hidden = false;
    render();
    $('.cl-close').focus();
  }
  function close() { const s = sound(); if (s) s.stop(); ov.hidden = true; }
  $('.cl-close').addEventListener('click', close);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  ov.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); sel = { k: (sel.k + (e.key === 'ArrowRight' ? 1 : 11)) % 12, minor: sel.minor }; render(); }
  });

  // Tools ▸ Circle of Fifths (after the Note Finder)
  const prev = E.builders.toolsMenu;
  E.builders.toolsMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON}<span>Circle of Fifths</span>`, onPick: open });
    const after = [...menu.children].find((x) => /Note Finder/.test(x.textContent));
    if (after && after.nextSibling) menu.insertBefore(it, after.nextSibling); else menu.appendChild(it);
  };
  window.FretCircle = { open, close, spell };
})();
