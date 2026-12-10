import { createLexicon, phraseKey } from './lexicon';
import { attachRussianSearch } from './settings-search';

const excluded = [
  'script','style','noscript','iframe','svg','canvas','input','textarea','pre','code','kbd','samp',
  '[contenteditable]:not([contenteditable="false"])','[translate="no"]','[data-ruteza-keep]',
  '.monaco-editor','.cm-editor','.xterm','.prose','.markdown-body','[data-message-id]',
  '[data-thread-id]','[data-project-id]','a[href^="/projects/"]','a[href^="/threads/"]','[data-testid*="message-content"]',
].join(',');
const attributes = ['alt', 'aria-label', 'title', 'placeholder', 'data-tooltip', 'data-tooltip-content', 'data-placeholder'];
type Patch = { original: string; rendered: string; write: (value: string) => void; read: () => string };
export type LanguageReport = { replacements: number; unknown: string[]; dictionary: number; error: string | null };

/** A bounded journal owns each changed text/attribute and can restore it independently. */
export function localizeWindow(doc: Document, custom = '', keepNames = '') {
  const lexicon = createLexicon(custom);
  let customHasNew = false;
  try { customHasNew = Object.keys(JSON.parse(custom || '{}')).some(key => phraseKey(key) === 'New'); } catch { /* lexicon reports malformed JSON */ }
  const journal = new Map<Text | Element, Map<string, Patch>>();
  const missed = new Set<string>();
  const search = attachRussianSearch(doc);
  const placeholderStyle = doc.createElement('style');
  placeholderStyle.textContent = '[data-ruteza-editor-placeholder] .is-editor-empty:first-child::before { content: var(--ruteza-editor-placeholder) !important; }';
  doc.head.append(placeholderStyle);
  const keep = new Set(keepNames.split('\n').map(phraseKey).filter(Boolean));
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const view = doc.defaultView!;
  const protectedNode = (node: Element): boolean => Boolean(node.closest(excluded));
  const allowed = (node: Element): boolean => {
    if (protectedNode(node)) return false;
    // User-created titles are never translated, including titles named “Settings”.
    if (node.closest('[data-sidebar-thread-row], [data-sidebar-project-row], [data-testid="thread-title"]')) return false;
    return true;
  };
  const lookup = (source: string, element: Element | null): string | undefined => element?.closest('[data-plugin-overview]') ? lexicon.exact(source) : lexicon.get(source);
  const shouldKeep = (text: string) => keep.has(phraseKey(text));
  const patch = (owner: Text | Element, slot: string, value: string, read: () => string, write: (next: string) => void) => {
    if (shouldKeep(value)) return;
    let rows = journal.get(owner);
    let previous = rows?.get(slot);
    const current = read();
    if (previous && current !== previous.rendered) previous = undefined;
    const source = previous?.original ?? current;
    const machineLink = owner instanceof view.Element && owner.matches('a[href^="/settings/machines/"]') && ['aria-label', 'title'].includes(slot) ? source.match(/^Open (.+)$/u) : null;
    const button = owner instanceof view.Text ? owner.parentElement?.closest('button,[role="button"]') : null;
    const buttonLabel = button ? journal.get(button)?.get('aria-label')?.original ?? button.getAttribute('aria-label') ?? '' : '';
    const translated = machineLink ? `Открыть компьютер «${machineLink[1]}»` : phraseKey(source) === 'New' && !customHasNew && owner instanceof view.Text && ['New', ...(previous?.rendered === 'Создать' ? ['Создать'] : [])].includes(phraseKey(owner.parentElement?.closest('button,[role="button"],[role="menuitem"]')?.textContent ?? ''))
      ? source.replace(/\S(?:[\s\S]*\S)?/u, /^(?:Install |.+ installed(?: —|$))/u.test(buttonLabel) ? 'Новинка' : 'Создать') : lookup(source, owner instanceof view.Element ? owner : owner.parentElement);
    if (translated === undefined || translated === source) {
      if (/^\/(?:settings|plugins)(?:\/|$)/u.test(doc.location.pathname) && /[A-Za-z]{3}/u.test(source) && !/[А-Яа-яЁё@]/u.test(source) && source.length < 1800 && !/https?:|\b[A-Za-z0-9_-]{30,}\b/u.test(source)) missed.add(phraseKey(source));
      return;
    }
    if (!rows) { rows = new Map(); journal.set(owner, rows); }
    rows.set(slot, { original: source, rendered: translated, read, write });
    if (current !== translated) write(translated);
  };
  const ownValue = (owner: Element, slot: string, value: string, read: () => string, write: (value: string) => void) => {
    let rows = journal.get(owner);
    if (!rows) { rows = new Map(); journal.set(owner, rows); }
    const old = rows.get(slot), current = read();
    rows.set(slot, { original: old && current === old.rendered ? old.original : current, rendered: value, read, write });
    if (current !== value) write(value);
  };
  const originalText = (node: Text): string => {
    const entry = journal.get(node)?.get('text');
    return entry && node.data === entry.rendered ? entry.original : node.data;
  };
  const commitText = (node: Text, original: string, rendered: string) => {
    let rows = journal.get(node);
    if (!rows) { rows = new Map(); journal.set(node, rows); }
    rows.set('text', { original, rendered, read: () => node.data, write: v => { node.data = v; } });
    node.data = rendered;
  };
  const translateSentence = (element: Element): boolean => {
    // Inline sentence translation preserves the host's elements, listeners and link targets.
    if (!allowed(element)) return false;
    if ([...element.children].some(child => !['SPAN','STRONG','EM','B','I','CODE','A','KBD'].includes(child.tagName))) return false;
    const walker = doc.createTreeWalker(element, view.NodeFilter.SHOW_TEXT);
    const parts: { node: Text; source: string; fixed: boolean }[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.parentElement?.closest('svg')) continue;
      const source = originalText(node);
      parts.push({ node, source, fixed: Boolean(node.parentElement?.closest('code,kbd,a,[translate="no"]')) });
    }
    if (parts.length < 2) return false;
    const source = parts.map(p => p.source).join('');
    if (source.length > 1800 || shouldKeep(source)) return false;
    const translated = lookup(source, element);
    if (!translated) return false;
    const fixed = parts.filter(p => p.fixed);
    let offset = 0;
    const targets = new Map<Text, string>();
    let pending: typeof parts = [];
    const distribute = (text: string) => {
      if (!pending.length) return !text.trim();
      // Proportional word boundaries retain inline emphasis without replacing markup.
      let from = 0;
      const weight = pending.reduce((n, p) => n + p.source.length, 0) || 1;
      let consumed = 0;
      pending.forEach((p, index) => {
        consumed += p.source.length;
        let to = index === pending.length - 1 ? text.length : Math.round(text.length * consumed / weight);
        while (to < text.length && to > from && !/\s/u.test(text[to - 1])) to++;
        to = Math.max(from, to);
        targets.set(p.node, text.slice(from, to)); from = to;
      });
      pending = [];
      return true;
    };
    for (const part of parts) {
      if (!part.fixed) { pending.push(part); continue; }
      const position = translated.indexOf(part.source, offset);
      if (position < 0 || !distribute(translated.slice(offset, position))) return false;
      offset = position + part.source.length;
    }
    if (!distribute(translated.slice(offset))) return false;
    for (const part of parts) if (!part.fixed) commitText(part.node, part.source, targets.get(part.node) ?? '');
    return true;
  };
  const sweep = () => {
    if (disposed || !doc.body) return;
    observer.disconnect();
    missed.clear();
    if (/^\/(?:settings|plugins|skills)(?:\/|$)/u.test(doc.location.pathname)) {
      patch(doc.documentElement, 'document-title', doc.title, () => doc.title, value => { doc.title = value; });
    }
    const walker = doc.createTreeWalker(doc.body, view.NodeFilter.SHOW_ELEMENT);
    const nodes: Element[] = [doc.body];
    while (walker.nextNode()) nodes.push(walker.currentNode as Element);
    const handled = new Set<Text>();
    for (const element of nodes) {
      const field = element.matches('input,textarea,[contenteditable="true"][role="textbox"]') && !element.parentElement?.closest(excluded);
      if (!allowed(element) && !field) continue;
      for (const name of attributes) if (element.hasAttribute(name)) patch(element, name, element.getAttribute(name)!, () => element.getAttribute(name) ?? '', v => element.setAttribute(name, v));
      if (field) {
        if (element.matches('[contenteditable="true"][role="textbox"]')) {
          const source = journal.get(element)?.get('data-placeholder')?.original;
          const translated = source && lexicon.get(source);
          if (translated && element instanceof view.HTMLElement) {
            // ProseMirror owns its child DOM. Override the visual placeholder through CSS,
            // without writing into its document or competing with its mutation observer.
            ownValue(element, 'editor-placeholder-style', JSON.stringify(translated), () => element.style.getPropertyValue('--ruteza-editor-placeholder'), value => value ? element.style.setProperty('--ruteza-editor-placeholder', value) : element.style.removeProperty('--ruteza-editor-placeholder'));
            ownValue(element, 'editor-placeholder-marker', 'true', () => element.getAttribute('data-ruteza-editor-placeholder') ?? '', value => value ? element.setAttribute('data-ruteza-editor-placeholder', value) : element.removeAttribute('data-ruteza-editor-placeholder'));
          }
        }
        continue;
      }
      if (translateSentence(element)) {
        const texts = doc.createTreeWalker(element, view.NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) handled.add(texts.currentNode as Text);
      }
      for (const child of element.childNodes) {
        if (child.nodeType !== view.Node.TEXT_NODE || handled.has(child as Text)) continue;
        const text = child as Text;
        patch(text, 'text', originalText(text), () => text.data, v => { text.data = v; });
      }
    }
    search.refresh();
    // Detached route fragments must not retain an unbounded history.
    for (const node of journal.keys()) if (!node.isConnected) journal.delete(node);
    observer.observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
  };
  const schedule = () => {
    if (!disposed && !timer) timer = setTimeout(() => { timer = undefined; sweep(); }, 40);
  };
  const observer = new view.MutationObserver(schedule);
  const report = (): LanguageReport => ({ replacements: [...journal.values()].reduce((n, rows) => n + rows.size, 0), unknown: [...missed].sort(), dictionary: lexicon.size, error: lexicon.error });
  const stop = () => {
    disposed = true; clearTimeout(timer); observer.disconnect(); search.stop(); placeholderStyle.remove();
    for (const rows of journal.values()) for (const entry of rows.values()) if (entry.read() === entry.rendered) entry.write(entry.original);
    journal.clear();
  };
  sweep();
  return { report, stop, refresh: sweep };
}
