/* My YouTube Guitar Companion · File ▸ Song Info
 *
 * Per video: details about the song (artist, album, year, key …), your sources
 * as citations in APA 7 or MLA 9 style (this video first, then any links you
 * paste), and your own notes. Saved as you type, as info:<videoId>; included
 * in Back Up / Restore Backup and removed with the video.
 *
 * YouTube links fill themselves in (title, channel, upload date). Other sites
 * can't be read by the extension, so you type their title and author.
 */
(() => {
  'use strict';

  // ===========================================================================
  // Citations (plain functions, no page needed)
  // ===========================================================================
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MLA_MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  /** 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY' → { y, m (0–11), d } */
  function parseDate(s) {
    const m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(clean(s));
    if (!m) return null;
    const y = +m[1], mo = m[2] ? +m[2] - 1 : null, d = m[3] ? +m[3] : null;
    if (mo != null && (mo < 0 || mo > 11)) return { y, m: null, d: null };
    return { y, m: mo, d: d && d >= 1 && d <= 31 ? d : null };
  }
  const apaDate = (s) => {
    const p = parseDate(s);
    if (!p) return 'n.d.';
    if (p.m == null) return String(p.y);
    return `${p.y}, ${MONTHS[p.m]}${p.d ? ` ${p.d}` : ''}`;
  };
  const mlaDate = (s) => {
    const p = parseDate(s);
    if (!p) return '';
    if (p.m == null) return String(p.y);
    return `${p.d ? `${p.d} ` : ''}${MLA_MONTHS[p.m]} ${p.y}`;
  };
  const endsStop = (s) => /[.?!]$/.test(s);
  const endDot = (s) => (endsStop(s) ? s : `${s}.`);
  const noScheme = (u) => clean(u).replace(/^https?:\/\//i, '');

  /**
   * source: { kind: 'web'|'video', url, title, author, site, published, accessed }
   * → { html, text } in the chosen style. Missing parts are left out the way
   * each style does it (no author: start with the title; no date: n.d. in APA).
   */
  function cite(src, style = 'apa') {
    const url = clean(src.url), title = clean(src.title) || clean(src.url) || 'Untitled', author = clean(src.author);
    const site = clean(src.site) || (src.kind === 'video' ? 'YouTube' : '');
    const I = (s) => [`<i>${esc(s)}</i>`, s];            // italic piece: [html, text]
    const P = (s) => [esc(s), s];                        // plain piece
    const parts = [];
    if (style === 'mla') {
      // MLA 9: Author. "Title." Container, (uploaded by …,) date, URL. Accessed date.
      const quoted = `“${endsStop(title) ? title : `${title}.`}”`;
      if (src.kind === 'video') {
        // A video: no author in front; the channel is "uploaded by".
        parts.push(P(`${quoted} `));
        const tail = [];
        if (author) tail.push(`uploaded by ${author}`);
        if (mlaDate(src.published)) tail.push(mlaDate(src.published));
        if (url) tail.push(noScheme(url));
        parts.push(I(site));
        parts.push(P(tail.length ? `, ${tail.join(', ')}.` : '.'));
      } else {
        if (author) parts.push(P(`${endDot(author)} `));
        parts.push(P(quoted));
        const tail = [];
        if (mlaDate(src.published)) tail.push(mlaDate(src.published));
        if (url) tail.push(noScheme(url));
        if (site) { parts.push(P(' ')); parts.push(I(site)); parts.push(P(tail.length ? `, ${tail.join(', ')}.` : '.')); }
        else if (tail.length) parts.push(P(` ${tail.join(', ')}.`));
      }
      if (mlaDate(src.accessed) && src.kind !== 'video') parts.push(P(` Accessed ${mlaDate(src.accessed)}.`));
    } else {
      // APA 7: Author. (Date). Title [Video]. Site. URL
      const date = `(${apaDate(src.published)}).`;
      const label = src.kind === 'video' ? ' [Video]' : '';
      const close = label || !endsStop(title) ? '.' : '';
      const siteBit = site && site !== author ? ` ${endDot(site)}` : '';
      const urlBit = url ? ` ${url}` : '';
      if (author) {
        parts.push(P(`${endDot(author)} ${date} `));
        parts.push(I(title));
        parts.push(P(`${label}${close}${siteBit}${urlBit}`));
      } else {
        parts.push(I(title));
        parts.push(P(`${label}${close} ${date}${siteBit}${urlBit}`));
      }
    }
    return { html: parts.map((x) => x[0]).join(''), text: parts.map((x) => x[1]).join('') };
  }

  // Known sites, for a nicer site name than the web address.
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
  /** A stored or restored Song Info, checked and trimmed. */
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
      };
    }).filter(Boolean);
    return out;
  }

  window.FretSongInfo = { cite, fromUrl, cleanInfo, apaDate, mlaDate };

  // ===========================================================================
  // The window
  // ===========================================================================
  const E = window.FretEditor;
  const C = window.FretChords;
  if (!E) return;
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  const overlay = h('div', 'cl-overlay si-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cl-win si-win" role="dialog" aria-modal="true" aria-label="Song Info" tabindex="-1">
      <div class="cl-head">
        <span class="cl-title">${ICON}Song Info</span>
        <button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="si-body">
        <section class="si-sec">
          <h3>About the song</h3>
          <div class="si-grid"></div>
          <div class="si-known"></div>
        </section>
        <section class="si-sec">
          <div class="si-sechead">
            <h3>Sources</h3>
            <div class="tn-seg si-style" role="radiogroup" aria-label="Citation style">
              <button type="button" data-style="apa" role="radio" title="APA, 7th edition">APA</button>
              <button type="button" data-style="mla" role="radio" title="MLA, 9th edition">MLA</button>
            </div>
            <span class="si-grow"></span>
            <button type="button" class="cl-btn small si-copyall" title="Copy every citation">Copy all</button>
            <button type="button" class="cl-btn small si-tonotes" title="Put the citations in your notes, under [Sources]">Add to notes</button>
          </div>
          <ol class="si-list"></ol>
          <form class="si-add">
            <input class="si-url" type="text" placeholder="Paste a link (YouTube, a website, an article…)" aria-label="Link to add" spellcheck="false">
            <button class="cl-btn primary small" type="submit">Add</button>
          </form>
        </section>
        <section class="si-sec">
          <h3>My notes</h3>
          <textarea class="si-notes" rows="5" placeholder="Anything about this song: where you heard it, who to ask, what to practise next…"></textarea>
        </section>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const $o = (s) => overlay.querySelector(s);

  let info = cleanInfo({});
  let vid = null;
  let editing = null;          // id of the source being edited
  const key = () => `info:${vid}`;
  let saveTimer = 0;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (vid) E.store.set({ [key()]: info }).catch(() => {}); }, 300); }
  async function load(id) {
    vid = id;
    info = cleanInfo({});
    if (!id) return;
    try { const r = await E.store.get(`info:${id}`); info = cleanInfo(r && r[`info:${id}`]); } catch (_) {}
  }

  // ----- YouTube details (title, channel, upload date) -----
  async function youtubeDetails(id) {
    const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    const out = {};
    const get = async (u, kind) => {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      try {
        const r = await fetch(u, { signal: ctrl.signal, credentials: 'omit' });
        if (!r.ok) return null;
        return kind === 'json' ? await r.json() : await r.text();
      } catch (_) { return null; } finally { clearTimeout(t); }
    };
    const o = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`, 'json');
    if (o) { out.title = clean(o.title); out.channel = clean(o.author_name); }
    const page = await get(watch, 'text');
    if (page) {
      const m = /"(?:publishDate|uploadDate)":"(\d{4}-\d{2}-\d{2})/.exec(page);
      if (m) out.published = m[1];
      if (!out.channel) {
        const c = /"ownerChannelName":"((?:[^"\\]|\\.)*)"/.exec(page);
        if (c) { try { out.channel = JSON.parse(`"${c[1]}"`); } catch (_) {} }
      }
    }
    return out;
  }
  const thisVideo = () => ({
    kind: 'video', url: vid ? `https://www.youtube.com/watch?v=${vid}` : '',
    title: (info.video && info.video.title) || E.getTitle() || '', author: (info.video && info.video.channel) || '',
    site: 'YouTube', published: (info.video && info.video.published) || '',
  });

  // ----- Drawing -----
  function renderFields() {
    const grid = $o('.si-grid');
    grid.textContent = '';
    FIELDS.forEach(([k, label]) => {
      const wrap = h('label', 'si-field');
      wrap.appendChild(h('span', 'si-lbl', label));
      let input;
      if (k === 'difficulty') {
        input = h('select', 'si-input');
        DIFFICULTY.forEach((d) => { const o = h('option', null, d || '—'); o.value = d; input.appendChild(o); });
        input.value = info.difficulty;
        input.addEventListener('change', () => { info.difficulty = input.value; save(); });
      } else {
        input = h('input', 'si-input');
        input.type = 'text';
        input.value = info[k] || '';
        input.placeholder = { song: (info.video && info.video.title) || E.getTitle() || '', key: 'e.g. G major', tags: 'e.g. fingerstyle, 90s', year: 'e.g. 1994' }[k] || '';
        input.addEventListener('input', () => { info[k] = input.value; save(); });
      }
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    renderKnown();
  }
  function renderKnown() {
    const bits = [];
    const v = info.video || {};
    if (v.channel) bits.push(['Channel', v.channel]);
    if (v.published) bits.push(['Published', apaDate(v.published).replace(/^(\d{4}), (.*)$/, '$2, $1')]);
    if (C) {
      const preset = C.tuningPreset ? C.tuningPreset() : null;
      bits.push(['Tuning', (preset && preset.name) || C.stringNames().join(' ')]);
      if (C.getCapo()) bits.push(['Capo', String(C.getCapo())]);
    }
    if (window.FretLoops && window.FretLoops.metro) bits.push(['Tempo', `${window.FretLoops.metro.get().bpm} BPM`]);
    const box = $o('.si-known');
    box.textContent = '';
    bits.forEach(([k, v2]) => { const s = h('span', 'si-fact'); s.append(h('b', null, `${k} `), document.createTextNode(v2)); box.appendChild(s); });
  }
  function citeRow(src, isVideo) {
    const li = h('li', 'si-item');
    const c = cite(src, info.style);
    const text = h('div', 'si-cite');
    text.innerHTML = c.html;                              // built only from escaped pieces
    const tag = h('span', 'si-tag', isVideo ? 'This video' : (src.kind === 'video' ? 'Video' : 'Web page'));
    const acts = h('span', 'si-acts');
    const btn = (label, title, fn, cls = '') => { const b = h('button', `si-act ${cls}`, label); b.type = 'button'; b.title = title; b.addEventListener('click', fn); acts.appendChild(b); return b; };
    btn('Copy', 'Copy this citation', () => copy([cite(isVideo ? thisVideo() : src, info.style)]));
    if (!isVideo) {
      btn('Edit', 'Edit the title, author, date …', () => { editing = editing === src.id ? null : src.id; renderSources(); });
      btn('×', 'Remove', () => { info.sources = info.sources.filter((x) => x.id !== src.id); save(); renderSources(); }, 'del');
    }
    li.append(tag, text, acts);
    if (!isVideo && editing === src.id) li.appendChild(editForm(src, li));
    return li;
  }
  function editForm(src, li) {
    const f = h('div', 'si-edit');
    const row = (k, label, ph, type = 'text') => {
      const w = h('label', 'si-field');
      w.appendChild(h('span', 'si-lbl', label));
      let input;
      if (k === 'kind') {
        input = h('select', 'si-input');
        [['web', 'Web page'], ['video', 'Video']].forEach(([v, t]) => { const o = h('option', null, t); o.value = v; input.appendChild(o); });
      } else { input = h('input', 'si-input'); input.type = type; input.placeholder = ph || ''; }
      input.value = src[k] || '';
      input.addEventListener(k === 'kind' ? 'change' : 'input', () => {
        src[k] = input.value.trim();
        save();
        li.querySelector('.si-cite').innerHTML = cite(src, info.style).html;
        li.querySelector('.si-tag').textContent = src.kind === 'video' ? 'Video' : 'Web page';
      });
      w.appendChild(input);
      f.appendChild(w);
    };
    row('title', 'Title', 'The page or video title');
    row('author', 'Author', 'e.g. Smith, J. (or a channel or group)');
    row('site', 'Site', 'e.g. Ultimate Guitar');
    row('published', 'Published', 'YYYY-MM-DD, or just YYYY');
    row('accessed', 'Accessed', 'YYYY-MM-DD');
    row('kind', 'Type');
    row('url', 'Link', 'https://…', 'url');
    const done = h('button', 'cl-btn small si-done', 'Done');
    done.type = 'button';
    done.addEventListener('click', () => { editing = null; renderSources(); });
    f.appendChild(done);
    return f;
  }
  function renderSources() {
    overlay.querySelectorAll('[data-style]').forEach((b) => { const on = b.dataset.style === info.style; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    const list = $o('.si-list');
    list.textContent = '';
    if (vid) list.appendChild(citeRow(thisVideo(), true));
    info.sources.forEach((s) => list.appendChild(citeRow(s, false)));
  }
  const allCites = () => [vid ? thisVideo() : null, ...info.sources].filter(Boolean).map((s) => cite(s, info.style));
  async function copy(cites) {
    const html = cites.map((c) => `<p>${c.html}</p>`).join('');
    const text = cites.map((c) => c.text).join('\n');
    try {
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      } else await navigator.clipboard.writeText(text);
      E.toast(cites.length === 1 ? 'Citation copied' : `${cites.length} citations copied`);
    } catch (_) { E.toast('Couldn’t copy: the browser blocked the clipboard here.', true); }
  }

  // ----- Adding a link -----
  async function addLink(raw) {
    const base = fromUrl(raw);
    if (!base) { E.toast('That doesn’t look like a web link.', true); return; }
    const src = { id: newId(), kind: base.kind, url: base.url, title: '', author: '', site: base.site, published: '', accessed: today() };
    info.sources.push(src);
    save();
    if (base.youtubeId) {
      editing = null;
      renderSources();
      const d = await youtubeDetails(base.youtubeId);
      if (d.title) src.title = d.title;
      if (d.channel) src.author = d.channel;
      if (d.published) src.published = d.published;
      if (!d.title) { editing = src.id; E.toast('Couldn’t reach YouTube: add the title and channel yourself.'); }
      save();
    } else editing = src.id;                               // other sites: you fill in the title and author
    renderSources();
    if (editing === src.id) { const t = overlay.querySelector('.si-edit input'); if (t) t.focus(); }
  }
  $o('.si-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $o('.si-url').value.trim();
    if (!v) return;
    $o('.si-url').value = '';
    addLink(v);
  });
  // Pasting a link adds it straight away.
  $o('.si-url').addEventListener('paste', (e) => {
    const t = ((e.clipboardData && e.clipboardData.getData('text')) || '').trim();
    if (t && !/\s/.test(t) && fromUrl(t)) { e.preventDefault(); $o('.si-url').value = ''; addLink(t); }
  });
  overlay.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => { info.style = b.dataset.style; save(); renderSources(); }));
  $o('.si-copyall').addEventListener('click', () => copy(allCites()));
  $o('.si-tonotes').addEventListener('click', () => {
    const cites = allCites();
    if (!cites.length) return;
    const html = ['<p>[Sources]</p>', ...cites.map((c) => `<p>${c.html}</p>`)].join('');
    close();
    E.insertHtml(html, E.caretRange());
    E.toast(`Added ${cites.length} citation${cites.length === 1 ? '' : 's'} to your notes`);
  });
  $o('.si-notes').addEventListener('input', () => { info.notes = $o('.si-notes').value; save(); });

  // ----- Open / close -----
  async function open() {
    E.closeMenus();
    const id = E.getVideo();
    if (!id) { E.toast('Open a YouTube video first.', true); return; }
    await load(id);
    editing = null;
    overlay.hidden = false;
    renderFields();
    renderSources();
    $o('.si-notes').value = info.notes;
    $o('.si-win').focus();
    // This video's channel and upload date, the first time.
    if (!info.video || !info.video.channel || !info.video.published) {
      const d = await youtubeDetails(id);
      if (vid !== id) return;
      if (d.title || d.channel || d.published) {
        const old = info.video || {};
        info.video = { title: d.title || old.title || '', channel: d.channel || old.channel || '', published: d.published || old.published || '' };
        save();
        if (!overlay.hidden) { renderSources(); renderKnown(); }
      }
    }
  }
  function close() {
    overlay.hidden = true;
    clearTimeout(saveTimer);
    if (vid) E.store.set({ [key()]: info }).catch(() => {});
  }
  $o('.cl-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => { if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  E.onVideo((id) => { if (!overlay.hidden) { if (id) open(); else close(); } });

  // File ▸ Song Info… (above Exit)
  const prev = E.builders.fileMenu;
  E.builders.fileMenu = (menu) => {
    if (prev) prev(menu);
    const it = E.item({ html: `${ICON}<span>Song Info…</span>`, disabled: !E.getVideo(), onPick: open });
    const exit = [...menu.children].find((x) => /Exit/.test(x.textContent));
    const before = exit && exit.previousElementSibling && exit.previousElementSibling.classList.contains('menu-sep') ? exit.previousElementSibling : exit;
    if (before) menu.insertBefore(it, before); else menu.appendChild(it);
  };
  window.FretSongInfo.open = open;
})();
