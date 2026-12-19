/* My YouTube Guitar Companion · auto backup and File ▸ Recover.
 *
 * Auto backup: a while after your songs change (at most every 10 minutes), everything is
 * saved, the same as File ▸ Save, to
 *   Downloads/My YouTube Guitar Companion/My YouTube Guitar Companion autosave 2026-12-11.json
 * One file a day (the day's file is updated), the last 7 days kept. Nothing is written
 * while there are no songs, and a much smaller backup never replaces a bigger one from
 * the same day (it gets a file of its own), so a lost or emptied library can't wipe out
 * the backup you'd recover it from.
 *
 * Auto backup is always on.
 *
 * Starting up: when this browser has no songs yet (a new install, or Chrome's data was
 * cleared) the newest backup (an auto backup, or a file saved with File ▸ Save) is
 * loaded by itself, so you carry on where you left off. If Chrome won't let it read
 * the file directly, the Recover window opens with that backup at the top.
 *
 * File ▸ Recover… lists the backups and reads one back (like Import).
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E || !E.hasChrome || !chrome.downloads) return;

  const APP = 'My YouTube Guitar Companion';
  const FOLDER = 'My-YouTube-Guitar-Companion';       // inside Downloads (no spaces: dashes between words)
  const BASE = `${FOLDER}-autosave`;
  // new names use dashes; older backups (with spaces) are still found
  const NAME_RE = /My[ -]YouTube[ -]Guitar[ -]Companion[ -]autosave[ -](\d{4}-\d{2}-\d{2})(?:[ -](\d{4}))?\.json$/;
  const EXPORT_RE = /my[ -]youtube[ -]guitar[ -]companion( \(\d+\))?\.json$/i;   // File ▸ Save (and the old Export)
  const KEEP_DAYS = 7;
  const WAIT = 90e3;                                   // after the first change
  const MIN_GAP = 10 * 60e3;                           // between backups
  const DATA_KEY = /^(notes|loops|tabs|strums|info|toolbox|tuning|instrument|capo|time):|^(videos|customScales|customChords|chordPrefs|lefty)$/;
  const ICON = {
    recover: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const when = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  const on = true;                                     // (always)
  let backups = [];                                    // newest first: DownloadItems that still exist
  const fileOf = (d) => d.filename.replace(/\\/g, '/');
  const isAuto = (d) => NAME_RE.test(fileOf(d));

  /** The backups still on disk, newest first (one entry per file): auto backups and files saved with File ▸ Save. */
  async function list() {
    let items = [];
    try { items = await chrome.downloads.search({ filenameRegex: '(?i)my[ -]youtube[ -]guitar[ -]companion.*\\.json$', exists: true, state: 'complete', orderBy: ['-endTime'] }); } catch (_) {}
    const seen = new Set();
    backups = items.filter((d) => (isAuto(d) || EXPORT_RE.test(fileOf(d))) && !seen.has(d.filename) && seen.add(d.filename));
    return backups;
  }
  const autos = () => backups.filter(isAuto);

  // ---------------------------------------------------------------------------
  // Writing
  // ---------------------------------------------------------------------------
  let timer = 0;
  function schedule(ms = WAIT) { if (!timer && on) timer = setTimeout(() => { timer = 0; run().catch(() => {}); }, ms); }
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && Object.keys(ch).some((k) => DATA_KEY.test(k))) schedule(); });

  // Songs: saved videos, and notes with something written in them (not just the title and details line)
  const hasWriting = (html) => /\S/.test(String(html || '').replace(/<h1[^>]*>[\s\S]*?<\/h1>|<p[^>]*fn-details[^>]*>[\s\S]*?<\/p>|<[^>]*>|&nbsp;/g, ''));
  const songCount = (data) => new Set([...Object.keys(data.videos || {}), ...Object.keys(data.notes || {}).filter((k) => k !== '_general' && data.notes[k] && hasWriting(data.notes[k].html))]).size;

  /** Write today's backup now (force: also when Auto Backup is off or one was just made). */
  async function run(force = false) {
    const r = (await E.store.get('autoBackupLast')) || {};
    const since = Date.now() - (r.autoBackupLast || 0);
    if (!force && since < MIN_GAP) { schedule(MIN_GAP - since + 1000); return null; }
    const data = await E.backupData({ flush: force });
    if (!songCount(data)) return null;               // nothing to keep: never write an empty backup
    await E.store.set({ autoBackupLast: Date.now() });
    data.autosave = true;
    const json = JSON.stringify(data);
    // Today's file, unless the new one is much smaller than it (then a file of its own)
    const today = day();
    await list();
    const existing = autos().find((d) => d.filename.replace(/\\/g, '/').endsWith(`${BASE} ${today}.json`));
    const smaller = existing && existing.fileSize > 20000 && json.length < existing.fileSize * 0.6;
    const t = new Date();
    const name = `${FOLDER}/${BASE}-${today}${smaller ? `-${pad(t.getHours())}${pad(t.getMinutes())}` : ''}.json`;
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    busyQuiet = true;
    const quiet = await hideBubble(true);
    let id;
    try {
      id = await chrome.downloads.download({ url, filename: name, saveAs: false, conflictAction: 'overwrite' });
      await finished(id);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      // Chrome shows "download complete" a moment after the file is written: keep its
      // bubble switched off until well after that, so the backup stays silent.
      busyQuiet = false;
      if (quiet) setTimeout(() => { if (!busyQuiet) hideBubble(false); }, 6000);
    }
    await tidyUp(id);
    return name;
  }
  let busyQuiet = false;
  // Don't flash Chrome's download bubble for every auto backup (needs downloads.ui).
  async function hideBubble(hide) {
    if (!chrome.downloads.setUiOptions) return false;
    try { await chrome.downloads.setUiOptions({ enabled: !hide }); return true; } catch (_) { return false; }
  }
  // Never leave Chrome's download bubble switched off (if this page closed mid-backup).
  hideBubble(false);
  window.addEventListener('pagehide', () => { if (chrome.downloads.setUiOptions) chrome.downloads.setUiOptions({ enabled: true }).catch(() => {}); });
  function finished(id) {
    return new Promise((resolve) => {
      const done = () => { chrome.downloads.onChanged.removeListener(on1); clearTimeout(t); resolve(); };
      const on1 = (d) => { if (d.id === id && d.state && d.state.current !== 'in_progress') done(); };
      const t = setTimeout(done, 15000);
      chrome.downloads.onChanged.addListener(on1);
      chrome.downloads.search({ id }).then(([d]) => { if (d && d.state !== 'in_progress') done(); }).catch(() => {});
    });
  }
  // One history entry per file, and only the last KEEP_DAYS days of files.
  async function tidyUp(newId) {
    try {
      const [mine] = await chrome.downloads.search({ id: newId });
      if (mine) {
        const same = await chrome.downloads.search({ filename: mine.filename });
        for (const d of same) if (d.id !== newId) await chrome.downloads.erase({ id: d.id });
      }
      await list();
      const all = autos();
      const days = [...new Set(all.map((d) => NAME_RE.exec(d.filename.replace(/\\/g, '/'))[1]))].sort().reverse();
      const keep = new Set(days.slice(0, KEEP_DAYS));
      for (const d of all) {
        if (keep.has(NAME_RE.exec(d.filename.replace(/\\/g, '/'))[1])) continue;
        try { await chrome.downloads.removeFile(d.id); } catch (_) {}
        try { await chrome.downloads.erase({ id: d.id }); } catch (_) {}
      }
      await list();
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // Reading back
  // ---------------------------------------------------------------------------
  /** Read a backup file straight from disk (needs "Allow access to file URLs", on for an unpacked extension); null if Chrome won't. */
  async function readDirect(d) {
    let allowed = false;
    try { allowed = await chrome.extension.isAllowedFileSchemeAccess(); } catch (_) {}
    if (allowed) {
      const url = `file:///${d.filename.replace(/\\/g, '/').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:')}`;
      const text = await new Promise((resolve) => {
        const x = new XMLHttpRequest();
        x.open('GET', url);
        x.onload = () => resolve(x.responseText || null);
        x.onerror = () => resolve(null);
        try { x.send(); } catch (_) { resolve(null); }
      });
      if (text) return { text, name: d.filename.split(/[\\/]/).pop() };
    }
    return null;
  }
  async function readBackup(d) {
    const direct = await readDirect(d);
    if (direct) return direct;
    // Otherwise you pick it (the window opens in Downloads).
    const fname = d.filename.split(/[\\/]/).pop();
    E.toast(isAuto(d) ? `Pick “${fname}” (in Downloads ▸ ${FOLDER}).` : `Pick “${fname}” (${d.filename.replace(/[\\/][^\\/]*$/, '')}).`);
    let file = null;
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ id: 'mygc-recover', startIn: 'downloads', multiple: false, types: [{ description: `${APP} backup (.json)`, accept: { 'application/json': ['.json'] } }] });
        file = await h.getFile();
      } catch (e) { if (e.name === 'AbortError') return null; }
    }
    if (!file) file = await E.pickImportFile();
    return file ? { text: await file.text(), name: file.name } : null;
  }
  async function recover(d, direct = false) {
    const got = direct ? await readDirect(d) : await readBackup(d);
    if (!got) return false;
    let data;
    try { data = JSON.parse(got.text); } catch (_) { E.toast(`“${got.name}” isn't a valid backup file.`, true); return false; }
    if (!E.isBackup(data)) { E.toast(`“${got.name}” isn't a ${APP} backup.`, true); return false; }
    const nv = await E.restoreData(data);
    // Save now writes back to this file (it's in Downloads)
    if (!(await setTarget(d.filename).catch(() => false))) await E.store.set({ saveTarget: { kind: 'none' } }).catch(() => {});
    if (!direct) E.toast(`Recovered ${nv} song${nv === 1 ? '' : 's'} from ${got.name}`);   // (loaded by itself on start-up: quietly)
    return true;
  }

  // ---------------------------------------------------------------------------
  // File ▸ Recover… window
  // ---------------------------------------------------------------------------
  async function openRecover(intro = '') {
    E.closeMenus();
    await list();
    let ov = document.getElementById('recoverWin');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'recoverWin'; ov.className = 'cl-overlay rb-overlay';
      ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov.hidden = true; });
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); ov.hidden = true; } });
      document.body.appendChild(ov);
    }
    const rows = backups.map((d, i) => `
      <div class="rb-row">
        <div class="rb-when"><b>${esc(when(d.endTime || d.startTime))}${isAuto(d) ? '' : ' · Saved'}</b><span>${esc(d.filename.split(/[\\/]/).pop())} · ${size(d.fileSize || d.totalBytes || 0)}</span></div>
        <button class="cl-btn ${i ? '' : 'primary'} rb-go" type="button" data-i="${i}">Recover</button>
      </div>`).join('');
    ov.innerHTML = `
      <div class="cl-win rb-win" role="dialog" aria-modal="true" aria-label="Recover" tabindex="-1">
        <div class="cl-head"><span class="cl-title">Recover</span><button class="icon-btn cl-close" title="Close (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="rb-body">
          ${intro ? `<div class="rb-intro">${intro}</div>` : ''}
          <div class="rb-note">Backups of all your songs: the auto backups (made by themselves, in Downloads ▸ ${esc(FOLDER)}) and files saved with File ▸ Save. Recovering puts the backup's songs back; songs that aren't in it stay as they are.</div>
          <div class="rb-list">${rows || '<div class="rb-empty">No auto backups yet. One is made a little while after you change your songs.</div>'}</div>
          <div class="rb-acts">
            <button class="cl-btn rb-now" type="button">Back Up Now</button>
            <button class="cl-btn rb-show" type="button" ${backups.length ? '' : 'disabled'}>Show Folder</button>
            <span class="rb-gap"></span>
            <button class="cl-btn rb-close" type="button">Close</button>
          </div>
        </div>
      </div>`;
    ov.hidden = false;
    const close = () => { ov.hidden = true; };
    ov.querySelector('.cl-close').addEventListener('click', close);
    ov.querySelector('.rb-close').addEventListener('click', close);
    ov.querySelectorAll('.rb-go').forEach((b) => b.addEventListener('click', async () => {
      const d = backups[+b.dataset.i];
      if (d && await recover(d).catch((e) => { E.toast(`Recover failed: ${e.message}`, true); return false; })) close();
    }));
    ov.querySelector('.rb-now').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const name = await run(true);
        E.toast(name ? `Backed up to Downloads ▸ ${name.replace('/', ' ▸ ')}` : 'There are no songs to back up yet.');
        if (name) openRecover(intro);
      } catch (err) { E.toast(`Backup failed: ${err.message}`, true); }
      e.target.disabled = false;
    });
    ov.querySelector('.rb-show').addEventListener('click', () => { if (backups[0]) chrome.downloads.show(backups[0].id); });
    ov.querySelector('.rb-win').focus();
  }

  // (File ▸ Recover… was taken out of the File menu; the backups still load by themselves
  // on start-up when the companion has no songs, and the Recover window opens then if needed.)

  // Starting up with no songs here (a new install, or Chrome's data was cleared) but a backup
  // on disk: load the newest one, so you carry on where you left off. If it can't be read
  // directly, or you'd cleared out your songs yourself, the Recover window offers it.
  (async () => {
    await list();
    const data = await E.backupData({ flush: false });
    if (backups.length && !songCount(data)) {
      const r = (await E.store.get('autoBackupLast').catch(() => null)) || {};
      const fresh = !r.autoBackupLast;               // no backup made in this browser yet: nothing was deleted here
      if (fresh && await recover(backups[0], true).catch(() => false)) return;
      openRecover(`<b>You don't have any songs here yet</b>, but there's a backup from ${esc(when(backups[0].endTime || backups[0].startTime))}. Recover it?`);
    } else schedule();                               // catch up on changes made before this opened
  })().catch(() => {});

  // ---------------------------------------------------------------------------
  // Save writes back to the file your songs came from, when that file is in Downloads
  // (an auto backup loaded at start-up or with Recover, or a file you opened from
  // Downloads): it's overwritten in place, with no prompt and no explorer.
  // ---------------------------------------------------------------------------
  const norm = (f) => f.replace(/\\/g, '/');
  const lc = (f) => (/^[A-Za-z]:\//.test(f) ? f.toLowerCase() : f);     // Windows paths ignore case
  /** The Downloads folder's path, worked out from where the auto backups are. */
  async function downloadsRoot() {
    if (!backups.length) await list();
    for (const d of backups) {
      const f = norm(d.filename);
      const m = /\/My[ -]YouTube[ -]Guitar[ -]Companion\/[^/]+$/.exec(f);
      if (m && isAuto(d)) return f.slice(0, m.index + 1);
    }
    return null;
  }
  async function relInDownloads(abs) {
    const root = await downloadsRoot();
    const f = norm(abs);
    if (!root || !lc(f).startsWith(lc(root))) return null;
    return f.slice(root.length);
  }
  async function setTarget(abs) {
    const rel = abs ? await relInDownloads(abs) : null;
    if (!rel) return false;
    await E.store.set({ saveTarget: { kind: 'downloads', abs: norm(abs), rel, name: rel.split('/').pop() } });
    return true;
  }
  /** A file you opened: if it's one in Downloads, Save writes back to it there. */
  async function adoptOpened(name, bytes, modified) {
    const reEsc = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let items = [];
    try { items = await chrome.downloads.search({ filenameRegex: `[\\\\/]${reEsc}$`, exists: true, state: 'complete', orderBy: ['-endTime'] }); } catch (_) {}
    for (const d of items) {
      if (norm(d.filename).split('/').pop() !== name) continue;
      const sameSize = bytes && (d.fileSize === bytes || d.totalBytes === bytes);
      const sameTime = modified && d.endTime && Math.abs(new Date(d.endTime).getTime() - modified) < 5000;
      if ((sameSize || sameTime) && await setTarget(d.filename)) return true;
    }
    return false;
  }
  /** Save to that file: { ok, name }, { error }, or null when there's no such file. */
  async function saveToTarget(json) {
    const r = (await E.store.get('saveTarget').catch(() => null)) || {};
    const t = r.saveTarget;
    if (!t || t.kind !== 'downloads' || !t.rel) return null;
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    busyQuiet = true;
    const quiet = await hideBubble(true);
    let id;
    try {
      id = await chrome.downloads.download({ url, filename: t.rel, saveAs: false, conflictAction: 'overwrite' });
      await finished(id);
      const [d] = await chrome.downloads.search({ id });
      if (!d || d.state !== 'complete') return { error: `Couldn't write ${t.name}.` };
      if (lc(norm(d.filename)) !== lc(t.abs)) {                // written somewhere else: don't keep that copy
        try { await chrome.downloads.removeFile(id); } catch (_) {}
        try { await chrome.downloads.erase({ id }); } catch (_) {}
        return { error: `Couldn't write over ${t.name}.` };
      }
      const same = await chrome.downloads.search({ filename: d.filename });
      for (const x of same) if (x.id !== id) await chrome.downloads.erase({ id: x.id }).catch(() => {});
      return { ok: true, name: t.name };
    } catch (e) {
      return { error: e.message };
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      busyQuiet = false;
      if (quiet) setTimeout(() => { if (!busyQuiet) hideBubble(false); }, 6000);
    }
  }

  window.FretAutoBackup = { run, list, recover, open: openRecover, songCount, setTarget, adoptOpened, saveToTarget };
})();
