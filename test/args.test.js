import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCli } from '../src/args.js';

test('prints help and version without scanning', () => {
  assert.equal(parseCli(['-h']).mode, 'help');
  assert.equal(parseCli(['--version']).mode, 'version');
});

test('reads host and default ports', () => {
  const args = parseCli(['example.com']);
  assert.equal(args.mode, 'scan');
  assert.equal(args.host, 'example.com');
  assert.equal(args.ports, '22,80,443');
  assert.equal(args.timeout, 2000);
  assert.equal(args.concurrency, 64);
});

test('accepts ports as a second argument or flag', () => {
  assert.equal(parseCli(['1.1.1.1', '80,443']).ports, '80,443');
  assert.equal(parseCli(['1.1.1.1', '-p', 'ssh']).ports, 'ssh');
  assert.equal(parseCli(['-p', '443', 'example.com']).host, 'example.com');
});

test('rejects passing ports twice', () => {
  assert.throws(() => parseCli(['host', '80', '-p', '443']), { name: 'UsageError' });
});

test('parses numeric options', () => {
  const args = parseCli(['host', '--timeout', '500', '-c', '8', '--json', '--no-color']);
  assert.equal(args.timeout, 500);
  assert.equal(args.concurrency, 8);
  assert.equal(args.json, true);
  assert.equal(args.color, false);
});

test('rejects unknown flags and bad numbers', () => {
  assert.throws(() => parseCli(['--wat']), /unknown option/i);
  assert.throws(() => parseCli(['host', '-t', 'fast']), { name: 'UsageError' });
  assert.throws(() => parseCli(['host', '-c', '0']), { name: 'UsageError' });
});

test('interactive mode when no host is given', () => {
  const args = parseCli([]);
  assert.equal(args.mode, 'scan');
  assert.equal(args.host, null);
});
