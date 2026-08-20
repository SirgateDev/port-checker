/** @typedef {{ port: number, name?: string }} PortSpec */

const WELL_KNOWN = {
  ftp: 21,
  ssh: 22,
  telnet: 23,
  smtp: 25,
  dns: 53,
  http: 80,
  pop3: 110,
  imap: 143,
  ldap: 389,
  https: 443,
  smb: 445,
  smtps: 465,
  submission: 587,
  imaps: 993,
  pop3s: 995,
  mssql: 1433,
  oracle: 1521,
  mqtt: 1883,
  mysql: 3306,
  rdp: 3389,
  postgres: 5432,
  postgresql: 5432,
  redis: 6379,
  kafka: 9092,
  elasticsearch: 9200,
  mongodb: 27017,
  'http-alt': 8080,
  'https-alt': 8443,
};

export const DEFAULT_PORTS = '22,80,443';
export const MAX_PORTS = 4096;

/**
 * Parse a port list into unique, sorted port numbers.
 * Accepts names (`ssh`), numbers (`443`), and ranges (`8000-8010`).
 *
 * @param {string} input
 * @returns {number[]}
 */
export function parsePortList(input) {
  if (input == null || String(input).trim() === '') {
    throw invalid('expected a port list');
  }

  const seen = new Set();
  const ports = [];

  for (const raw of String(input).split(',')) {
    const token = raw.trim().toLowerCase();
    if (!token) continue;

    if (token.includes('-')) {
      pushRange(ports, seen, token);
      continue;
    }

    const port = parseSingle(token);
    pushPort(ports, seen, port);
  }

  if (ports.length === 0) {
    throw invalid('expected a port list');
  }

  if (ports.length > MAX_PORTS) {
    throw invalid(`too many ports (${ports.length}); max is ${MAX_PORTS}`);
  }

  ports.sort((a, b) => a - b);
  return ports;
}

/**
 * @param {string} token
 * @returns {number}
 */
function parseSingle(token) {
  if (Object.hasOwn(WELL_KNOWN, token)) {
    return WELL_KNOWN[token];
  }

  if (!/^\d+$/.test(token)) {
    throw invalid(`unknown port name '${token}'`);
  }

  return asPort(Number(token));
}

/**
 * @param {number[]} ports
 * @param {Set<number>} seen
 * @param {string} token
 */
function pushRange(ports, seen, token) {
  const parts = token.split('-');
  if (parts.length !== 2 || parts[0] === '' || parts[1] === '') {
    throw invalid(`invalid port range '${token}'`);
  }

  const start = parseSingle(parts[0].trim());
  const end = parseSingle(parts[1].trim());

  if (end < start) {
    throw invalid(`invalid port range '${token}'`);
  }

  if (end - start + 1 > MAX_PORTS) {
    throw invalid(`port range '${token}' exceeds ${MAX_PORTS} ports`);
  }

  for (let port = start; port <= end; port += 1) {
    pushPort(ports, seen, port);
  }
}

/**
 * @param {number[]} ports
 * @param {Set<number>} seen
 * @param {number} port
 */
function pushPort(ports, seen, port) {
  if (seen.has(port)) return;
  seen.add(port);
  ports.push(port);
}

/**
 * @param {number} value
 * @returns {number}
 */
function asPort(value) {
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw invalid(`port must be an integer from 1 to 65535`);
  }
  return value;
}

/**
 * @param {string} message
 * @returns {Error}
 */
function invalid(message) {
  const error = new Error(message);
  error.name = 'UsageError';
  return error;
}

export { WELL_KNOWN };
