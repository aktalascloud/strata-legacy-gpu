import { useState } from 'react';
import { useNative } from '../lib/native';
import { sameModel, swarmChoices } from '../lib/free-llm-helpers';
import { newSession, selectRemoteModel, setChatPreferences, useStore } from '../lib/store';
import type { Session, RemoteModelSelection } from '../lib/types';
import { Btn, Dialog } from './ui';
import './SwarmBar.css';

export function SwarmBar({ session, streaming }: { session: Session | null; streaming: boolean }) {
  const native = useNative();
  const local = native?.instances.find(i => i.id === native.defaultId);
  const remote = useStore(s => s.remoteModel);
  const providers = useStore(s => s.providers);
  const { cloud, helpers } = swarmChoices(providers, remote, local);
  const [draft, edit] = useState<RemoteModelSelection[] | null>(null);
  const chosen = helpers.filter(h => session?.preferences?.freeLlmHelpers?.some(c => sameModel(h,c)));
  const leader = remote ? cloud.findIndex(c => sameModel(c,remote)) : -1;
  const latest = session?.messages.at(-1);
  const progress = Object.values(latest?.swarm ?? {});
  const change = (index: number) => {
    const item = cloud[index];
    const id = session?.id ?? newSession().id;
    setChatPreferences(id, { freeLlmHelpers: [] });
    selectRemoteModel(item ? { connectionId: item.connectionId, modelId: item.modelId } : null);
    edit(null);
  };
  return <div className="swarm-bar">
    {progress.length > 0 && <details open={streaming} className="swarm-log">
      <summary>Рой · {progress.filter(p => p.state.startsWith('готово')).length}/{progress.length} готово</summary>
      <div aria-live="polite">{progress.map(p => <div key={p.role} className="swarm-status">
        <b>{p.role}</b><span>{p.model}</span><small>{!streaming && ['работает','подхватил задачу','планирует','собирает ответ'].includes(p.state) ? 'остановлен' : p.state}</small>
      </div>)}</div>
    </details>}
    {(!remote || leader >= 0) && <details className="swarm-log"><summary>Память RSI{latest?.rsi ? ' · ' + latest.rsi : ''}</summary>
      <p>Swift автоматически отбирает важные факты, ваши поправки и результаты решений. Агент учитывает ошибки и успешные проверки. Для Kilo из памяти передаются только обезличенные подсказки по задаче из готового списка. Текст запроса уходит выбранному провайдеру. Фраза «не запоминай» исключает сообщение из автоматического обучения.</p>
    </details>}
    <select aria-label="Основная модель" disabled={streaming} value={remote && leader < 0 ? -2 : leader}
      onChange={e => change(Number(e.target.value))}>
      {remote && leader < 0 && <option value={-2} disabled>{remote.modelId}</option>}
      <option value={-1} disabled={!local}>{local?.label || 'Локальная модель не загружена'}</option>
      <optgroup label="FreeLLM · Kilo">{cloud.map((m,i) => <option key={m.modelId} value={i}>Kilo · {m.name}</option>)}</optgroup>
    </select>
    <Btn variant={chosen.length ? 'primary' : undefined} size="sm" icon="experts" disabled={streaming || !helpers.length}
      onClick={() => edit(chosen)}>Рой{chosen.length ? ' · '+chosen.length : ''}</Btn>
    <Dialog open={draft !== null} compact title="Рой · участники" onClose={() => edit(null)}
      actions={<><Btn onClick={() => edit([])}>Снять все</Btn>
        <Btn variant="primary" disabled={streaming} onClick={() => {
          setChatPreferences(session?.id, { freeLlmHelpers: (draft ?? []).map(({connectionId,modelId}) => ({connectionId,modelId})) });
          edit(null);
        }}>Сохранить</Btn></>}>
      <p>Ведущий · {cloud[leader]?.name ?? local?.label}</p>
      <p className="small muted">До четырёх помощников. При лимите задачу подхватит другой отмеченный участник. Для кода используется Ponytail.</p>
      {helpers.map(h => {
        const checked = !!draft?.some(c => sameModel(h,c));
        return <label key={h.connectionId + ':' + h.modelId} className="swarm-row">
          <input type="checkbox" checked={checked} disabled={!checked && (draft?.length ?? 0) >= 4}
            onChange={() => edit(checked ? (draft ?? []).filter(c => !sameModel(h,c)) : [...(draft ?? []),h])}/>
          <span><b>{h.role}</b><small>{h.route === 'local' ? 'Этот ПК' : h.route === 'cloud' ? 'Kilo' : 'KoboldCpp'} · {h.name}</small></span>
        </label>;
      })}
      <p className="small muted">Только текст, без инструментов. Локальный ведущий видит историю. Kilo работает без истории и личных записей. При лимите ведущего Kilo резерв получит текущий запрос и ответы помощников без истории. Облачные провайдеры могут использовать данные для обучения. Не отправляйте секреты.</p>
    </Dialog>
  </div>;
}
