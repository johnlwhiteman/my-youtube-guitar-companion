// My YouTube Guitar Companion background service worker.
//
// Two modes, and the last one used is remembered (chrome.storage.local "mode"):
//   window – the editor in its own window, placed to the right of the YouTube
//            window (which is narrowed so the video isn't covered).
//   docked – the editor as a panel inside the YouTube page (content.js).
// Chrome's built-in side panel is not used, so there is no pin / extra header.

const YOUTUBE_RE = /^https:\/\/(www\.|m\.)?youtube\.com\//;
const POPUP_WIDTH = 660;   // wide enough for every tool on the Editor's toolbar
const MIN_YT_WIDTH = 560;
const HOST_URL = 'https://www.youtube.com/robots.txt';

function videoIdFromUrl(url) {
  try {
    const u = new URL(url);
    if (!/(^|\.)youtube\.com$/.test(u.hostname)) return null;
    if (u.pathname === '/watch') return u.searchParams.get('v');
    const m = u.pathname.match(/^\/(shorts|live)\/([\w-]{6,})/);
    return m ? m[2] : null;
  } catch (_) {
    return null;
  }
}

const getMode = async () => (await chrome.storage.local.get('mode')).mode || 'window';
const setMode = (mode) => chrome.storage.local.set({ mode });
const getPopup = async () => (await chrome.storage.session.get('popup')).popup || null;

// ---------------------------------------------------------------------------
// Toolbar icon: works everywhere. On YouTube it opens the last-used mode; anywhere
// else it opens the window on its own (the tools, your songs; a video when you go to one).
// ---------------------------------------------------------------------------
async function updateAction(tabId) {
  try { await chrome.action.enable(tabId); } catch (_) {}
}

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const onYouTube = YOUTUBE_RE.test(tab.url || '');
    if (!onYouTube) {
      // not on YouTube: use a YouTube video tab you have open, or open your last song's video in a new tab
      let yt = await bestYouTubeTab();
      if (!yt) {
        const got = await chrome.storage.local.get(['lastVideo', 'videos']).catch(() => ({}));
        let lastVideo = got.lastVideo;
        if (!lastVideo && got.videos) lastVideo = (Object.entries(got.videos).sort((x, y) => ((y[1] && y[1].savedAt) || 0) - ((x[1] && x[1].savedAt) || 0))[0] || [])[0];
        const url = /^[\w-]{11}$/.test(String(lastVideo || '')) ? `https://www.youtube.com/watch?v=${lastVideo}` : 'https://www.youtube.com/';
        yt = await chrome.tabs.create({ url, windowId: tab.windowId, active: true });
        await new Promise((res) => {
          const done = () => { chrome.tabs.onUpdated.removeListener(on); clearTimeout(t); res(); };
          const on = (id, info) => { if (id === yt.id && info.status === 'complete') done(); };
          const t = setTimeout(done, 8000);
          chrome.tabs.onUpdated.addListener(on);
        });
        yt = (await chrome.tabs.get(yt.id).catch(() => null)) || yt;
      } else await chrome.tabs.update(yt.id, { active: true }).catch(() => {});
      await openEditorWindow(yt.id, yt.windowId);
    } else if ((await getMode()) === 'docked') {
      await sendToTab(tab.id, { type: 'mygc:toggleDock' });
    } else {
      await openEditorWindow(tab.id, tab.windowId);
    }
  } catch (err) {
    console.error('My YouTube Guitar Companion:', err);
  }
});

// Message a YouTube tab's content script, injecting it first if the tab was
// open before the extension was installed/updated.
async function sendToTab(tabId, msg) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (_) {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['page-bridge.js'], world: 'MAIN' }).catch(() => {});
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    return await chrome.tabs.sendMessage(tabId, msg);
  }
}

