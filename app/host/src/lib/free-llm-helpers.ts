import type { ModelProviders, RemoteModelSelection } from './types';
import catalog from '../../server/freellm-catalog.json';

export function isSwarmOrchestrator(model: string): boolean {
  return catalog.orchestrators.includes(model);
}

export function availableFreeLlmHelpers(providers: ModelProviders | null) {
  const cloud = catalog.models.flatMap(({id: modelId, name}) => {
    const connection = providers?.connections.find(c => c.kind === 'provider' && c.provider === 'freellm' && c.baseUrl === catalog.url && c.protocol === 'openai-chat' && !c.apiKeySet && c.models.some(m => m.id === modelId));
    return connection ? [{ connectionId: connection.id, modelId, name, route: 'cloud' as const }] : [];
  });
  const lan = (providers?.connections ?? []).filter(c => c.kind === 'provider' && c.provider === 'koboldcpp-lan' && c.protocol === 'openai-chat').flatMap(connection => connection.models.filter(model => !/neohorse/i.test(model.id + " " + model.name)).map(model => ({ connectionId: connection.id, modelId: model.id, name: model.name, route: 'lan' as const })));
  return [...cloud, ...lan];
}

export function selectedFreeLlmHelpers(providers: ModelProviders | null, choices: RemoteModelSelection[] | undefined): RemoteModelSelection[] {
  if (!Array.isArray(choices)) return [];
  return availableFreeLlmHelpers(providers).filter(helper => choices.some(choice => choice?.connectionId === helper.connectionId && choice?.modelId === helper.modelId)).slice(0, 4)
    .map(({ connectionId, modelId }) => ({ connectionId, modelId }));
}

export function canSendToFreeLlm(message: string, { direct, hasQuotes = false, hasImages = false }: { direct: boolean; hasQuotes?: boolean; hasImages?: boolean }): boolean {
  const text = message.trim();
  return direct && !!text && !text.startsWith('/') && !hasQuotes && !hasImages && !/^Attached [^\r\n]+$/m.test(text);
}

type Local = { id: string; model: string; label: string; status: string };
export const sameModel = (a: RemoteModelSelection, b?: RemoteModelSelection | null) =>
  a.connectionId === b?.connectionId && a.modelId === b.modelId;

export function swarmChoices(providers: ModelProviders | null, remote: RemoteModelSelection | null | undefined, local?: Local) {
  const saved = availableFreeLlmHelpers(providers);
  const cloud = saved.filter(h => h.route === 'cloud');
  const kilo = cloud.some(h => sameModel(h, remote));
  const ready = local?.status === 'ready' && isSwarmOrchestrator(local.model);
  const choices = saved.filter(h => !sameModel(h, remote)).map(h => ({ ...h, role: h.route === 'lan' ? 'Эксперт LAN' :
    ['Критик','Аналитик','Проверяющий','Архитектор','Исследователь'][catalog.models.findIndex(m => m.id === h.modelId)] }));
  const machine = ready && local ? [{connectionId:'@local', modelId:local.model, name:local.label, role:'Локальный эксперт', route:'local'}] : [];
  return { cloud, helpers: kilo ? [...machine, ...choices] : !remote && ready ? choices : [] };
}
