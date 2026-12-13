/* My YouTube Guitar Companion · the Edit menu, in order
 *
 * Several parts of the companion add to the Edit menu. This puts what they add in order,
 * under headers, so it reads as one menu:
 *
 *   Select All · Find… · Find and Replace…
 *   INSERT   Chord · Loop · Tab · Strum · Chorus · Verse · Song Details · Section ·
 *            Page Break · Captions/Subtitles
 *   FORMAT   Lines Between · Tidy · Transformations · Renumber Verses
 *   SONG     Guess the Key · Keep Sections Intact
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
  const GROUPS = [
    [null, [/^Select All$/, /^Find…$/, /^Find and Replace…$/]],
    ['Insert', [/^Chord$/, /^Scale$/, /^Loop$/, /^Tab$/, /^Strum$/, /^Chorus$/, /^Verse$/, /^Song Details$/, /^Section$/, [/^Insert Page Break$/, 'Page Break'], [/^Insert Captions\/Subtitles$/, 'Captions/Subtitles']]],
    ['Format', [/^Lines Between$/, /^Tidy$/, /^Transformations$/, /^Renumber Verses$/]],
    ['Song', [/^Guess the Key$/, /^Keep Sections Intact$/]],
  ];
  const prev = E.builders.editMenu;
  E.builders.editMenu = (menu) => {
    if (prev) prev(menu);
    const pool = [...menu.children].filter((x) => x.classList.contains('menu-item'));
    const take = (re, insertOnly) => {
      const k = pool.findIndex((x) => re.test(label(x)) && (!insertOnly || x.dataset.insert === '1' || /^Insert /.test(label(x))));
      return k < 0 ? null : pool.splice(k, 1)[0];
    };
    menu.textContent = '';
    GROUPS.forEach(([title, list]) => {
      const found = [];
      list.forEach((spec) => {
        const [re, as] = Array.isArray(spec) ? spec : [spec, null];
        const x = take(re, title === 'Insert');
        if (x) found.push(as ? rename(x, as) : x);
      });
      if (!found.length) return;
      if (title) menu.appendChild(header(title));
      else if (menu.children.length) menu.appendChild(E.sep());
      menu.append(...found);
    });
    if (pool.length) menu.append(E.sep(), ...pool);           // anything else, at the end
  };
})();
