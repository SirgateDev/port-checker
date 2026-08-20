import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const cli = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'cli.js');

/**
 * @param {string[]} args
 * @param {{ input?: string }} [opts]
 */
function run(args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], {
      env: { ...process.env, NO_COLOR: '1' },
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    if (opts.input != null) {
      child.stdin.end(opts.input);
    }

    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

test('prints help', async () => {
  const { code, stdout } = await run(['--help']);
  assert.equal(code, 0);
  assert.match(stdout, /Usage/);
  assert.match(stdout, /port-checker <host>/);
});

test('prints version', async () => {
  const { code, stdout } = await run(['-v']);
  assert.equal(code, 0);
  assert.match(stdout.trim(), /^\d+\.\d+\.\d+$/);
});

test('fails without a host on non-TTY stdin', async () => {
  const { code, stderr } = await run([], { input: '' });
  assert.equal(code, 2);
  assert.match(stderr, /host is required/);
});

test('scans a live local server and emits JSON', async () => {
  const server = createServer((_req, res) => res.end());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const { code, stdout, stderr } = await run([
      '127.0.0.1',
      `${port},1`,
      '--json',
      '-t',
      '800',
    ]);

    assert.equal(code, 0, stderr);
    const payload = JSON.parse(stdout);
    assert.equal(payload.host, '127.0.0.1');
    assert.equal(payload.summary.open, 1);
    assert.equal(payload.summary.closed, 1);
    assert.equal(payload.results.find((row) => row.port === port).status, 'open');
    assert.equal(payload.results.find((row) => row.port === 1).status, 'closed');
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});

test('human output labels open and closed ports', async () => {
  const server = createServer((_req, res) => res.end());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const { code, stdout } = await run(['127.0.0.1', String(port), '-t', '800']);
    assert.equal(code, 0);
    assert.match(stdout, /open/);
    assert.match(stdout, /1 open/);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
