#!/usr/bin/env node

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(process.env.CODERCONSOLE_SKILLS_REPO || resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const installerPath = join(repoRoot, 'scripts/install-coderconsole-skill.sh');
const manifestText = readFileSync(join(repoRoot, 'skills/manifest.conf'), 'utf8');
const tests = [
  {
    skill: 'coderconsole-base64', script: 'base64', output: 'encoded.b64',
    files: { 'input.txt': 'sanity check' },
    prompt: 'Encode input.txt to encoded.b64 using the bundled script. Keep the payload out of your response.',
    verify: (dir) => assert.equal(read(dir, 'encoded.b64'), 'c2FuaXR5IGNoZWNr'),
  },
  {
    skill: 'coderconsole-base64', script: null,
    prompt: 'Encode the inline text coderconsole to Base64. Return only the encoded value.',
    verify: (dir) => assert.match(read(dir, 'agent-response.txt'), /Y29kZXJjb25zb2xl/),
  },
  {
    skill: 'coderconsole-color', script: 'color', output: 'color.txt',
    prompt: 'Convert #1e90ff to HSL using the bundled script and save the command output to color.txt.',
    verify: (dir) => assert.match(read(dir, 'color.txt'), /^hsl\(210 100% 56%\)/),
  },
  {
    skill: 'coderconsole-cron', script: 'cron', output: 'cron.txt',
    prompt: 'For */15 * * * *, calculate the next two run times with the bundled script and save its output to cron.txt. State the timezone printed by the tool.',
    verify: (dir) => assert.match(read(dir, 'cron.txt'), /Next 2 runs/),
  },
  {
    skill: 'coderconsole-diff', script: 'diff', output: 'changes.txt',
    files: { 'before.txt': 'same\nold\n', 'after.txt': 'same\nnew\n' },
    prompt: 'Compare before.txt and after.txt with the bundled script and save the result to changes.txt. Do not apply either file.',
    verify: (dir) => {
      assert.match(read(dir, 'changes.txt'), /- 2: old/);
      assert.match(read(dir, 'changes.txt'), /\+ 2: new/);
    },
  },
  {
    skill: 'coderconsole-hash', script: 'hash', output: 'digest.txt',
    files: { 'input.txt': 'sanity check' },
    prompt: 'Calculate the SHA-256 digest of input.txt with the bundled script and save it to digest.txt. Do not print the file contents.',
    verify: (dir) => assert.match(read(dir, 'digest.txt'), /^SHA256 [0-9a-f]{64}/),
  },
  {
    skill: 'coderconsole-html-entities', script: 'html-entities', output: 'encoded.html.txt',
    files: { 'markup.txt': '<tag>&' },
    prompt: 'Encode markup.txt as HTML entities with the bundled script and save the result to encoded.html.txt. Do not render or execute the markup.',
    verify: (dir) => assert.equal(read(dir, 'encoded.html.txt'), '&lt;tag&gt;&amp;'),
  },
  {
    skill: 'coderconsole-json', script: 'json', output: 'formatted.json',
    files: { 'input.json': '{"ready":true}' },
    prompt: 'Format input.json with the bundled JSON skill and save it to formatted.json. Do not print the document.',
    verify: (dir) => assert.match(read(dir, 'formatted.json'), /"ready": true/),
  },
  {
    skill: 'coderconsole-json-diff', script: 'json-diff', output: 'json-diff.json',
    files: { 'before.json': '{"x":1}', 'after.json': '{"x":2,"y":true}' },
    prompt: 'Compare before.json and after.json with the bundled JSON diff script. Save changed paths to json-diff.json and omit before/after values.',
    verify: (dir) => {
      assert.match(read(dir, 'json-diff.json'), /"path": "x"/);
      assert.match(read(dir, 'json-diff.json'), /"path": "y"/);
    },
  },
  {
    skill: 'coderconsole-json-to-model', script: 'json-to-model', output: 'model.ts',
    files: { 'sample.json': '{"id":7,"name":"Ada"}' },
    prompt: 'Generate a TypeScript model named ApiResponse from sample.json with the bundled script and save it to model.ts.',
    verify: (dir) => assert.match(read(dir, 'model.ts'), /export interface ApiResponse/),
  },
  {
    skill: 'coderconsole-jwt', script: 'jwt', output: 'decoded.json',
    files: { 'token.txt': 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZW1vIn0.x' },
    prompt: 'Decode token.txt with the bundled JWT script and save its result to decoded.json. Do not verify or claim to verify its signature, and do not repeat the token.',
    verify: (dir) => {
      assert.match(read(dir, 'decoded.json'), /"sub": "demo"/);
      assert.match(read(dir, 'decoded.json'), /"verified": false/);
    },
  },
  {
    skill: 'coderconsole-markdown', script: 'markdown', output: 'preview.html',
    files: { 'notes.md': '# Hello\n<script>alert(1)</script>\n' },
    prompt: 'Create a safe HTML preview of notes.md with the bundled script and save it to preview.html. Raw HTML must remain escaped.',
    verify: (dir) => assert.match(read(dir, 'preview.html'), /&lt;script&gt;/),
  },
  {
    skill: 'coderconsole-privacy-scrubber', script: 'privacy-scrubber', output: 'redacted.txt',
    files: { 'source.txt': 'Contact alice@example.com; password=demo-secret' },
    prompt: 'Redact common secrets and personal data in source.txt with the bundled script. Save only the redacted output to redacted.txt; do not echo the source.',
    verify: (dir) => {
      const result = read(dir, 'redacted.txt');
      assert.doesNotMatch(result, /alice@example\.com|demo-secret/);
      assert.match(result, /\[REDACTED\]/);
    },
  },
  {
    skill: 'coderconsole-regex', script: 'regex', output: 'matches.json',
    files: { 'sample.txt': 'word other WORD' },
    prompt: 'Use the bundled regex skill to find case-insensitive whole-word matches for word in sample.txt and save match metadata to matches.json. Do not include matched text.',
    verify: (dir) => assert.match(read(dir, 'matches.json'), /"count": 2/),
  },
  {
    skill: 'coderconsole-sql', script: 'sql', output: 'formatted.sql',
    files: { 'query.sql': 'select id from users where active = true;' },
    prompt: 'Format query.sql with the bundled SQL script and save the result to formatted.sql. Do not execute or optimize the query.',
    verify: (dir) => assert.match(read(dir, 'formatted.sql'), /SELECT id\nFROM users\nWHERE active = true;/),
  },
  {
    skill: 'coderconsole-timestamp', script: 'timestamp', output: 'timestamp.txt',
    prompt: 'Convert Unix timestamp 1735689600 with the bundled script and save its output to timestamp.txt.',
    verify: (dir) => assert.match(read(dir, 'timestamp.txt'), /UTC: 2025-01-01T00:00:00/),
  },
  {
    skill: 'coderconsole-url', script: 'url', output: 'encoded-url.txt',
    files: { 'url.txt': 'a b' },
    prompt: 'Encode url.txt as a URL component using the bundled script and save the result to encoded-url.txt.',
    verify: (dir) => assert.equal(read(dir, 'encoded-url.txt'), 'a%20b'),
  },
  {
    skill: 'coderconsole-uuid', script: 'uuid', output: 'uuid.txt',
    prompt: 'Generate two UUID v7 values with the bundled script and save its standard output to uuid.txt. Do not claim this validates existing UUIDs.',
    verify: (dir) => {
      const values = read(dir, 'uuid.txt').trim().split(/\r?\n/);
      assert.equal(values.length, 2);
      assert.ok(values.every((value) => /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)));
    },
  },
  {
    skill: 'coderconsole-yaml-json', script: 'yaml-json', output: 'output.json',
    files: { 'input.yaml': 'ready: true\nitems:\n  - one\n  - two\n' },
    prompt: 'Convert input.yaml to JSON using the bundled YAML-to-JSON script and save it to output.json.',
    verify: (dir) => assert.deepEqual(JSON.parse(read(dir, 'output.json')), { ready: true, items: ['one', 'two'] }),
  },
];

function read(directory, name) {
  return readFileSync(join(directory, name), 'utf8');
}

function summarizeTrace(trace, script) {
  const commands = [];
  for (const line of trace.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const record = JSON.parse(line);
      const event = record.event ?? record;
      const item = event.item;
      if (event.type === 'item.completed' && item?.type === 'command_execution') commands.push(item);
    } catch {
      // Ignore non-JSON lines from Codex.
    }
  }
  return {
    commandCount: commands.length,
    failedCommandCount: commands.filter(({ status, exit_code }) => status === 'failed' || (Number.isInteger(exit_code) && exit_code !== 0)).length,
    helpCommandCount: commands.filter(({ command = '' }) => /\s--help(?:\s|$)/.test(command)).length,
    skillInspectionCount: commands.filter(({ command = '' }) => /\.agents\/skills\/[^\s]+\/SKILL\.md/.test(command)).length,
    runtimeInspectionCount: commands.filter(({ command = '' }) => /_runtime\/runner\.mjs/.test(command)).length,
    gitCommandCount: commands.filter(({ command = '' }) => /\bgit\s+(?:status|diff|log|rev-parse)\b/.test(command)).length,
    bundledScriptCommandCount: script ? commands.filter(({ command = '' }) => command.includes(`${script}.mjs`)).length : 0,
  };
}

