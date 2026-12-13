/* My YouTube Guitar Companion: PDF preview window. preview.html?note=<videoId>[&print=1] */
(async () => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const noteId = params.get('note') || '_general';
  const autoPrint = params.get('print') === '1';

  let toastTimer = null;
  function toast(msg, isError = false) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.toggle('error', isError);
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function fail(msg) {
    $('pvStatus').textContent = msg;
    $('pvStatus').hidden = false;
    $('pdf').hidden = true;
  }

  const key = `notes:${noteId}`;
  const note = (await chrome.storage.local.get(key))[key];
  if (!note) return fail('There are no notes to preview yet.');

  const title = note.title || 'My YouTube Guitar Companion';
  document.title = `Preview – ${title}`;
  $('pvTitle').textContent = title;

  const render = $('render');
  render.innerHTML = note.html;
  // View ▸ Song Details off: no details line here either
  try { const r = await chrome.storage.local.get('showDetails'); if (r && r.showDetails === false) render.querySelectorAll('.fn-details').forEach((n) => n.remove()); } catch (_) {}

  let blob;
  try {
    await document.fonts.ready;
    const k = await chrome.storage.local.get('keepParts').catch(() => ({}));
    blob = await window.FretPDF.build(render, { title, keep: !(k && k.keepParts === false) });
  } catch (e) {
    return fail(`Couldn't create the PDF: ${e.message}`);
  }

  const frame = $('pdf');
  frame.src = URL.createObjectURL(blob);
  frame.hidden = false;
  $('pvStatus').hidden = true;
  $('pvSave').disabled = false;
  $('pvPrint').disabled = false;

  function printPdf() {
    try { frame.contentWindow.focus(); frame.contentWindow.print(); }
    catch (_) { toast('Use the print button in the PDF toolbar.', true); }
  }
  if (autoPrint) frame.addEventListener('load', () => setTimeout(printPdf, 300), { once: true });

  $('pvPrint').addEventListener('click', printPdf);
  $('pvSave').addEventListener('click', async () => {
    const name = window.FretPDF.fileName(title);
    const handle = await window.FretPDF.pickSaveLocation(name);
    if (handle === false) return;
    try {
      const saved = await window.FretPDF.save(blob, name, handle);
      if (handle) toast(`Saved ${saved}`);
    } catch (e) {
      toast(`Save failed: ${e.message}`, true);
    }
  });

  // Keyboard: Ctrl+S save, Ctrl+P print, Esc close.
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); $('pvSave').click(); }
    else if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); printPdf(); }
    else if (e.key === 'Escape') window.close();
  });
})();
