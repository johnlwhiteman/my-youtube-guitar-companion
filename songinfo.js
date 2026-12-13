/* My YouTube Guitar Companion · Notes (the menu-bar button): the Song Notes window
 *
 * Per song: My Notes (comments, anything you like), and Notes & Links: entries with a
 * name (pick Lesson, Tabs, Cover … or type your own), a comment, and a link if you like
 * (a note doesn't need one). Click a link to open it in a new window; edit or delete
 * an entry. The window also shows when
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
    const out = { style: x.style === 'mla' ? 'mla' : 'apa', notes: String(x.notes || '').slice(0, 20000), updated: Number.isFinite(x.updated) ? x.updated : 0 };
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
        label: clean(s.label).slice(0, 80),       // its name: Lesson, Cover … or anything you like
      };
    }).filter(Boolean);
    return out;
  }

  window.FretSongInfo = { fromUrl, cleanInfo };

  // ===========================================================================
  // The window: when the song was saved and updated, My Notes, and your links
  // ===========================================================================
  const E = window.FretEditor;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  const LINK_ICON = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  // Names to pick from; type any other you like
  const LABELS = ['Lesson', 'Tabs', 'Chords', 'Cover', 'Live', 'Original', 'Acoustic', 'Backing track', 'Lyrics', 'Other'];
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
    <div class="cl-win si-win" role="dialog" aria-modal="true" aria-label="Song Notes" tabindex="-1">
      <div class="cl-head">
        <span class="cl-title">${ICON}<span class="si-title">Song Notes</span></span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="si-body">
        <div class="si-dates"></div>
        <section class="si-sec">
          <h3>My Notes</h3>
          <textarea class="si-notes" rows="6" placeholder="Comments, anything about this song: where you heard it, who to ask, what to practise next…"></textarea>
        </section>
        <section class="si-sec">
          <div class="si-sechead"><h3>Notes &amp; Links</h3><span class="si-grow"></span><button class="cl-btn small si-addbtn" type="button" title="Add a note (a link is optional)">+ Add Note</button></div>
          <ul class="si-links"></ul>
          <form class="si-add" autocomplete="off">
            <input class="si-in si-newlabel" type="text" list="si-labels" maxlength="80" placeholder="Name" aria-label="Name (pick one or type your own)" title="A name for the link: pick one or type your own" spellcheck="false">
            <input class="si-in si-desc" type="text" maxlength="300" placeholder="Note" aria-label="Note">
            <input class="si-in si-url" type="text" placeholder="Link (optional)" aria-label="Link (optional)" spellcheck="false">
            <button class="cl-btn primary small" type="submit">Add</button>
          </form>
          <datalist id="si-labels">${LABELS.map((l) => `<option value="${l}">`).join('')}</datalist>
        </section>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (sel) => overlay.querySelector(sel);

  let info = cleanInfo({});        // stored as before (info:<videoId>): a link's name is its label, its comment its title
  let vid = null;
  let editing = null;              // id of the link being edited
  let confirmDel = null;           // id of the link asking "Delete?"
  let saved = { savedAt: 0, notesUpdated: 0 };
  const key = () => `info:${vid}`;
  let saveTimer = 0;
  function save() {
    info.updated = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { if (vid) E.store.set({ [key()]: info }).catch(() => {}); }, 300);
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

  // ----- The links: name (opens it), the link, the comment; Open · Edit · Delete -----
  function renderLinks() {
    const list = $o('.si-links');
    list.textContent = '';
    if (!info.sources.length) { list.appendChild(h('li', 'si-none', 'Nothing yet. Add a note below, with a link to a lesson, a tab, a cover … if you like.')); return; }
    info.sources.forEach((src) => {
      const li = h('li', 'si-link-row');
      if (editing === src.id) { li.classList.add('editing'); li.appendChild(editRow(src)); list.appendChild(li); return; }
      const main = h('div', 'si-link-main');
      if (src.url) {
        const a = h('a', 'si-link', src.label || src.site || shortUrl(src.url));
        a.href = src.url; a.title = `Open in a new window: ${src.url}`;
        a.addEventListener('click', (e) => { e.preventDefault(); openLink(src.url); });
        main.appendChild(a);
        main.appendChild(h('span', 'si-url-small', shortUrl(src.url)));
      } else if (src.label) main.appendChild(h('span', 'si-name', src.label));     // a note without a link
      if (src.title) main.appendChild(h('span', 'si-comment', src.title));
      li.appendChild(main);
      const acts = h('span', 'si-acts');
      const btn = (html, title, fn, cls = '') => { const b = h('button', `si-act ${cls}`); b.type = 'button'; b.title = title; b.innerHTML = html; b.addEventListener('click', fn); acts.appendChild(b); };
      if (confirmDel === src.id) {
        acts.appendChild(h('span', 'si-ask', src.url ? 'Delete this link?' : 'Delete this note?'));
        btn('<span>Delete</span>', 'Delete it', () => { info.sources = info.sources.filter((x) => x.id !== src.id); confirmDel = null; save(); renderLinks(); E.toast(src.url ? 'Link deleted' : 'Note deleted'); }, 'del-yes');
        btn('<span>Keep</span>', 'Keep it', () => { confirmDel = null; renderLinks(); });
      } else {
        if (src.url) btn(`${LINK_ICON}<span>Open</span>`, 'Open in a new window', () => openLink(src.url), 'open');
        btn('<span>Edit</span>', 'Change the name, note or link', () => { editing = src.id; confirmDel = null; renderLinks(); const f = list.querySelector('.editing input'); if (f) f.focus(); });
        btn('<span>Delete</span>', 'Delete this', () => { confirmDel = src.id; renderLinks(); }, 'del');
      }
      li.appendChild(acts);
      list.appendChild(li);
    });
  }
  function editRow(src) {
    const f = h('form', 'si-add si-editrow');
    f.autocomplete = 'off';
    const inp = (cls, val, ph, extra = {}) => { const i = h('input', `si-in ${cls}`); i.type = 'text'; i.value = val || ''; i.placeholder = ph; Object.assign(i, extra); f.appendChild(i); return i; };
    const lab = inp('si-newlabel', src.label, 'Name', { maxLength: 80 }); lab.setAttribute('list', 'si-labels');
    const desc = inp('si-desc', src.title, 'Note', { maxLength: 300 });
    const url = inp('si-url', src.url, 'Link (optional)');
    const ok = h('button', 'cl-btn primary small', 'Done'); ok.type = 'submit';
    const cancel = h('button', 'cl-btn small', 'Cancel'); cancel.type = 'button';
    f.append(ok, cancel);
    cancel.addEventListener('click', () => { editing = null; renderLinks(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = url.value.trim() ? fromUrl(url.value) : { url: '', kind: 'web', site: '' };
      if (!u) { E.toast('That doesn’t look like a web link (or leave it empty).', true); url.focus(); return; }
      if (!u.url && !lab.value.trim() && !desc.value.trim()) { E.toast('Write a name or a note.', true); lab.focus(); return; }
      Object.assign(src, { url: u.url, kind: u.kind, site: u.site, label: lab.value.trim().slice(0, 80), title: desc.value.trim().slice(0, 300) });
      editing = null; save(); renderLinks();
    });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editing = null; renderLinks(); } });
    return f;
  }

  // ----- Adding a link -----
  async function addLink() {
    const raw = $o('.si-url').value.trim();
    const u = raw ? fromUrl(raw) : { url: '', kind: 'web', site: '', youtubeId: null };
    if (!u) { E.toast('That doesn’t look like a web link (or leave it empty for just a note).', true); $o('.si-url').focus(); return; }
    if (!u.url && !$o('.si-newlabel').value.trim() && !$o('.si-desc').value.trim()) { E.toast('Write a note first.', true); $o('.si-desc').focus(); return; }
    const src = { id: newId(), kind: u.kind, url: u.url, title: $o('.si-desc').value.trim().slice(0, 300), author: '', site: u.site, published: '', accessed: today(), label: $o('.si-newlabel').value.trim().slice(0, 80) };
    info.sources.push(src);
    ['.si-url', '.si-desc', '.si-newlabel'].forEach((s2) => { $o(s2).value = ''; });
    save(); renderLinks();
    $o('.si-newlabel').focus();
    // a YouTube link with no name: use the video's title
    if (!src.label && u.youtubeId) {
      const t = await youtubeTitle(u.youtubeId);
      if (t && !src.label) { src.label = t.slice(0, 80); save(); if (!overlay.hidden && editing !== src.id) renderLinks(); }
    }
  }
  $o('.si-add').addEventListener('submit', (e) => { e.preventDefault(); addLink(); });
  $o('.si-addbtn').addEventListener('click', () => { const f = $o('.si-add'); f.scrollIntoView({ block: 'nearest' }); $o('.si-newlabel').focus(); });
  $o('.si-notes').addEventListener('input', () => { info.notes = $o('.si-notes').value; save(); });

  // ----- Open / close -----
  async function open() {
    E.closeMenus();
    const id = E.getVideo();
    if (!id) { E.toast('Open a YouTube video first: Song Notes belong to a song.', true); return; }
    await load(id);
    editing = null; confirmDel = null;
    overlay.hidden = false;
    $o('.si-title').textContent = `Song Notes${saved.title || E.getTitle() ? ` · ${saved.title || E.getTitle()}` : ''}`;
    $o('.si-notes').value = info.notes;
    renderDates();
    renderLinks();
    $o('.si-notes').focus();
  }
  function close() {
    overlay.hidden = true;
    editing = null; confirmDel = null;
    clearTimeout(saveTimer);
    if (vid) E.store.set({ [key()]: info }).catch(() => {});
  }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  E.onVideo((id) => { if (!overlay.hidden) { if (id) open(); else close(); } });

  // ----- Notes (on the menu bar): opens the window straight away (there once a song is open) -----
  const btn = document.getElementById('notesBtn');
  if (btn) {
    btn.removeAttribute('data-menu');
    btn.title = 'Song Notes: your comments and links for this song';
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (!overlay.hidden) close(); else open(); });
    const sync = () => { const off = !E.getVideo(); btn.disabled = off; btn.title = off ? 'Song Notes: open a video first' : 'Song Notes: your comments and links for this song'; };
    E.onVideo(sync);
    sync();
  }
  window.FretSongInfo.open = open;
})();
