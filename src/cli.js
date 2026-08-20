#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCli } from './args.js';
import { parsePortList } from './ports.js';
import { scan } from './scan.js';
import {
  printError,
  printHelp,
  printJson,
  printReport,
  printVersion,
  progressWriter,
  prompt,
} from './ui.js';

const pkg = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'),
);

await main();

async function main() {
  let args;

  try {
    args = parseCli(process.argv.slice(2));
  } catch (err) {
    fail(err, true);
    return;
  }

  const color = args.color && process.env.NO_COLOR == null;

  if (args.mode === 'help') {
    printHelp(color);
    return;
  }

  if (args.mode === 'version') {
    printVersion(pkg.version);
    return;
  }

  try {
    let host = args.host;
    let portsInput = args.ports;

    if (!host) {
      if (!process.stdin.isTTY || !process.stdout.isTTY) {
        throw usage('host is required');
      }
      const answers = await prompt(color);
      host = answers.host;
      portsInput = answers.ports;
    }

    const ports = parsePortList(portsInput);
    const result = await scan({
      host,
      ports,
      timeout: args.timeout,
      concurrency: args.concurrency,
      onProgress: args.json ? undefined : progressWriter(color),
    });

    if (args.json) {
      printJson(result);
      return;
    }

    printReport(result, color);
  } catch (err) {
    fail(err, color);
  }
}

/**
 * @param {unknown} err
 * @param {boolean} color
 */
function fail(err, color) {
  const message = err instanceof Error ? err.message : String(err);
  printError(message, color);
  process.exitCode = err && typeof err === 'object' && err.name === 'UsageError' ? 2 : 1;
}

/**
 * @param {string} message
 * @returns {Error}
 */
function usage(message) {
  const error = new Error(message);
  error.name = 'UsageError';
  throw error;
}
