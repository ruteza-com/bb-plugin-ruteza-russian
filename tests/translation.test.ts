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
  assert.equal(lexicon.get('12 processors'),'12 процессоров');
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
