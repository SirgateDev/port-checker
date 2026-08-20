import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_PORTS, parsePortList, WELL_KNOWN } from '../src/ports.js';

test('parses comma-separated ports', () => {
  assert.deepEqual(parsePortList('80,443,22'), [22, 80, 443]);
});

test('parses well-known names', () => {
  assert.deepEqual(parsePortList('ssh,http,https'), [22, 80, 443]);
  assert.equal(WELL_KNOWN.mysql, 3306);
});

test('parses ranges and mixed tokens', () => {
  assert.deepEqual(parsePortList('ssh,8000-8002,443'), [22, 443, 8000, 8001, 8002]);
});

test('deduplicates ports', () => {
  assert.deepEqual(parsePortList('80,http,80'), [80]);
});

test('rejects empty input', () => {
  assert.throws(() => parsePortList(''), { name: 'UsageError' });
  assert.throws(() => parsePortList(' , '), { name: 'UsageError' });
});

test('rejects invalid ports and names', () => {
  assert.throws(() => parsePortList('0'), { name: 'UsageError' });
  assert.throws(() => parsePortList('65536'), { name: 'UsageError' });
  assert.throws(() => parsePortList('web'), { name: 'UsageError' });
  assert.throws(() => parsePortList('80-22'), { name: 'UsageError' });
});

test('rejects oversized ranges', () => {
  assert.throws(() => parsePortList(`1-${MAX_PORTS + 1}`), { name: 'UsageError' });
});