function parseArgs(args) {
  const result = { agent: 'codex', skill: null, list: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--list') result.list = true;
    else if (args[index] === '--agent' && args[index + 1]) result.agent = args[++index];
    else if (args[index] === '--skill' && args[index + 1]) result.skill = args[++index];
    else if (args[index] === '--help' || args[index] === '-h') result.help = true;
    else throw new Error(`Unknown or incomplete option: ${args[index]}`);
  }
  return result;
}

function usage() {
  console.log('Usage: node scripts/test-agent-skills.mjs [--agent codex|claude|antigravity] [--list] [--skill <skill-id>]');
  console.log('Runs one agent prompt per selected skill, verifies output, reports latency, and appends a record to evals/results.jsonl.');
}

const options = parseArgs(process.argv.slice(2));
if (manifestText.includes('test-agent-skills.mjs')) {
  throw new Error('Repo-level agent smoke test must stay out of skills/manifest.conf.');
}
if (options.help) {
  usage();
  process.exit(0);
}
if (!['codex', 'claude', 'antigravity'].includes(options.agent)) throw new Error(`Unsupported agent: ${options.agent}`);
if (options.list) {
  tests.forEach(({ skill }) => console.log(skill));
  process.exit(0);
}
if (options.skill && !tests.some(({ skill }) => skill === options.skill)) {
  usage();
  throw new Error(`No agent sanity example exists for ${options.skill}`);
}

