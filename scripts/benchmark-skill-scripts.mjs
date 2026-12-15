#!/usr/bin/env node

import { appendFileSync, existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const resultsPath = join(repoRoot, 'evals', 'results.jsonl');
const fixtureFiles = {
  'before.txt': 'same\nold\n',
  'after.txt': 'same\nnew\n',
  'input.json': '{"ready":true}',
  'old.json': '{"x":1}',
  'new.json': '{"x":2,"y":true}',
  'markup.txt': '<tag>&',
  'notes.md': '# Hello\ntext\n',
  'source.txt': 'Contact alice@example.com; password=demo-secret',
  'sample.txt': 'word other WORD',
  'query.sql': 'select id from users where active = true;',
  'url.txt': 'a b',
  'token.txt': 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZW1vIn0.x',
  'input.yaml': 'ready: true\nitems:\n  - one\n  - two\n',
};

const scriptPath = (skill, file) => join(repoRoot, 'skills', skill, 'scripts', file);
const input = (dir, file) => join(dir, file);
const output = (dir, file) => join(dir, file);
const cases = [
  { skill: 'coderconsole-base64', file: 'base64.mjs', args: (d) => ['encode', '--input', input(d, 'input.json'), '--stdout'] },
  { skill: 'coderconsole-color', file: 'color.mjs', args: () => ['--value', '#1e90ff', '--format', 'hsl'] },
  { skill: 'coderconsole-cron', file: 'cron.mjs', args: () => ['--expression', '*/15 * * * *', '--count', '2'] },
  { skill: 'coderconsole-diff', file: 'diff.mjs', args: (d) => ['--left', input(d, 'before.txt'), '--right', input(d, 'after.txt'), '--output', output(d, 'diff.txt')], result: 'diff.txt' },
  { skill: 'coderconsole-hash', file: 'hash.mjs', args: (d) => ['--input', input(d, 'input.json'), '--algorithm', 'sha256', '--stdout'] },
  { skill: 'coderconsole-html-entities', file: 'html-entities.mjs', args: (d) => ['encode', '--input', input(d, 'markup.txt'), '--output', output(d, 'encoded.html.txt')], result: 'encoded.html.txt' },
  { skill: 'coderconsole-json', file: 'json.mjs', args: (d) => ['format', '--input', input(d, 'input.json'), '--output', output(d, 'formatted.json')], result: 'formatted.json' },
  { skill: 'coderconsole-json-diff', file: 'json-diff.mjs', args: (d) => ['--left', input(d, 'old.json'), '--right', input(d, 'new.json'), '--output', output(d, 'json-diff.json')], result: 'json-diff.json' },
  { skill: 'coderconsole-json-to-model', file: 'json-to-model.mjs', args: (d) => ['--input', input(d, 'input.json'), '--language', 'typescript', '--name', 'ApiResponse', '--output', output(d, 'model.ts')], result: 'model.ts' },
  { skill: 'coderconsole-jwt', file: 'jwt.mjs', args: (d) => ['--input', input(d, 'token.txt'), '--output', output(d, 'decoded.json')], result: 'decoded.json' },
  { skill: 'coderconsole-markdown', file: 'markdown.mjs', args: (d) => ['--input', input(d, 'notes.md'), '--output', output(d, 'preview.html')], result: 'preview.html' },
  { skill: 'coderconsole-privacy-scrubber', file: 'privacy-scrubber.mjs', args: (d) => ['--input', input(d, 'source.txt'), '--output', output(d, 'redacted.txt')], result: 'redacted.txt' },
  { skill: 'coderconsole-regex', file: 'regex.mjs', args: (d) => ['--input', input(d, 'sample.txt'), '--pattern', 'word', '--flags', 'i', '--output', output(d, 'matches.json')], result: 'matches.json' },
  { skill: 'coderconsole-sql', file: 'sql.mjs', args: (d) => ['--input', input(d, 'query.sql'), '--output', output(d, 'formatted.sql')], result: 'formatted.sql' },
  { skill: 'coderconsole-timestamp', file: 'timestamp.mjs', args: () => ['--value', '1735689600'] },
  { skill: 'coderconsole-url', file: 'url.mjs', args: (d) => ['encode', '--mode', 'component', '--input', input(d, 'url.txt'), '--output', output(d, 'encoded-url.txt')], result: 'encoded-url.txt' },
  { skill: 'coderconsole-uuid', file: 'uuid.mjs', args: () => ['--version', '7', '--count', '2'] },
  { skill: 'coderconsole-yaml-json', file: 'yaml-json.mjs', args: (d) => ['yaml-to-json', '--input', input(d, 'input.yaml'), '--output', output(d, 'converted.json')], result: 'converted.json' },
];

function parseArgs(args) {
  const options = { skill: null, help: false };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--skill' && args[i + 1]) options.skill = args[++i];
    else if (args[i] === '--help' || args[i] === '-h') options.help = true;
    else throw new Error(`Unknown or incomplete option: ${args[i]}`);
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log('Usage: node scripts/benchmark-skill-scripts.mjs [--skill <skill-id>]');
  console.log('Times bundled local scripts on small synthetic inputs. Does not start an agent.');
  process.exit(0);
}
if (options.skill && !cases.some(({ skill }) => skill === options.skill)) {
  throw new Error(`No local script benchmark exists for ${options.skill}`);
}

const selected = options.skill ? cases.filter(({ skill }) => skill === options.skill) : cases;
const runStartedAt = new Date();
const runStartedMs = performance.now();
const workingDir = mkdtempSync(join(tmpdir(), 'coderconsole-local-bench-'));
const results = [];

try {
  for (const [name, contents] of Object.entries(fixtureFiles)) writeFileSync(join(workingDir, name), contents);
  for (const testCase of selected) {
    const started = performance.now();
    const execution = spawnSync(process.execPath, [scriptPath(testCase.skill, testCase.file), ...testCase.args(workingDir)], {
      cwd: workingDir,
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
      timeout: 30000,
    });
    const elapsedMs = Math.round(performance.now() - started);
    const resultExists = testCase.result ? existsSync(join(workingDir, testCase.result)) : Boolean((execution.stdout ?? '').trim());
    const status = !execution.error && execution.status === 0 && resultExists ? 'passed' : 'failed';
    results.push({
      skill: testCase.skill,
      mode: 'local-script',
      status,
      elapsedMs,
      resultProduced: resultExists,
      failureType: status === 'failed' ? execution.error?.code ?? `exit-${execution.status}` : undefined,
    });
    console.log(`${status === 'passed' ? 'PASS' : 'FAIL'} ${testCase.skill}: ${elapsedMs}ms`);
  }
} finally {
  rmSync(workingDir, { recursive: true, force: true });
}

const durations = results.map(({ elapsedMs }) => elapsedMs).sort((a, b) => a - b);
const middle = Math.floor(durations.length / 2);
const median = durations.length % 2 ? durations[middle] : (durations[middle - 1] + durations[middle]) / 2;
const average = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' });
const dirtyState = spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' });
const record = {
  schemaVersion: 1,
  benchmarkKind: 'local-script',
  runStartedAt: runStartedAt.toISOString(),
  completedAt: new Date().toISOString(),
  totalMs: Math.round(performance.now() - runStartedMs),
  gitRevision: revision.status === 0 ? revision.stdout.trim() : null,
  workingTreeDirty: dirtyState.status === 0 ? Boolean(dirtyState.stdout.trim()) : null,
  skills: [...new Set(selected.map(({ skill }) => skill))],
  results,
  summary: {
    total: results.length,
    passed: results.filter(({ status }) => status === 'passed').length,
    failed: results.filter(({ status }) => status !== 'passed').length,
    averageMs: Math.round(average),
    medianMs: Math.round(median),
    minMs: durations[0],
    maxMs: durations.at(-1),
  },
};
mkdirSync(dirname(resultsPath), { recursive: true });
appendFileSync(resultsPath, `${JSON.stringify(record)}\n`, { encoding: 'utf8' });
console.log(`Local script latency: average ${average.toFixed(1)}ms; median ${median.toFixed(1)}ms; max ${durations.at(-1)}ms.`);
console.log(`Saved results to ${resultsPath}`);
if (record.summary.failed) process.exitCode = 1;
