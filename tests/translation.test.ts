import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createLexicon } from '../lexicon';
import { localizeWindow } from '../localizer';
const page = (html: string) => new JSDOM(html, { url: 'http://bb.test/settings' });
const wait = () => new Promise(resolve => setTimeout(resolve, 70));

test('Russian settings render and restore while keeping the host button instance', () => {
  const dom = page('<button aria-label="Search settings">General</button>');
  const doc = dom.window.document, button = doc.querySelector('button')!;
  let clicks = 0; button.onclick = () => clicks++;
  const run = localizeWindow(doc);
  assert.equal(button.textContent, 'Общие'); assert.equal(button.getAttribute('aria-label'), 'Поиск в настройках');
  button.click(); assert.equal(clicks, 1); assert.equal(doc.querySelector('button'), button);
  run.stop(); assert.equal(button.textContent, 'General'); assert.equal(button.getAttribute('aria-label'), 'Search settings');
});
test('code, editable values, terminal output and chat messages remain intact', () => {
  const dom = page('<code>General</code><pre>Save</pre><input value="General" placeholder="Search settings"><div contenteditable="true">Save</div><div class="xterm">General</div><div class="prose">General</div><div data-message-id="1">Save</div>');
  const doc=dom.window.document; const run=localizeWindow(doc);
  for(const node of doc.querySelectorAll('code,pre,[contenteditable],.xterm,.prose,[data-message-id]')) assert.ok(['Save','General'].includes(node.textContent!));
  assert.equal(doc.querySelector('input')!.value,'General'); assert.equal(doc.querySelector('input')!.placeholder,'Поиск в настройках'); run.stop();
});
test('content written by BB after initial translation becomes the new restoration baseline', async () => {
  const dom=page('<button>General</button>'); const button=dom.window.document.querySelector('button')!;
  const run=localizeWindow(dom.window.document); button.firstChild!.textContent='Providers'; await wait();
  assert.equal(button.textContent,'Провайдеры');run.stop();assert.equal(button.textContent,'Providers');
});
test('new route content is translated without requiring a window refresh',async()=>{
  const dom=page('<main></main>');const run=localizeWindow(dom.window.document);
  dom.window.document.querySelector('main')!.innerHTML='<label>Accounts</label>';await wait();
  assert.equal(dom.window.document.querySelector('label')!.textContent,'Аккаунты');run.stop();
});
test('inline paths, links and their listeners survive sentence translation',()=>{
  const dom=page('<p>Install them into <code>~/.agents/skills</code> and <code>~/.claude/skills</code> so agents outside bb can use the bb CLI.</p><a href="https://example.com">General</a>');
  const doc=dom.window.document, codes=[...doc.querySelectorAll('code')],link=doc.querySelector('a')!;
  const run=localizeWindow(doc);assert.equal(doc.querySelector('p')!.textContent,'Установите навыки в ~/.agents/skills и ~/.claude/skills, чтобы агенты вне BB могли пользоваться bb CLI.');
  assert.equal(doc.querySelector('code'),codes[0]);assert.equal(link.href,'https://example.com/');assert.equal(link.textContent,'Общие');
  run.stop();assert.ok(doc.querySelector('p')!.textContent!.startsWith('Install them into '));
});
test('translation journal does not undo a later host update',()=>{
  const dom=page('<button>General</button>');const run=localizeWindow(dom.window.document);const node=dom.window.document.querySelector('button')!.firstChild!;
  node.textContent='Updated by the host';run.stop();assert.equal(node.textContent,'Updated by the host');
});
test('explicit project/thread titles are excluded even when equal to interface labels',()=>{
  const dom=page('<div data-project-id="p">General</div><div data-thread-id="t">Save</div><div translate="no">General</div>');const run=localizeWindow(dom.window.document);
  assert.equal(dom.window.document.body.textContent,'GeneralSaveGeneral');run.stop();
});
test('custom dictionary and protected names are user controlled',()=>{
  const dom=page('<button>General</button><p>My new action</p>');const run=localizeWindow(dom.window.document,'{"My new action":"Моё действие"}','General');
  assert.equal(dom.window.document.querySelector('button')!.textContent,'General');assert.equal(dom.window.document.querySelector('p')!.textContent,'Моё действие');run.stop();
});
test('malformed custom dictionary leaves the built-in dictionary functional',()=>{
  const lexicon=createLexicon('oops');assert.ok(lexicon.error);assert.equal(lexicon.get('General'),'Общие');
});
test('keyboard hints are retained',()=>{
  assert.equal(createLexicon().get('New thread (⇧ ⌘ O)'),'Новый чат (⇧ ⌘ O)');
});
test('stopped translator does not mutate subsequently inserted content',async()=>{
  const dom=page('<div></div>');const run=localizeWindow(dom.window.document);run.stop();dom.window.document.body.innerHTML='<button>General</button>';await wait();assert.equal(dom.window.document.body.textContent,'General');
});
test('missing phrases stay local and are visible in diagnostics',()=>{
  const dom=page('<p>A newly introduced BB setting</p><p>private@example.com</p>');const run=localizeWindow(dom.window.document);assert.ok(run.report().unknown.includes('A newly introduced BB setting'));assert.ok(!run.report().unknown.includes('private@example.com'));run.stop();
});
test('numbered actions and service-specific descriptions retain variable values',()=>{
  const lexicon=createLexicon();
  assert.equal(lexicon.get('Open thread 7'),'Открыть чат 7');
  assert.equal(lexicon.get('12 processors'),'12 ядер процессора');
  assert.equal(lexicon.get('21 minutes'),'21 минута');
  assert.equal(lexicon.get('Branch names follow the title. Using Codex.'),'Названия веток формируются по заголовку. Используется Codex.');
});
test('links to user projects and threads keep their original names',()=>{
  const dom=page('<a href="/projects/p">General</a><a href="/threads/t">Save</a>');const run=localizeWindow(dom.window.document);assert.equal(dom.window.document.body.textContent,'GeneralSave');run.stop();
});
test('Russian settings search links to the correct settings without rewriting the typed query',()=>{
 const dom=page('<input role="combobox" aria-label="Search settings">');const run=localizeWindow(dom.window.document);const field=dom.window.document.querySelector('input')!;
 field.value='перезапуска';field.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.equal(field.value,'перезапуска');const link=dom.window.document.querySelector('section[aria-label="Поиск настроек на русском"] a')!;
 assert.equal(link.getAttribute('href'),'/settings');assert.match(link.textContent!,/перезапуска/);run.stop();assert.equal(dom.window.document.querySelector('section'),null);
});


