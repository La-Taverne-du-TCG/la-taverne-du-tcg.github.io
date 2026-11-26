import test from 'node:test';
import assert from 'node:assert/strict';
import { ANONYMOUS_NAME, countAnonymized } from './api.js';

test('countAnonymized : compte les noms « Anonyme »', () => {
  assert.equal(ANONYMOUS_NAME, 'Anonyme');
  assert.equal(countAnonymized([{ name: 'Alice' }, { name: 'Anonyme' }, { name: 'Anonyme' }]), 2);
  assert.equal(countAnonymized([{ name: 'Alice' }]), 0);
  assert.equal(countAnonymized([]), 0);
  assert.equal(countAnonymized(undefined), 0);
});
