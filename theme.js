/* My YouTube Guitar Companion theme for every window: Day, Night or System (View menu).
   Follows changes right away, in every open window. */
(() => {
  'use strict';
  const mq = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'system';
  const apply = () => {
    document.documentElement.dataset.theme = mode === 'dark' || (mode === 'system' && mq.matches) ? 'dark' : 'light';
  };
  apply();
  mq.addEventListener('change', apply);
  try {
    chrome.storage.local.get('theme').then((r) => { mode = (r && r.theme) || 'system'; apply(); }).catch(() => {});
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.theme) { mode = ch.theme.newValue || 'system'; apply(); } });
  } catch (_) {}
})();
