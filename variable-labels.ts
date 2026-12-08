const plural = (n: string, one: string, few: string, many: string) => {
  const value = Number(n), last = value % 10, tail = value % 100;
  return `${n} ${last === 1 && tail !== 11 ? one : last >= 2 && last <= 4 && (tail < 12 || tail > 14) ? few : many}`;
};
export function variableLabel(source: string): string | undefined {
  const rules: [RegExp, (...args: string[]) => string][] = [
    [/^Open thread (\d+)$/, n => `Открыть чат ${n}`],
    [/^Open visible sidebar thread (\d+)\.$/, n => `Открыть чат ${n} в боковой панели.`],
    [/^Focus chat pane (\d+)$/, n => `Перейти к панели чата ${n}`],
    [/^Focus chat pane (\d+) in reading order\.$/, n => `Перейти к панели чата ${n} в порядке чтения.`],
    [/^Choose answer (\d+)$/, n => `Выбрать ответ ${n}`],
    [/^Choose visible answer (\d+) when bb asks a question\.$/, n => `Выбрать видимый ответ ${n} на вопрос BB.`],
    [/^(\d+) minutes?$/, n => plural(n, 'минута', 'минуты', 'минут')],
    [/^(\d+) hours?$/, n => plural(n, 'час', 'часа', 'часов')],
    [/^(\d+) processors?$/, n => plural(n, 'процессор', 'процессора', 'процессоров')],
    [/^(\d+) projects?$/, n => plural(n, 'проект', 'проекта', 'проектов')],
    [/^Plugin: (.+)$/, id => `Плагин: ${id}`],
    [/^Refreshed (.+)$/, date => `Обновлено: ${date}`],
    [/^Disable ([a-z0-9-]+)$/, id => `Отключить ${id}`],
    [/^Enable ([a-z0-9-]+)$/, id => `Включить ${id}`],
    [/^Branch names follow the title\. Using (.+)\.$/, name => `Названия веток формируются по заголовку. Используется ${name}.`],
    [/^Written when you use the Commit action\. Using (.+)\.$/, name => `Создаётся при выполнении действия «Коммит». Используется ${name}.`],
    [/^Transcribes the microphone in the composer\. Using (.+)\.$/, name => `Распознаёт речь с микрофона в поле запроса. Используется ${name}.`],
  ];
  for (const [pattern, render] of rules) { const result = source.match(pattern); if (result) return render(...result.slice(1)); }
}
