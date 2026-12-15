---
name: coderconsole-json-diff
description: Compare JSON documents by object path and identify added, removed, and changed values.
---

# JSON diff checker

For small JSON documents pasted in chat, compare them directly. For local files, use the bundled script to keep their contents out of the conversation. Compare object keys without depending on key order and arrays by index; a move can appear as multiple path changes. Report changed paths and include values only when requested. If input is invalid, report the parse error; validate files separately only when needed to identify which one is invalid. Interactive comparison: https://www.coderconsole.com/tools/json-diff/.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/json-diff.mjs --left old.json --right new.json --output changes.json
```
