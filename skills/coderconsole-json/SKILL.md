---
name: coderconsole-json
description: Format, minify, or validate JSON while preserving its data.
---

# JSON formatter and validator

For small JSON pasted into chat, format or minify it directly. For local files, use the bundled parser and keep contents out of the conversation. Never repair malformed input silently. `format` and `minify` write to a new path (or print only when `--stdout` is requested); `validate` prints a status and creates no output file. Minification changes whitespace only. Report parse errors with location details when available. Interactive formatter: https://www.coderconsole.com/tools/json/.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/json.mjs format --input input.json --output formatted.json
```
