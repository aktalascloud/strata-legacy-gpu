import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createCognitiveMemoryStore } from '../server/cognitive-memory.mjs';

test('Russian conventions persist across restarts and credentials are not learned from chat', t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'strata-memory-conventions-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const initial = createCognitiveMemoryStore({ dataDir });
  try {
    assert.equal(initial.consolidateTurn({
      userMessage: 'Запомни правило: отчёт о сборке содержит точный хеш движка.',
      workspacePath: dataDir,
    }).length, 1);
    assert.deepEqual(initial.consolidateTurn({
      userMessage: 'Запомни правило: ключ API: sk-sample-for-test-only',
      workspacePath: dataDir,
    }), []);
  } finally {
    initial.close();
  }
  const restarted = createCognitiveMemoryStore({ dataDir });
  try {
    const notes = restarted.list({ workspacePath: dataDir });
    assert.equal(notes.length, 1);
    assert.match(notes[0].content, /отчёт о сборке/u);
    assert.equal(restarted.list({ workspacePath: tmpdir() }).length, 0);
  } finally {
    restarted.close();
  }
});
