# port-checker

A quiet TCP port checker for the command line.

Point it at a host, give it the ports you care about, get `open` or `closed`. No banners, no plugins, no dependency tree.

[![CI](https://github.com/SirgateDev/port-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/SirgateDev/port-checker/actions/workflows/ci.yml)

```
$ port-checker 1.1.1.1 53,80,443

  1.1.1.1

  53     open
  80     open
  443    open

  3 open  ·  0 closed  ·  41ms
```

## Install

Requires Node.js 18.18 or later.

```bash
git clone https://github.com/SirgateDev/port-checker.git
cd port-checker
npm install -g .
```

From the repo, you can also run it directly:

```bash
node src/cli.js 1.1.1.1
```

The install also links a short alias: `pc`.

## Usage

```
$ port-checker <host> [ports]
$ port-checker
```

With no arguments, it asks for a host and ports — the same shape as a small interactive CLI, not a wizard.

```
$ port-checker

  host     scanme.nmap.org
  ports    22,80,443
```

### Ports

Pass a list as the second argument or with `-p`. Names, numbers, and ranges can be mixed:

```bash
port-checker 10.0.0.8 ssh,http,https
port-checker 10.0.0.8 -p 22,80,443,8000-8010
port-checker db.internal mysql,5432,redis
```

Default ports are `22,80,443`. Names include `ssh`, `http`, `https`, `mysql`, `postgres`, `redis`, `rdp`, `smb`, `mongodb`, and a few other common services. The checker is intentionally capped at 4096 ports per run — it is for targeted checks, not a full 1–65535 sweep.

### Options

| Flag | Description | Default |
| --- | --- | --- |
| `-p, --ports` | Ports, ranges, or names | `22,80,443` |
| `-t, --timeout` | Connect timeout in milliseconds | `2000` |
| `-c, --concurrency` | Parallel TCP connections | `64` |
| `--json` | Machine-readable output | off |
| `--no-color` | Disable ANSI colors | off |
| `-h, --help` | Show help | |
| `-v, --version` | Print version | |

`NO_COLOR` is honored.

### JSON

Stdout is a single JSON document when `--json` is set, so the command can sit in a pipeline:

```bash
port-checker example.com 80,443 --json
```

```json
{
  "host": "example.com",
  "ip": "93.184.216.34",
  "durationMs": 87,
  "summary": { "open": 2, "closed": 0, "timeout": 0 },
  "results": [
    { "port": 80, "status": "open", "latencyMs": 41 },
    { "port": 443, "status": "open", "latencyMs": 38 }
  ]
}
```

## How it works

Each probe is a TCP connect. The result is:

| Status | Meaning |
| --- | --- |
| `open` | The handshake completed |
| `closed` | The host refused the connection (`ECONNREFUSED`) |
| `timeout` | Nothing useful came back before `--timeout` |

That is the same information a connect scan gives you. There is no SYN-only mode, no UDP, and no payload is sent after connect. DNS lookup happens once; every probe then uses the resolved address.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Scan finished |
| `1` | Runtime failure (unresolvable host, unexpected error) |
| `2` | Usage error |

A scan that finds zero open ports still exits `0`. Open/closed is data, not a process failure.

## Use it on systems you own

This tool exists for operators checking their own hosts, lab boxes, and authorized assessments. Scanning networks without permission can be illegal. See [SECURITY.md](SECURITY.md).

## Development

```bash
npm test
npm run check
```

Zero runtime dependencies. Tests use Node's built-in test runner and a local HTTP server for the open-port case.

## License

[MIT](LICENSE)
