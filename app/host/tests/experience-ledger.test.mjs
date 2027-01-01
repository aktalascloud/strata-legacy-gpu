import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCognitiveMemoryStore} from '../server/cognitive-memory.mjs';
import {createAgentBridge} from '../server/agent/agent-bridge.mjs';
import {resolveHarness} from '../server/agent/harness-runtime.mjs';
import {startScriptedWorker} from './helpers/scripted-worker.mjs';

function rig(t, cleanup) {
  const dataDir=mkdtempSync(join(tmpdir(),'strata-ledger-')), ws=join(dataDir,'project');
  mkdirSync(ws);
  const store=createCognitiveMemoryStore({dataDir});
  t.after(async()=>{await cleanup?.();store.close();rmSync(dataDir,{recursive:true,force:true,maxRetries:4});});
  const turn=(chatId,message)=>store.ledger.begin({workspacePath:ws,chatId,message});
  return {store,dataDir,ws,turn};
}

test('journal: isolate projects, reconcile, persist, promote by independent evidence and demote', t=>{
  const {store,ws,turn,dataDir}=rig(t);
  turn('a','Во всех проектах отвечай по-русски.');
  turn('a','В этом проекте используй только синий фон.');
  turn('a','Решили оставить SQLite потому что нужен автономный режим.');
  turn('a','Решили оставить SQLite потому что нужен автономный режим.');
  turn('a','Исправь сборку редактора');
  turn('a','Факт: пароль abc123');
  const list=()=>store.list({workspacePath:ws});
  assert.equal(list().length,4);
  assert.equal(store.list({workspacePath:dataDir}).length,1);
  assert.throws(()=>store.remember({title:'private',content:'api_key=veryPrivateValue'}));
  function evidence(id,n,state='done') {
    writeFileSync(join(ws,'parser.ts'),'revision '+n);
    const a=turn(id,'Исправь парсер');
    a.frame({id:'edit',name:'edit',state:'done',preview:'parser.ts'});
    a.frame({id:'verify',name:'pwsh',state,args:{command:'npm test'},result:state==='error'?'Assertion failed: private log':'passed'});
  }
  evidence('a',1); evidence('a',2); evidence('b',2); evidence('b',3);
  assert.ok(!list().some(m=>m.kind==='skill'));
  evidence('c',4);
  assert.equal(list().filter(m=>m.kind==='skill').length,1);
  const where=store.ledger.status(ws);
  assert.equal(readdirSync(where.folder).length,6);
  assert.match(readFileSync(join(where.folder,'SKILLS.md'),'utf8'),/npm test/);
  store.close();
  assert.ok(store.recallForFirstTurn({workspacePath:ws,message:'Проверь parser.ts через npm test'}).block.includes('npm test'));
  const pending=store.ledger.status(ws).pending;
  assert.ok(pending>0);
  store.ledger.postCompact({workspacePath:ws,chatId:'a'});
  assert.ok(store.ledger.status(ws).pending<pending);
  evidence('d',5,'error');
  assert.ok(!list().some(m=>m.kind==='skill'));
  assert.ok(list().some(m=>m.kind==='error'));
  store.ledger.flush();
  assert.doesNotMatch(readFileSync(join(where.folder,'ERRORS.md'),'utf8'),/private log/);
  const note=list().find(m=>m.scope==='workspace' && m.kind==='preference');
  store.remember({editId:note.id,workspacePath:ws,title:note.title,content:'Используй зелёный фон.',source:'user',kind:'preference'});
  assert.equal(store.forget({id:note.id,workspacePath:dataDir}).removed,0);
  assert.equal(store.forget({id:note.id,workspacePath:ws}).removed,1);
  store.ledger.clear();
  assert.equal(store.list({includeAllWorkspaces:true}).length,0);
  assert.equal(readdirSync(where.folder).length,0);
  assert.equal(store.ledger.status(ws).pending,0);
});

for (const auto of [true,false]) test('real Harness PostCompact '+(auto?'automatic':'manual'), {skip:!resolveHarness({env:process.env}).ok,timeout:150000},async t=>{
  const worker=await startScriptedWorker({});
  const {store,ws,dataDir,turn}=rig(t,async()=>{await agent.close();await worker.close()});
  const agent=createAgentBridge({dataDir,experience:store,localInstances:()=>[{id:'i',label:'S',baseUrl:worker.url,modelId:'scripted-model',context:auto?16384:32768,slots:2}],connections:()=>[],env:process.env,startTimeoutMs:90000});

  const options={chatId:'case',workspacePath:ws,mode:'manual',choice:{instanceId:'i'},onFrame:()=>{}};
  turn('case','Решили хранить отчёты в SQLite потому что нужен офлайн.');
  await agent.compactCommand(options);
  assert.equal(store.ledger.status(ws).pending,1);
  const size=auto?1500:950;
  for(let i=0;i<(auto?6:3);i++){
    await agent.runTurn({...options,message:'SCRIPT:echo round'+i+' '+'alpha '.repeat(size)});
  }
  if(!auto) await agent.compactCommand(options);
  assert.ok(worker.requests.some(r=>r.summary),'Harness requested a summary');
  const s=store.ledger.status(ws);
  assert.ok(s.compactions>0);
  assert.equal(s.pending,0);
  assert.equal(store.list({workspacePath:ws}).length,1);
});


test('queue survives restart, suppresses secrets, conflicting values and empty checks', t=>{
  const {store,ws,turn}=rig(t);
  turn('a','Факт: цвет метки = зелёный');
  turn('a','Факт: цвет метки = синий');
  turn('a','Факт: token api_key=private');
  assert.equal(store.list({workspacePath:ws}).length,1);
  assert.match(store.list({workspacePath:ws})[0].content,/синий/);
  store.close();
  assert.equal(store.ledger.status(ws).pending,1);
  const a=turn('a','Проверка');
  writeFileSync(join(ws,'index.js'),'code');
  a.frame({id:'e',state:'done',name:'edit',preview:'index.js'});
  a.frame({id:'t',state:'done',name:'bash',preview:'npm test',result:'No tests found'});
  assert.equal(store.list({workspacePath:ws}).length,1);
  store.ledger.clear();
  a.progress({objective:'Старая задача',phase:'active'});
  assert.equal(store.list({workspacePath:ws}).length,0);
});
