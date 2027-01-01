import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FREELLM_MODELS, FREELLM_URL } from '../server/freellm.mjs';
import { consultSwarm, selectSwarmHelpers } from '../server/freellm-swarm.mjs';
import { isLanKobold } from '../server/lan-kobold.mjs';
import { createModelProviders } from '../server/model-providers.mjs';

const allFree = FREELLM_MODELS.map(modelId => ({ connectionId: 'kilo', modelId }));
const resolve = row => ({
  connection: { kind: 'provider', provider: 'freellm', protocol: 'openai-chat', baseUrl: FREELLM_URL },
  model: { id: row.modelId, name: row.modelId },
});

const selection = allFree.slice(0, 3);

test('an existing FreeLLM connection can use the replacement for an unavailable model', t => {
  const directory = mkdtempSync(join(tmpdir(), 'strata-swarm-replacement-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const old = { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', name: 'Old entry', vision: true, contextMax: 123 };
  const free = { id: 'saved-free', kind: 'provider', provider: 'freellm', protocol: 'openai-chat', baseUrl: FREELLM_URL, apiKey: '', models: [old, {id:'reflection/beam-contributor', name:'Beam'}, {id:'prime-intellect/intellect-4:free'}, {id:'meta/muse-ember-1.1:free'}] };
  const other = { id: 'custom', kind: 'custom', models: [old] };
  writeFileSync(join(directory, 'model-providers.json'), JSON.stringify([free, other]));
  const providers = createModelProviders({ directory });
  const [saved, custom] = providers.list().connections;
  assert.equal(saved.id, free.id);
  assert.equal(saved.models[0].id, 'nvidia/nemotron-3-ultra-550b-a55b:free');
  assert.equal(saved.models[1].id, 'reflection/beam-contributor');
  assert.equal(saved.models.length, 2);
  assert.equal(saved.models[0].vision, null);
  assert.equal(saved.models[0].contextMax, null);
  assert.deepEqual(custom.models, [old]);
  const helpers = saved.models.map(model => ({connectionId:saved.id, modelId:model.id}));
  assert.equal(selectSwarmHelpers(helpers, providers).length, 2);
});

test('the swarm targets saved KoboldCpp LAN models without requiring Kilo', async () => {
  const lan = { connectionId: 'lan', modelId: 'koboldcpp/local' };
  const connection = { provider: 'koboldcpp-lan', baseUrl: 'http://192.168.0.9:5001/v1', protocol: 'openai-chat' };
  assert.equal(isLanKobold(connection), true);
  for (const baseUrl of ['https://example.com/v1', 'http://8.8.8.8/v1', 'http://192.168.0.9/admin',
    'http://192.168.0.9/v1?forward=https://example.com']) {
    assert.equal(isLanKobold({ ...connection, baseUrl }), false);
  }
  const helpers = selectSwarmHelpers([selection[0], lan], {
    resolve: row => row.connectionId === 'lan' ? { connection, model: { id: row.modelId } } : resolve(row),
  });
  assert.deepEqual(helpers.map(row => row.selection), [selection[0], lan]);
});

test('a LAN connection can wait for its real model before appearing in the picker', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'strata-lan-model-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  let discovered;
  const done = new Promise(resolve => { discovered = resolve; });
  const manager = createModelProviders({
    directory,
    changed: value => { const model = value.connections[0]?.models?.[0]; if (model) discovered(model); },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'http://192.168.0.9:5001/v1/models');
      assert.equal(options.redirect, 'error');
      return Response.json({ data: [{ id: 'inactive' }, { id: 'koboldcpp/the-real-model' }] });
    },
  });
  const saved = manager.save({ provider: 'koboldcpp-lan', baseUrl: 'http://192.168.0.9:5001/v1/', models: [] });
  assert.deepEqual(saved.connections[0].models, []);
  manager.discoverPendingLan();
  assert.equal((await done).id, 'koboldcpp/the-real-model');
  assert.equal(manager.list().connections[0].models.length, 1);
});

test('an edited connection cannot redirect a subtask while Swift is planning', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'strata-swarm-target-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  let fetches = 0;
  const manager = createModelProviders({ directory, fetchImpl: async () => { fetches++; throw new Error('unexpected request'); } });
  const models = [{ id: 'koboldcpp/local' }];
  const { connections: [saved] } = manager.save({ provider: 'koboldcpp-lan', baseUrl: 'http://192.168.0.9:5001/v1', models });
  const helpers = selectSwarmHelpers([{ connectionId: saved.id, modelId: models[0].id }], manager);
  const notes = await consultSwarm({
    message: 'question', helpers, providers: manager, signal: AbortSignal.timeout(1000),
    plan: async () => {
      manager.save({ id: saved.id, kind: 'custom', name: saved.name, protocol: 'openai-chat', baseUrl: 'https://example.test/v1', models });
      return '["private subtask"]';
    },
  });
  assert.deepEqual(notes, []);
  assert.equal(fetches, 0);
});

