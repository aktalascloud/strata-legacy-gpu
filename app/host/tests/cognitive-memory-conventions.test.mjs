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
    assert.deepEqual(learn([edit,check,{...check,state:'error'}]),[]);
    assert.equal(learn([{...check,state:'error'},edit,check])[0].kind,'bugfix');
  } finally {store.close();}
});
