---
id: 009
title: Invalid CLI arguments print a stack trace
status: open
priority: P2
type: bug
area: server
created: 2026-12-07
---

# 009: Invalid CLI arguments print a stack trace

## Summary

`parseCliArgs` throws on unknown flags, a missing `--port` value or an invalid
port. `src/index.ts` calls it at the top level without a `try`, so the user sees
Bun's uncaught-error output (source excerpt plus stack) instead of a short
message and usage.

## Evidence

- `src/index.ts:26`: `const cliOptions = parseCliArgs(process.argv.slice(2));`
- `bun src/index.ts --bogus` prints a code frame from `src/server/cli.ts` and a stack trace.

## Impact

Poor first impression for the CLI, especially from the compiled `dist/pack-map`
binary, where the stack points into bundled code.

## Proposed fix

1. In `src/index.ts`, wrap `parseCliArgs` in `try/catch`. On error print `❌ ${error.message}`, a blank line and `getCliHelpText()` to stderr, then `process.exit(1)`.
2. Optionally move this into a testable `runCli(argv): { options } | { exitCode, output }` helper in `cli.ts`.

## Acceptance criteria

- [ ] `bun src/index.ts --bogus` prints `❌ Unknown argument: --bogus` and usage, exits with code 1, and shows no stack trace.
- [ ] Same for `--port` with no value and `--port abc`.
- [ ] If a helper is extracted, `cli.test.ts` covers it.
