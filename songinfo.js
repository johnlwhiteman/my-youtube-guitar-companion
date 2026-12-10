/* My YouTube Guitar Companion · Notes ▸ Song Notes
 *
 * Per video: My Notes (anything you like), and your links, each with a label
 * of your choosing (Lesson, Tabs, Cover … or your own) and a description.
 * Click a link to open it in a new window; the Notes menu lists them too.
 * Saved as you type, as info:<videoId> (older details kept); included in
 * File ▸ Export / Import and removed with the video.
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
    const out = { style: x.style === 'mla' ? 'mla' : 'apa', notes: String(x.notes || '').slice(0, 20000) };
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
        url, title: clean(s.title).slice(0, 400), author: clean(s.author).slice(0, 300), site: clean(s.site).slice(0, 200),
        published: clean(s.published).slice(0, 10), accessed: clean(s.accessed).slice(0, 10),
        label: clean(s.label).slice(0, 40),       // Lesson, Cover, Version … or anything you like
      };
    }).filter(Boolean);
    return out;
  }

  window.FretSongInfo = { fromUrl, cleanInfo };

  // ===========================================================================
  // The window: My Notes, and your links (a label, a link and a few words each)
  // ===========================================================================
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  const LINK_ICON = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  // A few labels to pick from; type any other you like
  const LABELS = ['Lesson', 'Tabs', 'Chords', 'Cover', 'Live', 'Original', 'Acoustic', 'Backing track', 'Lyrics', 'Other'];
  /** Open a link in a window of its own (a new tab if that isn't possible). */
  function openLink(url) {
    if (!/^https?:\/\//i.test(url || '')) return;
    E.closeMenus();
    try {
      if (window.chrome && chrome.windows && chrome.windows.create) { chrome.windows.create({ url, focused: true }); return; }
    } catch (_) {}
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  const overlay = h('div', 'cl-overlay si-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win si-win" role="dialog" aria-modal="true" aria-label="Song Notes" tabindex="-1">
      <div class="cl-head">
        <span class="cl-title">${ICON}Song Notes</span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="si-body">
        <section class="si-sec">
          <h3>My Notes</h3>
          <textarea class="si-notes" rows="6" placeholder="Anything about this song: where you heard it, who to ask, what to practise next…"></textarea>
        </section>
        <section class="si-sec">
          <h3>Links</h3>
          <ul class="si-links"></ul>
          <form class="si-add" autocomplete="off">
            <input class="si-in si-newlabel" type="text" list="si-labels" maxlength="40" placeholder="Label" aria-label="Label (pick one or type your own)" title="Pick a label or type your own" spellcheck="false">
            <input class="si-in si-url" type="text" placeholder="Paste a link" aria-label="Link" spellcheck="false">
            <input class="si-in si-desc" type="text" maxlength="200" placeholder="Description (optional)" aria-label="Description">
            <button class="cl-btn primary small" type="submit">Add</button>
          </form>
          <datalist id="si-labels">${LABELS.map((l) => `<option value="${l}">`).join('')}</datalist>
        </section>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (sel) => overlay.querySelector(sel);

  let info = cleanInfo({});        // stored as before (info:<videoId>); a link's description is its title
  let vid = null;
  let editing = null;              // id of the link being edited
  let menuInfo = null;             // this video's Song Notes, for the Notes menu (drawn at once)
  const key = () => `info:${vid}`;
  let saveTimer = 0;
  function save() { menuInfo = info; clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (vid) E.store.set({ [key()]: info }).catch(() => {}); }, 300); }
  async function load(id) {
    vid = id;
    info = cleanInfo({});
    if (!id) return;
    try { const r = await E.store.get(`info:${id}`); info = cleanInfo(r && r[`info:${id}`]); } catch (_) {}
  }
  // A YouTube link's title, for a description you didn't write (best effort)
  async function youtubeTitle(id) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: ctrl.signal, credentials: 'omit' });
      return r.ok ? clean((await r.json()).title) : '';
    } catch (_) { return ''; } finally { clearTimeout(t); }
  }
  const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

  // ----- Drawing the links -----
  function renderLinks() {
    const list = $o('.si-links');
    list.textContent = '';
    if (!info.sources.length) { list.appendChild(h('li', 'si-none', 'No links yet. Add a lesson, a tab, a cover … below.')); return; }
    info.sources.forEach((src) => {
      const li = h('li', 'si-link-row');
      if (editing === src.id) { li.classList.add('editing'); li.appendChild(editRow(src)); list.appendChild(li); return; }
      li.appendChild(h('span', `si-chip${src.label ? '' : ' none'}`, src.label || 'Link'));
      const main = h('div', 'si-link-main');
      const a = h('a', 'si-link', src.title || shortUrl(src.url));
      a.href = src.url; a.title = `Open in a new window: ${src.url}`;
      a.addEventListener('click', (e) => { e.preventDefault(); openLink(src.url); });
      main.appendChild(a);
      if (src.title) main.appendChild(h('span', 'si-url-small', shortUrl(src.url)));
      li.appendChild(main);
      const acts = h('span', 'si-acts');
      const btn = (html, title, fn, cls = '') => { const b = h('button', `si-act ${cls}`); b.type = 'button'; b.title = title; b.innerHTML = html; b.addEventListener('click', fn); acts.appendChild(b); };
      btn(`${LINK_ICON}<span>Open</span>`, 'Open in a new window', () => openLink(src.url), 'open');
      btn('<span>Edit</span>', 'Change the label, link or description', () => { editing = src.id; renderLinks(); const f = list.querySelector('.editing input'); if (f) f.focus(); });
      btn('×', 'Remove this link', () => { info.sources = info.sources.filter((x) => x.id !== src.id); save(); renderLinks(); }, 'del');
      li.appendChild(acts);
      list.appendChild(li);
    });
  }
  function editRow(src) {
    const f = h('form', 'si-add si-editrow');
    f.autocomplete = 'off';
    const inp = (cls, val, ph, extra = {}) => { const i = h('input', `si-in ${cls}`); i.type = 'text'; i.value = val || ''; i.placeholder = ph; Object.assign(i, extra); f.appendChild(i); return i; };
    const lab = inp('si-newlabel', src.label, 'Label', { maxLength: 40 }); lab.setAttribute('list', 'si-labels');
    const url = inp('si-url', src.url, 'Link');
    const desc = inp('si-desc', src.title, 'Description (optional)', { maxLength: 200 });
    const ok = h('button', 'cl-btn primary small', 'Done'); ok.type = 'submit';
    const cancel = h('button', 'cl-btn small', 'Cancel'); cancel.type = 'button';
    f.append(ok, cancel);
    cancel.addEventListener('click', () => { editing = null; renderLinks(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = fromUrl(url.value);
      if (!u) { E.toast('That doesn’t look like a web link.', true); url.focus(); return; }
      Object.assign(src, { url: u.url, kind: u.kind, site: u.site, label: lab.value.trim().slice(0, 40), title: desc.value.trim().slice(0, 200) });
      editing = null; save(); renderLinks();
    });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editing = null; renderLinks(); } });
    return f;
  }

  // ----- Adding a link -----
  async function addLink() {
    const u = fromUrl($o('.si-url').value);
    if (!u) { E.toast('Paste a web link first.', true); $o('.si-url').focus(); return; }
    const src = { id: newId(), kind: u.kind, url: u.url, title: $o('.si-desc').value.trim().slice(0, 200), author: '', site: u.site, published: '', accessed: today(), label: $o('.si-newlabel').value.trim().slice(0, 40) };
    info.sources.push(src);
    ['.si-url', '.si-desc', '.si-newlabel'].forEach((s2) => { $o(s2).value = ''; });
    save(); renderLinks();
    $o('.si-newlabel').focus();
    // a YouTube link with no description: use the video's title
    if (!src.title && u.youtubeId) {
      const t = await youtubeTitle(u.youtubeId);
      if (t && !src.title) { src.title = t.slice(0, 200); save(); if (!overlay.hidden && editing !== src.id) renderLinks(); }
    }
  }
  $o('.si-add').addEventListener('submit', (e) => { e.preventDefault(); addLink(); });
  $o('.si-notes').addEventListener('input', () => { info.notes = $o('.si-notes').value; save(); });

  // ----- Open / close -----
  async function open() {
    E.closeMenus();
    const id = E.getVideo();
    if (!id) { E.toast('Open a YouTube video first.', true); return; }
    await load(id);
    editing = null;
    overlay.hidden = false;
    $o('.si-notes').value = info.notes;
    renderLinks();
    $o('.si-notes').focus();
  }
  function close() {
    overlay.hidden = true;
    editing = null;
    clearTimeout(saveTimer);
    if (vid) E.store.set({ [key()]: info }).catch(() => {});
    menuInfo = info;
  }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  E.onVideo((id) => { if (!overlay.hidden) { if (id) open(); else close(); } });

  // ----- The Notes menu (between Tools and Help): Song Notes…, then this song's links -----
  async function loadMenuInfo() {
    const id = E.getVideo();
    menuInfo = null;
    if (!id) return;
    try { const r = await E.store.get(`info:${id}`); if (E.getVideo() === id) menuInfo = cleanInfo(r && r[`info:${id}`]); } catch (_) {}
  }
  E.onVideo(loadMenuInfo);
  loadMenuInfo();
  E.builders.notesMenu = (menu) => {
    menu.appendChild(E.item({ html: `${ICON}<span>Song Notes…</span>`, disabled: !E.getVideo(), onPick: open }));
    const links = ((menuInfo && menuInfo.sources) || []).filter((x) => x.url);
    menu.appendChild(E.sep());
    const g = h('div', 'menu-group', 'Links');
    g.setAttribute('role', 'presentation');
    menu.appendChild(g);
    if (!links.length) {
      menu.appendChild(E.item({ html: `<span>${E.getVideo() ? 'No links yet: add them in Song Notes' : 'Open a video first'}</span>`, disabled: true }));
      return;
    }
    links.forEach((x) => {
      const it = E.item({ html: `${LINK_ICON}<span class="si-mlabel">${esc(x.label || 'Link')}</span><span class="si-mname">${esc(x.title || shortUrl(x.url))}</span>`, onPick: () => openLink(x.url) });
      it.title = `Open in a new window: ${x.url}`;
      menu.appendChild(it);
    });
  };
  window.FretSongInfo.open = open;
})();
