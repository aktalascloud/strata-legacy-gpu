import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCognitiveMemoryStore } from '../server/cognitive-memory.mjs';
import { anonymousHints, reviewAnswers } from '../server/review-experience.mjs';

test('Swift reviews successes and mistakes, only constant hints leave a workspace', async t => {
  const dataDir = mkdtempSync(join(tmpdir(),'rsi-cloud-'));
  const workspacePath = join(dataDir,'one');
  let store = createCognitiveMemoryStore({dataDir});
  t.after(()=>{store.close();rmSync(dataDir,{recursive:true,force:true});});
  const message = 'Сколько будет 12 * 5?';
  const answers = ['Получится 60','Получится 55'];
  store.remember({source:'user',workspacePath,title:'личное',content:'Внутренний проект МАЯК',tags:['review-v1','arithmetic','0']});
  assert.deepEqual(anonymousHints(store,workspacePath,message),[]);
  const saved = await reviewAnswers({store,workspacePath,message,answers,classify:async (_,json)=>{
    assert.deepEqual(JSON.parse(json).answers,answers);
    assert.doesNotMatch(json,/МАЯК/);
    return JSON.stringify([{answer:0,verdict:'success',tip:0},{answer:1,verdict:'mistake',tip:1,text:'Чужая заметка'}]);
  }});
  assert.deepEqual(saved.map(m=>m.tags[3]),['success','mistake']);
  assert.doesNotMatch(JSON.stringify(saved.map(m=>m.content)),/Чужая|МАЯК|12|55|60/);
  store.close();store = createCognitiveMemoryStore({dataDir});
  assert.deepEqual(anonymousHints(store,workspacePath,'Сколько будет 7 * 9?').sort(),
    ['Независимо пересчитай численный результат.', 'Сверь единицы и округление.'].sort());
  assert.deepEqual(anonymousHints(store,join(dataDir,'two'),message),[]);
  assert.deepEqual(anonymousHints(store,workspacePath,'Почини сборку'),[]);
  assert.deepEqual(anonymousHints(store,workspacePath,'Не запоминай, сколько будет 12 * 5?'),[]);
});

test('malformed reviews, secret-bearing texts and untrusted memory fields cannot become provider hints', async () => {
  const store={remember:()=>assert.fail('unexpected write'), list:()=>[
    {source:'auto',scope:'workspace',tags:['review-v1','code','__proto__']},
    {source:'user',scope:'workspace',tags:['review-v1','code','0']},
    {source:'auto',scope:'global',tags:['review-v1','code','1']},
  ]};
  const args={store,workspacePath:'one',message:'Проверь код',answers:['проверка']};
  assert.deepEqual(anonymousHints(store,'one',args.message),[]);
  for (const raw of ['bad json','[{"answer":10,"verdict":"success","tip":1}]','[{"answer":0,"verdict":"mistake","tip":"личное"}]']){
    assert.deepEqual(await reviewAnswers({...args,classify:async()=>raw}),[]);
  }
  for (const override of [{answers:['Bearer private-token']},{message:'Не запоминай этот код'}]){
    assert.deepEqual(await reviewAnswers({...args,...override,classify:()=>assert.fail('unexpected analysis')}),[]);
  }
});
