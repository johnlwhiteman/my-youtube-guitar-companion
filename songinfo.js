/* My YouTube Guitar Companion · Notebook (the menu-bar button): each song's own notebook
 *
 * Per song: Notes (a title if you like, and the note: Save Note) and Links (a name:
 * pick Lesson, Tabs, Cover … or type your own, the link and a comment: Save Link).
 * Click a link to open it in a new window; edit or delete any of them. The window also shows when
 * the song was saved and when it was last updated.
 * Saved as you type, as info:<videoId> (older details kept); included in
 * File ▸ Save / Open and removed with the video.
 */
(() => {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

  const SITES = {
    'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'vimeo.com': 'Vimeo', 'wikipedia.org': 'Wikipedia',
    'ultimate-guitar.com': 'Ultimate Guitar', 'songsterr.com': 'Songsterr', 'genius.com': 'Genius', 'spotify.com': 'Spotify',
    'apple.com': 'Apple', 'bandcamp.com': 'Bandcamp', 'soundcloud.com': 'SoundCloud', 'discogs.com': 'Discogs',
    'allmusic.com': 'AllMusic', 'justinguitar.com': 'JustinGuitar', 'guitarworld.com': 'Guitar World', 'rollingstone.com': 'Rolling Stone',
    'reddit.com': 'Reddit', 'chordify.net': 'Chordify', 'tiktok.com': 'TikTok', 'instagram.com': 'Instagram', 'facebook.com': 'Facebook',
  };
  const VIDEO_HOSTS = /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com|dailymotion\.com)$/i;
  function youtubeId(u) {
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com') {
      if (u.pathname === '/watch') return u.searchParams.get('v');
      const m = /^\/(shorts|live|embed)\/([\w-]{6,})/.exec(u.pathname);
      return m ? m[2] : null;
    }
    return null;
  }
  /** A pasted link → { url, kind, site, youtubeId } (null if it isn't a web link). */
  function fromUrl(raw) {
    const s = clean(raw);
    let u;
    try { u = new URL(/^[a-z]+:\/\//i.test(s) ? s : `https://${s}`); } catch (_) { return null; }
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    const host = u.hostname.replace(/^(www|m|en|music)\./i, '');
    const known = Object.keys(SITES).find((k) => host === k || host.endsWith(`.${k}`));
    const site = known ? SITES[known] : host.split('.').slice(-2, -1)[0].replace(/^\w/, (c) => c.toUpperCase());
    return { url: u.href, kind: VIDEO_HOSTS.test(u.hostname) ? 'video' : 'web', site, youtubeId: youtubeId(u) };
  }

  const DIFFICULTY = ['', 'Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert'];
  const FIELDS = [
    ['song', 'Song'], ['artist', 'Artist'], ['album', 'Album'], ['year', 'Year'],
    ['genre', 'Genre'], ['key', 'Key'], ['difficulty', 'Difficulty'], ['tags', 'Tags'],
  ];
  const ID_OK = /^s[\w]{1,24}$/;
  const newId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  // Today on your own calendar (not UTC, which can already be tomorrow)
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /** A stored or restored Song Notes, checked and trimmed. */
  function cleanInfo(x) {
    x = x && typeof x === 'object' ? x : {};
    const out = { style: x.style === 'mla' ? 'mla' : 'apa', notes: String(x.notes || '').slice(0, 20000), doc: String(x.doc || '').replace(/\r/g, '').slice(0, 100000), updated: Number.isFinite(x.updated) ? x.updated : 0 };
    FIELDS.forEach(([k]) => { out[k] = clean(x[k]).slice(0, 200); });
    if (!DIFFICULTY.includes(out.difficulty)) out.difficulty = '';
    const v = x.video && typeof x.video === 'object' ? x.video : null;
    if (v) out.video = { title: clean(v.title).slice(0, 300), channel: clean(v.channel).slice(0, 200), published: clean(v.published).slice(0, 10) };
    out.sources = (Array.isArray(x.sources) ? x.sources : []).slice(0, 100).map((s) => {
      if (!s || typeof s !== 'object') return null;
      const url = clean(s.url).slice(0, 2000);
      if (url && !/^https?:\/\//i.test(url)) return null;
      return {
        id: ID_OK.test(String(s.id || '')) ? String(s.id) : newId(),
        kind: s.kind === 'video' ? 'video' : 'web',
        url, title: url ? clean(s.title).slice(0, 400) : String(s.title ?? '').replace(/\r/g, '').trim().slice(0, 5000),   // a note keeps its lines author: clean(s.author).slice(0, 300), site: clean(s.site).slice(0, 200),
        published: clean(s.published).slice(0, 10), accessed: clean(s.accessed).slice(0, 10),
        label: clean(s.label).slice(0, 80),       // its name: anything you like
        cats: (Array.isArray(s.cats) ? s.cats : []).map((c) => clean(c).slice(0, 30)).filter(Boolean).slice(0, 12),   // its categories: Lesson, Cover …
      };
    }).filter(Boolean);
    // Links from before categories: a name that was one of the categories becomes the category
    out.sources.forEach((s) => { if (s.url && !s.cats.length && OLD_LABELS.includes(s.label)) { s.cats = [s.label]; s.label = ''; } });
    return out;
  }
  const OLD_LABELS = ['Lesson', 'Tabs', 'Chords', 'Cover', 'Live', 'Original', 'Acoustic', 'Backing track', 'Lyrics', 'Other'];

  window.FretSongInfo = { fromUrl, cleanInfo };

  // ===========================================================================
  // The window: when the song was saved and updated, My Notes, and your links
  // ===========================================================================
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  const LINK_ICON = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  // Categories for links: these to start with, plus your own (add, rename or delete them; kept for every song)
  const DEFAULT_CATS = ['Lesson', 'Tabs', 'Chords', 'Cover', 'Live', 'Original', 'Acoustic', 'Backing Track', 'Lyrics', 'Other'];
  let cats = DEFAULT_CATS.slice();
  E.store.get('linkCats').then((r) => { if (r && Array.isArray(r.linkCats)) cats = r.linkCats.map((c) => String(c).trim().slice(0, 30)).filter(Boolean); }).catch(() => {});
  const saveCats = () => E.store.set({ linkCats: cats }).catch(() => {});
  /** Open a link in a window of its own (a new tab if that isn't possible). */
  function openLink(url) {
    if (!/^https?:\/\//i.test(url || '')) return;
    try {
      if (window.chrome && chrome.windows && chrome.windows.create) { chrome.windows.create({ url, focused: true }); return; }
    } catch (_) {}
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  const when = (t) => (t ? new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
  const overlay = h('div', 'cl-overlay si-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win si-win" role="dialog" aria-modal="true" aria-label="Notebook" tabindex="-1">
      <div class="cl-head">
        <span class="cl-title">${ICON}<span class="si-title">Notebook</span></span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="si-body">
        <div class="si-dates"></div>
        <section class="si-sec si-docsec">
          <div class="si-sechead"><h3>Notes</h3><span class="si-grow"></span><span class="si-saved" aria-live="polite"></span></div>
          <textarea class="si-in si-doc" maxlength="100000" placeholder="Write anything about this song: it’s saved as you type." aria-label="Notes" spellcheck="true"></textarea>
        </section>
        <section class="si-sec">
          <div class="si-sechead"><h3>Links</h3></div>
          <ul class="si-list si-links-list"></ul>
          <form class="si-form si-linkform" autocomplete="off">
            <input class="si-in si-l-name" type="text" maxlength="80" placeholder="Name (anything you like)" aria-label="Name" spellcheck="false">
            <input class="si-in si-l-url" type="text" placeholder="Link" aria-label="Link" spellcheck="false">
            <div class="si-cats" role="group" aria-label="Categories"></div>
            <input class="si-in si-l-text" type="text" maxlength="400" placeholder="Comment (optional)" aria-label="Comment (optional)">
            <div class="si-formacts"><button class="cl-btn primary small" type="submit">Save Link</button><button class="cl-btn small si-cancel" type="button">Cancel</button></div>
          </form>
        </section>
      </div>
      <div class="si-foot">
        <label class="tn-opt si-incl" title="Put the links in too, after the notes"><input type="checkbox" class="si-pl" checked><span>Include Links</span></label>
        <button class="cl-btn si-print" type="button" title="Print the notebook">Print</button>
        <span class="si-savewrap"><button class="cl-btn si-save" type="button" aria-haspopup="menu" title="Save the notebook as a file">Save As ▾</button>
          <span class="si-savemenu" role="menu" hidden><button type="button" data-k="pdf" role="menuitem">PDF (.pdf)</button><button type="button" data-k="docx" role="menuitem">Word (.docx)</button><button type="button" data-k="txt" role="menuitem">Text (.txt)</button></span></span>
        <span class="si-grow"></span><button class="cl-btn si-closebtn" type="button">Close</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (sel) => overlay.querySelector(sel);

  let info = cleanInfo({});        // stored as before (info:<videoId>): entries in .sources (a link has a url; a note doesn't)
  let vid = null;
  let editing = null;              // id of the entry being edited (in its form)
  let confirmDel = null;           // id of the entry asking "Delete?"
  let saved = { savedAt: 0, notesUpdated: 0 };
  const key = () => `info:${vid}`;
  let saveTimer = 0;
  function save() {
    info.updated = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { if (vid) E.store.set({ [key()]: info }).catch(() => {}); }, 200);
    window.dispatchEvent(new Event('mygc:song-saved'));   // (saves the video too, if it isn't yet)
    renderDates();
  }
  async function load(id) {
    vid = id;
    info = cleanInfo({});
    saved = { savedAt: 0, notesUpdated: 0 };
    if (!id) return;
    try {
      const r = await E.store.get([`info:${id}`, 'videos', `notes:${id}`]);
      info = cleanInfo(r && r[`info:${id}`]);
      const v = r && r.videos && r.videos[id];
      saved = { savedAt: (v && v.savedAt) || 0, notesUpdated: (r && r[`notes:${id}`] && r[`notes:${id}`].updated) || 0, title: (v && v.title) || '' };
    } catch (_) {}
    // One document now: the old "My Notes" box and any separate notes go into it, in order
    const olds = info.sources.filter((x) => !x.url);
    if ((info.notes && info.notes.trim()) || olds.length) {
      const parts = [];
      if (info.notes && info.notes.trim()) parts.push(info.notes.trim());
      olds.forEach((x) => { const t = [x.label && x.label !== 'My Notes' ? x.label : '', x.title || ''].filter((v) => v.trim()).join('\n'); if (t) parts.push(t); });
      info.doc = [info.doc.trim(), ...parts].filter(Boolean).join('\n\n').slice(0, 100000);
      info.notes = '';
      info.sources = info.sources.filter((x) => x.url);
      if (vid) E.store.set({ [key()]: info }).catch(() => {});
    }
  }
  function renderDates() {
    const last = Math.max(saved.notesUpdated || 0, info.updated || 0, saved.savedAt || 0);
    $o('.si-dates').innerHTML = [
      saved.savedAt ? `<span><b>Saved</b> ${esc(when(saved.savedAt))}</span>` : '',
      last ? `<span><b>Last updated</b> ${esc(when(last))}</span>` : '',
    ].join('');
  }
  // A YouTube link's title, for a name you didn't write (best effort)
  async function youtubeTitle(id) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: ctrl.signal, credentials: 'omit' });
      return r.ok ? clean((await r.json()).title) : '';
    } catch (_) { return ''; } finally { clearTimeout(t); }
  }
  const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

  // ----- The two lists: notes, and links. Each entry: Edit (in the form below) · Delete -----
  function render() {
    renderList($o('.si-links-list'), info.sources.filter((x) => x.url), true);
    overlay.querySelectorAll('.si-form').forEach((f) => f.classList.toggle('editing', !!editing && f === formFor(editing)));
  }
  const entry = (id) => info.sources.find((x) => x.id === id);
  const formFor = () => $o('.si-linkform');
  function renderList(list, items, links) {
    list.textContent = '';
    list.hidden = !items.length;
    items.forEach((src) => {
      const li = h('li', `si-row${editing === src.id ? ' editing' : ''}`);
      // drag a row (by its handle, or anywhere on it) to put it somewhere else in its list
      li.draggable = true;
      li.dataset.id = src.id;
      li.addEventListener('dragstart', (e) => { if (e.target.closest('a, button, input')) { e.preventDefault(); return; } dragId = src.id; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', src.id); } catch (_) {} });
      li.addEventListener('dragend', () => { dragId = null; li.classList.remove('drag'); list.querySelectorAll('.over-top, .over-bottom').forEach((x) => x.classList.remove('over-top', 'over-bottom')); });
      li.addEventListener('dragover', (e) => {
        const d = dragId && entry(dragId);
        if (!d || dragId === src.id || !!d.url !== !!src.url) return;      // notes with notes, links with links
        e.preventDefault();
        const r = li.getBoundingClientRect(), below = e.clientY > r.top + r.height / 2;
        li.classList.toggle('over-bottom', below); li.classList.toggle('over-top', !below);
      });
      li.addEventListener('dragleave', () => li.classList.remove('over-top', 'over-bottom'));
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        const below = li.classList.contains('over-bottom');
        li.classList.remove('over-top', 'over-bottom');
        move(dragId, src.id, below);
      });
      const grip = h('span', 'si-grip', '⋮⋮'); grip.title = 'Drag to move';
      li.appendChild(grip);
      const main = h('div', 'si-row-main');
      if (links) {
        const a = h('a', 'si-link', src.label || src.site || shortUrl(src.url));
        a.href = src.url; a.title = `Open in a new window: ${src.url}`;
        a.addEventListener('click', (e) => { e.preventDefault(); openLink(src.url); });
        const top = h('div', 'si-linkhead');
        top.appendChild(a);
        (src.cats || []).forEach((c) => top.appendChild(h('span', 'si-catchip', c)));
        main.appendChild(top);
        main.appendChild(h('span', 'si-url-small', shortUrl(src.url)));
      } else if (src.label) main.appendChild(h('span', 'si-name', src.label));
      if (src.title) main.appendChild(h(links ? 'span' : 'div', links ? 'si-comment' : 'si-notetext', src.title));
      li.appendChild(main);
      const acts = h('span', 'si-acts');
      const btn = (html, title, fn, cls = '') => { const b = h('button', `si-act ${cls}`); b.type = 'button'; b.title = title; b.innerHTML = html; b.addEventListener('click', fn); acts.appendChild(b); };
      if (confirmDel === src.id) {
        acts.appendChild(h('span', 'si-ask', links ? 'Delete this link?' : 'Delete this note?'));
        btn('<span>Delete</span>', 'Delete it', () => { info.sources = info.sources.filter((x) => x.id !== src.id); confirmDel = null; if (editing === src.id) cancel(formFor(src.id)); save(); render(); }, 'del-yes');
        btn('<span>Keep</span>', 'Keep it', () => { confirmDel = null; render(); });
      } else {
        if (links) btn(`${LINK_ICON}<span>Open</span>`, 'Open in a new window', () => openLink(src.url), 'open');
        btn('<span>Edit</span>', 'Change it (in the form below)', () => startEdit(src));
        btn('<span>Delete</span>', 'Delete', () => { confirmDel = src.id; render(); }, 'del');
      }
      li.appendChild(acts);
      list.appendChild(li);
    });
  }
  // ----- Move (drag) -----
  let dragId = null;
  function move(id, beforeId, after) {
    const from = info.sources.findIndex((x) => x.id === id);
    if (from < 0 || id === beforeId) return;
    const [x] = info.sources.splice(from, 1);
    let to = info.sources.findIndex((y) => y.id === beforeId);
    if (to < 0) { info.sources.splice(from, 0, x); return; }
    if (after) to++;
    info.sources.splice(to, 0, x);
    save(); render();
  }
  // Print Notebook: the song's title, the notes, and the links if you like, printed or as a PDF / Word file
  function sheet(withLinks) {
    const title = $o('.si-title').textContent.replace(/^Notebook\s*·\s*/, '') || 'Notebook';
    const root = document.createElement('div');
    root.className = 'si-sheet';
    const add = (tag, text, cls) => { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = text; root.appendChild(el); return el; };
    add('h1', title);
    const doc = (info.doc || '').replace(/\s+$/, '');
    if (doc) { add('h2', 'Notes'); doc.split('\n').forEach((line) => { const p = add('p', line || ' '); if (!line) p.innerHTML = '<br>'; }); }
    const links = info.sources.filter((x) => x.url);
    if (withLinks && links.length) {
      add('h2', 'Links');
      links.forEach((x) => { add('p', `${x.label || x.site || shortUrl(x.url)}${x.cats && x.cats.length ? ` (${x.cats.join(', ')})` : ''}${x.title ? ` · ${x.title}` : ''}`, 'si-sheet-link'); add('p', x.url, 'si-sheet-url'); });
    }
    return { root, title };
  }
  function printOut(withLinks) {
    const { root, title } = sheet(withLinks);
    const css = 'body{font:12pt/1.5 Georgia,serif;margin:18mm;color:#111}h1{font:700 20pt system-ui,sans-serif;margin:0 0 4mm}h2{font:700 13pt system-ui,sans-serif;margin:7mm 0 2mm;border-bottom:1px solid #999}p{margin:0;white-space:pre-wrap}.si-sheet-link{font-weight:700;margin-top:3mm}.si-sheet-url{font:10pt monospace;color:#333;word-break:break-all}';
    const fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    const d = fr.contentDocument;
    d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${root.innerHTML}</body></html>`); d.close();
    setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (_) {} setTimeout(() => fr.remove(), 1500); }, 120);
  }
  async function saveAs(kind, withLinks) {
    const { root, title } = sheet(withLinks);
    root.style.cssText = 'position:fixed;left:-10000px;top:0;width:700px';
    document.body.appendChild(root);
    try {
      if (kind === 'pdf' && window.FretPDF) {
        const name = window.FretPDF.fileName(`${title} Notebook`);
        const handle = await window.FretPDF.pickSaveLocation(name);
        if (handle === false) return;
        E.toast('Creating the PDF…');
        const blob = await window.FretPDF.build(root, { title: `${title} · Notebook`, keep: false });
        const savedAs = await window.FretPDF.save(blob, name, handle);
        E.toast(`Saved ${savedAs}`);
      } else if (kind === 'docx' && window.FretDocx) {
        await window.FretDocx.save(root, `${title} Notebook`);
      }
    } catch (e) { E.toast(`Couldn’t save it: ${e.message}`, true); } finally { root.remove(); }
  }
  // Plain text: the title, the notes, the links
  async function saveText(withLinks) {
    const title = $o('.si-title').textContent.replace(/^Notebook\s*·\s*/, '') || 'Notebook';
    const links = info.sources.filter((x) => x.url);
    const txt = [title, '', (info.doc || '').replace(/\s+$/, ''), ...(withLinks && links.length ? ['', 'Links', ...links.map((x) => `${x.label || x.site || shortUrl(x.url)}${x.cats && x.cats.length ? ` (${x.cats.join(', ')})` : ''}${x.title ? ` · ${x.title}` : ''}\n${x.url}`)] : [])].join('\n').replace(/\n/g, '\r\n') + '\r\n';
    const name = `${title.replace(/[\\/:*?"<>|#&'%]+/g, ' ').trim().replace(/[\s-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'Song'}-Notebook.txt`;
    const blob = new Blob([txt], { type: 'text/plain' });
    try {
      if (window.showSaveFilePicker) {
        try {
          const hd = await window.showSaveFilePicker({ id: 'mygc-notebook', suggestedName: name, types: [{ description: 'Text (.txt)', accept: { 'text/plain': ['.txt'] } }] });
          const w = await hd.createWritable(); await w.write(blob); await w.close(); E.toast(`Saved ${hd.name}`); return;
        } catch (e) { if (e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob);
      await chrome.downloads.download({ url, filename: name, saveAs: true, conflictAction: 'uniquify' });
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { E.toast(`Couldn’t save it: ${e.message}`, true); }
  }
  const withLinks = () => $o('.si-pl').checked && info.sources.some((x) => x.url);
  $o('.si-print').addEventListener('click', () => printOut(withLinks()));
  const saveMenu = $o('.si-savemenu');
  const hideSave = () => { saveMenu.hidden = true; document.removeEventListener('mousedown', outSave, true); };
  const outSave = (e) => { if (!e.target.closest('.si-savewrap')) hideSave(); };
  $o('.si-save').addEventListener('click', () => { if (!saveMenu.hidden) return hideSave(); saveMenu.hidden = false; document.addEventListener('mousedown', outSave, true); });
  saveMenu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    hideSave();
    const wl = withLinks();
    if (b.dataset.k === 'txt') saveText(wl); else saveAs(b.dataset.k, wl);
  });

  // ----- Categories in the link form: tick any number; + to add your own; Edit Categories to rename or delete -----
  let picked = new Set(), managing = false;
  function renderCats() {
    const box = $o('.si-cats');
    box.textContent = '';
    box.appendChild(h('span', 'si-catlbl', 'Categories'));
    // ones on links that aren't in the list (deleted or from elsewhere) still show while picked
    const list = [...cats, ...[...picked].filter((c) => !cats.includes(c))];
    list.forEach((c) => {
      const on = picked.has(c);
      const chip = h('span', `si-cat${on ? ' on' : ''}${managing ? ' managing' : ''}`);
      const b = h('button', 'si-cat-name', c);
      b.type = 'button';
      b.setAttribute('aria-pressed', on);
      b.title = managing ? 'Rename it' : on ? 'Click to take this category off' : 'Click to add this category';
      b.addEventListener('click', () => {
        if (managing) return renameCat(c, chip);
        if (picked.has(c)) picked.delete(c); else picked.add(c);
        renderCats();
      });
      chip.appendChild(b);
      if (managing && cats.includes(c)) {
        const del = h('button', 'si-cat-del', '✕');
        del.type = 'button'; del.title = `Delete “${c}” from the list (links keep it)`;
        del.addEventListener('click', () => { cats = cats.filter((x) => x !== c); saveCats(); renderCats(); });
        chip.appendChild(del);
      }
      box.appendChild(chip);
    });
    const add = h('button', 'si-cat-add', '+ Category');
    add.type = 'button'; add.title = 'Add a category of your own';
    add.addEventListener('click', () => addCat(add));
    const man = h('button', 'si-cat-manage', managing ? 'Done' : 'Edit Categories');
    man.type = 'button'; man.title = managing ? 'Back to picking' : 'Rename or delete categories';
    man.addEventListener('click', () => { managing = !managing; renderCats(); });
    box.append(add, man);
  }
  function inlineInput(anchor, value, done) {
    const inp = h('input', 'si-in si-cat-input');
    inp.type = 'text'; inp.maxLength = 30; inp.value = value; inp.placeholder = 'Category';
    anchor.replaceWith(inp);
    inp.focus(); inp.select();
    let fin = false;
    const finish = (ok) => { if (fin) return; fin = true; const v = inp.value.trim().replace(/\s+/g, ' ').slice(0, 30); done(ok && v ? v : null); renderCats(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    inp.addEventListener('blur', () => finish(true));
  }
  function addCat(anchor) {
    inlineInput(anchor, '', (v) => {
      if (!v) return;
      const same = cats.find((c) => c.toLowerCase() === v.toLowerCase());
      if (!same) { cats.push(v); saveCats(); }
      picked.add(same || v);
    });
  }
  function renameCat(old, chip) {
    inlineInput(chip, old, (v) => {
      if (!v || v === old) return;
      if (cats.some((c) => c !== old && c.toLowerCase() === v.toLowerCase())) { E.toast(`There's already a “${v}”`, true); return; }
      cats = cats.map((c) => (c === old ? v : c)); saveCats();
      if (picked.delete(old)) picked.add(v);
      // this song's links follow the new name
      let n = 0;
      info.sources.forEach((s2) => { if (s2.cats && s2.cats.includes(old)) { s2.cats = s2.cats.map((c) => (c === old ? v : c)); n++; } });
      if (n) { save(); render(); }
    });
  }

  // Edit: the entry goes into its form; Save Note / Save Link keeps the change, Cancel doesn't
  function startEdit(src) {
    confirmDel = null;
    clearForm($o('.si-linkform'));
    editing = src.id;
    $o('.si-l-name').value = src.label; $o('.si-l-url').value = src.url; $o('.si-l-text').value = src.title;
    picked = new Set(src.cats || []); managing = false; renderCats();
    $o('.si-l-name').focus();
    render();
    formFor(src.id).scrollIntoView({ block: 'nearest' });
  }
  function clearForm(f) { f.querySelectorAll('input, textarea').forEach((i) => { i.value = ''; }); picked = new Set(); managing = false; renderCats(); }
  function cancel(f) {
    clearForm(f);
    if (editing && formFor(editing) === f) editing = null;
    render();
  }
  overlay.querySelectorAll('.si-cancel').forEach((b) => b.addEventListener('click', () => cancel(b.closest('form'))));

  // The notes: one document, saved as you type
  let docT = 0;
  $o('.si-doc').addEventListener('input', () => {
    info.doc = $o('.si-doc').value.replace(/\r/g, '').slice(0, 100000);
    $o('.si-saved').textContent = '';
    clearTimeout(docT);
    docT = setTimeout(() => { save(); $o('.si-saved').textContent = 'Saved'; }, 400);
  });
  // Save Link
  $o('.si-linkform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = fromUrl($o('.si-l-url').value);
    if (!u) { E.toast('That doesn’t look like a web link.', true); $o('.si-l-url').focus(); return; }
    const name = $o('.si-l-name').value.trim().slice(0, 80), text = $o('.si-l-text').value.trim().slice(0, 400);
    const old = editing && entry(editing) && entry(editing).url ? entry(editing) : null;
    let src = old;
    const cs = [...picked].slice(0, 12);
    if (old) Object.assign(old, { url: u.url, kind: u.kind, site: u.site, label: name, title: text, cats: cs });
    else { src = { id: newId(), kind: u.kind, url: u.url, title: text, author: '', site: u.site, published: '', accessed: today(), label: name, cats: cs }; info.sources.push(src); }
    editing = null; clearForm($o('.si-linkform')); save(); render();
    // a YouTube link with no name: use the video's title
    if (!src.label && u.youtubeId) {
      const t = await youtubeTitle(u.youtubeId);
      if (t && !src.label) { src.label = t.slice(0, 80); save(); if (!overlay.hidden) render(); }
    }
  });

  // ----- Open / close -----
  async function open() {
    E.closeMenus();
    const id = E.getVideo();
    if (!id) return;
    await load(id);
    editing = null; confirmDel = null;
    overlay.querySelectorAll('.si-form').forEach(clearForm);
    overlay.hidden = false;
    $o('.si-title').textContent = `Notebook${saved.title || E.getTitle() ? ` · ${saved.title || E.getTitle()}` : ''}`;
    $o('.si-title').title = $o('.si-title').textContent;
    renderDates();
    render();
    $o('.si-doc').value = info.doc || '';
    picked = new Set(); managing = false; renderCats();
    $o('.si-saved').textContent = '';
    $o('.si-pl').disabled = !info.sources.some((x) => x.url);
    $o('.si-doc').focus();
  }
  function close() {
    overlay.hidden = true;
    editing = null; confirmDel = null;
    clearTimeout(saveTimer);
    if (docT) { clearTimeout(docT); docT = 0; info.doc = $o('.si-doc').value.replace(/\r/g, '').slice(0, 100000); info.updated = Date.now(); }
    if (vid) E.store.set({ [key()]: info }).catch(() => {});
  }
  $o('.cl-close').addEventListener('click', close);
  $o('.si-closebtn').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  E.onVideo((id) => { if (!overlay.hidden) { if (id) open(); else close(); } });

  // ----- Notebook (on the menu bar): a menu with Editor, then this song's saved links -----
  let menuLinks = [];          // the links of the song you're on
  let menuFor = null;
  async function loadMenuLinks(id) {
    menuFor = id || null;
    if (!id) { menuLinks = []; return; }
    try {
      const r = await E.store.get(`info:${id}`);
      if (menuFor !== id) return;
      menuLinks = cleanInfo(r && r[`info:${id}`]).sources.filter((x) => x.url);
    } catch (_) { menuLinks = []; }
  }
  E.onVideo((id) => { loadMenuLinks(id); });
  loadMenuLinks(E.getVideo());
  const linkName = (x) => {
    if (x.label) return x.label;
    try { return new URL(x.url).hostname.replace(/^www\./, ''); } catch (_) { return x.url; }
  };
  E.builders.notebookMenu = (menu) => {
    const id = E.getVideo();
    if (vid === id && info) menuLinks = info.sources.filter((x) => x.url);   // what you just changed
    menu.appendChild(E.item({
      html: `<span>Editor</span>`,
      hint: id ? '' : 'Open a video first',
      disabled: !id,
      onPick: () => { E.closeMenus(); open(); },
    }));
    const g = document.createElement('div');
    g.className = 'menu-group';
    g.textContent = 'Links';
    menu.appendChild(g);
    if (!id || !menuLinks.length) {
      const empty = document.createElement('div');
      empty.className = 'menu-item lp-empty';
      empty.textContent = id ? 'No links saved yet (add them in the Editor)' : 'No song open';
      menu.appendChild(empty);
      return;
    }
    menuLinks.forEach((x) => {
      const it = E.item({
        html: `<span class="nb-linkname">${esc(linkName(x))}</span>`,
        hint: (x.cats || []).join(', '),
        onPick: () => { E.closeMenus(); openLink(x.url); },
      });
      it.title = x.title ? `${x.url}\n${x.title}` : x.url;
      menu.appendChild(it);
    });
  };
  const btn = document.getElementById('notesBtn');
  if (btn) btn.title = 'Notebook: the Editor for this song’s notes and links, and the saved links';
  window.FretSongInfo.open = open;
})();