test('New action, catalogue badge and a custom override have distinct meanings', async () => {
 const dom=page('<button>New</button><div class="badge">New</div><button class="card">Plugin <span>New</span></button>');
 const doc=dom.window.document;const run=localizeWindow(doc);
 await wait();run.refresh();assert.equal(doc.querySelector('button')!.textContent,'Создать');
 assert.equal(doc.querySelector('.badge')!.textContent,'Новинка');
 assert.equal(doc.querySelector('.card span')!.textContent,'Новинка');
 run.stop();assert.equal(doc.querySelector('button')!.textContent,'New');
 const override=localizeWindow(doc,'{"New":"Новый"}');assert.equal(doc.querySelector('button')!.textContent,'Новый');override.stop();
});
test('dynamic shortcut hints translate actions and preserve actual key bindings',()=>{
 const doc=page('<button aria-label="Record shortcut for Open thread 7, current shortcut ⌘ 7">Edit</button><button title="Reset shortcut for Search threads">Reset</button>').window.document;
 const run=localizeWindow(doc);
 assert.equal(doc.querySelector('button')!.getAttribute('aria-label'),'Назначить сочетание для «Открыть чат 7». Сейчас: ⌘ 7');
 assert.equal(doc.querySelectorAll('button')[1].title,'Сбросить сочетание для «Поиск чатов»');
 run.stop();assert.equal(doc.querySelector('button')!.getAttribute('aria-label'),'Record shortcut for Open thread 7, current shortcut ⌘ 7');
});
test('catalogue and provider hints retain names while translating their action',()=>{
 const lexicon=createLexicon();
 assert.equal(lexicon.get('Refresh BB Community'),'Обновить BB Community');
 assert.equal(lexicon.get('Русский BB · Рутеза plugin details'),'О плагине «Русский BB · Рутеза»');
 assert.equal(lexicon.get('Collapse finished Claude Code turns'),'Сворачивать завершённые этапы Claude Code');
 assert.equal(lexicon.get('Show Provider usage in footer'),'Показывать «Расход и лимиты» внизу боковой панели');
 assert.equal(lexicon.get('Add variable'),'Добавить переменную');
});
test('command examples, source syntax and field values remain usable',()=>{
 const doc=page('<p>bb account login</p><p>gh auth token --hostname github.com</p><p>path:&lt;directory&gt;</p><code>Match case</code><input value="New" placeholder="Search agents">').window.document;
 const run=localizeWindow(doc);
 assert.deepEqual([...doc.querySelectorAll('p')].map(p=>p.textContent),['bb account login','gh auth token --hostname github.com','path:<directory>']);
 assert.equal(doc.querySelector('input')!.value,'New');assert.equal(doc.querySelector('input')!.placeholder,'Поиск агентов');assert.equal(doc.querySelector('code')!.textContent,'Match case');run.stop();
});
test('new host labels replace prior translated labels without leaving stale language',async()=>{
 const doc=page('<button aria-label="Refresh BB Community">New</button>').window.document;
 const run=localizeWindow(doc);const button=doc.querySelector('button')!;
 button.firstChild!.textContent='Match case';button.setAttribute('aria-label','Actions for Codex');await wait();
 assert.equal(button.textContent,'Учитывать регистр');assert.equal(button.getAttribute('aria-label'),'Действия: Codex');
 run.stop();assert.equal(button.textContent,'Match case');assert.equal(button.getAttribute('aria-label'),'Actions for Codex');
});

