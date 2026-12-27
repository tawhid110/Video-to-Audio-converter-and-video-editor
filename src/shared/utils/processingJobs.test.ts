import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginProcessingJob,
  getActiveProcessingJobCount,
  subscribeToProcessingJobs,
} from './processingJobs';

test('processing job tracking handles overlapping jobs and repeated cleanup', () => {
  const updates: number[] = [];
  const unsubscribe = subscribeToProcessingJobs(() => {
    updates.push(getActiveProcessingJobCount());
  });
  const finishFirst = beginProcessingJob();
  const finishSecond = beginProcessingJob();

  assert.equal(getActiveProcessingJobCount(), 2);
  finishFirst();
  finishFirst();
  assert.equal(getActiveProcessingJobCount(), 1);
  finishSecond();
  assert.equal(getActiveProcessingJobCount(), 0);
  unsubscribe();
  assert.deepEqual(updates, [1, 2, 1, 0]);
});
