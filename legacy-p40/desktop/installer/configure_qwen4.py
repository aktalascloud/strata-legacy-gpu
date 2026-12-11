"""Prepare the selected local Qwen4 files with the bundled offline Control."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


LABEL = 'Qwen4 35B Uncensored Loop T2 + MTP Cyrillic'
SHARD = 'Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-0000{}-of-00002.gguf'
LOOP = 'Qwen4-35B-A3B-Loop.safetensors'


def prepare(root, model_dir):
    shard1, shard2 = (model_dir / SHARD.format(index) for index in (1, 2))
    for path in (shard1, shard2, model_dir / LOOP):
        if not path.is_file():
            raise ValueError(f'Missing local Qwen4 file: {path.name}')
    control = root / 'app' / 'control'
    install = root / 'install'
    env = {**os.environ, 'STRATA_CONTROL_INSTALL': '1', 'STRATA_INSTALL_DIR': str(install),
           'STRATA_COMPONENTS_DIR': str(root / 'components'), 'STRATA_SETTINGS_FILE': str(root / 'app-settings.json'),
           'STRATA_HOME': str(root / 'home'), 'STRATA_RUNTIME_DIR': str(root / 'runtime' / 'control'),
           'STRATA_OFFLINE': '1', 'STRATA_NO_BUNDLED_ENGINE': '1', 'PYTHONUTF8': '1', 'PYTHONNOUSERSITE': '1',
           'PATH': os.pathsep.join((str(root / 'cuda'), str(root / 'vision'), os.environ.get('PATH', '')))}
    for key in ('STRATA_NO_ACQUIRE', 'PYTHONHOME', 'PYTHONPATH', 'STRATA_API_KEY', 'STRATA_DESKTOP_AUTOSTART_MODEL'):
        env.pop(key, None)
    subprocess.run([sys.executable, '-X', 'utf8', '-B', str(control / 'setup.py'), '--family', 'qwen4-35b-a3b',
                    '--model', 'GSQ-RCO-IQ3_XXS', '--custom-label', LABEL, '--context', '262144', '--kv', 'int8',
                    '--vram-reserve-mib', '200', '--vision', 'no', '--loop', 'on', '--mtp', 'on', '--effort', 'high',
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
    profile.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (install / 'models-directory.txt').write_text(str(model_dir) + '\n', encoding='utf-8')
    home = root / 'home' / 'data'
    home.mkdir(parents=True, exist_ok=True)
    native = home / 'native-host.json'
    preferences = {'autoLoadLastModel': True, 'lastLoaded': {'model': profile.stem[len('strata-'):], 'vision': 'no'}}
    with native.open('x', encoding='utf-8') as out:
        json.dump(preferences, out, indent=2)
    print('Prepared Qwen4 at 262144 tokens, resident INT8 KV, Loop T2 and Cyrillic MTP.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--install-root', type=Path, required=True)
    parser.add_argument('--model-dir', type=Path, required=True)
    args = parser.parse_args()
    prepare(args.install_root.resolve(strict=True), args.model_dir.resolve(strict=True))