test('rich editor placeholders translate without touching the editable document or typed text',async()=>{
 const doc=page('<div contenteditable="true" role="textbox" translate="no" aria-label="Ask anything." data-placeholder="Ask anything."><p class="is-empty is-editor-empty" data-placeholder="Ask anything."><br></p></div>').window.document;
 const editor=doc.querySelector('div')!,para=doc.querySelector('p')!;const run=localizeWindow(doc);
 assert.equal(editor.getAttribute('aria-label'),'Напишите запрос.');assert.equal(editor.getAttribute('data-placeholder'),'Напишите запрос.');assert.equal(para.getAttribute('data-placeholder'),'Ask anything.');assert.equal((editor as HTMLElement).style.getPropertyValue('--ruteza-editor-placeholder'),'"Напишите запрос."');assert.equal(para.textContent,'');
 para.textContent='Save General New';await wait();assert.equal(para.textContent,'Save General New');
 run.stop();assert.equal(para.textContent,'Save General New');assert.equal(editor.getAttribute('data-placeholder'),'Ask anything.');assert.equal((editor as HTMLElement).style.getPropertyValue('--ruteza-editor-placeholder'),'');
});
test('unavailable AI services and permissions explain the state instead of mistranslating the action',()=>{
 const lexicon=createLexicon();
 assert.match(lexicon.get('Branch names follow the title. Nothing is ready, so bb falls back.')!,/резервный способ BB/);
 assert.equal(lexicon.get('Notifications alt+T'),'Уведомления alt+T');
 assert.equal(lexicon.get('Could not load models for Codex. Local host daemon is not initialized.'),'Не удалось загрузить модели Codex. Локальный фоновый процесс BB ещё не запущен.');
 assert.equal(lexicon.get('bb account'),'Аккаунт BB');assert.equal(lexicon.get('bb account login'),undefined);
});

