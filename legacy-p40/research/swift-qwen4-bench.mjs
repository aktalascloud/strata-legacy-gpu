import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const [mode, model, base = 'http://127.0.0.1:47831'] = process.argv.slice(2);
const hash = text => createHash('sha256').update(text).digest('hex');

async function measure(id, prompt, expected, budget = 3072) {
  const start = performance.now();
  const response = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'Strata Qwen4 full-answer benchmark' },
    body: JSON.stringify({ model, stream: true, max_tokens: budget, temperature: 0, seed: 42,
      reasoning_effort: 'high', strata_checkpoint: false, ...(mode === 'mtp' ? {} : { loop_passes: 2 }),
      messages: [{ role: 'user', content: prompt }] }),
    signal: AbortSignal.timeout(id === 'near-cap' ? 1_500_000 : 360_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 400)}`);
  let buffer = '', answer = '', reasoning = '', finish, last, firstAnswer;
  const decoder = new TextDecoder();
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    for (let end; (end = buffer.indexOf('\n')) >= 0;) {
      const line = buffer.slice(0, end).trimEnd();
      buffer = buffer.slice(end + 1);
      if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
      const event = JSON.parse(line.slice(6));
      if (event.error) throw new Error(event.error.message ?? 'Engine request failed');
      const choice = event.choices?.[0];
      if (choice?.delta?.content) { firstAnswer ??= performance.now() - start; answer += choice.delta.content; }
      reasoning += choice?.delta?.reasoning_content ?? '';
      finish = choice?.finish_reason ?? finish;
      if (event.timings) last = event;
    }
  }
  assert.ok(last?.timings?.prompt_n && last.timings.predicted_n, `Missing timings for ${id}`);
  assert.equal(last.timings.cache_n, 0, `Expected cold prefill for ${id}`);
  assert.equal(finish, 'stop', `${id} did not finish before ${budget} tokens`);
  if (id === 'near-cap') assert.ok(last.timings.prompt_n >= 250_000, 'Expected at least 250,000 input tokens');
  assert.match(answer, /\p{Script=Cyrillic}/u, `${id} did not return a Russian answer`);
  const correct = expected.every(pattern => pattern.test(answer));
  console.log(JSON.stringify({ mode, id, ...last.timings, finish, correct, wall_ms: Math.round(performance.now() - start),
    first_answer_ms: Math.round(firstAnswer), reasoning_n: last.usage?.completion_tokens_details?.reasoning_tokens,
    prompt_hash: hash(prompt), answer_hash: hash(answer), reasoning_hash: hash(reasoning), answer: answer.trim() }));
}

const cases = process.env.STRATA_BENCH_WIDE === 'near' ? [
  ['near-cap', 'Северный порт', 7000, 6992, 88],
] : process.env.STRATA_BENCH_WIDE === '1' ? [
  ['wide', 'Поморье', 1350, 1322, 88],
] : [
  ['short1', 'Архангельск', 21, 17, 61], ['long1', 'Тобольск', 270, 238, 68],
  ['short2', 'Нальчик', 21, 13, 75], ['long2', 'Сортавала', 270, 259, 83],
];
for (const [id, marker, size, station, limit] of cases) {
  const rows = Array.from({ length: size }, (_, i) => {
    const n = i + 1;
    const value = n === station ? limit + 12 : n * 7 % (limit - 8) + 3;
    return `Замер ${n}. Давление ${value} кПа, температура ${i * 13 % 27 + 9} °C, исправных датчиков ${i * 3 % 14 + 1}, смена ${i % 3 + 1}.`;
  });
  const prompt = `${marker}. Журнал испытания насоса. Допустимый предел давления ${limit} кПа.\n${rows.join('\n')}\n` +
    'Найди единственный замер выше предела. По-русски назови номер замера, давление, предел и превышение. Дай законченное объяснение ровно в двух коротких предложениях.';
  await measure(id, prompt, [new RegExp(`\\b${station}\\b`), new RegExp(`\\b${limit + 12}\\b`), new RegExp(`\\b${limit}\\b`), /\b12\b/], id === 'near-cap' ? 512 : undefined);
}