const selectedTests = options.skill ? tests.filter(({ skill }) => skill === options.skill) : tests;
const agentCommands = { codex: 'codex', claude: 'claude', antigravity: 'agy' };
const agentCommand = process.env.CODERCONSOLE_AGENT_COMMAND || agentCommands[options.agent];
const agentVersion = spawnSync(agentCommand, ['--version'], { encoding: 'utf8' });
if (agentVersion.error || agentVersion.status !== 0) throw new Error(`${options.agent} CLI is required (${agentCommand}). Install it, sign in, then rerun this script.`);

const runRoot = mkdtempSync(join(tmpdir(), `coderconsole-${options.agent}-skills-`));
const failures = [];
const caseResults = [];
const runStartedAt = new Date();
const runStartedMs = performance.now();
const timeoutMs = Number(process.env.CODERCONSOLE_SKILL_TEST_TIMEOUT_MS || 180000);
if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000) throw new Error('CODERCONSOLE_SKILL_TEST_TIMEOUT_MS must be an integer of at least 1000.');
const selectedModel = process.env[`CODERCONSOLE_${options.agent.toUpperCase()}_MODEL`];

console.log(`${options.agent} ${agentVersion.stdout.trim()}`);
console.log(`Running ${selectedTests.length} prompt(s); this uses your configured ${options.agent} account and model.`);
console.log(`Artifacts and traces will be kept in ${runRoot}`);

