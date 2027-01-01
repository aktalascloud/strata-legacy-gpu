import { useEffect, useState } from 'react';
import { api } from '../lib/client';
import { Btn, Dialog } from './ui';
import { useStore } from '../lib/store';

type Item = { id: string; title: string; content: string; kind: string; scope: string; stale: boolean; tags: string[]; citedFiles: string[] };
type Data = { memories: Item[]; journal: { pending: number; compactions: number; synced: boolean; folder: string; globalFolder: string } };

export function MemorySettings() {
  const [open,setOpen] = useState(false);
  const [data,setData] = useState<Data>();
  const [edit,setEdit] = useState<Item>();
  const [notice,setNotice] = useState('');
  const [filter,setFilter] = useState('');
  const [confirm,setConfirm] = useState('');
  const [rev,setRev] = useState(0);
  const workspaces = useStore(s=>s.workspaces);
  const active = useStore(s=>s.activeWorkspace);
  const [id,setId] = useState(active || 'root');
  useEffect(()=>{
    if (!open) return;
    let live=true;
    setData(undefined);
    api.get<Data>('/api/memory?limit=1000&workspaceId='+encodeURIComponent(id))
      .then(r=>{ if(live) setData(r); }).catch(()=>{if(live) setNotice('Не удалось открыть память.');});
    return ()=>{live=false};
  },[open,id,rev]);
  function reset() { setEdit(undefined); setConfirm(''); setNotice(''); setFilter(''); }
  async function change(task: Promise<unknown>) {
    try { await task; reset(); setRev(v=>v+1); }
    catch(e) { setNotice(e instanceof Error ? e.message : 'Ошибка сохранения'); }
  }
  return <>
    <Btn onClick={()=>{reset(); setId(active||'root'); setOpen(true)}}>Открыть память</Btn>
    <Dialog wide open={open} title="Память и опыт" onClose={()=>setOpen(false)}>
      <div className="stack stack--sm">
        <select className="st-input" aria-label="Проект" value={id} onChange={e=>{reset();setId(e.target.value)}}>
          {!workspaces.some(w=>w.id==='root') && <option value="root">Основной проект</option>}
          {workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        {notice && <p role="alert">{notice}</p>}
        {data && <>
          <small>К сжатию — {data.journal.pending} · Сжатий — {data.journal.compactions} · {data.journal.synced?'Локально':'Файлы не обновлены'}</small>
          <details><summary>Где хранятся записи</summary><small style={{overflowWrap:'anywhere'}}>{data.journal.folder}<br/>{data.journal.globalFolder}</small></details>
          {edit ? <>
            <input className="st-input" aria-label="Название" value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/>
            <textarea className="st-input" rows={6} aria-label="Запись" value={edit.content} onChange={e=>setEdit({...edit,content:e.target.value})}/>
            <div className="row"><Btn disabled={!edit.content.trim() || !edit.title.trim()} onClick={()=>void change(api.post('/api/memory',{workspaceId:id,editId:edit.id,scope:edit.scope,title:edit.title,content:edit.content,kind:edit.kind==='skill'?'decision':edit.kind}))}>Сохранить</Btn>
            <Btn onClick={reset}>Отмена</Btn></div>
          </> : <>
            <input className="st-input" type="search" placeholder="Поиск по записям" value={filter} onChange={e=>setFilter(e.target.value)}/>
            <div className="stack stack--sm" style={{maxHeight:'42vh',overflowY:'auto'}}>
              {!data.memories.length && <p>Записей пока нет.</p>}
              {data.memories.filter(m=>(m.title+' '+m.content).toLowerCase().includes(filter.toLowerCase())).map(m=>
                <article key={m.id} style={{overflowWrap:'anywhere',borderBottom:'1px solid currentColor',paddingBlock:10}}>
                  <small>{m.scope==='global'?'Все проекты':'Этот проект'}{m.stale?' · устарело':''}{m.kind==='skill'?' · навык':''}</small>
                  <div><strong>{m.title}</strong></div><p>{m.content}</p>
                  <div className="row"><Btn size="sm" onClick={()=>{setEdit(m);setConfirm('')}}>Изменить</Btn>
                    <Btn size="sm" onClick={()=>confirm===m.id?void change(api.del('/api/memory/'+m.id)):setConfirm(m.id)}>{confirm===m.id?'Подтвердить удаление':'Удалить'}</Btn></div>
                </article>)}
            </div>
            {confirm==='all' && <p>Будут удалены записи всех проектов, навыки и очередь наблюдений. История чатов сохранится.</p>}
            <div className="row"><Btn onClick={()=>confirm==='all'?void change(api.post('/api/memory/clear',{confirm:'clear-all-memory'})):setConfirm('all')}>{confirm==='all'?'Подтвердить полную очистку':'Очистить память всех проектов'}</Btn>
            {confirm && <Btn onClick={()=>setConfirm('')}>Отмена</Btn>}</div>
          </>}
        </>}
      </div>
    </Dialog>
  </>;
}
