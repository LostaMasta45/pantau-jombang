import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cameras} from '../lib/catalog';
import {selectShowcaseCameras} from '../lib/home-picks';
import {publicError} from '../lib/upstream-core';

const sampleCandidates = cameras.slice(0, 10);

test('selectShowcaseCameras returns first 3 healthy candidates under normal conditions', () => {
  const result = selectShowcaseCameras(sampleCandidates, [], 3);
  assert.equal(result.picks.length, 3);
  assert.deepEqual(
    result.picks.map(c => c.id),
    sampleCandidates.slice(0, 3).map(c => c.id),
  );
  assert.equal(result.degraded, false);
  assert.equal(result.allUnavailable, false);
});

test('selectShowcaseCameras rotates out 1-2 individually failed cameras to healthy backups', () => {
  const failed = [sampleCandidates[0].id, sampleCandidates[2].id];
  const result = selectShowcaseCameras(sampleCandidates, failed, 3);
  assert.equal(result.picks.length, 3);
  assert.deepEqual(
    result.picks.map(c => c.id),
    [sampleCandidates[1].id, sampleCandidates[3].id, sampleCandidates[4].id],
  );
  assert.equal(result.degraded, false);
});

test('selectShowcaseCameras backfills to always keep 3 cards when fewer than 3 healthy remain', () => {
  const failed = sampleCandidates.slice(0, 8).map(c => c.id);
  const result = selectShowcaseCameras(sampleCandidates, failed, 3);
  assert.equal(result.picks.length, 3);
  assert.equal(result.healthyCount, 2);
  assert.equal(result.degraded, true);
  assert.equal(result.allUnavailable, false);
  assert.deepEqual(
    result.picks.map(c => c.id),
    [sampleCandidates[8].id, sampleCandidates[9].id, sampleCandidates[0].id],
  );
});

test('selectShowcaseCameras NEVER drops to 0 cards when all candidates fail (Kominfo 403 outage)', () => {
  const failed = sampleCandidates.map(c => c.id);
  const result = selectShowcaseCameras(sampleCandidates, failed, 3);
  assert.equal(result.picks.length, 3);
  assert.equal(result.healthyCount, 0);
  assert.equal(result.degraded, true);
  assert.equal(result.allUnavailable, true);
  assert.deepEqual(
    result.picks.map(c => c.id),
    sampleCandidates.slice(0, 3).map(c => c.id),
  );
});

test('publicError reports clear Diskominfo 403 message for SOURCE_AUTH', () => {
  const msg = publicError(Object.assign(new Error('denied'), {code: 'SOURCE_AUTH'}));
  assert.match(msg, /403|Diskominfo/i);
});
