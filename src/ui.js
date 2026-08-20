import readline from 'node:readline/promises';
import { DEFAULT_PORTS } from './ports.js';

/**
 * @param {boolean} enabled
 */
export function colors(enabled) {
  const wrap = (code) => (value) =>
    enabled ? `\x1b[${code}m${value}\x1b[0m` : String(value);

  return {
    dim: wrap('2'),
    bold: wrap('1'),
    green: wrap('32'),
    yellow: wrap('33'),
    red: wrap('31'),
    gray: wrap('90'),
  };
}

/**
 * @param {boolean} color
 */
export function printHelp(color) {
  const c = colors(color && process.stdout.isTTY);

  const lines = [
    '',
    `  ${c.bold('port-checker')}`,
    '',
    `  ${c.dim('Usage')}`,
    '    $ port-checker <host> [ports]',
    '    $ port-checker',
    '',
    `  ${c.dim('Examples')}`,
    '    $ port-checker 1.1.1.1',
    '    $ port-checker scanme.nmap.org 22,80,443',
    '    $ port-checker 10.0.0.1 -p ssh,http,https',
    '    $ port-checker example.com 8000-8010 --json',
    '',
    `  ${c.dim('Options')}`,
    '    -p, --ports          Ports, ranges, or names     (22,80,443)',
    '    -t, --timeout        Connect timeout in ms       (2000)',
    '    -c, --concurrency    Parallel connections        (64)',
    '        --json           Machine-readable output',
    '        --no-color       Disable ANSI colors',
    '    -h, --help',
    '    -v, --version',
    '',
  ];

  process.stdout.write(lines.join('\n') + '\n');
}

/**
 * @param {string} version
 */
export function printVersion(version) {
  process.stdout.write(`${version}\n`);
}

/**
 * @param {string} message
 * @param {boolean} color
 */
export function printError(message, color) {
  const c = colors(color && process.stderr.isTTY);
  process.stderr.write(`\n  ${c.red('error')}  ${message}\n\n`);
}

/**
 * @param {boolean} color
 * @returns {Promise<{ host: string, ports: string }>}
 */
export async function prompt(color) {
  const c = colors(color && process.stdout.isTTY);
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    process.stdout.write('\n');
    const host = (await rl.question(`  ${c.dim('host')}     `)).trim();
    if (!host) {
      const error = new Error('host is required');
      error.name = 'UsageError';
      throw error;
    }

    const portsRaw = (await rl.question(`  ${c.dim('ports')}    `)).trim();
    return { host, ports: portsRaw || DEFAULT_PORTS };
  } finally {
    rl.close();
  }
}

/**
 * @param {import('./scan.js').ScanResult} scan
 * @param {boolean} color
 */
export function printReport(scan, color) {
  const c = colors(color && process.stdout.isTTY);
  const open = scan.results.filter((row) => row.status === 'open').length;
  const closed = scan.results.filter((row) => row.status === 'closed').length;
  const timedOut = scan.results.filter((row) => row.status === 'timeout').length;

  const target =
    scan.host === scan.ip ? scan.ip : `${scan.host}  ${c.dim(scan.ip)}`;

  const lines = ['', `  ${target}`, ''];

  const width = String(Math.max(...scan.results.map((row) => row.port))).length;

  for (const row of scan.results) {
    lines.push(`  ${String(row.port).padStart(width)}     ${statusLabel(row.status, c)}`);
  }

  const summary = [
    `${open} open`,
    `${closed} closed`,
    timedOut ? `${timedOut} timeout` : null,
    `${scan.durationMs}ms`,
  ].filter(Boolean);

  lines.push('', `  ${c.dim(summary.join('  ·  '))}`, '');
  process.stdout.write(lines.join('\n') + '\n');
}

/**
 * @param {import('./scan.js').ScanResult} scan
 */
export function printJson(scan) {
  const open = scan.results.filter((row) => row.status === 'open').length;
  const closed = scan.results.filter((row) => row.status === 'closed').length;
  const timedOut = scan.results.filter((row) => row.status === 'timeout').length;

  const payload = {
    host: scan.host,
    ip: scan.ip,
    durationMs: scan.durationMs,
    summary: { open, closed, timeout: timedOut },
    results: scan.results.map((row) => ({
      port: row.port,
      status: row.status,
      latencyMs: row.latencyMs,
    })),
  };

  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

/**
 * @param {import('./scan.js').PortStatus} status
 * @param {ReturnType<typeof colors>} c
 */
function statusLabel(status, c) {
  if (status === 'open') return c.green('open');
  if (status === 'timeout') return c.yellow('timeout');
  return c.gray('closed');
}

/**
 * @param {boolean} color
 * @returns {(done: number, total: number) => void}
 */
export function progressWriter(color) {
  const tty = process.stderr.isTTY;
  if (!tty) return () => {};

  const c = colors(color);
  return (done, total) => {
    const label = total > 12 ? `  ${c.dim(`scanning  ${done}/${total}`)}` : '';
    if (!label) return;
    process.stderr.write(`\r${label}`);
    if (done === total) process.stderr.write('\r\x1b[K');
  };
}
