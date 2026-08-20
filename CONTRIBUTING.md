# Contributing

Bugs and small, focused patches are welcome. This repo is a single-purpose CLI; keep it that way.

## Setup

Node.js 18.18+ is enough. There is nothing to install.

```bash
git clone https://github.com/SirgateDev/port-checker.git
cd port-checker
npm test
```

## Layout

```
src/cli.js     entry
src/args.js    argv
src/ports.js   port lists and names
src/scan.js    DNS + TCP connect
src/ui.js      help, prompt, report
test/          node:test
```

## Rules of thumb

- Stay at zero runtime dependencies unless the alternative is clearly worse.
- TCP connect only. Do not add banner grabbing, UDP, or exploit-shaped probes.
- Keep the default interface quiet. Extra detail belongs in `--json`.
- Cover parser changes and scan status mapping with tests.
- Match the surrounding style: ESM, JSDoc where types help, two-space indent.

## Pull requests

1. Run `npm run check` and `npm test`.
2. Explain the *why* in the PR body. The diff already shows the *what*.
3. Do not bump the version; that happens at release.