// ---------------------------------------------------------------------------
// Messages from the editor
// ---------------------------------------------------------------------------
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return;
  let job = null;

  if (msg.type === 'mygc:undock') {
    // From the docked panel (an iframe inside the YouTube tab).
    const tab = sender.tab;
    if (!tab) return;
    job = (async () => {
      await setMode('window');
      await sendToTab(tab.id, { type: 'mygc:hideDock', keepPlayer: true }).catch(() => {});
      await openEditorWindow(tab.id, tab.windowId);
    })();
  } else if (msg.type === 'mygc:dock') {
    // From the editor window.
    job = (async () => {
      await setMode('docked');
      const popup = await getPopup();
      if (!popup) return;
      await chrome.storage.session.set({ popup: { ...popup, keepPlayer: true } });
      await chrome.windows.remove(popup.id).catch(() => {}); // onRemoved restores the YouTube window size
      await chrome.windows.update(popup.ytWindowId, { focused: true }).catch(() => {});
      await chrome.tabs.update(popup.ytTabId, { active: true }).catch(() => {});
      await sendToTab(popup.ytTabId, { type: 'mygc:showDock' });
    })();
  } else if (msg.type === 'mygc:toTab') {
    // Loop commands, caption and tempo requests and the chord overlay, from the editor window to its YouTube tab (nothing else is relayed).
    if (!msg.msg || !['mygc:player', 'mygc:captions', 'mygc:tempo', 'mygc:tempoCancel', 'mygc:overlay'].includes(msg.msg.type) || sender.id !== chrome.runtime.id) return;
    job = (async () => {
      const popup = await getPopup();
      const tabId = msg.tabId != null ? msg.tabId : popup && popup.ytTabId;
      if (tabId == null) return null;
      return sendToTab(tabId, msg.msg);
    })();
  } else if (msg.type === 'mygc:openPreview') {
    const note = /^[\w-]+$/.test(msg.note || '') ? msg.note : '_general';
    job = openAuxWindow('preview', `preview.html?note=${encodeURIComponent(note)}${msg.print ? '&print=1' : ''}`, sender, 1000);
  } else if (msg.type === 'mygc:openHelp') {
    job = openAuxWindow('help', 'help.html', sender, 760);
  } else if (msg.type === 'mygc:host') {
    // The window host page (host.js) asking whether it is My YouTube Guitar Companion's own window.
    job = hostCheck(msg, sender);
  } else if (msg.type === 'mygc:insertMenu') {
    // The editor's loops and tabs for the right-click My YouTube Guitar Companion menu.
    if (sender.url && sender.url.startsWith(chrome.runtime.getURL('editor.html'))) setInsertMenu(msg.loops, msg.tabs);
  } else if (msg.type === 'mygc:getContext') {
    job = (async () => {
      const popup = (await getPopup()) || (await chrome.storage.session.get('pendingPopup')).pendingPopup;
      if (!popup) return null;
      let tab = popup.ytTabId != null ? await chrome.tabs.get(popup.ytTabId).catch(() => null) : null;
      // No YouTube tab known (Chrome reopened the window, or that tab was closed): use the
      // one you're watching now, the active YouTube tab first, then the one used last.
      if (!tab || !videoIdFromUrl(tab.url)) {
        const yt = await bestYouTubeTab();
        if (yt && (!tab || yt.id !== tab.id)) {
          const live = await getPopup();
          if (live) await bindPopupToTab(live, yt.id, yt.windowId);
          tab = yt;
        }
      }
      return tab ? { tabId: tab.id, videoId: videoIdFromUrl(tab.url), title: tab.title } : null;
    })();
  } else {
    return;
  }

  job.then((res) => sendResponse(res ?? { ok: true }), (err) => sendResponse({ ok: false, error: String(err) }));
  return true;
});

