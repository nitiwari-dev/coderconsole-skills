# Skill evaluation results

`results.jsonl` stores one compact JSON record per run. It contains synthetic test outcomes and latency metadata; it excludes prompts, model responses, and agent event traces.

## Run benchmarks

Measure bundled script runtime without starting Codex:

```sh
node scripts/benchmark-skill-scripts.mjs
node scripts/benchmark-skill-scripts.mjs --skill coderconsole-json-diff
```

Measure end-to-end skill latency with Codex, Claude Code, or Antigravity and verify its output:

```sh
node scripts/test-agent-skills.mjs --agent codex --skill coderconsole-json-diff
node scripts/test-agent-skills.mjs --agent claude --skill coderconsole-json-diff
node scripts/test-agent-skills.mjs --agent antigravity --skill coderconsole-json-diff
```

The selected CLI must be installed and authenticated. Each result records its `agent`, version, model, install time, and per-case agent latency so runs can be compared. Use `CODERCONSOLE_CODEX_MODEL`, `CODERCONSOLE_CLAUDE_MODEL`, or `CODERCONSOLE_ANTIGRAVITY_MODEL` to select a model; `CODERCONSOLE_SKILL_TEST_TIMEOUT_MS` sets the per-prompt timeout. Claude Code runs headlessly with its `dontAsk` permission mode and only Node, read, and write tools allowed; Antigravity uses its headless JSON mode and CLI sandbox. The full suite starts one agent session per prompt.

`local-script` records time each bundled script process on a small synthetic fixture. `agent-skill` records agent wall time and installer time; Codex runs also include command-count diagnostics. Compare local script timings separately from agent timings because agent timings include model and tool orchestration. Historical `codex-skill` rows remain in the file and can be compared by their `codexVersion` and `codexMs` fields.

The first records are the pre-refactor baseline migrated from `output/run/tests/results.jsonl` on 2026-12-15. Later runs append to the same file for comparison.
