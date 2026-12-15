# Skill evaluation results

`results.jsonl` stores one compact JSON record per run. It contains synthetic test outcomes and latency metadata; it excludes prompts, model responses, and Codex event traces.

## Run benchmarks

Measure bundled script runtime without starting Codex:

```sh
node scripts/benchmark-skill-scripts.mjs
node scripts/benchmark-skill-scripts.mjs --skill coderconsole-json-diff
```

Measure end-to-end Codex skill latency and verify its output:

```sh
node scripts/test-codex-skills.mjs --skill coderconsole-json-diff
```

The Codex run uses the configured Codex account and model. It can take substantially longer than the local script benchmark. Use selected skills for routine checks; a full Codex suite launches one session per test case.

`local-script` records time each bundled script process on a small synthetic fixture. `codex-skill` records Codex wall time, installer time, and command-count diagnostics. Compare each benchmark kind separately; Codex time includes model and tool orchestration.

The first records are the pre-refactor baseline migrated from `output/run/tests/results.jsonl` on 2026-12-15. Later runs append to the same file for comparison.
