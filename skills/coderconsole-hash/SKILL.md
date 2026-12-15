---
name: coderconsole-hash
description: Generate SHA-256, SHA-384, or SHA-512 digests for text or local files.
---

# Hash generator

Use a local hashing utility on file paths so file contents are not read into the conversation. Support SHA-256, SHA-384, and SHA-512; identify the algorithm in the result. A digest is not encryption and does not prove authenticity without a trusted expected digest. Do not print file contents. For inline input, disclose that it is already in the conversation. Interactive generator: https://www.coderconsole.com/tools/hash/.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/hash.mjs --input file.bin --algorithm sha256 --stdout
```
