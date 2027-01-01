import { FREELLM_ROLES, FREELLM_MODELS, FREELLM_URL } from './freellm.mjs';
import { isLanKobold } from './lan-kobold.mjs';
import { providerTarget } from './model-providers.mjs';

export function limited(error) {
  return error?.status === 429 || /\b429\b|rate limited|out of credit|quota exceeded/i.test(error?.message ?? '');
}

export function unavailable(error) {
  return error?.status === 503 || /\bHTTP 503\b/.test(error?.message ?? '');
}

export function selectSwarmHelpers(value, providers, local = null) {
  if (!Array.isArray(value) || value.length < 1 || value.length > FREELLM_MODELS.length) {
    throw new Error('Choose up to ' + FREELLM_MODELS.length + ' saved helpers.');
  }
  const chosen = new Set();
  return value.map(row => {
    const selection = { connectionId: row?.connectionId, modelId: row?.modelId };
    if (selection.connectionId === '@local') {
      if (!local || selection.modelId !== local.model || chosen.has('@local')) throw new Error('Choose the loaded local model once.');
      chosen.add('@local');
      return { selection, label: local.label, local: true, role: 'Локальный эксперт' };
    }
    const { connection, model } = providers.resolve(selection);
    const free = connection.kind === 'provider' && connection.provider === 'freellm' &&
      connection.protocol === 'openai-chat' && connection.baseUrl === FREELLM_URL &&
      !connection.apiKey && FREELLM_MODELS.includes(model.id);
    const id = free ? model.id : JSON.stringify([connection.baseUrl, model.id]);
    if ((!free && !isLanKobold(connection)) || chosen.has(id)) {
      throw new Error('Choose distinct saved FreeLLM or KoboldCpp LAN models.');
    }
    chosen.add(id);
    const role = free ? FREELLM_ROLES.get(model.id) : 'Эксперт LAN';
    return { selection, label: model.name || model.id, role, target: providerTarget(connection) };
  });
}

/** Only text drafted by the planner can reach the helpers. */
export async function consultSwarm({ message, helpers, plan, providers, signal, localStream, skill = "", progress = () => {} }) {
  signal.throwIfAborted();
  const response = await plan(message, helpers.length, signal);
  signal.throwIfAborted();
  let tasks;
  const text = response.trim();
  const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```(?:\s|$)/i.exec(text);
  try { tasks = JSON.parse((fenced?.[1] ?? text).trim().replace(/\]\s*\.$/, ']')); }
  catch { return []; }
  if (!Array.isArray(tasks) || tasks.length !== helpers.length ||
      tasks.some(task => typeof task !== 'string' || !task.trim() || task.length > 1600)) return [];

  const exhausted = new Set();
  const results = await Promise.allSettled(helpers.map(async (assigned, i) => {
    const role = assigned.role || 'Эксперт';
    const order = helpers.slice(i).concat(helpers.slice(0, i));
    const taskSignal = AbortSignal.any([signal, AbortSignal.timeout(120000)]);
    for (const worker of order) {
      taskSignal.throwIfAborted();
      if (exhausted.has(worker)) continue;
      const { selection, label, target } = worker;
      const report = state => progress(i, role, label, state);
      report(worker === assigned ? 'работает' : 'подхватил задачу');
      let answer = '';
      try {
        const stream = worker.local ? localStream : args => providers.stream({ ...args, freeRole: 'helper' });
        await stream({
          selection, expectedTarget: target, message: tasks[i].trim(), thinking: 'off', maxTokens: 1024,
          systemPrompt: `Роль: ${role}. ${role === 'Критик' ? 'Найди слабые места и предложи исправления.' : role === 'Аналитик' ? 'Разбери условия и предложи решение.' : role === 'Проверяющий' ? 'Проверь факты, расчёты и граничные случаи.' : 'Предложи практическое решение и способ его проверить.'} Answer the assigned task concisely. No tools.\n${skill}`,
          signal: AbortSignal.any([taskSignal, AbortSignal.timeout(worker.local ? 90000 : 45000)]),
          onFrame: frame => {
            if (frame.type === 'delta' && answer.length < 6000) answer += frame.text.slice(0, 6000 - answer.length);
          },
        });
        if (!answer.trim()) { report('нет ответа'); continue; }
        report(worker === assigned ? 'готово' : 'готово · замена');
        return { model: label, role, answer: answer.trim() };
      } catch (error) {
        signal.throwIfAborted();
        if (limited(error)) { exhausted.add(worker); report('лимит'); }
        else if (unavailable(error)) { exhausted.add(worker); report('недоступен'); }
        else if (error?.name === 'TimeoutError' || /HTTP (5\d\d|408)|unavailable|Could not reach/i.test(error?.message ?? '')) report('недоступен');
        else { report('ошибка'); throw error; }
      }
    }
    progress(i, role, assigned.label, 'резерв исчерпан');
    throw new Error('No selected helper available');
  }));
  signal.throwIfAborted();
  return results.flatMap(row => row.status === 'fulfilled' && row.value.answer ? [row.value] : []);
}
