type SettingLink = { title: string; path: string; keywords: string };
const pages: [string, string, string][] = [
 ['Общие настройки','', 'диалоги чаты редактирование архив сообщения контекст команды ссылки localhost терминал ветки голосовой микрофон статистика диагностика конфиденциальность'],
 ['Продолжать прерванные задачи после перезапуска','', 'перезапуск прерывание сбой восстановление задачи'],
 ['Действие Enter во время работы агента','', 'enter ввод очередь уточнить отправить'],
 ['Установка CLI и навыков','', 'cli навыки терминал установка команды'],
 ['Провайдеры','/providers','агенты codex claude модель скорость тариф производительность простой память сеансы завершённые ответы'],
 ['Сервисы ИИ','/ai-services','заголовки названия веток коммиты сообщения распознавание голос микрофон'],
 ['Оформление','/appearance','тема светлая тёмная палитра цвета значок вкладки интерфейс навигация markdown визуализации панели затемнение'],
 ['Клавиатура','/keyboard','клавиши сочетания горячие кнопки назначение команды фокус ответы переход чаты'],
 ['Браузер','/browser','браузеры импорт сеансы вход авторизация cookies'],
 ['Файлы','/files','редактор просмотр pdf приложения finder открытие расширения'],
 ['Проекты','/projects','папки репозитории git добавить проект'],
 ['Компьютеры','/machines','устройства машины хост сервер удалённый сеть подключение'],
 ['Мобильные устройства','/mobile','телефон приложение android ios qr testflight'],
 ['Переменные окружения','/environment-variables','окружение переменные env значения среда'],
 ['Обновления','/updates','версия приложение обновить загрузка установка история изменений'],
 ['Установленные плагины','/plugins','расширения плагины включить отключить установить обновить удалить'],
 ['Каталоги плагинов','/marketplaces','каталог магазин источник маркетплейс сообщество git npm'],
 ['Эксперименты','/experiments','экспериментальные возможности функции'],
 ['Сообщество','/community','помощь поддержка discord github ошибка предложение'],
 ['Архив чатов','/archived','архив диалоги восстановить удалённые'],
 ['Русский BB · Рутеза','/plugins/ruteza-russian','русский язык перевод переводчик словарь подписи сохранить названия'],
 ['Агенты ACP','/plugins/provider-acp','acp агенты адаптер установка json command'],
 ['Аккаунт BB','/plugins/bb-account','аккаунт вход выйти облако регистрация bb cloud'],
 ['Удалённый доступ bb connect','/plugins/connect','удалённый адрес подключение интернет телефон безопасность'],
 ['Руководство BB','/plugins/bb-guide','руководство подсказки инструкция введение навыки агента'],
 ['Подключение Claude Code','/plugins/provider-claude-code','claude code провайдер настройки параметры модель авторизация'],
 ['Подключение Codex','/plugins/provider-codex','codex провайдер модель авторизация настройки параметры'],
 ['Одновременные задачи','/plugins/concurrency-limit','параллельные одновременные задачи лимит процессоры'],
 ['Свои инструкции','/plugins/custom-instructions','пользовательские инструкции правила агенты системный запрос'],
 ['Git','/plugins/bb--git','git ветки изменения файлы разница diff коммит'],
 ['Состояние запросов на слияние GitHub','/plugins/bb--github-pr-status','github pull request pr слияние проверки запросы'],
 ['Предотвращение сна','/plugins/keep-awake','сон пробуждение спящий режим компьютер питание'],
 ['Повтор запросов к провайдерам','/plugins/provider-retry','повтор ошибка лимит подписка восстановление сброс ожидание'],
 ['Расход и лимиты','/plugins/bb--provider-usage','токены расход лимиты использование подписка счётчик'],
 ['Push-уведомления','/plugins/push-notifications','уведомления внимание телефон браузер приложение'],
 ['Отдельная рабочая копия','/plugins/environment-git-worktree','worktree рабочие копии окружение ветка'],
];
export const findSettings = (query: string): SettingLink[] => {
 const words = query.toLocaleLowerCase('ru').replace(/ё/g,'е').trim().split(/\s+/).filter(Boolean);
 if (!words.length) return [];
 return pages.map(([title,path,keywords])=>({title,path:'/settings'+path,keywords})).filter(row=>words.every(word=>(row.title+' '+row.keywords).toLocaleLowerCase('ru').replace(/ё/g,'е').includes(word.length>5?word.slice(0,-2):word))).slice(0,8);
};

/** A local, additive Russian search popover. BB retains its native English search. */
export function attachRussianSearch(doc: Document) {
 let panel: HTMLElement | undefined;
 let lastQuery = '';
 let dismissed = '';
 const input = () => doc.querySelector<HTMLInputElement>('input[role="combobox"][aria-label="Поиск в настройках"],input[role="combobox"][aria-label="Search settings"]');
 const refresh = () => {
   const field=input(), query=field?.value.trim()??'';
   if(query!==lastQuery){dismissed='';lastQuery=query;}
   if(!field||!doc.location.pathname.startsWith('/settings')||!/[А-Яа-яЁё]/u.test(query)||dismissed===query){panel?.remove();panel=undefined;return;}
   const matches=findSettings(query);
   if(!panel){panel=doc.createElement('section');panel.dataset.rutezaKeep='';panel.setAttribute('aria-label','Поиск настроек на русском');doc.body.append(panel);}
   const rect=field.getBoundingClientRect();
   Object.assign(panel.style,{position:'fixed',zIndex:'10000',left:Math.max(8,rect.left-24)+'px',top:rect.bottom+8+'px',width:Math.min(380,doc.documentElement.clientWidth-16)+'px',padding:'12px',background:'var(--popover, #202020)',color:'var(--popover-foreground, #eeeeee)',border:'1px solid var(--border, #555)',borderRadius:'8px',boxShadow:'0 8px 24px #0005',font:'inherit'});
   // Reuse focused links on unrelated host updates rather than rebuilding the popover.
   if(panel.dataset.query===query)return;
   panel.dataset.query=query;panel.replaceChildren();
   const title=doc.createElement('p');title.textContent='Поиск настроек на русском';title.style.margin='0 0 8px';panel.append(title);
   if(!matches.length){const empty=doc.createElement('p');empty.textContent='Раздел не найден. Попробуйте другое слово.';panel.append(empty);}
   for(const match of matches){const link=doc.createElement('a');link.textContent=match.title;link.href=match.path;Object.assign(link.style,{display:'block',padding:'9px 4px',color:'inherit',textDecoration:'underline',textUnderlineOffset:'3px'});panel.append(link);}
 };
 const onInput=(event:Event)=>{if(event.target===input())refresh();};
 const onKey=(event:KeyboardEvent)=>{if(event.target!==input())return;if(event.key==='Escape'){dismissed=lastQuery;panel?.remove();panel=undefined;}if(event.key==='Enter'&&panel?.querySelector('a')){event.preventDefault();event.stopPropagation();panel.querySelector('a')!.click();}};
 doc.addEventListener('input',onInput);doc.addEventListener('keydown',onKey,true);
 doc.defaultView?.addEventListener('resize',refresh);
 return {refresh,stop(){doc.removeEventListener('input',onInput);doc.removeEventListener('keydown',onKey,true);doc.defaultView?.removeEventListener('resize',refresh);panel?.remove();}};
}