// ---------------------------------------------------------------------------
// Preview / Help windows: large, centred over the YouTube window, reused.
// ---------------------------------------------------------------------------
async function openAuxWindow(kind, path, sender, preferredWidth) {
  const storeKey = `${kind}Window`;
  const { [storeKey]: existingId } = await chrome.storage.session.get(storeKey);
  if (existingId != null) {
    try {
      const w = await chrome.windows.get(existingId, { populate: true });
      await chrome.tabs.update(w.tabs[0].id, { url: chrome.runtime.getURL(path) });
      await chrome.windows.update(existingId, { focused: true });
      return;
    } catch (_) { /* closed: make a new one */ }
  }

  // Size it from the YouTube window (or the window the request came from).
  const popup = await getPopup();
  let refId = sender.tab ? sender.tab.windowId : null;
  if (popup && refId === popup.id) refId = popup.ytWindowId;
  let ref = null;
  try { ref = refId != null ? await chrome.windows.get(refId) : await chrome.windows.getLastFocused(); } catch (_) {}

  const base = { url: path, type: 'popup', focused: true };
  let win;
  try {
    const width = Math.min(preferredWidth, ref.width);
    win = await chrome.windows.create({
      ...base, width, height: ref.height, top: ref.top, left: ref.left + Math.round((ref.width - width) / 2),
    });
  } catch (_) {
    win = await chrome.windows.create({ ...base, width: preferredWidth, height: 900 });
  }
  await chrome.storage.session.set({ [storeKey]: win.id });
}

// ---------------------------------------------------------------------------
// Is this tab My YouTube Guitar Companion's window? (host.js asks)
//  · a new window: its random code matches
//  · a window Chrome reopened after a restart: take it back if no other is open
//  · an extra leftover copy: tell it to close
// ---------------------------------------------------------------------------
async function hostCheck(msg, sender) {
  if (!sender.tab || sender.frameId !== 0) return { ok: false };
  const s = await chrome.storage.session.get(['popup', 'pendingPopup']);
  const wid = sender.tab.windowId;
  if (typeof msg.nonce === 'string') {
    for (const rec of [s.popup, s.pendingPopup]) {
      if (rec && rec.nonce && rec.nonce === msg.nonce && (rec.id == null || rec.id === wid)) {
        await chrome.storage.session.set({ hostSeen: rec.nonce });
        return { ok: true };
      }
    }
  }
  const win = await chrome.windows.get(wid).catch(() => null);
  if (!win || win.type !== 'popup') return { ok: false };
  const live = s.popup ? await chrome.windows.get(s.popup.id).catch(() => null) : null;
  if (live && s.popup.id === wid) return { ok: true };           // the same window, reloaded
  if (live || s.pendingPopup) return { close: true };             // another My YouTube Guitar Companion window is open
  // Take this window back as the My YouTube Guitar Companion window, for the YouTube tab used last.
  const tabs = await chrome.tabs.query({ url: ['https://www.youtube.com/watch*', 'https://m.youtube.com/watch*'] });
  tabs.sort((x, y) => (y.lastAccessed || 0) - (x.lastAccessed || 0));
  const yt = tabs[0];
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await chrome.storage.session.set({
    popup: { id: wid, ytWindowId: yt ? yt.windowId : null, ytTabId: yt ? yt.id : null, prev: null, nonce },
    hostSeen: nonce,
  });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Editor window
// ---------------------------------------------------------------------------
async function openEditorWindow(tabId, windowId, alone = false) {
  const existing = await getPopup();
  if (existing) {
    try {
      await chrome.windows.update(existing.id, { focused: true });
      if (tabId != null && existing.ytTabId !== tabId) await bindPopupToTab(existing, tabId, windowId);
      return;
    } catch (_) {
      await chrome.storage.session.remove('popup'); // stale
    }
  }

  const yt = await chrome.windows.get(windowId);
  const prev = { state: yt.state, left: yt.left, top: yt.top, width: yt.width, height: yt.height };
  const canShrink = !alone && yt.state !== 'fullscreen' && yt.width - POPUP_WIDTH >= MIN_YT_WIDTH;   // (not a page that isn't YouTube)

  let shrunk = false;
  if (canShrink) {
    try {
      await chrome.windows.update(windowId, {
        state: 'normal', left: yt.left, top: yt.top, width: yt.width - POPUP_WIDTH, height: yt.height,
      });
      shrunk = true;
    } catch (e) {
      console.warn('My YouTube Guitar Companion: could not resize the YouTube window', e);
    }
  }

  // Record the tab before the window loads so the editor can ask for it.
  const record = { id: null, ytWindowId: windowId, ytTabId: tabId, prev: shrunk ? prev : null };
  await chrome.storage.session.set({ pendingPopup: record });

  // The window is a tiny YouTube page hosting the editor (see host.js), so it
  // can close itself if My YouTube Guitar Companion is uninstalled. The random code makes sure
  // only this window turns into the editor.
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  record.nonce = nonce;
  await chrome.storage.session.set({ pendingPopup: record });
  const base = { url: `${HOST_URL}#mygc-${nonce}`, type: 'popup', focused: true };
  let win;
  try {
    win = await chrome.windows.create({
      ...base, width: POPUP_WIDTH, height: yt.height, left: yt.left + yt.width - POPUP_WIDTH, top: yt.top,
    });
  } catch (_) {
    // Position rejected (e.g. off-screen); let Chrome place it.
    win = await chrome.windows.create({ ...base, width: POPUP_WIDTH, height: Math.min(yt.height, 800) });
  }
  record.id = win.id;
  await chrome.storage.session.set({ popup: record });
  await chrome.storage.session.remove('pendingPopup');
  // If YouTube can't serve the host page (offline, redirect), show the editor directly.
  setTimeout(async () => {
    const { hostSeen } = await chrome.storage.session.get('hostSeen');
    const now = await getPopup();
    if (hostSeen === nonce || !now || now.nonce !== nonce) return;
    const w = await chrome.windows.get(win.id, { populate: true }).catch(() => null);
    if (w && w.tabs[0]) chrome.tabs.update(w.tabs[0].id, { url: chrome.runtime.getURL('editor.html') }).catch(() => {});
  }, 6000);
}

/** The YouTube video tab you're most likely watching: an active one first, then the one used last. */
async function bestYouTubeTab() {
  const tabs = await chrome.tabs.query({ url: ['https://www.youtube.com/*', 'https://m.youtube.com/*'] }).catch(() => []);
  const watch = tabs.filter((t) => videoIdFromUrl(t.url));
  watch.sort((x, y) => (Number(y.active) - Number(x.active)) || (Number(!!y.audible) - Number(!!x.audible)) || ((y.lastAccessed || 0) - (x.lastAccessed || 0)));
  return watch[0] || null;
}

async function bindPopupToTab(popup, tabId, windowId) {
  popup.ytTabId = tabId;
  if (windowId != null) popup.ytWindowId = windowId;
  await chrome.storage.session.set({ popup });
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab) notifyVideo(tab);
}

