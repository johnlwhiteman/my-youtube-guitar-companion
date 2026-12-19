/* My YouTube Guitar Companion · File ▸ Save ▸ Word Document (.docx)
 *
 * This song's notes as a Word document: the title, section labels, chord lines
 * (bold) over their lyrics in a fixed-width font so they stay lined up, tab and
 * strum lines, bold / italic / underline / colour, and pictures (chord charts,
 * scales, strum patterns). Built here, from your notes only; nothing is sent
 * anywhere. Opens in Word, Google Docs, LibreOffice and Pages.
 */
(() => {
  'use strict';
  const E = window.FretEditor;
  if (!E) return;
  const editor = document.getElementById('editor');

  // ----- A small zip (stored, no compression: Word reads it fine) -----
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {   // [{ name, data: Uint8Array }]
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true);
      h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, f.data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
      c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + size;
    }
    const cdSize = central.reduce((n, x) => n + x.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ----- Notes → WordprocessingML -----
  const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONO = 'Courier New';
  const hex = (css) => {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(css || '');
    if (!m || (m[4] != null && +m[4] === 0)) return null;
    return [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  async function picture(img, media) {
    const src = img.getAttribute('src') || '';
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(src);
    if (!m) return '';
    const ext = m[1].toLowerCase() === 'png' ? 'png' : 'jpeg';
    const bin = atob(m[2]);
    const data = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    const nat = await new Promise((res) => { const im = new Image(); im.onload = () => res([im.naturalWidth, im.naturalHeight]); im.onerror = () => res([300, 200]); im.src = src; });
    const wPx = parseFloat(img.style.width) || img.width || nat[0];
    const hPx = wPx * (nat[1] / Math.max(1, nat[0]));
    const n = media.length + 1;
    media.push({ name: `word/media/image${n}.${ext}`, data, ext, id: `rIdImg${n}` });
    const cx = Math.round(Math.min(wPx, 620) * 9525), cy = Math.round(hPx * (Math.min(wPx, 620) / wPx) * 9525);
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}" descr="${x(img.getAttribute('alt') || '')}"/>`
      + '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
      + `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr>`
      + `<pic:blipFill><a:blip r:embed="rIdImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
      + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>`
      + '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  // The runs of one block: text with its bold / italic / underline / colour, and pictures
  async function runs(block, base, media) {
    const out = [];
    const walk = async (node, fmt) => {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) {
          const t = n.data.replace(/ /g, ' ');
          if (!t) continue;
          const rp = [];
          if (fmt.font) rp.push(`<w:rFonts w:ascii="${fmt.font}" w:hAnsi="${fmt.font}" w:cs="${fmt.font}"/>`);
          if (fmt.b) rp.push('<w:b/>');
          if (fmt.i) rp.push('<w:i/>');
          if (fmt.u) rp.push('<w:u w:val="single"/>');
          if (fmt.color) rp.push(`<w:color w:val="${fmt.color}"/>`);
          if (fmt.size) rp.push(`<w:sz w:val="${fmt.size}"/><w:szCs w:val="${fmt.size}"/>`);
          out.push(`<w:r>${rp.length ? `<w:rPr>${rp.join('')}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`);
        } else if (n.nodeType === 1) {
          if (n.tagName === 'IMG') { out.push(await picture(n, media)); continue; }
          if (n.tagName === 'BR') { if (n.nextSibling) out.push('<w:r><w:br/></w:r>'); continue; }   // a trailing <br> only keeps an empty line open
          const f = { ...fmt };
          const tag = n.tagName;
          if (tag === 'B' || tag === 'STRONG') f.b = true;
          if (tag === 'I' || tag === 'EM') f.i = true;
          if (tag === 'U') f.u = true;
          const st = n.style || {};
          if (/bold|[6-9]00/.test(st.fontWeight || '')) f.b = true;
          if (st.fontStyle === 'italic') f.i = true;
          if (/underline/.test(st.textDecoration || st.textDecorationLine || '')) f.u = true;
          const c = hex(st.color) || (n.getAttribute && /^#?[0-9a-f]{6}$/i.test(n.getAttribute('color') || '') ? n.getAttribute('color').replace('#', '').toUpperCase() : null);
          if (c) f.color = c;
          await walk(n, f);
        }
      }
    };
    await walk(block, base);
    return out.join('');
  }
  async function documentXml(media, root = editor) {
    const body = [];
    const blocks = [...root.children];
    // keep each part (a section, or a verse) on one page: "keep with next" on all but its last line
    const keepNext = new Set();
    const P = window.FretPages;
    if (window.FretSections && root === editor) window.FretSections.blocksToKeep(editor, P ? P.keep() : true).forEach((g) => g.slice(0, -1).forEach((b) => keepNext.add(b)));
    for (const b of blocks) {
      const cl = b.classList;
      const tag = b.tagName;
      let ppr = `${keepNext.has(b) ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="0"/>`;
      const base = { font: MONO, size: 21 };                     // 10.5 pt, fixed width so chords stay over their words
      if (/^H[1-3]$/.test(tag)) {
        Object.assign(base, { font: 'Calibri', b: true, size: { H1: 40, H2: 32, H3: 26 }[tag] });
        ppr = '<w:spacing w:before="0" w:after="160"/>';
      } else if (cl.contains('fn-section')) {
        base.b = true;
      } else if (cl.contains('fn-chordline')) {
        Object.assign(base, { b: true, color: '1F4E9E' });
      }
      if (tag === 'UL' || tag === 'OL') {
        for (const li of b.querySelectorAll('li')) body.push(`<w:p><w:pPr>${ppr}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="${MONO}" w:hAnsi="${MONO}"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">•  </w:t></w:r>${await runs(li, base, media)}</w:p>`);
        continue;
      }
      if (tag === 'HR' && cl.contains('fn-pagebreak')) { body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'); continue; }
      if (tag === 'HR') { body.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="AAAAAA"/></w:pBdr></w:pPr></w:p>'); continue; }
      body.push(`<w:p><w:pPr>${ppr}</w:pPr>${await runs(b, base, media)}</w:p>`);
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
      + `<w:body>${body.join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  }
  async function build(root = editor, title = null) {
    const media = [];
    const doc = await documentXml(media, root);
    const enc = new TextEncoder();
    const exts = [...new Set(media.map((m) => m.ext))];
    const files = [
      { name: '[Content_Types].xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
        + exts.map((e) => `<Default Extension="${e}" ContentType="image/${e}"/>`).join('')
        + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(title || E.getTitle() || 'Notes')}</dc:title><dc:creator>My YouTube Guitar Companion</dc:creator></cp:coreProperties>` },
      { name: 'word/_rels/document.xml.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + media.map((m) => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name.split('/').pop()}"/>`).join('') + '</Relationships>' },
      { name: 'word/document.xml', text: doc },
    ].map((f) => ({ name: f.name, data: enc.encode(f.text) }));
    media.forEach((m) => files.push({ name: m.name, data: m.data }));
    return zip(files);
  }

  // no spaces: words joined by dashes (My-Song-Title.docx)
  const safeName = (s) => (String(s || 'Notes').replace(/[\\/:*?"<>|#&'%]+/g, ' ').trim().replace(/[\s-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'Notes');
  /** Save the notes (or another element's paragraphs, e.g. the Notebook) as a Word document. */
  async function save(root = editor, title = null) {
    if (!(root instanceof Element)) root = editor;
    const name = `${safeName(title || E.getTitle())}.docx`;
    let handle = null;
    if (window.showSaveFilePicker) {
      try {
        handle = await window.showSaveFilePicker({ id: 'mygc-docx', suggestedName: name, types: [{ description: 'Word document (.docx)', accept: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] } }] });
      } catch (e) { if (e.name === 'AbortError') return; handle = null; }
    }
    E.toast('Creating the Word document…');
    try {
      const blob = await build(root, title);
      if (handle) { const w = await handle.createWritable(); await w.write(blob); await w.close(); E.toast(`Saved ${handle.name}`); }
      else {
        const url = URL.createObjectURL(blob);
        if (window.chrome && chrome.downloads) await chrome.downloads.download({ url, filename: name, saveAs: true, conflictAction: 'uniquify' });
        else { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        E.toast(`Saved ${name}`);
      }
    } catch (e) {
      E.toast(`Couldn't save the Word document: ${e.message}`, true);
    }
  }
  window.FretDocx = { save, build };
})();
