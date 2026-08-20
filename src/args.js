import { parseArgs } from 'node:util';
import { DEFAULT_PORTS } from './ports.js';

/** @typedef {'help' | 'version' | 'scan'} CliMode */

/**
 * @typedef {object} CliArgs
 * @property {CliMode} mode
 * @property {string | null} host
 * @property {string} ports
 * @property {number} timeout
 * @property {number} concurrency
 * @property {boolean} json
 * @property {boolean} color
 */

const OPTIONS = {
  ports: { type: 'string', short: 'p' },
  timeout: { type: 'string', short: 't' },
  concurrency: { type: 'string', short: 'c' },
  json: { type: 'boolean', default: false },
  'no-color': { type: 'boolean', default: false },
  help: { type: 'boolean', short: 'h', default: false },
  version: { type: 'boolean', short: 'v', default: false },
};

/**
 * @param {string[]} argv
 * @returns {CliArgs}
 */
export function parseCli(argv) {
  let values;
  let positionals;

  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      options: OPTIONS,
      allowPositionals: true,
      strict: true,
    }));
  } catch (err) {
    throw usage(err instanceof Error ? err.message : 'invalid arguments');
  }

  if (values.help) {
    return defaults({ mode: 'help' });
  }

  if (values.version) {
    return defaults({ mode: 'version' });
  }

  if (positionals.length > 2) {
    throw usage('expected <host> [ports]');
  }

  const host = positionals[0] ?? null;
  const ports = values.ports ?? positionals[1] ?? DEFAULT_PORTS;

  if (values.ports && positionals[1]) {
    throw usage('pass ports once, either as an argument or with --ports');
  }

  return defaults({
    mode: 'scan',
    host,
    ports,
    timeout: parsePositiveInt(values.timeout, 'timeout', 2000),
    concurrency: parsePositiveInt(values.concurrency, 'concurrency', 64, 512),
    json: Boolean(values.json),
    color: !values['no-color'],
  });
}

/**
 * @param {Partial<CliArgs>} overrides
 * @returns {CliArgs}
 */
function defaults(overrides) {
  return {
    mode: 'scan',
    host: null,
    ports: DEFAULT_PORTS,
    timeout: 2000,
    concurrency: 64,
    json: false,
    color: true,
    ...overrides,
  };
}

/**
 * @param {string | undefined} value
 * @param {string} name
 * @param {number} fallback
 * @param {number} [max]
 * @returns {number}
 */
function parsePositiveInt(value, name, fallback, max = 60_000) {
  if (value == null || value === '') return fallback;

  if (!/^\d+$/.test(value)) {
    throw usage(`${name} must be a positive integer`);
  }

  const parsed = Number(value);
  if (parsed < 1 || parsed > max) {
    throw usage(`${name} must be between 1 and ${max}`);
  }

  return parsed;
}

/**
 * @param {string} message
 * @returns {Error}
 */
function usage(message) {
  const error = new Error(message);
  error.name = 'UsageError';
  return error;
}
