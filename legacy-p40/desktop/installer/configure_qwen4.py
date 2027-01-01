"""Prepare the selected local Qwen4 files with the bundled offline Control."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


LABEL = 'Qwen4 35B Uncensored Loop T2 + MTP Cyrillic'
SHARD = 'Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-0000{}-of-00002.gguf'
SWIFT = 'Swift-Qwen4-35B-A3B-Uncensored-Heretic-GSQ-RCO-IQ3_XXS-0000{}-of-00002.gguf'
SWIFT4 = SWIFT.replace('GSQ-RCO-IQ3_XXS', 'UD-IQ4_XS')
LOOP = 'Qwen4-35B-A3B-Loop.safetensors'
DRAFT = 'qwen4-35b-a3b-dflash2.q4_0-selq4.pack'
MMPROJ = 'mmproj-Qwen4-35B-A3B-Q8_0.gguf'


def local_asset(folder, name, checksum):
    path = folder / name
    if not path.exists():
        return None
    with path.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != checksum:
            raise ValueError(f'Unexpected SHA-256 for {name}.')
    return path


GLIMMER = 'Muse-Glimmer-Open-GSQ-RCO.gguf'
GLIMMER_ID = 'glimmer-open-gsq'


def glimmer_profile(root, model_dir, libraries=None):
    model = model_dir / GLIMMER
    control = root / 'app' / 'control'
    install = root / 'install'
    install.mkdir(parents=True, exist_ok=True)
    libraries = libraries or root
    engine, = (root / 'components/shapes/glimmer/engine').glob('*/strata-glimmer.exe')
    tok = install / 'packs' / GLIMMER_ID / 'tokenizer'
    tok.mkdir(parents=True, exist_ok=True)
    dlls = [str(libraries / name) for name in ('cuda', 'vision')]
    env = {**os.environ, 'PATH': os.pathsep.join(dlls + [os.environ.get('PATH','')])}
    subprocess.run([str(engine), '--export-tokenizer', str(model), str(tok)], env=env, check=True)
    flags = ['--model', str(model), '--ctx', '262144', '--parallel', '1', '--kv', 'q8_0',
             '--kv-swa', 'q8_0', '--elastic', '0', '--cpu-ffn', '0', '--host-selector', '0',
             '--prefill-chunk', '1024', '--suffix', '0']
    profile = install / f'strata-{GLIMMER_ID}.json'
    cfg = dict(exe='component:strata-glimmer', family='glimmer', arch='muse-glimmer',
               model_name=GLIMMER_ID, display_name='Muse Glimmer 1.5 30B Open GSQ-RCO',
               cwd=str(control), tokenizer=str(tok), port=18500, host='127.0.0.1', gpu=0,
               log=str(profile.with_suffix('.log')), lib_dirs=dlls, open_browser=False,
               drafting='off', reasoning_effort='low', ui_resource_profile='performance', slot_cache_mib=2048,
               ui_context_chosen=True, args=flags, args_written=flags, user_args=[],
               own_gguf_dir=str(model_dir), own_gguf_files=[model.name],
               sampling=dict(temperature=1.0,top_p=0.95,top_k=64))
    draft = local_asset(model_dir, 'dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf', '0293c28e24edb27727b0609e0bcf26a19dc1b9b3d19bdf5f34274e08a0be1745')
    vision = local_asset(model_dir, 'mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf', '8934867026bc5c3a34ae42a2fc56b122c30c4e3e8c6724c3ec5ab598371dc107')
    if draft:
        cfg['glimmer_draft'] = str(draft)
        flags.extend(['--draft',str(draft),'--draft-k','7'])
    if vision:
        cfg.update(env={"NCXV_THREADS": str(min(16, os.cpu_count() or 1))},
                   glimmer_mmproj=str(vision),glimmer_vision_device='cpu',
                   ui_vision_enabled=True,ui_vision_chosen=True,ui_vision_device='cpu')
        flags.extend(['--mmproj',str(vision),'--vision-mode','cpu','--mmproj-ram','1'])
    profile.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n',encoding='utf-8')
    return profile, vision


def prepare(root, model_dir):
    if (model_dir / GLIMMER).is_file():
        profile, vision = glimmer_profile(root, model_dir)
        return finish(root, model_dir, profile, vision)

    pairs = [(model_dir / pattern.format(1), model_dir / pattern.format(2)) for pattern in (SWIFT4, SWIFT, SHARD)]
    complete = [pair for pair in pairs if all(path.is_file() for path in pair)]
    if not complete or (len(complete) > 1 and complete[0] != pairs[0]):
        raise ValueError('Choose a Swift Heretic IQ4_XS pair or one complete IQ3_XXS pair in its own folder.')
    shard1, shard2 = complete[0]
    iq4 = shard1.name == SWIFT4.format(1)
    swift = iq4 or shard1.name == SWIFT.format(1)
    if iq4:
        local_asset(model_dir, shard1.name, '542f942e81aade39c86a9035063b9e84d1ae06787c54cf3d4f043dd0b62e3f7f')
        local_asset(model_dir, shard2.name, '419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4')
    for path in (shard1, shard2, model_dir / LOOP):
        if not path.is_file():
            raise ValueError(f'Missing local Qwen4 file: {path.name}')
    draft = local_asset(model_dir, DRAFT, '5998c27230a728413d0011a3f9522ea9f856b1ccd8d7f078c4a3335b62ff008b')
    mmproj = local_asset(model_dir, MMPROJ, 'a9a7a9f782a7865bf7df063814d0c7914d4c726979c397f9bcad7bd8a79cc491')
    if swift and not mmproj:
        mmproj = local_asset(model_dir, 'mmproj-Qwen4-35B-A3B-BF16.gguf',
                            'db3ccef727493272bd338ca87a3e186caaf5fe442118de1c561f7e07ac15a70e')
    control = root / 'app' / 'control'
    install = root / 'install'
    env = {**os.environ, 'STRATA_CONTROL_INSTALL': '1', 'STRATA_INSTALL_DIR': str(install),
           'STRATA_COMPONENTS_DIR': str(root / 'components'), 'STRATA_SETTINGS_FILE': str(root / 'app-settings.json'),
           'STRATA_HOME': str(root / 'home'), 'STRATA_RUNTIME_DIR': str(root / 'runtime' / 'control'),
           'STRATA_UPDATE_FEED': str(root / 'components'), 'STRATA_OFFLINE': '1', 'STRATA_NO_BUNDLED_ENGINE': '1', 'PYTHONUTF8': '1', 'PYTHONNOUSERSITE': '1',
           'PATH': os.pathsep.join((str(root / 'cuda'), str(root / 'vision'), os.environ.get('PATH', '')))}
    for key in ('STRATA_NO_ACQUIRE', 'PYTHONHOME', 'PYTHONPATH', 'STRATA_API_KEY', 'STRATA_DESKTOP_AUTOSTART_MODEL'):
        env.pop(key, None)
    subprocess.run([sys.executable, '-X', 'utf8', '-B', str(control / 'setup.py'), '--feed', str(root / 'components'), '--family', 'qwen4-35b-a3b',
                    '--model', 'UD-IQ4_XS' if iq4 else 'GSQ-RCO-IQ3_XXS', '--custom-label', LABEL, '--context', '262144', '--kv', 'int8',
                    '--vram-reserve-mib', '200', '--vision', 'no', '--loop', 'on', '--mtp', 'on', '--effort', 'high',
                    # Swift UD-IQ4_XS embeds blk.40, unlike the stock UD model.
                    *(['--mtp-sidecar', str(shard1)] if iq4 else []),
                    '--gguf-dir', str(model_dir), '--gguf-file', f'shard1={shard1}', '--gguf-file', f'shard2={shard2}',
                    '--data-dir', str(root / 'model-data'), '--yes', '--no-start', '--no-browser'], env=env, check=True)
    profiles = [(path, json.loads(path.read_text(encoding='utf-8-sig'))) for path in install.glob('strata-*custom-*.json')]
    [(profile, cfg)] = [(path, cfg) for path, cfg in profiles if cfg.get('display_name') == LABEL]
    if not (cfg.get('qwen4_loop') and cfg.get('qwen4_mtp') and cfg['exe'] == 'component:strata-q4-lite'):
        raise ValueError('Setup did not prepare both Loop T2 and MTP for the Qwen4 engine.')
    flags = cfg['args']
    if flags[flags.index('--kv') + 1] != 'int8' or flags[flags.index('--max-context') + 1] != '262144':
        raise ValueError('Setup did not retain INT8 KV at 256K.')
    runtime = Path(cfg['qwen4_mtp']).resolve(strict=True)
    if not runtime.is_relative_to(root / 'model-data') or not (runtime / 'dense.bin').is_file():
        raise ValueError('Expected the newly prepared Qwen4 MTP runtime in this installation.')
    shutil.copyfile(root / 'tools' / 'qwen4-cyrillic-vocab.bin', runtime / 'draft_vocab.bin')
    cfg.update(mtp=True, qwen4_loop_mtp=True, qwen4_mtp_spec=2, lib_dirs=[str(root / 'cuda'), str(root / 'vision')])
    for key in ('args', 'user_args'):
        flags = cfg.get(key, [])
        if '--kv-resident' in flags:
            i = flags.index('--kv-resident')
            del flags[i:i + 2]
    if draft:
        cfg.update(drafting='dflash2', qwen4_loop_dflash2=True, display_name='Qwen4 35B Uncensored Loop T2 + DFlash2 Cyrillic')
        cfg['env'] = {**(cfg.get('env') or {}), 'STRATA_I8_IQ_DOWN': '1', 'STRATA_EXPERT_I8': '1',
                      'STRATA_HC_Q8': '1', 'STRATA_HC_Q8_WIDE': '1'}
        if swift:
            cfg['env']['STRATA_I8_PASCAL_GRID'] = '1'
            cfg['env']['STRATA_HYBRIDSPEC'] = '1'
        if iq4:
            cfg['env'].update(STRATA_NATIVE_DENSE_ARENA='1', STRATA_ROPE_TABLE_SKIP='1',
                              STRATA_PF_FUSE_COMBINE_WRITE='1', STRATA_PF_FUSE_INJECT='1',
                              STRATA_PF_SG_DOT='1', STRATA_GDN_CONVL2='1', STRATA_PF_FUSION_MIN_T='512')
        draft_flags = [
            '--draft', 'dflash2', '--draft-model', str(draft), '--draft-fallback', 'none',
            '--draft-tap', 'block-input', '--mtp-draft-vocab', str(runtime / 'draft_vocab.bin'),
            '--spec', '4', '--draft-conf', '0.50' if swift else '0.35', '--pipeline-windows', '0',
        ]
        cfg.setdefault('user_args', []).extend(draft_flags)
        for name in ('args', 'args_written'):
            flags = cfg.get(name)
            if flags is not None:
                if '--spec' in flags:
                    i = flags.index('--spec')
                    del flags[i:i + 2]
                flags.extend(draft_flags)
    if mmproj:
        vision = root / 'vision' / 'qwen4' / 'strata-vision.exe'
        if not vision.is_file():
            raise ValueError('The Qwen4 CPU vision reader is missing.')
        args = cfg['args']
        cfg.update(vision={'exe': str(vision), 'mmproj': str(mmproj), 'model': args[args.index('--native') + 1],
                           'gpu': False, 'threads': 16, 'max_tokens': 1024 if iq4 else 300},
                   ui_vision_enabled=True, ui_vision_chosen=True, ui_vision_device='cpu')
    if swift:
        cfg['display_name'] = 'Swift Qwen4 Heretic ' + ('IQ4_XS ' if iq4 else '') + 'Loop T2 + ' + ('DFlash2' if draft else 'MTP Cyrillic')
    cfg['ui_resource_profile'] = 'performance'
    profile.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    finish(root, model_dir, profile, mmproj)


def finish(root, model_dir, profile, mmproj):
    install = root / 'install'
    (install / 'models-directory.txt').write_text(str(model_dir) + '\n', encoding='utf-8')
    home = root / 'home' / 'data'
    home.mkdir(parents=True, exist_ok=True)
    native = home / 'native-host.json'
    preferences = {'autoLoadLastModel': True, 'lastLoaded': {'model': profile.stem[len('strata-'):],
                                                           'resourceProfile': 'performance',
                                                           'vision': ('cpu' if profile.stem == 'strata-' + GLIMMER_ID else 'yes') if mmproj else 'no'}}
    with native.open('x', encoding='utf-8') as out:
        json.dump(preferences, out, indent=2)
    seed = """
import { createModelProviders } from './server/model-providers.mjs';
import catalog from './server/freellm-catalog.json' with { type: 'json' };
const providers = createModelProviders({ directory: process.argv[1] });
if (!providers.list().connections.some(connection => connection.provider === 'freellm')) {
  providers.save({ kind: 'provider', provider: 'freellm', models: catalog.models,
    freeSettings: {models: Object.fromEntries(catalog.models.map(m => [m.id,m.recommended]))} });
}
"""
    subprocess.run([str(root / 'app' / 'node' / 'node.exe'), '--input-type=module', '-e', seed, str(home)],
                   cwd=root / 'app' / 'host', check=True)
    print(f'Prepared {profile.stem} at 262144 tokens.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--install-root', type=Path, required=True)
    parser.add_argument('--model-dir', type=Path, required=True)
    args = parser.parse_args()
    prepare(args.install_root.resolve(strict=True), args.model_dir.resolve(strict=True))
