import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { checkPort, resolveHost, scan } from '../src/scan.js';

test('resolveHost returns IPs unchanged', async () => {
  const v4 = await resolveHost('127.0.0.1');
  assert.equal(v4.address, '127.0.0.1');
  assert.equal(v4.family, 4);
});

test('resolveHost rejects empty host', async () => {
  await assert.rejects(() => resolveHost('  '), { name: 'UsageError' });
});

test('detects an open local port', async () => {
  const server = createServer((_req, res) => res.end());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const result = await checkPort('127.0.0.1', port, 1000, 4);
    assert.equal(result.status, 'open');
    assert.equal(result.port, port);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});

test('detects a closed local port', async () => {
  const result = await checkPort('127.0.0.1', 1, 500, 4);
  assert.equal(result.status, 'closed');
  assert.equal(result.code, 'ECONNREFUSED');
});

test('times out against TEST-NET-1', async () => {
  const result = await checkPort('192.0.2.1', 80, 200, 4);
  assert.equal(result.status, 'timeout');
});

test('scan reports mixed results in port order', async () => {
  const server = createServer((_req, res) => res.end());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const report = await scan({
      host: '127.0.0.1',
      ports: [port, 1],
      timeout: 500,
      concurrency: 8,
    });

    assert.equal(report.ip, '127.0.0.1');
    assert.equal(report.results[0].status, 'open');
    assert.equal(report.results[1].status, 'closed');
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
