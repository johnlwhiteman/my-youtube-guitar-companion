// My YouTube Guitar Companion window host.
//
// Chrome keeps a window open when the extension is uninstalled if the window's
// only tab shows an extension page (it swaps in a New Tab page instead). So the
// My YouTube Guitar Companion window is a tiny YouTube page (robots.txt: plain text, no YouTube
// scripts) that shows the editor in a full-size frame. When the extension goes
// away, this script is left behind and closes the window.
//
// It only acts on a window My YouTube Guitar Companion opened itself: the background checks a
// one-time random code in the address, or (after Chrome restarts and reopens
// the window) that it is a My YouTube Guitar Companion pop-up window. Anyone else visiting
// robots.txt in a normal tab sees the normal file.
(() => {
  const m = /^#mygc-([a-f0-9]{32})$/.exec(location.hash);
  if (window.top !== window) return;
  // A My YouTube Guitar Companion window Chrome reopened after a restart has no code in its
  // address any more, but this tab remembers it was ours.
  let restored = false;
  try { restored = !m && sessionStorage.getItem('mygc-host') === '1'; } catch (_) {}
  // Otherwise only a pop-up window could be ours (from an older version): ask quietly.
  const probe = !m && !restored;
  const nonce = m ? m[1] : null;
  if (m) { try { history.replaceState(null, '', location.pathname); } catch (_) {} }

  // Hide YouTube's robots.txt text right away so it never shows.
  let bg = matchMedia('(prefers-color-scheme: dark)').matches ? '#1f1f1f' : '#fff';
  const root = document.documentElement;
  // the window's background follows My YouTube Guitar Companion's theme (View ▸ Day / Night / System)
  try {
    chrome.storage.local.get('theme').then((r) => {
      const t = r && r.theme;
      if (t === 'dark') bg = '#1f1f1f'; else if (t === 'light') bg = '#fff';
      if (root && root.style.background) root.style.background = bg;
    }).catch(() => {});
  } catch (_) {}
  if (root && !probe) Object.assign(root.style, { visibility: 'hidden', background: bg });
  const unhide = () => { if (root) { root.style.visibility = ''; root.style.background = ''; } };

  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const closeWindow = () => { try { window.close(); } catch (_) {} };

  chrome.runtime.sendMessage({ type: 'mygc:host', nonce, restored, probe }).then((res) => {
    if (res && res.close) { closeWindow(); return; }          // a leftover copy of the My YouTube Guitar Companion window
    if (!res || res.ok !== true) { unhide(); return; }
    try { sessionStorage.setItem('mygc-host', '1'); } catch (_) {}
    const build = () => {
      const html = document.documentElement;
      html.replaceChildren();
      const head = document.createElement('head');
      const title = document.createElement('title');
      title.textContent = 'My YouTube Guitar Companion';
      head.append(title);
      const body = document.createElement('body');
      const frame = document.createElement('iframe');
      frame.src = chrome.runtime.getURL('editor.html');
      frame.title = 'My YouTube Guitar Companion';
      frame.allow = 'clipboard-read; clipboard-write; fullscreen; autoplay; microphone';
      html.removeAttribute('style');
      Object.assign(html.style, { margin: '0', height: '100%', overflow: 'hidden', background: bg });
      Object.assign(body.style, { margin: '0', height: '100%', overflow: 'hidden' });
      Object.assign(frame.style, { border: '0', display: 'block', width: '100%', height: '100%' });
      frame.addEventListener('load', () => frame.focus(), { once: true });
      body.append(frame);
      html.append(head, body);
    };
    // Wait until the text has finished loading, so nothing is added after the editor.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true });
    else build();

    // Gone (uninstalled, removed or reloaded): close this window.
    try {
      chrome.runtime.connect({ name: 'mygc:host' }).onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        if (!alive()) closeWindow();
      });
    } catch (_) {}
    const timer = setInterval(() => { if (!alive()) { clearInterval(timer); closeWindow(); } }, 1000);
  }).catch(unhide);
})();
