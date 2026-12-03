import './helpers/isolate-profile.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = join(import.meta.dirname, '..');
const built = await build({
  stdin: {
    contents: `export { toggleArchive, newSession, getState, loadChatsFromHost, deleteSession } from './src/lib/store';`,
    resolveDir: root, loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent',
  loader: { '.json': 'json', '.tsx': 'tsx', '.css': 'empty', '.woff2': 'empty', '.woff': 'empty', '.ttf': 'empty' },
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
const tmp = mkdtempSync(join(tmpdir(), 'strata-archive-expiry-'));
writeFileSync(join(tmp, 'mod.mjs'), built.outputFiles[0].text);
const { toggleArchive, newSession, getState, loadChatsFromHost, deleteSession } =
  await import(pathToFileURL(join(tmp, 'mod.mjs')).href);
rmSync(tmp, { recursive: true, force: true });

test('offline startup preserves dated and legacy archived chats, and manual deletion still works', async () => {
  const dated = newSession();
  const legacy = newSession();
  toggleArchive(dated.id, '2026-10-02T00:00:00.000Z');
  toggleArchive(legacy.id);
  const fromStore = id => getState().sessions.find(s => s.id === id);
  delete fromStore(legacy.id).archivedAt;

  await loadChatsFromHost();

  assert.equal(fromStore(dated.id)?.archivedAt, '2026-10-02T00:00:00.000Z');
  assert.equal(fromStore(legacy.id)?.archived, true);
  assert.equal(fromStore(legacy.id)?.archivedAt, undefined);
  toggleArchive(dated.id);
  assert.equal(fromStore(dated.id)?.archived, false);
  deleteSession(legacy.id);
  assert.equal(fromStore(legacy.id), undefined);
});
