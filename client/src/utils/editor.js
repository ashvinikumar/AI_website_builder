// Script injected into the preview iframe (builder only) to support click-to-edit.
// Communicates with the parent window via postMessage. It is never saved with the project code.
export const EDITOR_SCRIPT = `<script data-ai-editor>
(function () {
  var enabled = false, selected = null, hovered = null;
  var style = document.createElement('style');
  style.setAttribute('data-ai-editor', '');
  style.textContent = '.ai-hover{outline:2px dashed #818cf8 !important;outline-offset:2px !important;cursor:pointer !important}' +
    '.ai-selected{outline:2px solid #6366f1 !important;outline-offset:2px !important}';
  document.head.appendChild(style);

  function cleanClass(el) {
    return (el.getAttribute('class') || '').split(/\\s+/).filter(function (c) {
      return c && c !== 'ai-hover' && c !== 'ai-selected';
    }).join(' ');
  }
  // Text is editable when the element only contains text and <br> line breaks.
  function isTextEditable(el) {
    for (var i = 0; i < el.children.length; i++) if (el.children[i].tagName !== 'BR') return false;
    return true;
  }
  function getText(el) {
    var s = '';
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) s += n.textContent.replace(/\\s+/g, ' ');
      else if (n.nodeName === 'BR') s += '\\n';
    });
    return s.split('\\n').map(function (l) { return l.trim(); }).join('\\n');
  }
  function setText(el, text) {
    while (el.firstChild) el.removeChild(el.firstChild);
    text.split('\\n').forEach(function (line, i) {
      if (i) el.appendChild(document.createElement('br'));
      el.appendChild(document.createTextNode(line));
    });
  }
  function info(el) {
    var cs = getComputedStyle(el);
    return {
      id: el.getAttribute('data-ai-id'),
      tagName: el.tagName.toLowerCase(),
      className: cleanClass(el),
      text: isTextEditable(el) ? getText(el) : null,
      styles: {
        padding: cs.padding, margin: cs.margin, fontSize: cs.fontSize,
        color: cs.color, backgroundColor: cs.backgroundColor
      }
    };
  }
  function send(type, payload) { parent.postMessage({ source: 'ai-editor', type: type, payload: payload }, '*'); }
  function clearHover() { if (hovered) { hovered.classList.remove('ai-hover'); hovered = null; } }
  function clearSelected() { if (selected) { selected.classList.remove('ai-selected'); selected = null; } }

  document.addEventListener('mouseover', function (e) {
    if (!enabled) return;
    var el = e.target.closest && e.target.closest('[data-ai-id]');
    if (hovered && hovered !== el) clearHover();
    if (el && el !== selected) { el.classList.add('ai-hover'); hovered = el; }
  }, true);
  document.addEventListener('mouseleave', clearHover, true);

  document.addEventListener('click', function (e) {
    if (!enabled) return;
    var el = e.target.closest && e.target.closest('[data-ai-id]');
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    clearHover(); clearSelected();
    selected = el; el.classList.add('ai-selected');
    send('ELEMENT_SELECTED', info(el));
  }, true);

  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.source !== 'ai-builder') return;
    if (d.type === 'SET_ENABLED') { enabled = !!d.enabled; if (!enabled) { clearHover(); clearSelected(); } }
    if (d.type === 'CLEAR_SELECTION') clearSelected();
    if (d.type === 'UPDATE_ELEMENT') {
      var p = d.payload || {};
      var el = document.querySelector('[data-ai-id="' + p.id + '"]');
      if (!el) return;
      if (p.text != null && isTextEditable(el)) setText(el, p.text);
      if (p.className != null) el.setAttribute('class', p.className + (el === selected ? ' ai-selected' : ''));
      if (p.styles) Object.keys(p.styles).forEach(function (k) { el.style[k] = p.styles[k]; });
      send('ELEMENT_UPDATED', info(el));
    }
  });
  send('READY');
})();
</script>`;

// Adds a stable data-ai-id to every element so edits in the iframe can be mirrored onto the source document.
export function isTextEditable(el) {
  return [...el.children].every((c) => c.tagName === 'BR');
}

export function setElementText(el, text) {
  const doc = el.ownerDocument;
  el.replaceChildren();
  text.split('\n').forEach((line, i) => {
    if (i) el.appendChild(doc.createElement('br'));
    el.appendChild(doc.createTextNode(line));
  });
}
export function prepareDocument(code) {
  const doc = new DOMParser().parseFromString(code || '', 'text/html');
  let i = 0;
  doc.body?.querySelectorAll('*').forEach((el) => el.setAttribute('data-ai-id', String(i++)));
  return doc;
}

export function serializeDocument(doc) {
  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

export function injectEditor(html) {
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${EDITOR_SCRIPT}</body>`) : html + EDITOR_SCRIPT;
}

// Returns clean HTML (without editor ids) for saving.
export function cleanDocument(doc) {
  const clone = doc.cloneNode(true);
  clone.querySelectorAll('[data-ai-id]').forEach((el) => el.removeAttribute('data-ai-id'));
  clone.querySelectorAll('[data-ai-editor]').forEach((el) => el.remove());
  return serializeDocument(clone);
}

export function rgbToHex(value) {
  if (!value) return '#000000';
  if (value.startsWith('#')) return value.length === 4 ? `#${[...value.slice(1)].map((c) => c + c).join('')}` : value.slice(0, 7);
  const m = value.match(/[\d.]+/g);
  if (!m || m.length < 3) return '#000000';
  return `#${m
    .slice(0, 3)
    .map((n) => Math.round(Number(n)).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function downloadHtml(code, name = 'website') {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'website';
  const blob = new Blob([code], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
