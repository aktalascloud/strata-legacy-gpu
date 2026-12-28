import { useRef, useState } from 'react';
import { useNative } from '../lib/native';
import { sameModel, swarmChoices, swarmLimit } from '../lib/free-llm-helpers';
import { newSession, saveModelConnection, selectRemoteModel, setChatPreferences, useStore } from '../lib/store';
import type { FreeSettings, ModelConnection, Session, RemoteModelSelection } from '../lib/types';
import { Btn, Dialog, IconBtn } from './ui';
import catalog from '../../server/freellm-catalog.json';
import './SwarmBar.css';

const recommended = Object.fromEntries(catalog.models.map(m => [m.id, m.recommended]));
const mark = (id: string) => catalog.models.find(m => m.id === id)?.mark ?? '';
const tokens = (n?: number | null) => n ? n.toLocaleString('ru-RU') : 'Авто';

function FreeDialog({ connection, initial, close }: { connection: ModelConnection; initial: string; close: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const models = connection.models.filter(m => mark(m.id));
  const [id, choose] = useState(initial);
  const [draft, setDraft] = useState<FreeSettings>(connection.freeSettings ?? {prompt:'', helpers:false, models:recommended});
  const [error, showError] = useState('');
  const [busy, setBusy] = useState(false);
  const model = models.find(m => m.id === id) ?? models[0];
  if (!model) return null;
  const params = draft.models[model.id] ?? {};
  const update = (next: typeof params) => setDraft({...draft, models:{...draft.models, [model.id]:next}});
  async function save() {
    setBusy(true);
    try {
      await saveModelConnection({...connection, apiKey:'', freeSettings:draft});
      close();
    } catch { showError('Не удалось сохранить параметры. Проверьте диапазоны и подключение.'); }
    finally { setBusy(false); }
  }
  return <Dialog open compact title="FreeLLM · Kilo" onClose={() => !busy && close()}
    actions={<><Btn disabled={busy} onClick={() => update(recommended[model.id])}>Рекомендуемые</Btn>
      <Btn variant="primary" disabled={busy} onClick={() => form.current?.requestSubmit()}>Сохранить</Btn></>}>
    <form className="swarm-panel free-options" ref={form} onSubmit={e => {e.preventDefault(); void save();}}>
      <select aria-label="Параметры модели" value={model.id} onChange={e => choose(e.target.value)}>
        {models.map(m => <option key={m.id} value={m.id}>{mark(m.id)} {m.name}</option>)}
      </select>
      {model.id === 'reflection/beam-contributor' && <small>Beam Contributor может использовать запросы и ответы для обучения.</small>}
      <div className="free-limits"><span>Контекст {tokens(model.contextMax)}</span><span>Вывод {tokens(model.maxOutput)}</span>
        {model.reasoning && <span>Рассуждения</span>}{model.vision && <span>Изображения</span>}</div>
      <div className="free-numbers" key={model.id}>
        {([['temperature','Температура',0,2],['visionTemperature','С картинкой',0,2],['top_p','Top-P',0.01,1],['max_tokens','Макс. токенов',1,model.maxOutput || 1048576]] as const).map(([k,title,min,max]) =>
          (k === 'visionTemperature' && !model.vision) || (k === 'top_p' && !recommended[model.id]?.top_p) ? null :
          <label key={k}>{title}<input type="number" min={min} max={max} step={k === 'max_tokens' ? 1 : 'any'} placeholder="Авто"
            value={params[k] ?? ''} onChange={e => update({...params,[k]:e.target.value === '' ? undefined : e.target.valueAsNumber})}/></label>)}
      </div>
      <label>Мастер-промпт для всех моделей FreeLLM
        <textarea rows={4} maxLength={4000} value={draft.prompt} onChange={e => setDraft({...draft,prompt:e.target.value})}
          placeholder="Например, отвечай на русском и указывай, что требует проверки."/>
      </label>
      <label className="free-check"><input type="checkbox" checked={draft.helpers} onChange={e => setDraft({...draft,helpers:e.target.checked})}/>Передавать промпт и помощникам FreeLLM</label>
      <small className="swarm-notice">Этот текст отправляется в Kilo. Не указывайте личные данные. Пустые поля оставляют настройки модели по умолчанию.</small>
      {error && <span role="alert">{error}</span>}
    </form>
  </Dialog>;
}


export function SwarmBar({ session, streaming }: { session: Session | null; streaming: boolean }) {
  const native = useNative();
  const local = native?.instances.find(i => i.id === native.defaultId);
  const remote = useStore(s => s.remoteModel);
  const providers = useStore(s => s.providers);
  const { cloud, helpers } = swarmChoices(providers, remote, local);
  const [draft, edit] = useState<RemoteModelSelection[] | null>(null);
  const capacity = Math.min(helpers.length, swarmLimit);
  const chosen = helpers.filter(h => session?.preferences?.freeLlmHelpers?.some(c => sameModel(h,c)));
  const leader = remote ? cloud.findIndex(c => sameModel(c,remote)) : -1;
  const [settings, configure] = useState(false);
  const target = cloud[leader] ?? cloud[0];
  const connection = providers?.connections.find(c => c.id === target?.connectionId);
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
    <select aria-label="Основная модель" disabled={streaming} value={remote && leader < 0 ? -2 : leader}
      onChange={e => change(Number(e.target.value))}>
      {remote && leader < 0 && <option value={-2} disabled>{remote.modelId}</option>}
      <option value={-1} disabled={!local}>{local?.label || 'Локальная модель не загружена'}</option>
      <optgroup label="FreeLLM · Kilo">{cloud.map((m,i) => <option key={m.modelId} value={i}>{mark(m.modelId)} {m.name}</option>)}</optgroup>
    </select>
    {connection && <IconBtn name="sliders" title="Параметры FreeLLM и мастер-промпт" disabled={streaming} onClick={() => configure(true)}/>}
    {settings && connection && <FreeDialog connection={connection} initial={target.modelId} close={() => configure(false)}/>}
    <Btn variant={chosen.length ? 'primary' : undefined} size="sm" icon="experts" disabled={streaming || !helpers.length}
      onClick={() => edit(chosen)}>Рой{chosen.length ? ' · '+chosen.length : ''}</Btn>
    <Dialog open={draft !== null} compact title="Участники Роя" onClose={() => edit(null)}
      actions={<><Btn onClick={() => edit(draft?.length === capacity ? [] : helpers.slice(0, swarmLimit))}>
        {draft?.length === capacity ? 'Снять все' : 'Выбрать всех'}
      </Btn>
        <Btn variant="primary" disabled={streaming} onClick={() => {
          setChatPreferences(session?.id ?? newSession().id, { freeLlmHelpers: (draft ?? []).map(({connectionId,modelId}) => ({connectionId,modelId})) });
          edit(null);
        }}>Сохранить</Btn></>}>
      <div className="swarm-panel">
      <div className="swarm-lead"><span>Ведущий</span><strong title={cloud[leader]?.name ?? local?.label}>{cloud[leader]?.name ?? local?.label.replace(/ Loop T2.*$/, '')}</strong></div>
      <div className="swarm-count"><span>Помощники</span><span aria-live="polite">{draft?.length ?? 0} из {capacity}</span></div>
      <div className="swarm-list">
      {helpers.map(h => {
        const checked = !!draft?.some(c => sameModel(h,c));
        return <label key={h.connectionId + ':' + h.modelId} className="swarm-row">
          <input type="checkbox" checked={checked} disabled={!checked && (draft?.length ?? 0) >= swarmLimit}
            onChange={() => edit(checked ? (draft ?? []).filter(c => !sameModel(h,c)) : [...(draft ?? []),h])}/>
          <span><b>{h.role}</b><small>{h.route === 'local' ? 'Этот ПК' : h.route === 'cloud' ? mark(h.modelId) : 'KoboldCpp'} · {h.name.replace(/ Loop T2.*$/, '')}</small></span>
        </label>;
      })}
      </div>
      <details className="swarm-info">
        <summary>Как работает Рой и что видит Kilo</summary>
        <p>Помощники получают текст без инструментов. При лимите задачу подхватит другой выбранный участник. Для кода включён Ponytail.</p>
        <p>Локальный ведущий видит историю. Kilo получает текущий запрос и результаты помощников без истории и личных записей. При смене ведущего их получит и резервная модель. Beam Contributor и другие провайдеры могут использовать запросы и ответы для обучения.</p>
      </details>
      <small className="swarm-notice">Не отправляйте секреты облачным моделям.</small>
      </div>
    </Dialog>
  </div>;
}