test('lazy account-pool text is translated as a complete explanation, not an Add prefix',()=>{
 const doc=page('<p>Add a Claude or Codex account and threads on every machine will route through it. Your machine\'s own login keeps working until then.</p><button aria-label="Add Gemini CLI">Add Gemini CLI</button><p>Hub accepting · 0 in flight · used by no machines</p>').window.document;
 const run=localizeWindow(doc);
 assert.match(doc.querySelector('p')!.textContent!,/^Добавьте аккаунт Claude или Codex/);assert.doesNotMatch(doc.querySelector('p')!.textContent!,/ a Claude or /);
 assert.equal(doc.querySelector('button')!.textContent,'Добавить Gemini CLI');assert.match(doc.querySelectorAll('p')[1].textContent!,/в работе: 0/);assert.match(doc.querySelectorAll('p')[1].textContent!,/компьютеры не подключены/);run.stop();
});
test('permission picker and its tooltip use the same permission name',()=>{
 const lexicon=createLexicon();assert.equal(lexicon.get('Accept Edits'),'Разрешать правки');
 assert.match(lexicon.get('Permission mode: Accept Edits - No sandbox and no approvals — the agent can run anything on your machine.')!,/^Режим разрешений: Разрешать правки — Изоляция/);
});

test('React text fragments translate as one sentence and track subsequent numeric changes',async()=>{
 const doc=page('<p></p>').window.document;const para=doc.querySelector('p')!;
 const pieces=['Hub ','accepting',' · ','0',' in flight · used by ','no machines'].map(t=>doc.createTextNode(t));para.append(...pieces);
 const run=localizeWindow(doc);assert.equal(para.textContent,'Центр пула принимает запросы · в работе: 0 · компьютеры не подключены');
 run.refresh();assert.equal(para.textContent,'Центр пула принимает запросы · в работе: 0 · компьютеры не подключены');
 pieces[3].data='2';await wait();assert.equal(para.textContent,'Центр пула принимает запросы · в работе: 2 · компьютеры не подключены');
 run.stop();assert.equal(para.textContent,'Hub accepting · 2 in flight · used by no machines');
});

test('machine link actions translate without renaming the computer or changing navigation',()=>{
 const doc=page('<a href="/settings/machines/host_demo" aria-label="Open Work Mac">Work Mac</a><a href="/projects/p" title="Open Project">General</a>').window.document;
 const link=doc.querySelector('a')!;let clicked=0;link.onclick=e=>{e.preventDefault();clicked++};const run=localizeWindow(doc);
 assert.equal(link.getAttribute('aria-label'),'Открыть компьютер «Work Mac»');assert.equal(link.textContent,'Work Mac');assert.equal(link.getAttribute('href'),'/settings/machines/host_demo');link.click();assert.equal(clicked,1);
 assert.equal(doc.querySelectorAll('a')[1].textContent,'General');assert.equal(doc.querySelectorAll('a')[1].title,'Open Project');run.stop();assert.equal(link.getAttribute('aria-label'),'Open Work Mac');
});

test('store card controls translate install counts, built-in states and plugin names together',()=>{
 const doc=page('<button aria-label="Open Русский BB · Рутеза details">Details</button><button aria-label="Русский BB · Рутеза installed — New">Installed</button><button title="Install ACP providers — 1 001 installs">Install</button><a href="/plugins?shelf=x">View all New &amp; notable</a><button title="Русский BB · Рутеза settings">Settings</button>').window.document;
 const run=localizeWindow(doc);const buttons=doc.querySelectorAll('button');
 assert.equal(buttons[0].getAttribute('aria-label'),'Открыть описание «Русский BB · Рутеза»');
 assert.equal(buttons[1].getAttribute('aria-label'),'«Русский BB · Рутеза» установлен · новинка');
 assert.equal(buttons[2].title,'Установить «Агенты ACP» · 1 001 установка');
 assert.equal(doc.querySelector('a')!.textContent,'Показать всё: Новое и интересное');
 assert.equal(buttons[3].title,'Настройки плагина «Русский BB · Рутеза»');
 run.stop();assert.equal(buttons[2].title,'Install ACP providers — 1 001 installs');
});


