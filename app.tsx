import {SupportCard,SupportSettings} from './support-app';
import { useEffect, useState } from 'react';
import { definePluginApp, useSettings } from '@get-bb/plugin-sdk/app';
import { localizeWindow, type LanguageReport } from './localizer';
import { phraseCount } from './lexicon';

let active: ReturnType<typeof localizeWindow> | undefined;
function TranslationLifecycle() {
  const { values } = useSettings();
  const enabled = values?.rutezaEnabled;
  const custom = values?.rutezaDictionary;
  const keep = values?.rutezaKeep;
  useEffect(() => {
    if (enabled === false || !values) return;
    const session = localizeWindow(document, String(custom ?? '{}'), String(keep ?? ''));
    active = session;
    return () => { session.stop(); if (active === session) active = undefined; };
  }, [enabled, custom, keep, Boolean(values)]);
  return null;
}
function RussianSettings() {
  const [report, setReport] = useState<LanguageReport>();
  const { values } = useSettings();
  return <section aria-label="Проверка русского интерфейса" style={{ display: 'grid', gap: 12 }}>
    <p>Самостоятельный переводчик Рутезы. Версия 0.2.6. Встроенный словарь: {phraseCount} фраз.</p>
    <p>Перевод работает на этом компьютере без отправки текста во внешние сервисы. Код, терминалы, поля ввода и сообщения в чатах сохраняются.</p>
    <p>Состояние: {values?.rutezaEnabled === false ? 'выключен' : 'включён'}.</p>
    <button type="button" onClick={() => { active?.refresh(); setReport(active?.report()); }}>Проверить открытый раздел</button>
    {report && <div aria-live="polite"><p>Замен: {report.replacements}. Фраз для проверки: {report.unknown.length}.</p>{report.error && <p role="alert">Ошибка дополнительных переводов: {report.error}</p>}
    <details><summary>Фразы для проверки</summary><ul>{report.unknown.map(text => <li key={text} translate="no">{text}</li>)}</ul></details></div>}
    <p>Плагин переводит интерфейс BB. Системное меню macOS и встроенные страницы внешних сайтов управляются самими приложениями.</p>
    <a href="https://ruteza.com/ruteza-ai/russian-bb/" target="_blank" rel="noreferrer">Русский BB от Рутезы</a>
  </section>;
}
export default definePluginApp(app => {
  app.slots.experimental_appOverlay({ id: 'ruteza-language-lifecycle', component: TranslationLifecycle });
  app.slots.experimental_appOverlay({id:'ruteza-github-support',component:SupportCard});
  app.slots.settingsSection({id:'ruteza-github-support-settings',title:'Поддержать Русский BB',component:SupportSettings});
  app.slots.settingsSection({ id: 'ruteza-language-report', title: 'Русский BB · Рутеза', component: RussianSettings });
});
