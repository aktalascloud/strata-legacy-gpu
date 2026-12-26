import { modelContextMax } from './announced-context.mjs';
/** Saved API connections. Secrets never leave the host's private credentials file. */
import { contextOfRow, modelReadsPictures, modelSupportsReasoning } from './vision-probe.mjs';
import { connectionReasoningEfforts, connectionReasoningFormat, isQwen4ModelId, QWEN4_LOCAL_EFFORTS, REASONING_FORMATS } from './agent/profile.mjs';
import { validateChatImages } from './chat-images.mjs';
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { makePrivate } from './private-file.mjs';
import { cancelOnAbort } from './stream-abort.mjs';
import { FREELLM_MODELS, FREELLM_NAMES, FREELLM_REPLACEMENTS, FREELLM_URL } from './freellm.mjs';
import { isLanKobold } from './lan-kobold.mjs';

export const PROVIDER_CATALOG = [
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', protocol: 'openai-responses' },
  { id: 'anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', protocol: 'anthropic' },
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', protocol: 'openai-chat' },
  { id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', protocol: 'openai-chat' },
  { id: 'baseten', name: 'Baseten', baseUrl: 'https://inference.baseten.co/v1', protocol: 'openai-chat' },
  { id: 'cerebras', name: 'Cerebras', baseUrl: 'https://api.cerebras.ai/v1', protocol: 'openai-chat' },
  { id: 'fireworks', name: 'Fireworks', baseUrl: 'https://api.fireworks.ai/inference/v1', protocol: 'openai-chat' },
  { id: 'google', name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', protocol: 'openai-chat' },
  { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', protocol: 'openai-chat' },
  { id: 'huggingface', name: 'Hugging Face', baseUrl: 'https://router.huggingface.co/v1', protocol: 'openai-chat' },
  { id: 'minimax', name: 'MiniMax', baseUrl: 'https://api.minimax.io/v1', protocol: 'openai-chat' },
  { id: 'mistral', name: 'Mistral', baseUrl: 'https://api.mistral.ai/v1', protocol: 'openai-chat' },
  { id: 'moonshotai', name: 'Moonshot AI · Kimi', baseUrl: 'https://api.moonshot.ai/v1', protocol: 'openai-chat' },
  { id: 'nvidia', name: 'NVIDIA', baseUrl: 'https://integrate.api.nvidia.com/v1', protocol: 'openai-chat' },
  { id: 'qwen', name: 'Qwen · Model Studio', baseUrl: '', protocol: 'openai-chat', baseUrlHint: 'Paste the OpenAI compatible base URL for your workspace and region from Model Studio.' },
  { id: 'qwen-us', name: 'Qwen · US', baseUrl: 'https://dashscope-us.aliyuncs.com/compatible-mode/v1', protocol: 'openai-chat' },
  { id: 'together', name: 'Together AI', baseUrl: 'https://api.together.ai/v1', protocol: 'openai-chat' },
  { id: 'vercel-ai-gateway', name: 'Vercel AI Gateway', baseUrl: 'https://ai-gateway.vercel.sh/v1', protocol: 'openai-chat' },
  { id: 'xai', name: 'xAI', baseUrl: 'https://api.x.ai/v1', protocol: 'openai-responses' },
  { id: 'zai', name: 'Z.AI', baseUrl: 'https://api.z.ai/api/paas/v4', protocol: 'openai-chat' },
  { id: 'freellm', name: 'FreeLLM · Kilo', baseUrl: FREELLM_URL, protocol: 'openai-chat', keyOptional: true },
  { id: 'koboldcpp-lan', name: 'KoboldCpp · LAN', baseUrl: '', protocol: 'openai-chat', keyOptional: true },
];
const PROTOCOLS = ['openai-chat', 'openai-responses', 'anthropic'];
const fail = message => { throw new Error(message); };
const text = (value, max = 160) => typeof value === 'string' ? value.trim().slice(0, max) : '';
/** The answer speed of a model API's reply: the tokens it reports over the time from its first streamed token to the end, never over the whole
 *  wait (that would put the time to the first token, often seconds of prompt reading, into the speed). null when it reported no tokens;
 *  with no usable first-token time (or under a quarter of a second) the whole time is the best there is. */
export function answerSpeed(tokensOut, durationMs, firstTokenMs) {
  if (!Number.isFinite(tokensOut) || tokensOut <= 0) return null;
  const decodeMs = Number.isFinite(firstTokenMs) ? durationMs - firstTokenMs : NaN;
  const ms = decodeMs >= 250 ? decodeMs : durationMs;
  return Number((tokensOut / Math.max(0.001, ms / 1000)).toFixed(1));
}

export function normalizeBaseUrl(value) {
  let url; try { url = new URL(text(value, 2048)); } catch { fail('Enter a full http:// or https:// API address.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) fail('Use an HTTP or HTTPS base URL without credentials, a query, or a fragment.');
  if (/\/(chat\/completions|responses|messages|models)\/?$/.test(url.pathname)) fail('Enter the API base URL, without /chat/completions, /responses, /messages, or /models.');
  return url.href.replace(/\/+$/, '');
}
const publicConnection = ({ apiKey, ...connection }) => ({ ...connection, apiKeySet: !!apiKey });
export const providerTarget = connection => JSON.stringify([connection.kind, connection.provider, connection.protocol, connection.baseUrl]);
function freeSettings(input = {}) {
  const { prompt = '', helpers = false, models = {} } = input ?? {};
  if (typeof prompt !== 'string' || prompt.length > 4000 || typeof helpers !== 'boolean') fail('Invalid FreeLLM master prompt.');
  const cleaned = {};
  for (const id of FREELLM_MODELS) {
    const params = models?.[id];
    if (!params) continue;
    const values = {};
    for (const [key, min, max] of [['temperature', 0, 2], ['visionTemperature', 0, 2], ['top_p', 0.01, 1], ['max_tokens', 1, 1048576]]) {
      const value = params[key];
      if (value === undefined) continue;
      if (!Number.isFinite(value) || value < min || value > max || (key === 'max_tokens' && !Number.isInteger(value))) fail('Invalid FreeLLM parameter: ' + key);
      values[key] = value;
    }
    if (Object.keys(values).length) cleaned[id] = values;
  }
  return { prompt: prompt.trim(), helpers, models: cleaned };
}

const numeric = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const zeroPrice = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number(value) === 0;

/**
 * The history an API model gets. The UI replays earlier pictures as OpenAI content blocks (#4311): their words always go, and to a model
 * that reads pictures over the OpenAI protocol their pixels go too, so a follow-up question can still be answered after a model change.
 * An earlier picture never stops the chat: one that is not a PNG, JPEG or WebP data URL (a remote or file address is never sent), or is
 * over 6 MB, is left out, and when the earlier pictures and this message's together are more than four, the newest are kept.
 */
export const HISTORY_PICTURES_MAX = 4;
function historyPicture(url) {
  try { return validateChatImages([{ url }])[0].url; } catch { return null; }
}
function providerHistory(history, protocol, vision, currentPictures) {
  const picturesAllowed = protocol === 'openai-chat' && vision !== false;
  const rows = (Array.isArray(history) ? history : []).filter(m => m && ['user', 'assistant'].includes(m.role)).map(m => {
    if (typeof m.content === 'string') return { role: m.role, parts: [{ type: 'text', text: m.content }], plain: true };
    if (!Array.isArray(m.content)) return null;
    const parts = [];
    for (const part of m.content) {
      if (!part || typeof part !== 'object' || Array.isArray(part)) continue;
      if (part.type === 'text' && typeof part.text === 'string') parts.push({ type: 'text', text: part.text });
      else if (part.type === 'image_url' && picturesAllowed && m.role === 'user') {
        const url = historyPicture(part.image_url?.url);
        if (url) parts.push({ type: 'image_url', image_url: { url } });
      }
    }
    return parts.length ? { role: m.role, parts } : null;
  }).filter(Boolean).slice(-40);
  let room = Math.max(0, HISTORY_PICTURES_MAX - currentPictures);
  for (let r = rows.length - 1; r >= 0; r--) {            // newest first: older pictures give way, their words stay
    const kept = [];
    for (let k = rows[r].parts.length - 1; k >= 0; k--) {
      const part = rows[r].parts[k];
      if (part.type !== 'image_url') kept.unshift(part);
      else if (room > 0) { room--; kept.unshift(part); }
    }
    rows[r].parts = kept;
  }
  return rows.map(({ role, parts, plain }) => {
    if (plain) return { role, content: parts[0].text };
    if (parts.some(p => p.type === 'image_url')) return { role, content: parts };
    const words = parts.map(p => p.text).join('\n');
    return words ? { role, content: words } : null;
  }).filter(Boolean);
}

export function createModelProviders({ directory, changed = () => {}, fetchImpl = fetch, knownThinks = () => null }) {
  mkdirSync(directory, { recursive: true });
  const file = join(directory, 'model-providers.json');
  let connections = [];
  if (existsSync(file)) {
    // Do not silently erase connections if a credentials file needs repair.
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    if (!Array.isArray(saved)) fail('The model connections file is invalid.');
    connections = saved.map(connection => {
      if (connection.kind !== 'provider' || connection.provider !== 'freellm' || connection.baseUrl !== FREELLM_URL ||
          connection.protocol !== 'openai-chat' || connection.apiKey || !Array.isArray(connection.models)) return connection;
      return { ...connection, models: connection.models.flatMap(model => {
        const replacement = FREELLM_REPLACEMENTS.get(model.id);
        if (!replacement) return FREELLM_NAMES.has(model.id) ? [{ ...model, name: FREELLM_NAMES.get(model.id) }] : [model];
        return connection.models.some(row => row.id === replacement.id) || connection.models.find(row => FREELLM_REPLACEMENTS.get(row.id)?.id === replacement.id) !== model ? [] : [{ ...replacement, contextMax: null, maxOutput: null, vision: null, reasoning: null }];
      }) };
    });
    makePrivate(file);
  }
  function list() { return { catalog: PROVIDER_CATALOG, connections: connections.map(publicConnection) }; }
  function persist(next) {
    const temp = `${file}.${randomUUID()}.tmp`;
    writeFileSync(temp, JSON.stringify(next, null, 2), { mode: 0o600 });
    makePrivate(temp); renameSync(temp, file); makePrivate(file);
    connections = next; changed(list()); return list();
  }
  function draft(body) {
    const existing = body.id ? connections.find(c => c.id === body.id) : null;
    if (body.id && !existing) fail('This connection no longer exists. Close the editor and try again.');
    const kind = body.kind === 'custom' ? 'custom' : 'provider';
    const catalog = kind === 'provider' ? PROVIDER_CATALOG.find(p => p.id === body.provider) : null;
    if (kind === 'provider' && !catalog) fail('Choose a model provider.');
    const protocol = body.protocol ?? catalog?.protocol;
    if (!PROTOCOLS.includes(protocol)) fail('Choose a supported API protocol.');
    const reasoningFormat = protocol === 'openai-chat' ? (body.reasoningFormat ?? existing?.reasoningFormat ?? 'auto') : 'auto';
    if (!REASONING_FORMATS.includes(reasoningFormat)) fail('Choose a supported reasoning format.');
    const name = text(body.name) || catalog?.name;
    if (!name) fail('Give this connection a display name.');
    const baseUrl = normalizeBaseUrl(body.baseUrl || catalog?.baseUrl);
    const sameDestination = existing && existing.baseUrl === baseUrl && existing.protocol === protocol;
    // An unchanged blank key means keep it; changing the destination requires a new key.
    const apiKey = body.clearKey ? '' : text(body.apiKey, 4096) || (sameDestination ? existing.apiKey : '') || '';
    if (/[\r\n]/.test(apiKey)) fail('The API key contains an invalid character.');
    if (catalog?.id === 'freellm' && (baseUrl !== FREELLM_URL || protocol !== 'openai-chat' || apiKey)) fail('FreeLLM uses the official anonymous gateway without an API key.');
    if (catalog?.id === 'koboldcpp-lan' && !isLanKobold({ provider: catalog.id, baseUrl, protocol })) {
      fail('Use a private IPv4 address with /v1 for the KoboldCpp LAN provider.');
    }
    if (kind === 'provider' && !catalog?.keyOptional && !apiKey) fail('Enter this provider’s API key.');
    const rows = Array.isArray(body.models) ? body.models : [];
    if (rows.length > 100) fail('Add up to 100 models to one connection.');
    const models = rows.map(row => {
      const id = text(row.id, 256); if (!id || /[\r\n]/.test(id)) fail('Every model needs a model ID.');
      if (catalog?.id === 'freellm' && !FREELLM_MODELS.includes(id)) fail('Choose a supported free model.');
      return { id, name: text(row.name) || id, contextMax: numeric(row.contextMax), maxOutput: numeric(row.maxOutput), vision: row.vision === true ? true : row.vision === false ? false : null, reasoning: row.reasoning === true ? true : row.reasoning === false ? false : null };
    });
    if (new Set(models.map(m => m.id)).size !== models.length) fail('Each model ID must be unique within this connection.');
    const profile = catalog?.id === 'freellm' ? (body.freeSettings ?? existing?.freeSettings) : undefined;
    return { ...(profile ? { freeSettings: freeSettings(profile) } : {}), id: existing?.id ?? randomUUID(), kind, provider: catalog?.id ?? null, name, baseUrl, protocol, apiKey, models, ...(reasoningFormat !== 'auto' ? { reasoningFormat } : {}) };
  }
  function save(body) {
    const connection = draft(body);
    if (!connection.models.length && !isLanKobold(connection)) fail('Choose at least one model or add its ID.');
    return persist(connections.some(c => c.id === connection.id) ? connections.map(c => c.id === connection.id ? connection : c) : [...connections, connection]);
  }
  function remove(id) { return persist(connections.filter(c => c.id !== id)); }
  function resolve(selection) {
    const connection = connections.find(c => c.id === selection?.connectionId);
    const model = connection?.models.find(m => m.id === selection?.modelId);
    if (!connection || !model) fail('This API model is no longer available. Choose another model in the chat picker.');
    return { connection, model };
  }
  function headers(connection) {
    return {
      'content-type': 'application/json',
      ...(connection.protocol === 'anthropic' ? { 'anthropic-version': '2023-06-01', ...(connection.apiKey ? { 'x-api-key': connection.apiKey } : {}) } : connection.apiKey ? { authorization: `Bearer ${connection.apiKey}` } : {}),
    };
  }
  async function request(connection, path, { signal, ...options } = {}) {
    let res;
    try {
      res = await fetchImpl(`${connection.baseUrl}/${path}`, { ...options, headers: headers(connection), redirect: 'error', signal });
    } catch (err) {
      if (signal?.aborted) throw signal.reason;
      fail('Could not reach the model API. Check the address and whether the server is running.');
    }
    if (!res.ok) {
      // Provider errors can echo credentials/request bodies. Report status, not their raw body.
      await res.body?.cancel();
      fail(res.status === 401 || res.status === 403 ? 'The model API rejected the credentials. Check the API key.' : res.status === 404 ? 'The model API could not find this endpoint or model. Check the base URL and model ID.' : res.status === 429 ? 'The model API is rate limited or out of credit. Try again later.' : `The model API returned HTTP ${res.status}. Check the connection and try again.`);
    }
    return res;
  }
  async function discover(body, signal) {
    const connection = draft(body);
    const timeout = AbortSignal.timeout(20000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    let data, rows = [], after = null;
    // Anthropic paginates /models. Most compatible APIs return the list in one page.
    for (let page = 0; page < 20; page++) {
      const path = connection.protocol === 'anthropic' ? `models?limit=100${after ? `&after_id=${encodeURIComponent(after)}` : ''}` : 'models';
      const res = await request(connection, path, { signal: requestSignal });
      try { data = await res.json(); } catch { fail('The API did not return a model list. You can add a model ID manually.'); }
      if (!Array.isArray(data.data)) fail('The API did not return a model list. You can add a model ID manually.');
      rows.push(...data.data);
      if (connection.protocol !== 'anthropic' || !data.has_more) break;
      after = data.last_id; if (!after) break;
    }
    const eligible = connection.provider === 'freellm' ? rows.filter(m => FREELLM_MODELS.includes(m.id) && m.isFree === true && zeroPrice(m.pricing?.prompt) && zeroPrice(m.pricing?.completion)) : rows;
    const models = [...new Map(eligible.filter(m => text(m.id, 256)).map(m => [m.id, { id: text(m.id, 256), name: text(m.display_name ?? m.name) || text(m.id, 256), contextMax: modelContextMax(m) ?? contextOfRow(m), maxOutput: numeric(m.max_output_tokens ?? m.max_completion_tokens ?? m.top_provider?.max_completion_tokens), vision: modelReadsPictures(m), reasoning: modelSupportsReasoning(m) }])).values()];
    if (connection.provider === 'freellm') {
      return { models: FREELLM_MODELS.flatMap(id => {
        const model = models.find(m => m.id === id);
        return model ? [{ ...model, name: FREELLM_NAMES.get(id) }] : [];
      }) };
    }
    return { models: models.sort((a, b) => a.name.localeCompare(b.name)) };
  }
  async function refresh(selection, signal, expectedTarget) {
    const { connection, model } = resolve(selection);
    if (expectedTarget !== undefined && providerTarget(connection) !== expectedTarget) fail('This helper connection changed. Choose the helper again.');
    if (connection.provider === 'freellm') {
      const live = (await discover(connection, signal)).models.find(m => m.id === model.id);
      if (!live) fail('This free model is currently unavailable. Choose another model.');
      const updated = { ...model, contextMax: live.contextMax, maxOutput: live.maxOutput, reasoning: live.reasoning, vision: model.vision ?? live.vision };
      if (JSON.stringify(model) !== JSON.stringify(updated)) { Object.assign(model, updated); persist(connections); }
    }
    return { connection, model };
  }
  let lanDiscovery = null;
  let nextLanDiscovery = 0;
  function discoverPendingLan() {
    if (lanDiscovery || Date.now() < nextLanDiscovery) return;
    const pending = connections.filter(connection => isLanKobold(connection) && !connection.models.length);
    if (!pending.length) return;
    nextLanDiscovery = Date.now() + 30000;
    lanDiscovery = Promise.allSettled(pending.map(async connection => {
      const { models } = await discover(connection, AbortSignal.timeout(5000));
      const available = models.filter(model => model.id.toLowerCase() !== 'inactive');
      if (available.length && connections.includes(connection) && !connection.models.length) {
        save({ ...connection, models: available.slice(0, 100) });
      }
    })).finally(() => { lanDiscovery = null; });
  }
  async function stream({ selection, freeRole = "answer", message, history = [], systemPrompt = '', images = [], thinking, maxTokens, signal, onFrame, expectedTarget }) {
    const { connection, model } = await refresh(selection, signal, expectedTarget);
    if (expectedTarget !== undefined && !connections.includes(connection)) fail('This helper connection changed. Choose the helper again.');
    const started = Date.now();
    // Pictures only go to OpenAI-style servers (the one protocol every local server shares); other protocols keep the text.
    const profile = connection.provider === 'freellm' && freeRole !== 'plan' ? connection.freeSettings : null;
    const params = profile?.models?.[model.id];
    if (profile?.prompt && (freeRole === 'answer' || profile.helpers)) {
      systemPrompt = [systemPrompt, profile.prompt].filter(Boolean).join('\n\n');
    }
    const pics = connection.protocol === 'openai-chat' ? images : [];
    const messages = providerHistory(history, connection.protocol, model.vision, pics.length);
    messages.push({ role: 'user', content: pics.length ? [{ type: 'text', text: message }, ...pics.map(i => ({ type: 'image_url', image_url: { url: i.url } }))] : message });
    const protocol = connection.protocol;
    const payload = protocol === 'anthropic'
      ? { model: model.id, messages, system: systemPrompt, max_tokens: 8192, stream: true }
      : protocol === 'openai-responses'
        ? { model: model.id, input: messages, instructions: systemPrompt, stream: true, store: false }
        : { model: model.id, messages: [...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []), ...messages], stream: true, ...(['openai', 'deepseek', 'openrouter', 'google', 'moonshotai'].includes(connection.provider) ? { stream_options: { include_usage: true } } : {}) };
    const requested = typeof thinking === 'string' ? thinking.toLowerCase() : '';
    const temperature = pics.length ? params?.visionTemperature ?? params?.temperature : params?.temperature;
    if (temperature != null) payload.temperature = temperature;
    if (params?.top_p != null && model.id !== 'upstage/solar-mini-4-5-free') payload.top_p = params.top_p;
    if (params?.max_tokens) maxTokens = Math.min(maxTokens || Infinity, params.max_tokens);
    const lanKobold = isLanKobold(connection);
    if ((connection.provider === 'freellm' || lanKobold) && Number.isInteger(maxTokens) && maxTokens > 0) {
      payload.max_tokens = Math.min(maxTokens, model.maxOutput > 0 ? model.maxOutput : maxTokens);
    }
    const efforts = connectionReasoningEfforts(connection, { id: isQwen4ModelId(model.id) ? model.id : undefined, reasoning: model.reasoning ?? knownThinks(connection, model.id) ?? (lanKobold && requested === 'off' ? true : undefined) });
    const choice = efforts === QWEN4_LOCAL_EFFORTS && /^x-?high$/.test(requested) ? 'max' : requested;
    if (efforts && Object.hasOwn(efforts, choice)) {
      const effort = efforts[choice];
      switch (connectionReasoningFormat(connection)) {
        case 'strata':
          payload.chat_template_kwargs = { enable_thinking: choice !== 'off', ...(effort ? { reasoning_effort: effort } : {}) };
          break;
        case 'openrouter':
          // Flint requires reasoning and returns HTTP 400 for effort=none.
          if (!(connection.provider === 'freellm' && ['recursive/flint-v1.1:free', 'prime-intellect/intellect-4:free'].includes(model.id) && effort === 'none')) payload.reasoning = { effort };
          break;
        case 'deepseek':
          payload.thinking = { type: choice === 'off' ? 'disabled' : 'enabled' };
          if (choice !== 'off') payload.reasoning_effort = effort;
          break;
        default:
          payload.reasoning_effort = effort;
      }
    }
    const requestSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(10 * 60 * 1000)]) : AbortSignal.timeout(10 * 60 * 1000);
    const res = await request(connection, protocol === 'anthropic' ? 'messages' : protocol === 'openai-responses' ? 'responses' : 'chat/completions', { method: 'POST', body: JSON.stringify(payload), signal: requestSignal });
    if (!res.body) fail('The model API returned an empty response.');
    onFrame({ type: 'start', model: model.name, contextMax: model.contextMax, demo: false });
    let tokensIn = null, tokensOut = null, textLength = 0, firstToken = null, finished = false;
    function emit(type, value) {
      if (typeof value !== 'string' || !value) return;
      if (firstToken === null) firstToken = Date.now() - started;
      if (type === 'delta') textLength += value.length;
      onFrame({ type, text: value });
    }
    function usage(value) {
      if (!value) return;
      tokensIn = numeric(value.prompt_tokens ?? value.input_tokens) ?? tokensIn;
      tokensOut = numeric(value.completion_tokens ?? value.output_tokens) ?? tokensOut;
    }
    function consume(data) {
      if (data.error || data.type === 'error' || data.type === 'response.failed') fail('The model API could not complete this response. Check the provider and try again.');
      if (protocol === 'anthropic') {
        if (data.type === 'message_start') usage(data.message?.usage);
        if (data.type === 'content_block_delta') { emit('delta', data.delta?.text); emit('reasoning', data.delta?.thinking); }
        if (data.type === 'message_delta') usage(data.usage);
        if (data.type === 'message_stop') finished = true;
      } else if (protocol === 'openai-responses') {
        if (['response.output_text.delta', 'response.refusal.delta'].includes(data.type)) emit('delta', data.delta);
        if (data.type === 'response.reasoning_summary_text.delta') emit('reasoning', data.delta);
        if (data.type === 'response.completed') { usage(data.response?.usage); finished = true; }
        if (data.type === 'response.incomplete') fail('The API stopped before completing the response. Partial output is preserved.');
      } else {
        const choice = data.choices?.find(c => c.index === 0) ?? data.choices?.[0];
        emit('delta', choice?.delta?.content ?? choice?.delta?.refusal);
        emit('reasoning', choice?.delta?.reasoning_content ?? choice?.delta?.reasoning);
        usage(data.usage);
        if (choice?.finish_reason) finished = true;
      }
    }
    const reader = res.body.getReader(), decoder = new TextDecoder();
    const stopListening = cancelOnAbort(reader, requestSignal);   // the connection closes when the person leaves, even if fetch's own abort is not heard (stream-abort.mjs)
    let buffer = '', eventData = [];
    const line = value => {
      if (!value) {
        if (!eventData.length) return;
        const raw = eventData.join('\n'); eventData = [];
        if (raw === '[DONE]') { finished = true; return; }
        let data; try { data = JSON.parse(raw); } catch { fail('The model API sent an invalid stream event. Partial output is preserved.'); }
        consume(data);
      } else if (value.startsWith('data:')) eventData.push(value.slice(5).trimStart());
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        if (buffer.length > 4 * 1024 * 1024) fail('The model API sent an oversized stream event.');
        let end;
        while ((end = buffer.indexOf('\n')) >= 0) { line(buffer.slice(0, end).replace(/\r$/, '')); buffer = buffer.slice(end + 1); }
      }
      if (buffer) line(buffer.replace(/\r$/, '')); line('');
      requestSignal.throwIfAborted();
      if (!finished) fail('The API connection ended early. Partial output is preserved; try again.');
      if (!textLength) fail('The model returned no text. Choose a model that supports text chat.');
    } finally { stopListening(); await reader.cancel().catch(() => {}); reader.releaseLock(); }
    const durationMs = Date.now() - started;
    const result = { tokensIn, tokensOut, usageSource: tokensIn !== null && tokensOut !== null ? 'reported' : 'unavailable', durationMs, ttftMs: firstToken, tps: answerSpeed(tokensOut, durationMs, firstToken) };
    onFrame({ type: 'done', ...result }); return result;
  }
  /** Connections WITH their keys, for the host's own agent bridge only; never serialised to a client. */
  function withSecrets() { return connections.map(c => ({ ...c, models: c.models.map(m => ({ ...m })) })); }
  return { list, save, remove, discover, discoverPendingLan, resolve, refresh, stream, withSecrets };
}