test('installed plugin cards translate full descriptions and technical names, including content loaded later',async()=>{
 const dom=page('<main><h2>Storage &amp; retention <span>[Experimental]</span></h2><p>Inspect machine storage and automatically archive, move to cold storage, or delete old threads.</p><h2>Project checkout</h2><h2>Secrets</h2></main>');
 dom.reconfigure({url:'http://localhost/plugins?view=installed'});const doc=dom.window.document;const run=localizeWindow(doc);
 assert.match(doc.querySelector('h2')!.textContent!,/Хранение и очистка данных/);assert.match(doc.querySelector('p')!.textContent!,/Просматривайте занятое место/);
 assert.equal(doc.querySelectorAll('h2')[1].textContent,'Рабочая копия проекта');assert.equal(doc.querySelectorAll('h2')[2].textContent,'Секреты');
 const p=doc.createElement('p');p.textContent='Switch servers, add one, or sign in to bb Connect from the sidebar footer in bb Desktop and the mobile app.';doc.querySelector('main')!.append(p);await wait();assert.match(p.textContent!,/Переключайтесь между серверами/);run.stop();assert.match(p.textContent!,/^Switch servers/);
});
test('missing text on plugin pages is included in local diagnostics',()=>{
 const dom=page('<p>A new untranslated plugin description</p>');dom.reconfigure({url:'http://localhost/plugins?view=installed'});const run=localizeWindow(dom.window.document);assert.ok(run.report().unknown.includes('A new untranslated plugin description'));run.stop();
});

test('provider installation failures cannot be mistaken for an installed plugin', () => {
 const dom=page('<div role="alert"><h2>Codex not installed</h2><p>Install Codex before starting a thread.</p><button>Install Codex</button></div>');
 const run=localizeWindow(dom.window.document);const alert=dom.window.document.querySelector('[role="alert"]')!;
 assert.equal(alert.querySelector('h2')!.textContent,'Codex не установлен');
 assert.equal(alert.querySelector('p')!.textContent,'Установите Codex перед созданием чата.');
 assert.equal(alert.querySelector('button')!.textContent,'Установить «Codex»');
 run.stop();assert.equal(alert.querySelector('h2')!.textContent,'Codex not installed');
});
test('plugin overview sentences translate together while commands and link targets keep their identity', () => {
 const dom=new JSDOM('<div data-plugin-overview><h3>Requirements</h3><p>Install the agent CLI on the host: <code>grok</code>, <code>opencode</code>, <code>omp</code>, <code>hermes</code>, <code>agy</code>, or <code>fx</code>.</p><p>A <code>Custom agents</code> setting. Add any other ACP agent as a JSON array with an <code>id</code>, a <code>displayName</code>, and a <code>command</code>.</p><p>Install a newly documented agent before following these steps.</p></div><div data-message-id="user"><p>Install Codex before starting a thread.</p></div>',{url:'http://bb.test/plugins/provider-acp'});
 const doc=dom.window.document,codes=[...doc.querySelectorAll('code')],original=codes.map(c=>c.textContent);const run=localizeWindow(doc);
 assert.equal(doc.querySelector('h3')!.textContent,'Требования');
 assert.equal(doc.querySelectorAll('[data-plugin-overview] p')[0].textContent,'Установите CLI нужного агента на компьютер выполнения: grok, opencode, omp, hermes, agy или fx.');
 assert.match(doc.querySelectorAll('[data-plugin-overview] p')[1].textContent!,/^Параметр Custom agents/);
 assert.equal(doc.querySelectorAll('[data-plugin-overview] p')[2].textContent,'Install a newly documented agent before following these steps.');
 assert.ok(run.report().unknown.includes('Install a newly documented agent before following these steps.'));
 assert.equal(doc.querySelector('[data-message-id]')!.textContent,'Install Codex before starting a thread.');
 assert.deepEqual([...doc.querySelectorAll('code')],codes);assert.deepEqual(codes.map(c=>c.textContent),original);run.stop();
 assert.match(doc.querySelector('[data-plugin-overview] p')!.textContent!,/^Install the agent CLI/);
});
test('native select options, catalogue categories and lowercase ACP names translate without changing values', () => {
 const dom=page('<select><option value="none">No limit</option></select><h2>Tasks &amp; Workflows</h2><button aria-label="Add fast-agent">Add</button>');
 const doc=dom.window.document,run=localizeWindow(doc);
 assert.equal(doc.querySelector('option')!.textContent,'Без ограничений');assert.equal(doc.querySelector('option')!.value,'none');
 assert.equal(doc.querySelector('h2')!.textContent,'Задачи и автоматизация');assert.equal(doc.querySelector('button')!.getAttribute('aria-label'),'Добавить fast-agent');
 run.stop();assert.equal(doc.querySelector('option')!.textContent,'No limit');
});

