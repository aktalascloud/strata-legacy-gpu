import { useEffect, useState } from 'react';
import { api } from '../lib/client';
import './WindowTitleBar.css';

type State = { available: boolean; platform: string; customChrome: boolean; maximized: boolean };
const path = '/api/shell/window';

export function WindowTitleBar({ title }: {title:string}) {
  const [state, set] = useState<State>();
  useEffect(() => {
    if (!('__STRATA_WINDOW_TOKEN__' in window)) return;
    let live = true;
    const refresh = () => void api.get<State>(path).then(s => {if (live) set(s)}).catch(() => {});
    refresh();
    const changed = (event: Event) => set(s => s && {...s, maximized: (event as CustomEvent).detail.maximized});
    window.addEventListener('strata:window-state', changed);
    window.addEventListener('focus', refresh);
    return () => {
      live = false;
      window.removeEventListener('strata:window-state', changed);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  if (!state?.available || !state.customChrome || state.platform !== 'windows') return null;
  const action = (action:string) => void api.post<State>(path,{action}).then(set).catch(()=>{});
  const ru = !document.documentElement.lang.startsWith('en');
  const toggle = state.maximized ? (ru?'Восстановить':'Restore') : (ru?'Развернуть':'Maximize');
  return <header className="win-caption">
    <div onMouseDown={e => {if (e.button===0) {e.preventDefault(); action(e.detail===2?'toggle-maximize':'drag')}}}>{title}</div>
    <button type="button" title={ru?'Свернуть':'Minimize'} aria-label={ru?'Свернуть':'Minimize'} onClick={()=>action('minimize')}>
      <svg viewBox="0 0 12 12"><path d="M1 6.5h10"/></svg>
    </button>
    <button type="button" title={toggle} aria-label={toggle} onClick={()=>action('toggle-maximize')}>
      <svg viewBox="0 0 12 12"><path d={state.maximized?'M3.5 3V1.5h7v7H9M1.5 3.5h7v7h-7z':'M1.5 1.5h9v9h-9z'}/></svg>
    </button>
    <button type="button" title={ru?'Закрыть':'Close'} aria-label={ru?'Закрыть':'Close'} onClick={()=>action('close')}>
      <svg viewBox="0 0 12 12"><path d="M1 1l10 10M1 11L11 1"/></svg>
    </button>
  </header>;
}
