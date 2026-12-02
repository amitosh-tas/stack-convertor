import { useCallback, useEffect, useRef } from 'react';
import { editText } from './editText.js';

const editableSelector = 'h1,h2,h3,h4,p,li,blockquote,figcaption';
const selectedSelector = '[data-stack-selected]';

function clearSelection(root) {
  for (const element of root.querySelectorAll(selectedSelector)) {
    element.removeAttribute('data-stack-selected');
    element.removeAttribute('contenteditable');
  }
}

function activateElement(element) {
  clearSelection(element.ownerDocument);
  element.setAttribute('data-stack-selected', '');
  element.setAttribute('contenteditable', 'plaintext-only');
  element.focus();
}

function serializePage(doc) {
  const html = doc.documentElement.cloneNode(true);
  html.querySelector('[data-stack-editor-style]')?.remove();
  clearSelection(html);
  return '<!doctype html>\n' + html.outerHTML;
}

function matchesPage(url, target) {
  const normalize = pathname => pathname.replace(/\/+$/, '') || '/';
  return url.origin === target.origin && url.search === target.search &&
    normalize(url.pathname) === normalize(target.pathname);
}

function appendSection(doc, type) {
  const section = doc.createElement('section');
  section.setAttribute('data-stack-added', 'true');
  section.style.cssText = 'padding:56px 8%;margin:0;background:#f5f6f2;color:#1d3027;font:16px/1.6 system-ui,sans-serif';

  const title = doc.createElement(type === 'hero' ? 'h1' : 'h2');
  title.textContent = type === 'hero' ? 'Your new headline' : 'A new section';
  title.style.cssText = 'font-size:clamp(28px,4vw,52px);margin:0 0 12px';

  const body = doc.createElement('p');
  body.textContent = 'Click here to add your text.';
  body.style.cssText = 'max-width:680px;margin:0 0 12px';
  section.append(title, body);

  if (type === 'image') {
    const image = doc.createElement('img');
    image.alt = '';
    image.src = '';
    image.style.cssText = 'display:block;width:100%;min-height:160px;object-fit:cover;background:#e1e7df';
    section.append(image);
  }

  if (type === 'cta') {
    const button = doc.createElement('button');
    button.textContent = 'Get started';
    button.style.cssText = 'padding:12px 20px;background:#193a2f;color:white;border:0;border-radius:4px';
    section.append(button);
  }

  doc.body.append(section);
  return title;
}

export function useCapturedFrame({ pages, pageIndex, editedPages, onSelectPage, onSelectText, onChangeText, onEdit, onReady }) {
  const frame = useRef(null);
  const activeDocument = useRef(null);
  const readOnly = useRef(false);

  const setReadOnly = useCallback(value => {
    readOnly.current = value;
    if (value && activeDocument.current) clearSelection(activeDocument.current);
  }, []);

  useEffect(() => {
    const iframe = frame.current;
    const source = pages[pageIndex];
    const html = editedPages.current.get(pageIndex) ?? source.html;
    let detachDocument;

    function attachDocument() {
      const doc = iframe.contentDocument;
      if (doc?.URL !== 'about:srcdoc' || activeDocument.current === doc) return;
      detachDocument?.();
      activeDocument.current = doc;

      const style = doc.createElement('style');
      style.textContent = ':is(' + editableSelector + '):empty { min-height: 1em; }' +
        selectedSelector + ' { outline: 2px solid #6558e8 !important; outline-offset: -1px; }';
      style.setAttribute('data-stack-editor-style', '');
      doc.head.append(style);

      function handleClick(event) {
        const link = event.target.closest('a[href]');
        if (link) {
          let target;
          try {
            target = new URL(link.href, doc.baseURI);
          } catch {
            event.preventDefault();
            return;
          }
          if (!['http:', 'https:', 'mailto:', 'tel:'].includes(target.protocol) || target.username || target.password) {
            event.preventDefault();
            return;
          }
          if (target.hash && matchesPage(new URL(source.url), target)) return;
          const index = pages.findIndex(page => matchesPage(new URL(page.url), target));
          event.preventDefault();
          event.stopPropagation();
          if (index >= 0) onSelectPage(index);
          else window.open(target.href, '_blank', 'noopener,noreferrer');
          return;
        }

        const element = event.target.closest(editableSelector);
        if (!element || event.detail < 2 || readOnly.current) return;
        event.preventDefault();
        event.stopPropagation();
        activateElement(element);
        onSelectText(element.textContent);
      }

      function handleInput(event) {
        const element = event.target.closest(selectedSelector);
        if (!element) return;
        onChangeText(element.textContent);
        onEdit(serializePage(doc));
      }

      doc.addEventListener('click', handleClick, true);
      doc.addEventListener('input', handleInput, true);
      onReady(pageIndex);
      detachDocument = () => {
        doc.removeEventListener('click', handleClick, true);
        doc.removeEventListener('input', handleInput, true);
        style.remove();
        activeDocument.current = null;
      };
    }

    iframe.addEventListener('load', attachDocument);
    if (iframe.srcdoc !== html) iframe.srcdoc = html;
    else if (iframe.contentDocument?.readyState === 'complete') attachDocument();
    return () => {
      iframe.removeEventListener('load', attachDocument);
      detachDocument?.();
    };
  }, [pages, pageIndex, editedPages, onSelectPage, onSelectText, onChangeText, onEdit, onReady]);

  function addBlock(type) {
    const doc = activeDocument.current;
    if (readOnly.current || !doc || frame.current?.contentDocument !== doc) return;
    const title = appendSection(doc, type);
    activateElement(title);
    onSelectText(title.textContent);
    onEdit(serializePage(doc));
  }

  function updateText(value) {
    const doc = activeDocument.current;
    const element = doc?.querySelector(selectedSelector);
    if (!element) return;
    editText(element, value);
    onChangeText(value);
    onEdit(serializePage(doc));
  }

  return { frame, addBlock, updateText, setReadOnly };
}