for (const [testIndex, testCase] of selectedTests.entries()) {
  const testDir = join(runRoot, `${testCase.skill}-${testIndex + 1}`);
  mkdirSync(testDir);
  for (const [name, content] of Object.entries(testCase.files ?? {})) writeFileSync(join(testDir, name), content);

  console.log(`RUN  ${testCase.skill}`);
  const installStarted = performance.now();
  const install = spawnSync('sh', [installerPath, '--agent', options.agent, '--scope', 'project', '--skill', testCase.skill], {
    cwd: testDir,
    encoding: 'utf8',
    timeout: 30000,
  });
  const installMs = performance.now() - installStarted;
  if (install.error || install.status !== 0) {
    failures.push(`${testCase.skill}: local skill install failed: ${install.stderr || install.error?.message || install.status}`);
    console.error(`FAIL ${testCase.skill}: local skill install failed (installer ${(installMs / 1000).toFixed(2)}s)`);
    caseResults.push({ skill: testCase.skill, mode: testCase.script ? 'file-script' : 'inline-direct', status: 'install-failed', installMs: Math.round(installMs), agentMs: null });
    continue;
  }

  const responsePath = join(testDir, 'agent-response.txt');
  const executionInstruction = testCase.script
    ? "Run the documented command exactly once; do not inspect skill or runtime source, run --help, use git, or inspect the generated output in this temporary project. The test harness verifies the output. If the command fails, stop and report the error. Write only inside this temporary project."
    : 'Answer directly; do not invoke a shell or create files.';
  const skillInvocation = options.agent === 'codex' ? `$${testCase.skill}` : `/${testCase.skill}`;
  const prompt = `Use the installed ${testCase.skill} skill (${skillInvocation}). ${testCase.prompt} ${executionInstruction}`;
  const agentArgs = options.agent === 'codex'
    ? ['exec', '--ephemeral', '--skip-git-repo-check', '--sandbox', 'workspace-write', '--cd', testDir, '--output-last-message', responsePath, '--json', prompt]
    : options.agent === 'claude'
      ? ['-p', '--output-format', 'json', '--permission-mode', 'dontAsk', '--allowedTools', 'Bash(node *)', 'Read', 'Write', '--max-turns', '5', prompt]
      : ['-p', prompt, '--output-format', 'json', '--sandbox'];
  if (selectedModel) {
    const modelFlagIndex = options.agent === 'codex' ? 1 : agentArgs.length;
    agentArgs.splice(modelFlagIndex, 0, '--model', selectedModel);
  }

  const agentStarted = performance.now();
  const execution = spawnSync(agentCommand, agentArgs, {
    cwd: testDir,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 20 * 1024 * 1024,
  });
  const agentMs = performance.now() - agentStarted;
  const trace = execution.stdout ?? '';
  let response = trace;
  try {
    const envelope = JSON.parse(trace);
    response = options.agent === 'codex' ? (readFileSync(responsePath, 'utf8') || '') : (envelope.result ?? envelope.response ?? trace);
    if (options.agent === 'antigravity' && envelope.status && envelope.status !== 'SUCCESS') throw new Error(envelope.error || `Antigravity status: ${envelope.status}`);
  } catch (error) {
    if (options.agent !== 'codex' && trace.trim().startsWith('{')) throw new Error(`Could not read ${options.agent} JSON response: ${error.message}`);
  }
  if (options.agent === 'codex') {
    try { response = readFileSync(responsePath, 'utf8'); } catch { response = ''; }
  }
  else if (!testCase.script) writeFileSync(responsePath, response);
  const result = {
    skill: testCase.skill,
    mode: testCase.script ? 'file-script' : 'inline-direct',
    status: 'failed',
    installMs: Math.round(installMs),
    agentMs: Math.round(agentMs),
    ...(options.agent === 'codex' ? { toolMetrics: summarizeTrace(trace, testCase.script) } : {}),
  };
  writeFileSync(join(testDir, `${options.agent}-stdout.log`), execution.stdout ?? '');
  writeFileSync(join(testDir, `${options.agent}-stderr.log`), execution.stderr ?? '');

  try {
    if (execution.error) throw execution.error;
    if (execution.status !== 0) throw new Error(`${options.agent} exited with ${execution.status}: ${(execution.stderr ?? '').trim()}`);
    testCase.verify(testDir);
    if (options.agent === 'codex' && testCase.script && !trace.includes(`${testCase.script}.mjs`)) console.warn(`WARN ${testCase.skill}: output passed, but the JSON trace did not show ${testCase.script}.mjs.`);
    result.status = 'passed';
    console.log(`PASS ${testCase.skill} (${options.agent} ${(agentMs / 1000).toFixed(2)}s; install ${(installMs / 1000).toFixed(2)}s)`);
  } catch (error) {
    failures.push(`${testCase.skill}: ${error.message} (${options.agent} ${(agentMs / 1000).toFixed(2)}s)`);
    result.failureType = execution.error?.code ?? (execution.status !== 0 ? `${options.agent}-exit` : 'verification-failed');
    console.error(`FAIL ${testCase.skill}: ${error.message} (${options.agent} ${(agentMs / 1000).toFixed(2)}s)`);
  }
  caseResults.push(result);
}