function notifyVideo(tab) {
  chrome.runtime.sendMessage({
    type: 'mygc:video', tabId: tab.id, videoId: videoIdFromUrl(tab.url), title: tab.title,
  }).catch(() => {});
}

chrome.windows.onRemoved.addListener(async (closedId) => {
  const popup = await getPopup();
  if (!popup || popup.id !== closedId) return;
  await chrome.storage.session.remove('popup');
  // Closing the editor stops any loop and puts the speed back to 100%.
  if (!popup.keepPlayer) {
    chrome.tabs.sendMessage(popup.ytTabId, { type: 'mygc:player', cmd: { type: 'reset' } }).catch(() => {});
  }
  if (!popup.prev) return;
  try {
    const p = popup.prev;
    if (p.state === 'maximized') await chrome.windows.update(popup.ytWindowId, { state: 'maximized' });
    else await chrome.windows.update(popup.ytWindowId, { state: 'normal', left: p.left, top: p.top, width: p.width, height: p.height });
  } catch (_) { /* the YouTube window was closed too */ }
});

// ---------------------------------------------------------------------------
// Tab tracking
// ---------------------------------------------------------------------------
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.url || info.status) updateAction(tabId, tab.url);
  if (!info.url && info.status !== 'complete' && !info.title) return;
  const popup = await getPopup();
  if (popup && popup.ytTabId === tabId) notifyVideo(tab);
  else if (popup && popup.ytTabId == null && videoIdFromUrl(tab.url)) await bindPopupToTab(popup, tabId, tab.windowId);
});

chrome.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  updateAction(tabId, tab.url);
  // The editor window follows whichever YouTube tab is active next to it.
  const popup = await getPopup();
  // (or any YouTube tab, when the window doesn't know its tab: e.g. Chrome reopened it)
  if (popup && (popup.ytWindowId === windowId || popup.ytTabId == null) && popup.ytTabId !== tabId && YOUTUBE_RE.test(tab.url || '')) {
    await bindPopupToTab(popup, tabId, windowId);
  }
});

