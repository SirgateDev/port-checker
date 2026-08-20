import dns from 'node:dns/promises';
import net from 'node:net';

/** @typedef {'open' | 'closed' | 'timeout'} PortStatus */

/**
 * @typedef {object} PortResult
 * @property {number} port
 * @property {PortStatus} status
 * @property {number} latencyMs
 * @property {string | undefined} code
 */

/**
 * @typedef {object} ScanResult
 * @property {string} host
 * @property {string} ip
 * @property {number} family
 * @property {number} durationMs
 * @property {PortResult[]} results
 */

/**
 * @param {string} host
 * @returns {Promise<{ address: string, family: number }>}
 */
export async function resolveHost(host) {
  const target = String(host).trim();
  if (!target) {
    const error = new Error('host is required');
    error.name = 'UsageError';
    throw error;
  }

  if (net.isIP(target)) {
    return { address: target, family: net.isIP(target) };
  }

  try {
    return await dns.lookup(target);
  } catch (err) {
    const error = new Error(`could not resolve ${target}`);
    error.name = 'ResolveError';
    error.cause = err;
    throw error;
  }
}

/**
 * TCP connect check against a single port.
 *
 * @param {string} host
 * @param {number} port
 * @param {number} timeoutMs
 * @param {number} [family]
 * @returns {Promise<PortResult>}
 */
export function checkPort(host, port, timeoutMs, family) {
  return new Promise((resolve) => {
    const started = performance.now();
    const socket = new net.Socket();
    let settled = false;

    const settle = (status, code) => {
      if (settled) return;
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      resolve({
        port,
        status,
        latencyMs: Math.max(0, Math.round(performance.now() - started)),
        code,
      });
    };

    socket.once('connect', () => settle('open'));
    socket.once('timeout', () => settle('timeout', 'ETIMEDOUT'));
    socket.once('error', (err) => {
      const code = err && typeof err === 'object' ? err.code : undefined;
      if (code === 'ECONNREFUSED') {
        settle('closed', code);
        return;
      }
      if (
        code === 'ETIMEDOUT' ||
        code === 'EHOSTUNREACH' ||
        code === 'ENETUNREACH' ||
        code === 'ECONNRESET'
      ) {
        settle('timeout', code);
        return;
      }
      settle('closed', code);
    });

    socket.setTimeout(timeoutMs);

    /** @type {net.TcpNetConnectOpts} */
    const options = { host, port };
    if (family) options.family = family;
    socket.connect(options);
  });
}

/**
 * @param {object} input
 * @param {string} input.host
 * @param {number[]} input.ports
 * @param {number} input.timeout
 * @param {number} input.concurrency
 * @param {(done: number, total: number) => void} [input.onProgress]
 * @returns {Promise<ScanResult>}
 */
export async function scan({ host, ports, timeout, concurrency, onProgress }) {
  const started = performance.now();
  const { address, family } = await resolveHost(host);

  const results = new Array(ports.length);
  let cursor = 0;
  let done = 0;

  const worker = async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= ports.length) return;
      results[index] = await checkPort(address, ports[index], timeout, family);
      done += 1;
      onProgress?.(done, ports.length);
    }
  };

  const pool = Math.min(Math.max(1, concurrency), ports.length);
  await Promise.all(Array.from({ length: pool }, () => worker()));

  return {
    host,
    ip: address,
    family,
    durationMs: Math.max(0, Math.round(performance.now() - started)),
    results,
  };
}
