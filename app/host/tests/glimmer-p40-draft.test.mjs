import test from 'node:test';
import assert from 'node:assert/strict';
import { glimmerMtpPatch } from '../server/glimmer.mjs';

test('Glimmer: changing the draft layer clears stale drafting=off', () => {
  for (const choice of ['on', 'off', 'auto']) {
    const patch = glimmerMtpPatch(choice);
    assert.equal(patch.drafting, null);
    assert.equal(patch.mtp, choice === 'auto' ? null : choice === 'on');
  }
});