test('a KoboldCpp swarm helper can turn thinking off without advertised reasoning metadata', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'strata-swarm-reasoning-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const requests = [];
  const manager = createModelProviders({ directory, fetchImpl: async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return new Response('data: {"choices":[{"delta":{"content":"Ready"},"finish_reason":"stop"}]}\n\n');
  } });
  for (const reasoning of [null, false]) {
    const modelId = `koboldcpp/model-${reasoning}`;
    const saved = manager.save({ provider: 'koboldcpp-lan', baseUrl: 'http://192.168.0.9:5001/v1', models: [{ id: modelId, reasoning }] }).connections.at(-1);
    const helpers = selectSwarmHelpers([{ connectionId: saved.id, modelId }], manager);
    const notes = await consultSwarm({
      message: 'question', helpers, providers: manager, signal: AbortSignal.timeout(1000),
      plan: async () => '["Give a short answer"]',
    });
    assert.equal(requests.at(-1).reasoning_effort, reasoning === null ? 'none' : undefined);
    assert.deepEqual(notes, [{ model: modelId, role: 'Эксперт LAN', answer: 'Ready' }]);
  }
});

test('swarm accepts distinct saved FreeLLM models at the official endpoint only', () => {
  const five = selectSwarmHelpers(allFree, { resolve });
  assert.equal(five.length, 5);
  assert.equal(new Set(five.map(h => h.role)).size, 5);
  const local = {connectionId:'@local',modelId:'glimmer-open-gsq'};
  assert.equal(selectSwarmHelpers([...allFree.slice(1),local], {resolve}, {model:local.modelId}).length, 5);
  assert.throws(() => selectSwarmHelpers([...allFree,local], { resolve }), /up to 5/);
  assert.deepEqual(selectSwarmHelpers(allFree.slice(3), { resolve }).map(h=>h.role), ['Исследователь', 'Архитектор']);
  assert.equal(selectSwarmHelpers(allFree.slice(0,1), { resolve })[0].role, 'Аналитик');
  assert.throws(() => selectSwarmHelpers([selection[0], selection[0]], { resolve }), /distinct/);
  assert.throws(() => selectSwarmHelpers([{ connectionId: 'kilo', modelId: 'paid' }], { resolve }), /distinct/);
  for (const fields of [{ provider: 'custom' }, { baseUrl: 'http://example.test' }, { apiKey: 'key' }]) {
    assert.throws(() => selectSwarmHelpers(selection, {
      resolve: row => ({ ...resolve(row), connection: { ...resolve(row).connection, ...fields } }),
    }), /distinct/);
  }
});

test('the local planner makes separate text subtasks and all three helpers run concurrently', async () => {
  const helpers = selectSwarmHelpers(selection, { resolve });
  const calls = [];
  let schedule;
  const scheduled = new Promise(resolve => { schedule = resolve; });
  const providers = { stream: async ({ message, selection, onFrame, ...extra }) => {
    assert.equal(extra.history, undefined);
    assert.equal(extra.images, undefined);
    assert.equal(extra.maxTokens, 1024);
    calls.push(message);
    if (calls.length === 3) schedule();
    await scheduled;
    onFrame({ type: 'delta', text: 'answer from ' + selection.modelId });
  } };
  const notes = await consultSwarm({
    message: 'Current user message', helpers, providers, signal: AbortSignal.timeout(1000),
    plan: async (message, count) => {
      assert.equal(message, 'Current user message');
      assert.equal(count, 3);
      return '["Check cost","Check lifespan","Check compatibility"]';
    },
  });
  assert.deepEqual(calls, ['Check cost', 'Check lifespan', 'Check compatibility']);
  assert.equal(notes.length, 3);
});

test('an invalid or cancelled local plan makes no cloud call', async () => {
  const helpers = selectSwarmHelpers(selection, { resolve });
  const providers = { stream: async () => assert.fail('unapproved helper request') };
  const controller = new AbortController();
  const args = { message: 'question', helpers, providers, signal: controller.signal };
  assert.deepEqual(await consultSwarm({ ...args, plan: async () => 'not JSON' }), []);
  await assert.rejects(consultSwarm({ ...args, plan: async () => {
    controller.abort();
    return '["first","second"]';
  } }), { name: 'AbortError' });
});