// ---------------------------------------------------------------------------
// Right-click in the notes: My YouTube Guitar Companion ▸ Insert Chord · Insert Loop ▸ · Insert Tab ▸
// (Chrome puts an extension's items under one entry, so they share "My YouTube Guitar Companion".)
// ---------------------------------------------------------------------------
const LOOP_ITEM = 'fn-loop:';
const TAB_ITEM = 'fn-tab:';
let menuJob = Promise.resolve();
const menuText = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n).replace(/&/g, '&&');
function setInsertMenu(loops, tabs) {
  const ok = (x) => x && typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id);
  const ls = (Array.isArray(loops) ? loops : []).filter(ok).slice(0, 50).map((l) => ({ id: l.id, title: `${menuText(l.name || 'Loop', 60)}   ${menuText(l.range, 30)}` }));
  const ts = (Array.isArray(tabs) ? tabs : []).filter(ok).slice(0, 50).map((t) => ({ id: t.id, title: menuText(t.name || 'Tab', 60) }));
  menuJob = menuJob.then(() => new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => {
      void chrome.runtime.lastError;
      const where = { contexts: ['editable'], documentUrlPatterns: [chrome.runtime.getURL('editor.html') + '*'] };
      const add = (o) => chrome.contextMenus.create({ ...where, ...o }, () => void chrome.runtime.lastError);
      add({ id: 'fn-root', title: 'My YouTube Guitar Companion' });
      add({ id: 'fn-chord', parentId: 'fn-root', title: 'Insert Chord' });
      add({ id: 'fn-loops', parentId: 'fn-root', title: 'Insert Loop', enabled: ls.length > 0 });
      ls.forEach((l) => add({ id: LOOP_ITEM + l.id, parentId: 'fn-loops', title: l.title }));
      add({ id: 'fn-tabs', parentId: 'fn-root', title: 'Insert Tab', enabled: ts.length > 0 });
      ts.forEach((t) => add({ id: TAB_ITEM + t.id, parentId: 'fn-tabs', title: t.title }));
      resolve();
    });
  }));
  return menuJob;
}
function onInsertMenuClick(info) {
  const id = String(info.menuItemId || '');
  let msg = null;
  if (id === 'fn-chord') msg = { type: 'mygc:insertChord' };
  else if (id.startsWith(LOOP_ITEM)) msg = { type: 'mygc:insertLoop', id: id.slice(LOOP_ITEM.length) };
  else if (id.startsWith(TAB_ITEM)) msg = { type: 'mygc:insertTab', id: id.slice(TAB_ITEM.length) };
  if (msg) chrome.runtime.sendMessage(msg).catch(() => {});
}
chrome.contextMenus.onClicked.addListener(onInsertMenuClick);

// host.js keeps a port open only to notice when My YouTube Guitar Companion goes away.
chrome.runtime.onConnect.addListener((port) => { if (port.name !== 'mygc:host') port.disconnect(); });

async function initAllTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) updateAction(tab.id, tab.url);
}
chrome.runtime.onInstalled.addListener(initAllTabs);
// Installed or updated: YouTube tabs that were already open get the companion straight away
// (otherwise it only arrives when the tab is reloaded).
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['https://www.youtube.com/*', 'https://m.youtube.com/*'] }).catch(() => []);
  for (const t of tabs) {
    if (t.discarded) continue;
    await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['page-bridge.js'], world: 'MAIN' }).catch(() => {});
    await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content.js'] }).catch(() => {});
  }
});
chrome.runtime.onInstalled.addListener(() => setInsertMenu([], []));
chrome.runtime.onStartup.addListener(() => setInsertMenu([], []));
chrome.runtime.onStartup.addListener(initAllTabs);

// The auto backup hides Chrome's download bubble while it saves; make sure it's back on.
if (chrome.downloads && chrome.downloads.setUiOptions) chrome.downloads.setUiOptions({ enabled: true }).catch(() => {});
