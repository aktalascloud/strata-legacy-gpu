// Run with node legacy-p40/research/translation-bench.mjs from the repository root.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const host = new URL('../../app/host/',import.meta.url);
process.chdir(fileURLToPath(host));
const { build } = createRequire(host)('esbuild');
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const modules=[];
for(const contents of [execFileSync("git",["show","71af1b27f:app/host/src/lib/i18n.ts"],{encoding:"utf8"}),readFileSync("src/lib/i18n.ts","utf8")]){
 const out=await build({stdin:{contents,loader:'ts',resolveDir:process.cwd()+'/src/lib'},bundle:true,write:false,format:"esm",platform:"node"});
 const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString("base64"));
 await m.setTranslationLanguage('ru');modules.push(m)
}
const labels=['Settings','New chat','Models','Save','Cancel','Download','Swift Qwen4 Heretic IQ4_XS','Solar Mini 4.5','Intellect-4','Рой · 3','Критик','262144 tokens','12 files','3 min','64 steps','200 MiB','61.8 tok/s','Q4_0','DFlash2','256K'];
for(const i of [0,1,0,1,1,0,1,0,0,1]){
 const tr=modules[i].tr, out=[];
 const t=performance.now();
 for(let j=0;j<300;j++)for(const label of labels)out.push(tr(label));
 console.log(i,(performance.now()-t).toFixed(2),createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0,12))
}