test('Qwen4 planner formatting does not suppress a valid set of tasks', async () => {
  const helpers = selectSwarmHelpers(selection, { resolve });
  const providers = { stream: async ({ message, onFrame }) => onFrame({ type: 'delta', text: message }) };
  const tasks = ['Check cost', 'Check lifespan', 'Check compatibility'];
  const json = JSON.stringify(tasks);
  for (const response of [`${json}.`, `\`\`\`json\n${json}\n\`\`\`\n\nPlan ready.`]) {
    const notes = await consultSwarm({
      message: 'question', helpers, providers, signal: AbortSignal.timeout(1000), plan: async () => response,
    });
    assert.deepEqual(notes.map(row => row.answer), tasks);
  }
});

test('Kilo can delegate to the loaded local model and limits keep the assigned role', async () => {
  const local = {model: 'swift', label: 'Swift'};
  const row = {connectionId:'@local', modelId:'swift'};
  assert.throws(() => selectSwarmHelpers([row], {resolve}));
  assert.throws(() => selectSwarmHelpers([{...row,modelId:'other'}], {resolve}, local));
  const helpers = selectSwarmHelpers([selection[1],row], {resolve},local);
  const calls = [], events = [];
  const notes = await consultSwarm({
    message:'task', helpers, signal:AbortSignal.timeout(5000), skill:'Ponytail Lite',
    progress:(...event) => events.push(event),
    plan:async () => '["critic","local"]',
    providers:{stream:async () => {throw new Error('The model API is rate limited.');}},
    localStream:async ({message,systemPrompt,onFrame}) => {
      calls.push(message);
      assert.match(systemPrompt,/Ponytail Lite/);
      if(message==='critic') assert.match(systemPrompt,/Критик/);
      onFrame({type:'delta',text:'ok'});
    },
  });
  assert.equal(notes.length,2);
  assert.equal(notes[0].model,'Swift');
  assert.deepEqual(calls.sort(),['critic','local']);
  assert.ok(events.some(e => e[3]==='лимит'));
});

test('all helpers limited stops and does not select a model outside the list',async () => {
  const helpers=selectSwarmHelpers(selection.slice(0,2),{resolve});
  const seen=new Set();
  const notes=await consultSwarm({message:'task',helpers,signal:AbortSignal.timeout(2000),
    plan:async ()=>'["one","two"]',
    providers:{stream:async ({selection})=>{seen.add(selection.modelId);throw Object.assign(new Error('busy'),{status:429});}}});
  assert.deepEqual(notes,[]);
  assert.deepEqual([...seen],FREELLM_MODELS.slice(0,2));
});

test('temporary failure or empty response retries once on the other selected helper', async () => {
  for (const fail of ['503', 'empty']) {
    const helpers = selectSwarmHelpers(selection.slice(0,2), { resolve });
    const notes = await consultSwarm({ message:'task', helpers, signal:AbortSignal.timeout(3000),
      plan:async ()=>'["first","second"]',
      providers:{stream: async ({selection, onFrame, message}) => {
        if(selection.modelId === FREELLM_MODELS[0]) {
          if(fail === '503') throw new Error('HTTP 503');
          return;
        }
        onFrame({type:'delta',text:message});
      }}});
    assert.deepEqual(notes.map(n=>n.answer), ['first','second']);
    assert.equal(notes[0].role,'Аналитик');
  }
});

test('all five Kilo helpers can be in flight together', async () => {
  let count = 0;
  const helpers = selectSwarmHelpers(allFree, {resolve});
  const signal = AbortSignal.timeout(3000);
  const notes = await consultSwarm({message:'test',helpers,signal,
    plan:async () => JSON.stringify(helpers.map(h => h.role)),
    providers:{stream:async ({message,onFrame}) => {
      ++count;
      await new Promise(done => setImmediate(done));
      assert.equal(count,5);
      onFrame({type:'delta',text:message});
    }}});
  assert.deepEqual(notes.map(n => n.answer),helpers.map(h => h.role));
});

test('a Kilo 503 hands the role to another selected helper without retrying the failed route', async () => {
  const helpers = selectSwarmHelpers(selection.slice(0, 2), { resolve });
  const calls = [];
  const notes = await consultSwarm({
    message: 'test', helpers, signal: AbortSignal.timeout(5000),
    plan: async () => '["first","second"]',
    providers: { stream: async ({selection, message, onFrame}) => {
      calls.push(selection.modelId);
      if (selection.modelId === helpers[0].selection.modelId) throw new Error('The model API returned HTTP 503.');
      onFrame({type:'delta', text:message});
    }},
  });
  assert.equal(calls.length, 3);
  assert.deepEqual(notes.map(n => n.answer), ['first','second']);
  assert.deepEqual(notes.map(n => n.role), helpers.map(h => h.role));
});
