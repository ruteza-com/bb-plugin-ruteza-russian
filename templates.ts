import { DICTIONARY } from './dictionary';

/** Translate surrounding UI prose locally; variables never leave the window. */
export function translateTemplate(text: string, names: Set<string>): string | null {
  let m = text.match(/^(Enable|Disable|Install|Uninstall|Update|Reload|Configure|Open) (.+)$/);
  if (m && (names.has(m[2]!) || /^[a-z][a-z0-9-]+$/.test(m[2]!))) {
    const verbs: Record<string, string> = { Open: 'Открыть', Enable: 'Включить', Disable: 'Отключить', Install: 'Установить', Uninstall: 'Удалить', Update: 'Обновить', Reload: 'Перезагрузить', Configure: 'Настроить' };
    return `${verbs[m[1]!]} ${m[2]}`;
  }
  m = text.match(/^Open (.+) details$/);
  if (m && names.has(m[1]!)) return `Открыть сведения: ${m[1]}`;
  m = text.match(/^(.+)'s GitHub avatar$/);
  if (m && names.has(m[1]!)) return `Аватар ${m[1]} на GitHub`;
  m = text.match(/^(\d+) updates? available$/);
  if (m) return `Доступные обновления: ${m[1]}`;
  m = text.match(/^(.+) installed — (.+)$/);
  if (m && names.has(m[1]!)) {
    const label = DICTIONARY[m[2]!];
    const count = m[2]!.match(/^([\d\s,.]+) installs?$/);
    if (label || count) return `${m[1]} установлен — ${label ?? `установок: ${count![1]}`}`;
  }
  m = text.match(/^Filter plugins by (category|source): (.+)$/);
  if (m && DICTIONARY[m[2]!]) return `${m[1] === 'category' ? 'Категория' : 'Источник'}: ${DICTIONARY[m[2]!]}`;
  m = text.match(/^(Sort|Project|Model|Provider): (.+)$/);
  if (m && (DICTIONARY[m[2]!] || names.has(m[2]!))) return `${DICTIONARY[m[1]!] ?? m[1]}: ${DICTIONARY[m[2]!] ?? m[2]}`;
  m = text.match(/^(Expand|Collapse) (.+) section$/);
  if (m && (names.has(m[2]!) || m[2] === 'Pinned')) return `${m[1] === 'Expand' ? 'Развернуть' : 'Свернуть'} раздел ${DICTIONARY[m[2]!] ?? m[2]}`;
  m = text.match(/^New thread in (.+)$/);
  if (m && (names.has(m[1]!) || m[1] === 'Pinned')) return `Новый диалог в ${DICTIONARY[m[1]!] ?? m[1]}`;
  m = text.match(/^(.+) actions$/);
  if (m && (names.has(m[1]!) || m[1] === 'Pinned')) return `Действия: ${DICTIONARY[m[1]!] ?? m[1]}`;
  m = text.match(/^Using (.+)\.$/);
  if (m && names.has(m[1]!)) return `Используется ${m[1]}.`;
  m = text.match(/^Collapse finished (.+) turns$/);
  if (m && names.has(m[1]!)) return `Сворачивать завершённые этапы работы ${m[1]}`;
  m = text.match(/^Record shortcut for (.+), current shortcut (.+)$/);
  if (m && DICTIONARY[m[1]!]) return `Изменить сочетание для «${DICTIONARY[m[1]!]!}». Сейчас: ${m[2] === 'unassigned' ? 'не назначено' : m[2]}`;
  m = text.match(/^Nothing to update on (.+)\.$/);
  if (m && names.has(m[1]!)) return `Для компьютера ${m[1]} обновлений нет.`;
  m = text.match(/^bb puts this in front of every branch it creates for a worktree, such as (.+)\. Leave it empty for no prefix\.$/);
  if (m) return `Префикс добавляется к названию каждой новой ветки рабочей копии bb, например ${m[1]}. Оставьте поле пустым, чтобы создавать ветки без префикса.`;
  m = text.match(/^When enabled, localhost URLs are rewritten to use the same host or IP address you use to open BB\. For example: (https?:\/\/\S+) → (https?:\/\/\S+)$/);
  if (m) return `Заменять localhost в ссылках на адрес, по которому вы открыли BB. Например: ${m[1]} → ${m[2]}`;
  return null;
}
