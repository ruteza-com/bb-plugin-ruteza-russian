import entries from './phrases.json';
import { variableLabel } from './variable-labels';

export const phraseKey = (value: string): string => value.replace(/\s+/gu, ' ').trim();
const base = new Map(Object.entries(entries).map(([en, ru]) => [phraseKey(en), ru]));
export const phraseCount = base.size;

export function createLexicon(custom: string = '') {
  const words = new Map(base);
  const overrides = new Set<string>();
  let error: string | null = null;
  try {
    const parsed: unknown = JSON.parse(custom || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Ожидается объект JSON');
    for (const [en, ru] of Object.entries(parsed)) {
      if (typeof ru !== 'string' || !ru.trim() || ru.length > 5000) throw new Error('Перевод должен быть непустой строкой');
      words.set(phraseKey(en), ru);
      overrides.add(phraseKey(en));
    }
  } catch (reason) { error = String(reason); }
  const exact = (source: string): string | undefined => {
    const translated = words.get(phraseKey(source));
    return translated && translated !== phraseKey(source) ? source.replace(/\S(?:[\s\S]*\S)?/u, translated) : undefined;
  };
  const get = (source: string): string | undefined => {
    const key = phraseKey(source);
    if (!key || !/[A-Za-z]/u.test(key)) return;
    const label = (value: string) => words.get(phraseKey(value)) ?? variableLabel(value, nested => words.get(phraseKey(nested)) ?? nested) ?? value;
    const variable = variableLabel(key, label);
    if (variable && !words.has(key)) return variable;
    if (/^\d+ (?:minutes?|hours?|processors?|projects?)$/.test(key) && !overrides.has(key)) return variable;
    const translated = words.get(key);
    if (translated && translated !== key) return source.replace(/\S(?:[\s\S]*\S)?/u, translated);
    // Keyboard hints and counts belong to the host. Translate the label only.
    const hint = key.match(/^(.+?)\s*(\([⇧⌘⌥⌃A-Za-z0-9+ ,\\]+\))$/u);
    if (hint && words.has(hint[1].trim())) return `${words.get(hint[1].trim())} ${hint[2]}`;
    const count = key.match(/^(.+?)\s+\((\d+)\)$/u);
    if (count && words.has(count[1])) return `${words.get(count[1])} (${count[2]})`;
    return variableLabel(key, label);
  };
  return { get, exact, error, size: words.size };
}
