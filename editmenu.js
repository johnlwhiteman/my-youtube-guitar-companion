/* My YouTube Guitar Companion · the Edit menu, in order
 *
 * Several parts of the companion add to the Edit menu. This puts what they add in order,
 * under headers, so it reads as one menu:
 *
 *   Select All · Find… · Find and Replace…
 *   Insert ▸   Chord · Lick · Scale · Strum ▸ · Tab ▸   (MORE: Chorus · Verse ▸ · Loop ▸ ·
 *              Song Details · Page Break · Captions/Subtitles)
 *   Section ▸  [Intro] [Verse #] [Chorus] …
 *   From Another Video ▸   Chorus ▸ · Verses ▸ · Everything ▸   (each: the songs)
 *   FORMAT   Lines Between · Tidy · Transformations · Renumber Verses · Keep Sections Intact
 * (Key Guesser is under Tools.)
 *
 * Loaded last (its builder runs after all the others).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const label = (x) => { const s = x.querySelector('span:not(.hint)'); return (s ? s.textContent : x.textContent).trim(); };
  const rename = (x, text) => { const s = x.querySelector('span:not(.hint)'); if (s) s.textContent = text; return x; };
  const header = (text) => { const g = document.createElement('div'); g.className = 'menu-group'; g.textContent = text; g.setAttribute('role', 'presentation'); return g; };
  const INSERT_MAIN = [/^Chord$/, /^Lick$/, /^Scale$/, /^Strum$/, /^Tab$/];
  const INSERT_MORE = [[/^Chorus$/, 'This Song’s Chorus'], [/^Verse$/, 'This Song’s Verse'], /^Loop$/, /^Song Details$/, [/^Insert Page Break$/, 'Page Break'], [/^Insert Captions\/Subtitles$/, 'Captions/Subtitles']];
  const GROUPS = [
    ['Format', [/^Lines Between$/, /^Tidy$/, /^Transformations$/, /^Renumber Verses$/, /^Keep Sections Intact$/]],
  ];
  const ICON = {
    insert: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  };
  const prev = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prev) prev(menu);
    const pool = [...menu.children].filter((x) => x.classList.contains('menu-item'));
    const take = (re, insertOnly) => {
      const k = pool.findIndex((x) => re.test(label(x)) && (!insertOnly || x.dataset.insert === '1' || /^Insert /.test(label(x))));
      return k < 0 ? null : pool.splice(k, 1)[0];
    };
    const takeAll = (list, insertOnly) => list.map((spec) => {
      const [re, as] = Array.isArray(spec) ? spec : [spec, null];
      const x = take(re, insertOnly);
      return x && as ? rename(x, as) : x;
    }).filter(Boolean);
    menu.textContent = '';
    // Select All · Find · Find and Replace
    menu.append(...takeAll([/^Select All$/, /^Find…$/, /^Find and Replace…$/]));
    // Insert ▸ (the things you make in the editors first; the rest under More)
    const main = takeAll(INSERT_MAIN, true), more = takeAll(INSERT_MORE, true);
    const section = take(/^Section$/, true);
    const other = take(/^From Another Video$/, true);
    if (menu.children.length) menu.appendChild(E.sep());
    if (main.length || more.length) {
      menu.appendChild(E.item({
        html: `${ICON.insert}<span>Insert</span>`,
        sub: (m) => {
          m.append(...main);
          if (more.length) m.append(header('More'), ...more);
        },
      }));
    }
    if (section) menu.appendChild(section);
    if (other) menu.appendChild(other);
    GROUPS.forEach(([title, list]) => {
      const found = takeAll(list);
      if (!found.length) return;
      menu.append(header(title), ...found);
    });
    const kg = take(/^Key Guesser$/);                         // (on Tools, not here)
    void kg;
    if (pool.length) menu.append(E.sep(), ...pool);           // anything else, at the end
  };

  // No doubled lines: a separator at the start or end of a menu, or right after another
  // separator or a header, is taken out (View, File and Edit).
  function tidySeps(menu) {
    const kids = () => [...menu.children];
    let again = true;
    while (again) {
      again = false;
      const k = kids();
      for (let i = 0; i < k.length; i++) {
        const x = k[i];
        if (!x.classList.contains('menu-sep')) continue;
        const before = k[i - 1], after = k[i + 1];
        if (!before || !after || before.classList.contains('menu-sep') || before.classList.contains('menu-group') || after.classList.contains('menu-sep') || after.classList.contains('menu-group')) { x.remove(); again = true; break; }
      }
    }
  }
  ['viewMenu', 'fileMenu', 'editMenu'].forEach((id) => {
    const p = E.builders[id];
    E.builders[id] = (menu) => { if (p) p(menu); tidySeps(menu); };
  });
})();