test('BB page titles translate and restore without renaming a user thread', () => {
 const dom=new JSDOM('<title>Storage &amp; retention [Experimental] · Plugins</title><h1>Storage &amp; retention</h1>',{url:'http://bb.test/plugins/bb--storage-retention'});
 const run=localizeWindow(dom.window.document);assert.equal(dom.window.document.title,'Хранение и очистка данных [Экспериментальный] · Плагины');
 run.stop();assert.equal(dom.window.document.title,'Storage & retention [Experimental] · Plugins');
 const chat=new JSDOM('<title>Settings</title><main data-thread-id="user">Settings</main>',{url:'http://bb.test/threads/user'});const other=localizeWindow(chat.window.document);
 assert.equal(chat.window.document.title,'Settings');assert.equal(chat.window.document.querySelector('main')!.textContent,'Settings');other.stop();
});

test('plugin capability and screenshot labels translate without touching user-image descriptions', () => {
 const dom=page('<img alt="Command"><div aria-label="Screenshot 2 of 6"></div><p>Skill this plugin adds to your agents</p><div data-message-id="user"><img alt="Command"></div>');
 const doc=dom.window.document,run=localizeWindow(doc);
 assert.equal(doc.querySelector('img')!.alt,'Команда');assert.equal(doc.querySelector('[aria-label]')!.getAttribute('aria-label'),'Снимок 2 из 6');
 assert.equal(doc.querySelector('p')!.textContent,'Навык, который плагин предоставляет вашим агентам');assert.equal(doc.querySelector('[data-message-id] img')!.getAttribute('alt'),'Command');run.stop();
 assert.equal(doc.querySelector('img')!.alt,'Command');
});

test('an overview starting with a command translates without inserting text before protected code', () => {
 const dom=page('<div data-plugin-overview><p><code>bb account status</code> shows the account and <code>bb account logout</code> signs out. Signing out revokes the server credential on getbb.app, so remote access and hosted services stop until you sign in again. Add <code>--json</code> to any command for machine-readable output.</p></div>');
 const doc=dom.window.document,run=localizeWindow(doc);
 assert.match(doc.querySelector('p')!.textContent!,/^bb account status показывает аккаунт/);
 assert.equal(doc.querySelector('code')!.textContent,'bb account status');run.stop();
 assert.match(doc.querySelector('p')!.textContent!,/^bb account status shows the account/);
});


test('catalog install labels support Cyrillic and conflict warnings preserve source paths', () => {
 const lexicon=createLexicon();
 assert.equal(lexicon.get('Install Рутеза ID — New'),'Установить «Рутеза ID» · новинка');
 assert.equal(lexicon.get('Install Рутеза ID'),'Установить «Рутеза ID»');
 assert.match(lexicon.get('remove the installed “ruteza-id” to install this one.')!,/уже установлен из другого источника/);
 const source='/Users/example/Плагин ID';
 assert.ok(lexicon.get(`Another plugin with the ID “ruteza-id” is installed from ${source}. Remove it to install this one.`)!.includes(source));
 const dom=page('<button aria-label="Русский BB · Рутеза installed — New"><span>New</span></button><button aria-label="Install Рутеза ID — New"><span>New</span></button><button>New</button>');
 const run=localizeWindow(dom.window.document);run.refresh();
 assert.deepEqual([...dom.window.document.querySelectorAll('button')].map(b=>b.textContent),['Новинка','Новинка','Создать']);run.stop();
 assert.deepEqual([...dom.window.document.querySelectorAll('button')].map(b=>b.textContent),['New','New','New']);
});
