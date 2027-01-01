// Local, extractive memory. No command output, chat transcripts or model-written proof.
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync, unlinkSync, existsSync, lstatSync } from 'node:fs';
import { join, relative, resolve, isAbsolute } from 'node:path';
import { skipLearning } from './auto-experience.mjs';

const digest = s => createHash('sha256').update(s).digest('hex').slice(0,24);
const sections = ['MEMORY','ERRORS','DECISIONS','SOLUTIONS','SKILLS','GOALS'];
const authorizedCheck = /^(?:npm(?:\.cmd)? (?:test|run (?:test|typecheck|build|lint))|(?:python(?:3)? -m )?(?:pytest|unittest)|node (?:--test|test\.[cm]?js)|go test|dotnet test|cargo (?:check|test)|ctest|tsc|ruff check)$/i;
const marker = '<!-- Strata local memory v1 -->';
const clean = s => String(s ?? '').replace(/\s+/gu,' ').trim();
export const unsafeNote = s => skipLearning(String(s).replace(/([a-z0-9])\1{38,}/gi,'$1$1$1$1$1$1$1$1$1$1$1$1')) || /(?:\x60{3}|(?:^|\n)(?:PS [^\n]*>|Traceback |at \S+ \(|(?:user|assistant|system|пользователь|ассистент):)|(?:ssh-rsa|passwd|private[_ -]?key|парол|токен\s+\S{6,}|ключ\s*[:=]|логин\s*[:=]|credentials?|(?:auth|session)[-_ ]?(?:id|key|token)|\bpin\s*[:=])|(?:https?:\/\/|[A-Z]:\\Users\\))/imu.test(s);
const check = /^(?:npm(?:\.cmd)? (?:test|run (?:test|typecheck|build|lint))|(?:python(?:3)? -m )?(?:pytest|unittest)|node (?:--test|test\.[cm]?js)|go test|dotnet test|cargo (?:check|test)|ctest|tsc|ruff check)(?: [\w./-]+)*$/i;
const explanation = [
  [/not found|cannot find|no such file|не найден/i,'Не найден файл или инструмент. Проверь путь и установку.'],
  [/permission denied|access denied|отказано/i,'Недостаточно прав. Проверь доступ без обхода ограничений.'],
  [/timeout|timed out/i,'Превышено время ожидания. Проверь готовность зависимости.'],
  [/out of memory|cuda.*oom/i,'Нехватка памяти. Проверь доступный объём до запуска.'],
  [/assert|expected|mismatch/i,'Нарушено ожидание теста. Сверь ожидаемый и фактический результат.'],
];
const section = m => m.kind === 'goal' ? 'GOALS' : m.kind === 'skill' ? 'SKILLS' :
  m.kind === 'error' || m.tags.some(t => ['failure','failed-check'].includes(t)) ? 'ERRORS' :
  m.kind === 'bugfix' || m.tags.includes('success') ? 'SOLUTIONS' : m.kind === 'decision' ? 'DECISIONS' : 'MEMORY';

export function createLedger({ database, memoryDir, normalize, remember, hydrate }) {
  const base = join(memoryDir,'agent');
  const dirty = new Set();
  let pending, epoch = 0;
  function init(db) {
    db.exec("PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;");
    db.exec([
      'CREATE INDEX IF NOT EXISTS rsi_scope ON memories(workspace_key,updated_at DESC)',
      'CREATE TABLE IF NOT EXISTS rsi_queue (ws TEXT, chat TEXT, id TEXT REFERENCES memories(id) ON DELETE CASCADE, PRIMARY KEY(ws,chat,id))',
      'CREATE TABLE IF NOT EXISTS rsi_trials (id TEXT REFERENCES memories(id) ON DELETE CASCADE, chat TEXT, revision TEXT, ok INTEGER, PRIMARY KEY(id,chat))',
      'CREATE INDEX IF NOT EXISTS rsi_revision ON rsi_trials(id,revision)',
      'CREATE TABLE IF NOT EXISTS rsi_compactions (ws TEXT PRIMARY KEY, count INTEGER, updated TEXT)',
    ].join(';'));
    for (const {workspace_key} of db.prepare('SELECT DISTINCT workspace_key FROM memories').all()) changed(workspace_key);
  }
  function changed(ws) {
    dirty.add(ws);
    if (!pending) pending = setImmediate(flush);
  }
  function directory(ws) { return join(base,ws ? digest(ws) : 'global'); }
  function publish(ws) {
    const dir = directory(ws);
    mkdirSync(dir,{recursive:true,mode:0o700});
    if (lstatSync(base).isSymbolicLink() || lstatSync(dir).isSymbolicLink()) throw Error('Unsafe memory directory');
    const files = Object.fromEntries(sections.map(k=>[k, [marker,'# '+k,'']]));
    const rows = database().prepare('SELECT * FROM memories WHERE workspace_key=? ORDER BY updated_at DESC,id').all(ws);
    for (const row of rows) {
      const m = hydrate(row);
      if (m.stale || unsafeNote(m.title+'\n'+m.content)) continue;
      const escape = text => clean(text).replace(/[<>\[\]\x60]/g,'');
      files[section(m)].push('- **'+escape(m.title)+'** — '+escape(m.content),'');
    }
    for (const key of sections) {
      const file = join(dir,key+'.md'), next = files[key].join('\n');
      if (existsSync(file)) {
        if (lstatSync(file).isSymbolicLink()) continue;
        const old = readFileSync(file,'utf8');
        if (old === next || !old.startsWith(marker)) continue;
      }
      const tmp = file+'.'+randomUUID()+'.tmp';
      try { writeFileSync(tmp,next,{mode:0o600,flag:'wx'}); renameSync(tmp,file); }
      finally { if (existsSync(tmp)) unlinkSync(tmp); }
    }
  }
  function flush() {
    clearImmediate(pending); pending = null;
    for (const ws of dirty) {
      try { publish(ws); dirty.delete(ws); }
      catch { /* retry on the next mutation, SQLite remains authoritative */ }
    }
  }
  function status(workspacePath) {
    const db=database(), ws=normalize(workspacePath);
    if (!existsSync(directory(ws))) changed(ws);
    if (!existsSync(directory(''))) changed('');
    flush();
    return { pending:db.prepare('SELECT count(*) n FROM rsi_queue WHERE ws=?').get(ws).n,
      compactions:db.prepare('SELECT count FROM rsi_compactions WHERE ws=?').get(ws)?.count ?? 0,
      folder:directory(ws), globalFolder:directory(''), synced:dirty.size===0 };
  }
  function clear() {
    const db=database();
    epoch++;
    db.exec('BEGIN IMMEDIATE; DELETE FROM rsi_queue; DELETE FROM rsi_trials; DELETE FROM rsi_compactions; DELETE FROM memories_fts; DELETE FROM memories; COMMIT;');
    dirty.clear(); clearImmediate(pending); pending=null;
    if (existsSync(base) && !lstatSync(base).isSymbolicLink()) for (const sub of readdirSync(base)) {
      if (!/^(global|[a-f0-9]{24})$/.test(sub)) continue;
      const dir=join(base,sub);
      if (!lstatSync(dir).isDirectory()) continue;
      for (const key of sections) for (const ext of ['.md','.md.tmp']) {
        const f=join(dir,key+ext);
        if (existsSync(f) && lstatSync(f).isFile() && readFileSync(f,'utf8').startsWith(marker)) unlinkSync(f);
      }
    }
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  }
  function postCompact({workspacePath,chatId}) {
    if (!workspacePath || !chatId) return;
    const db=database(), ws=normalize(workspacePath), chat=digest(chatId);
    const queued=db.prepare('SELECT m.* FROM rsi_queue q JOIN memories m ON m.id=q.id WHERE q.ws=? AND q.chat=? ORDER BY m.updated_at DESC').all(ws,chat);
    db.exec('BEGIN IMMEDIATE');
    try {
      const seen=new Set();
      for (const row of queued) {
        const m=hydrate(row), key=row.workspace_key+'|'+m.kind+'|'+clean(m.title).toLowerCase();
        if (m.source==='auto' && (seen.has(key) || (m.stale && !m.tags.includes('verified')))) {
          db.prepare('DELETE FROM memories_fts WHERE id=?').run(m.id);
          db.prepare('DELETE FROM memories WHERE id=?').run(m.id);
        }
        seen.add(key);changed(row.workspace_key);
      }
      db.prepare('DELETE FROM rsi_queue WHERE ws=? AND chat=?').run(ws,chat);
      db.prepare("INSERT INTO rsi_compactions VALUES(?,1,datetime('now')) ON CONFLICT(ws) DO UPDATE SET count=count+1,updated=excluded.updated").run(ws);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    changed(ws);
  }
  function begin({workspacePath,chatId,message,requestId}) {
    if (!workspacePath || !chatId || !message || unsafeNote(message) || process.env.STRATA_AGENT_MEMORY==='0') return;
    const ws=normalize(workspacePath), chat=digest(chatId), generation=epoch;
    const db=database();
    if (!existsSync(directory(ws))) changed(ws);
    if (!existsSync(directory(''))) changed('');
    const saved=[];
    function note(kind,title,content,extra={}) {
      if (generation!==epoch || !content || unsafeNote(title+'\n'+content)) return;
      const {memory}=remember({workspacePath,kind,title,content,scope:'workspace',source:'auto',tags:['experience','journal'],...extra});
      db.prepare('INSERT OR IGNORE INTO rsi_queue VALUES(?,?,?)').run(ws,chat,memory.id);
      saved.push(memory);
      return memory;
    }
    const msg=clean(message);
    const global=/^(?:во всех проектах|глобально|всегда отвечай|я предпочитаю|по умолчанию отвечай|always reply|i prefer)/iu.test(msg);
    const pref=global || /^(?:в этом проекте|для этого проекта|здесь) (?:всегда|используй|пиши|не |предпочита)/iu.test(msg);
    const decision=/^(?:решили|мы выбрали|выбрали|договорились|принято решение|we decided)\s/iu.test(msg);
    const fact=/^(?:проект использует|в проекте используется|у нас |моя (?:модель|система)|наш (?:сервер|проект)|факт[: ]|this project uses)/iu.test(msg);
    const goal=/^(?:\/goal\s+(?!resume|pause|clear)|цель[: ]|реализуй|внедри|исправь|обнови|собери|настрой|разработай|добавь|implement |fix |build )/iu.test(msg);
    if ((pref || decision || fact) && !/[\r\n]/.test(message) && msg.length<=360 && !msg.includes('?')) {
      const kind=pref?'preference':decision?'decision':'fact';
      const subject=msg.replace(/^(?:глобально|во всех проектах|в этом проекте)[,:]?\s*/iu,'');
      const topic=/(?:по-русски|по-английски|на русском|на английском|in english|in russian)/iu.test(subject) ? 'Язык ответа' :
        /(?:кратко|коротко|подробно|лаконично|разв[её]рнуто)/iu.test(subject) ? 'Подробность ответа' :
        subject.replace(/^факт[: ]+/iu,'').split(/(?:\s[—=]\s|:| теперь | потому что )/u)[0].split(' ').slice(0,6).join(' ');
      note(kind,topic,subject,{scope:global?'global':'workspace'});
    }
    const label=msg.split(/[.?!]\s|\n/)[0].slice(0,135);
    const goalTitle='Цель · '+chat.slice(0,8);
    if (goal) note('goal',goalTitle,label+' — в работе. Далее проверить результат.');
    const edits=new Map(), handled=new Set();
    let lastFailure='';
    function progress(value) {
      if (!value?.objective || unsafeNote(value.objective) || value.objective.length>240) return;
      const phase={active:'в работе',paused:'на паузе',blocked:'заблокировано',complete:'завершено по статусу агента'}[value.phase];
      if (!phase) return;
      const next=value.step?.text || value.blocked || (value.phase==='complete'?'сверить итог с критериями':'продолжить после проверки условий');
      if (!unsafeNote(next)) note('goal',goalTitle,clean(value.objective)+' — '+phase+'. Далее '+clean(next).slice(0,100));
    }
    function frame(t) {
      if (!t || generation!==epoch || !['done','error'].includes(t.state) || !t.id || handled.has(t.id)) return;
      handled.add(t.id);
      if (['write','edit'].includes(t.name) && t.state==='done') {
        const file=t.args?.file_path ?? t.args?.path ?? t.preview;
        if (typeof file!=='string' || !file || /[\r\n]|\.env\b|\.pem\b|credentials/i.test(file)) return;
        const rel=relative(resolve(workspacePath),resolve(workspacePath,file));
        if (!rel || rel.startsWith('..') || isAbsolute(rel) || unsafeNote(rel)) return;
        try {
          const full=resolve(workspacePath,rel), st=lstatSync(full);
          if (st.isFile() && st.size<=1048576) edits.set(rel,digest(readFileSync(full)));
        } catch {}
        return;
      }
      if (!['pwsh','bash'].includes(t.name)) return;
      const cmd=clean(t.args?.command ?? t.preview);
      if (!check.test(cmd) || cmd.length>100 || unsafeNote(cmd) || /(?:^|\s)(?:--help|--version|--dry-run|--collect-only|--listTests|--if-present|--passWithNoTests)\b/i.test(cmd)) return;
      const fail=t.state==='error' || /(?:\b[1-9]\d* failed\b|exit code[: ]+[1-9]|FAIL\b)/i.test(t.result??'');
      if (!fail && /\b(?:no tests? (?:found|ran|collected)|0 tests? (?:run|passed)|tests 0\b|skipped all)\b/i.test(t.result??'')) return;
      const cause=explanation.find(([re])=>re.test(t.result??''))?.[1] ?? 'Причина не установлена. Проверь зависимости и воспроизведи сбой.';
      if (fail) {
        lastFailure=cause;
        note('error','Сбой · '+cmd,cmd+' не прошла. '+cause);
      }
      if (!edits.size || !authorizedCheck.test(cmd)) return;
      for (const [path,revision] of edits) {
        const f=resolve(workspacePath,path);
        if (!existsSync(f) || !lstatSync(f).isFile() || lstatSync(f).size>1048576 || digest(readFileSync(f))!==revision) return;
      }
      const files=[...edits.keys()].sort(), method=files.slice(0,3).join(', ')+' → '+cmd;
      const title='Метод · '+method.slice(0,115);
      const old=db.prepare("SELECT * FROM memories WHERE workspace_key=? AND title=? AND source='auto'").get(ws,title);
      if (fail && !old) return;
      const revision=digest(JSON.stringify(files.map(f=>[f,edits.get(f)])));
      const initial='После изменения '+files.slice(0,3).join(', ')+' проверь результат через '+cmd+'.';
      const reason=lastFailure ? ' Ранее был сбой. '+lastFailure : '';
      const id=old?.id ?? note('bugfix',title,initial,{citedFiles:files})?.id;
      if (!id) return;
      db.prepare('INSERT INTO rsi_trials VALUES(?,?,?,?) ON CONFLICT(id,chat) DO UPDATE SET revision=excluded.revision,ok=excluded.ok').run(id,chat,revision,fail?0:1);
      const {wins,losses}=db.prepare('SELECT count(DISTINCT CASE WHEN ok=1 THEN revision END) wins,sum(1-ok) losses FROM rsi_trials WHERE id=?').get(id);
      const skill=!fail && wins>=3 && wins>losses*2;
      const state=fail?'Последняя проверка не прошла. '+cause:'Проверка прошла.';
      note(skill?'skill':fail?'error':'bugfix',title,initial+' '+state+(fail?'':reason)+' Независимых успехов '+wins+', сбоев '+losses+'. Доверие '+Math.round(100*wins/(wins+losses))+'%.',
        {citedFiles:files,tags:['experience','journal',fail?'failure':'verified']});
      if (!fail && lastFailure) note('error','Сбой · '+cmd,'Устранён после правки. '+lastFailure+' Повторная проверка '+cmd+' прошла.');
      if (goal) note('goal',goalTitle,label+(fail?' — проверка не прошла. Далее устранить причину.':' — проверено '+cmd+'. Далее сверить критерии задачи.'));
    }
    return {frame,saved,progress};
  }
  return {init,changed,flush,status,clear,postCompact,begin};
}
