import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createCognitiveMemoryStore } from '../server/cognitive-memory.mjs';

test('Russian conventions persist across restarts and credentials are not learned from chat', t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'strata-memory-conventions-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const initial = createCognitiveMemoryStore({ dataDir });
  try {
    assert.equal(initial.consolidateTurn({
      userMessage: 'Запомни правило: отчёт о сборке содержит точный хеш движка.',
      workspacePath: dataDir,
    }).length, 1);
    assert.deepEqual(initial.consolidateTurn({
      userMessage: 'Запомни правило: ключ API: sk-sample-for-test-only',
      workspacePath: dataDir,
    }), []);
  } finally {
    initial.close();
  }
  const restarted = createCognitiveMemoryStore({ dataDir });
  try {
    const notes = restarted.list({ workspacePath: dataDir });
    assert.equal(notes.length, 1);
    assert.match(notes[0].content, /отчёт о сборке/u);
    assert.equal(restarted.list({ workspacePath: tmpdir() }).length, 0);
  } finally {
    restarted.close();
  }
});
test('RSI corrects a topic across restarts, isolates workspaces and rejects secrets', t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'strata-rsi-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const workspacePath = join(dataDir, 'one');
  const store = createCognitiveMemoryStore({ dataDir });
  const save = text => store.consolidateTurn({ userMessage: 'Запомни урок [логистика]: ' + text, workspacePath });
  const initial = save('Цвет фургона оранжевый.');
  const next = save('Цвет фургона фиолетовый.');
  assert.equal(initial[0].id, next[0].id);
  assert.deepEqual(save('Bearer secret-value-12345'), []);
  store.close();
  const reopened = createCognitiveMemoryStore({ dataDir });
  try {
    const message = 'логистика цвет фургона';
    const {block} = reopened.recallForFirstTurn({message,workspacePath});
    assert.match(block,/фиолетовый/);
    assert.doesNotMatch(block,/оранжевый/);
    assert.equal(reopened.recallForFirstTurn({message,workspacePath:join(dataDir,'two')}).block,'');
  } finally { reopened.close(); }
});

test('RSI requires a passed check after the last edit before storing a fix', t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'strata-rsi-tools-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const store = createCognitiveMemoryStore({ dataDir });
  const check = {name:'pwsh',state:'done',args:{command:'npm test'}};
  const edit = {name:'edit',state:'done',preview:'test.mjs'};
  const learn = tools => store.consolidateTurn({workspacePath:dataDir,userMessage:'Почини тест',assistantAnswer:'Исправила порядок событий и проверила тесты.',tools});
  try {
    assert.deepEqual(learn([check,edit]),[]);
    assert.deepEqual(learn([edit,{...check,args:{command:'pwd'}}]),[]);
    assert.deepEqual(learn([edit,check,{...check,state:'error'}])[0].tags,['rsi','failed-check']);
    assert.equal(learn([{...check,state:'error'},edit,check])[0].kind,'bugfix');
    assert.equal(store.list({workspacePath:dataDir}).some(m=>m.tags.includes('failed-check')),false);
  } finally {store.close();}
});
import { learnExperience } from '../server/auto-experience.mjs';

test('automatic memory extracts grounded corrections and preserves manual entries across chats', t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'strata-auto-'));
  t.after(() => rmSync(dataDir, {recursive:true,force:true}));
  return (async () => {
    let store = createCognitiveMemoryStore({dataDir});
    const workspacePath = join(dataDir,'red');
    try {
      const fact = 'Порт сборки Берилл 37219';
      const learn = (text,replace=0) => learnExperience({store,workspacePath,userMessage:text,
        classify:async()=>JSON.stringify([{kind:'fact',topic:replace?'Исправление':'Порт Берилл',quote:text,replace}])});
      const [one] = await learn(fact);
      const [two] = await learn('Правильный порт сборки Берилл 37220',1);
      assert.equal(one.id,two.id);
      store.close();
      store=createCognitiveMemoryStore({dataDir});
      const query={message:'порт сборки Берилл',workspacePath};
      const used=store.recallForFirstTurn(query);
      assert.match(used.block,/37220/);
      assert.doesNotMatch(used.block,/37219/);
      assert.equal(store.recallForFirstTurn({...query,workspacePath:join(dataDir,'blue')}).block,'');
      store.remember({title:'Опыт · Порт Берилл',content:'ручная запись',source:'user',workspacePath});
      await assert.rejects(learn(fact),/cannot replace/);
    } finally { store.close(); }
  })();
});

test('classifier cannot save invented quotes, private turns or unsupported success', async () => {
  const args={workspacePath:'test',store:{recall:()=>[],remember:()=>assert.fail('unexpected write')}};
  for (const userMessage of ['Не запоминай этот проект', 'Мой пароль простой', 'Bearer foobar', 'Наш ключ API = sample']) {
    assert.deepEqual(await learnExperience({...args,userMessage,classify:()=>assert.fail('sensitive input')}),[]);
  }
  for (const kind of ['success','fact']) {
    assert.deepEqual(await learnExperience({...args,userMessage:'Проект находится в папке beta',classify:async()=>JSON.stringify([{kind,topic:'Проект',quote:'папка alpha'}])}),[]);
  }
});

test('feedback links a mistake or a solution to the preceding answer only', async () => {
  const history=[{role:'assistant',content:'Отключите режим HORIZON.'}];
  for (const [userMessage,kind,expected] of [['Не помогло','failure',/^Не помогло/],['Сработало','success',/^Помогло/]]) {
    const [row]=await learnExperience({store:{recall:()=>[],remember:memory=>({memory})},workspacePath:'test',userMessage,history,
      classify:async()=>JSON.stringify([{kind,topic:'Запуск',quote:history[0].content}])});
    assert.match(row.content,expected);
    assert.match(row.content,/HORIZON/);
  }
});
