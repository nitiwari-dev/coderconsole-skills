---
name: coderconsole-diff
description: Compare two text or code files locally and explain line-level changes.
---

# Text diff checker

Compare small text snippets pasted into chat directly. For local files, use the bundled line-based diff to keep their contents out of the conversation. It lists unchanged and changed lines with line numbers, normalizes CRLF/LF separators, and has a 4,000,000 line-pair work limit. Save the result to a new path when requested. Do not apply either side of the diff unless asked. Interactive comparison: https://www.coderconsole.com/tools/diff/.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/diff.mjs --left before.txt --right after.txt --output changes.txt
```
