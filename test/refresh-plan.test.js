import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlaylist, locate, refreshPlan, ANCHOR_MS } from '../lib/schedule.js';
const a = {url:'a',duration:60}, b = {url:'b',duration:90};
test('refresh preserves current playback offset', () => {
  const old = buildPlaylist('x',[a]);
  const now = ANCHOR_MS + 23000;
  const plan = refreshPlan(old,buildPlaylist('x',[a,b]),now);
  assert.equal(plan.activateAt,now);
  assert.equal(locate(plan.playlist,now).entry.url,'a');
  assert.equal(locate(plan.playlist,now).offset,23);
});
test('removed recording waits for its boundary', () => {
  const now = ANCHOR_MS + 23000;
  const plan = refreshPlan(buildPlaylist('x',[a]),buildPlaylist('x',[b]),now);
  assert.equal(plan.activateAt,ANCHOR_MS+60000);
  assert.equal(locate(plan.playlist,plan.activateAt).offset,0);
});