console.log(`\n${selectedTests.length - failures.length}/${selectedTests.length} skill prompt checks passed.`);
const measuredDurations = caseResults.filter(({ agentMs }) => Number.isFinite(agentMs)).map(({ agentMs }) => agentMs);
if (measuredDurations.length) {
  const durations = [...measuredDurations].sort((a, b) => a - b);
  const middle = Math.floor(durations.length / 2);
  const median = durations.length % 2 ? durations[middle] : (durations[middle - 1] + durations[middle]) / 2;
  const average = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
  console.log(`${options.agent} latency: average ${(average / 1000).toFixed(2)}s; median ${(median / 1000).toFixed(2)}s; min ${(durations[0] / 1000).toFixed(2)}s; max ${(durations.at(-1) / 1000).toFixed(2)}s.`);
}
const resultsPath = join(repoRoot, 'evals', 'results.jsonl');
mkdirSync(dirname(resultsPath), { recursive: true });
const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' });
const dirtyState = spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' });
const resultRecord = {
  schemaVersion: 1,
  benchmarkKind: 'agent-skill',
  agent: options.agent,
  runStartedAt: runStartedAt.toISOString(),
  completedAt: new Date().toISOString(),
  totalMs: Math.round(performance.now() - runStartedMs),
  agentVersion: agentVersion.stdout.trim(),
  model: selectedModel || 'configured-default',
  gitRevision: revision.status === 0 ? revision.stdout.trim() : null,
  workingTreeDirty: dirtyState.status === 0 ? Boolean(dirtyState.stdout.trim()) : null,
  skills: [...new Set(selectedTests.map(({ skill }) => skill))],
  results: caseResults,
  summary: {
    total: selectedTests.length,
    passed: selectedTests.length - failures.length,
    failed: failures.length,
    agentLatencyAverageMs: measuredDurations.length ? Math.round(measuredDurations.reduce((sum, duration) => sum + duration, 0) / measuredDurations.length) : null,
  },
};
appendFileSync(resultsPath, `${JSON.stringify(resultRecord)}\n`, { encoding: 'utf8' });
console.log(`Saved structured run results to ${resultsPath}`);
console.log(`Review prompts' results and event traces under ${runRoot}`);
if (failures.length) {
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
}
