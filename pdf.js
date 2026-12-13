/* My YouTube Guitar Companion: turn the editor's content into a real PDF (pdfmake).
 *
 * The editor's DOM is walked and each piece of text is styled from its
 * computed CSS (font, size, bold/italic, colour, highlight, strikethrough,
 * superscript/subscript), so the PDF matches what's on screen.
 *
 * Fonts are embedded. Fonts that only exist on some computers are replaced
 * with free look-alikes: Consolas → Inconsolata, Courier → Courier Prime,
 * System Mono → Roboto Mono, Sans → Roboto, Serif → Gelasio (Georgia-like).
 */
window.FretPDF = (() => {
  'use strict';

  // Font files are loaded into pdfmake's virtual file system by name.
  const url = (f) => f;
  const family = (base, { italic = true, bold = true } = {}) => ({
    normal: url(`${base}-latin-400-normal.woff`),
    bold: url(`${base}-latin-${bold ? 700 : 400}-normal.woff`),
    italics: url(`${base}-latin-400-${italic ? 'italic' : 'normal'}.woff`),
    bolditalics: url(`${base}-latin-${bold ? 700 : 400}-${italic ? 'italic' : 'normal'}.woff`),
  });
  const FONTS = {
    RobotoMono: family('roboto-mono'),
    Inconsolata: family('inconsolata', { italic: false }),
    CourierPrime: family('courier-prime'),
    Roboto: family('roboto'),
    Gelasio: family('gelasio'),
    PatrickHand: family('patrick-hand', { italic: false, bold: false }),
  };
  // First family in the CSS font stack → embedded PDF font.
  const FONT_MAP = {
    'roboto mono': 'RobotoMono',
    'consolas': 'Inconsolata',
    'courier new': 'CourierPrime',
    'courier': 'CourierPrime',
    'ui-monospace': 'RobotoMono',
    'monospace': 'RobotoMono',
    'patrick hand': 'PatrickHand',
    'system-ui': 'Roboto',
    'roboto': 'Roboto',
    'georgia': 'Gelasio',
  };

  const PT = 0.75; // CSS px → PDF points
  const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'PRE', 'IMG', 'HR']);
  const IMG_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

  let vfsPromise = null;
  function loadFonts() {
    if (!vfsPromise) {
      const files = new Set();
      Object.values(FONTS).forEach((fam) => Object.values(fam).forEach((f) => files.add(f)));
      vfsPromise = Promise.all([...files].map(async (f) => {
        const res = await fetch(`fonts/pdf/${f}`);
        if (!res.ok) throw new Error(`Missing font ${f}`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return [f, btoa(bin)];
      })).then(Object.fromEntries).catch((e) => { vfsPromise = null; throw e; });
    }
    return vfsPromise;
  }

  // pdfmake 0.3: block every network/URL access (fonts come from the
  // extension itself), then register the fonts once.
  let libReady = false;
  function setupLibrary(vfs) {
    if (libReady) return;
    const pm = window.pdfMake;
    pm.setUrlAccessPolicy(() => false);
    pm.addVirtualFileSystem(vfs);
    pm.setFonts(FONTS);
    libReady = true;
  }

  let libPromise = null;
  function loadLibrary() {
    if (window.pdfMake) return Promise.resolve();
    if (!libPromise) {
      libPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'lib/pdfmake.min.js';
        s.onload = resolve;
        s.onerror = () => reject(new Error('Could not load the PDF library'));
        document.head.appendChild(s);
      });
    }
    return libPromise;
  }

  // ---------------------------------------------------------------------------
  function pdfFont(cssFamily) {
    const first = (cssFamily || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    return FONT_MAP[first] || 'RobotoMono';
  }

  function hex(cssColor) {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?/.exec(cssColor || '');
    if (!m) return null;
    if (m[4] !== undefined) {
      const a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      if (a === 0) return null;
    }
    return '#' + [m[1], m[2], m[3]].map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('');
  }

  const isBlock = (el) => BLOCK_TAGS.has(el.tagName);

  // Background and strikethrough aren't inherited, so look up the ancestors.
  function inheritedBackground(el, stopAt) {
    for (let n = el; n && n !== stopAt; n = n.parentElement) {
      const bg = hex(getComputedStyle(n).backgroundColor);
      if (bg) return bg;
      if (isBlock(n)) break;
    }
    return null;
  }
  function hasStrike(el, stopAt) {
    for (let n = el; n && n !== stopAt; n = n.parentElement) {
      if (getComputedStyle(n).textDecorationLine.includes('line-through')) return true;
      if (isBlock(n)) break;
    }
    return false;
  }

  function runFor(textNode, root) {
    const el = textNode.parentElement;
    const cs = getComputedStyle(el);
    const text = textNode.data.replace(/​/g, '');
    if (!text) return null;
    const run = {
      text,
      font: pdfFont(cs.fontFamily),
      fontSize: parseFloat(cs.fontSize) * PT,
      bold: parseInt(cs.fontWeight, 10) >= 600,
      italics: cs.fontStyle === 'italic' || cs.fontStyle.startsWith('oblique'),
      color: hex(cs.color) || '#1b1b1b',
    };
    const ls = parseFloat(cs.letterSpacing);
    if (isFinite(ls) && ls) run.characterSpacing = ls * PT;     // chord lines stay lined up
    const bg = inheritedBackground(el, root);
    if (bg) run.background = bg;
    if (hasStrike(el, root)) run.decoration = 'lineThrough';
    const supSub = el.closest('sup, sub');
    if (supSub && root.contains(supSub)) {
      // pdfmake shrinks sup/sub itself, so start from the surrounding size.
      run.fontSize = parseFloat(getComputedStyle(supSub.parentElement).fontSize) * PT;
      run[supSub.tagName === 'SUP' ? 'sup' : 'sub'] = true;
    }
    return run;
  }

  function collectInline(node, runs, root) {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const r = runFor(child, root);
        if (r) runs.push(r);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === 'BR') runs.push({ text: '\n' });
        else collectInline(child, runs, root);
      }
    }
  }

  function paragraph(runs, blockEl) {
    const cs = getComputedStyle(blockEl);
    const fontSize = parseFloat(cs.fontSize);
    // A trailing <br> doesn't add a line in HTML.
    while (runs.length > 1 && runs[runs.length - 1].text === '\n') runs.pop();
    if (!runs.length || (runs.length === 1 && runs[0].text === '\n')) {
      runs = [{ text: ' ', fontSize: fontSize * PT, font: pdfFont(cs.fontFamily) }];
    }
    const lh = parseFloat(cs.lineHeight);
    const ratio = isFinite(lh) && fontSize ? lh / fontSize : 1.5;
    return {
      text: runs,
      lineHeight: Math.max(1, ratio / 1.3),
      preserveLeadingSpaces: true,
      preserveTrailingSpaces: true,
      margin: [0, (parseFloat(cs.marginTop) || 0) * PT, 0, (parseFloat(cs.marginBottom) || 0) * PT],
    };
  }

  function convertChildren(container, root) {
    const out = [];
    let runs = [];
    const flush = () => {
      if (runs.length) out.push(paragraph(runs, container === root ? root : container));
      runs = [];
    };
    for (const child of container.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const r = runFor(child, root);
        if (r) runs.push(r);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === 'BR') runs.push({ text: '\n' });
        else if (isBlock(child)) { flush(); out.push(...convertBlock(child, root)); }
        else collectInline(child, runs, root);
      }
    }
    flush();
    return out;
  }

  function convertBlock(el, root) {
    // Edit ▸ Insert Page Break
    if (el.tagName === 'HR') {
      if (el.classList.contains('fn-pagebreak')) return [{ text: '', pageBreak: 'after' }];
      return [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 507, y2: 0, lineWidth: 0.6, lineColor: '#bbbbbb' }], margin: [0, 6, 0, 6] }];
    }
    // Pictures My YouTube Guitar Companion put in the notes (scales): PNG/JPEG data only
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src') || '';
      if (!IMG_RE.test(src)) return [];
      const w = parseFloat(el.style.width) || el.naturalWidth / 2 || 300;
      return [{ image: src, width: Math.min(w * PT, 500), margin: [0, 2, 0, 4] }];
    }
    if (el.tagName === 'BLOCKQUOTE') {
      const cs = getComputedStyle(el);
      const inner = convertChildren(el, root);
      const barColor = hex(cs.borderLeftColor) || '#cfcfca';
      const barWidth = (parseFloat(cs.borderLeftWidth) || 3) * PT;
      return [{
        table: { widths: ['*'], body: [[{ stack: inner.length ? inner : [{ text: ' ' }], border: [true, false, false, false] }]] },
        layout: {
          vLineWidth: () => barWidth, hLineWidth: () => 0, vLineColor: () => barColor,
          paddingLeft: () => (parseFloat(cs.paddingLeft) || 12) * PT, paddingRight: () => 0,
          paddingTop: () => 1, paddingBottom: () => 1,
        },
        margin: [0, (parseFloat(cs.marginTop) || 0) * PT, 0, (parseFloat(cs.marginBottom) || 0) * PT],
      }];
    }
    // A block that contains other blocks: recurse; otherwise it's one paragraph.
    if ([...el.children].some(isBlock)) return convertChildren(el, root);
    const runs = [];
    collectInline(el, runs, root);
    return [paragraph(runs, el)];
  }

  // Keep each song section on one page (and always a chord line with its lyric): its
  // paragraphs go in one unbreakable stack, so a section that would be split between
  // two pages starts on the next page instead (unless it's longer than a page).
  function convertKept(root, keep) {
    const groups = window.FretSections.blocksToKeep(root, keep);
    const groupOf = new Map();
    groups.forEach((g, i) => g.forEach((b) => groupOf.set(b, i)));
    const out = [];
    let cur = -1, stack = null, lines = 0;
    const flush = () => { if (stack) out.push(stack.length > 1 && lines <= 48 ? { stack, unbreakable: true } : { stack }); stack = null; cur = -1; lines = 0; };
    for (const node of root.childNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) { if (node.nodeType === Node.TEXT_NODE && node.data.trim()) { flush(); const r = runFor(node, root); if (r) out.push(paragraph([r], root)); } continue; }
      const g = groupOf.has(node) ? groupOf.get(node) : -1;
      const parts = isBlock(node) ? convertBlock(node, root) : (() => { const r = []; collectInline(node, r, root); return r.length ? [paragraph(r, root)] : []; })();
      if (g < 0) { flush(); out.push(...parts); continue; }
      if (g !== cur) { flush(); stack = []; cur = g; }
      stack.push(...parts);
      lines += Math.max(1, node.querySelectorAll('img').length ? 6 : 1);
    }
    flush();
    return out;
  }

  function pageSize() {
    const lang = (navigator.language || 'en-US').toLowerCase();
    return /^(en-us|en-ca|es-mx|fr-ca|es-us)$/.test(lang) || /-(us|ca|mx|ph|cl|co|ve)$/.test(lang) ? 'LETTER' : 'A4';
  }

  /** Build a PDF Blob from an element styled like the editor. */
  async function build(root, { title = 'My YouTube Guitar Companion', keep } = {}) {
    if (keep === undefined) keep = window.FretPages ? window.FretPages.keep() : true;
    // View ▸ Song Details off: the details line isn't saved either
    if (document.documentElement.classList.contains('hide-details') && root.querySelector('.fn-details')) {
      root = root.cloneNode(true);
      root.querySelectorAll('.fn-details').forEach((n) => n.remove());
    }
    const [, vfs] = await Promise.all([loadLibrary(), loadFonts()]);
    setupLibrary(vfs);
    // Read styles in light colours and at 100% zoom, whatever is on screen.
    const html = document.documentElement;
    const prevTheme = html.dataset.theme;
    const prevZoom = root.style.zoom;
    html.dataset.theme = 'light';
    root.style.zoom = '1';
    let content;
    try {
      content = window.FretSections ? convertKept(root, keep) : convertChildren(root, root);
    } finally {
      html.dataset.theme = prevTheme;
      root.style.zoom = prevZoom;
    }
    if (!content.length) content = [{ text: ' ' }];

    const doc = {
      pageSize: pageSize(),
      pageMargins: [44, 48, 44, 54],
      content,
      defaultStyle: { font: 'RobotoMono', fontSize: 10.5, color: '#1b1b1b' },
      info: { title, creator: 'My YouTube Guitar Companion', producer: 'My YouTube Guitar Companion' },
      footer: (current, total) => (total > 1
        ? { text: `${current} / ${total}`, alignment: 'center', font: 'Roboto', fontSize: 8, color: '#9a9a96', margin: [0, 20, 0, 0] }
        : null),
    };
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Creating the PDF took too long')), 30000); });
    try {
      return await Promise.race([window.pdfMake.createPdf(doc).getBlob(), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** A safe file name from a note title. */
  function fileName(title) {
    const base = (title || 'My YouTube Guitar Companion').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    return `${base || 'My YouTube Guitar Companion'}.pdf`;
  }

  /** Save a PDF blob: file picker (remembers the folder) or Chrome's Save As. */
  async function save(blob, name, pickerHandle) {
    if (pickerHandle) {
      const w = await pickerHandle.createWritable();
      await w.write(blob);
      await w.close();
      return pickerHandle.name;
    }
    const u = URL.createObjectURL(blob);
    try {
      await chrome.downloads.download({ url: u, filename: name, saveAs: true, conflictAction: 'uniquify' });
    } finally {
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    }
    return name;
  }

  /** Ask where to save (must be called straight from a click). null = use fallback, false = cancelled. */
  async function pickSaveLocation(name) {
    if (!window.showSaveFilePicker) return null;
    try {
      return await window.showSaveFilePicker({
        id: 'mygc-pdf',
        suggestedName: name,
        types: [{ description: 'PDF document', accept: { 'application/pdf': ['.pdf'] } }],
      });
    } catch (e) {
      if (e.name === 'AbortError') return false;
      return null; // not allowed here (e.g. docked inside YouTube): use Chrome's Save As
    }
  }

  return { build, fileName, save, pickSaveLocation, loadLibrary };
})();
