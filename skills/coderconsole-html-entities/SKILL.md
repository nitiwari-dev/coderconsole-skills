---
name: coderconsole-html-entities
description: Encode or decode HTML entities without rendering the supplied markup.
---

# HTML entity encoder and decoder

Determine whether the user wants HTML entity encoding or decoding. For file inputs, use the bundled script and write to a new output file; do not render, execute, or echo the markup. Encoding escapes ampersand, angle brackets, quotes, and apostrophes. Decoding supports those named entities, `nbsp`, and numeric entities; other named entities remain unchanged. Preserve UTF-8 and distinguish text encoding from sanitization: entity encoding alone is not a complete security boundary. Interactive utility: https://www.coderconsole.com/tools/html-entities/.

For short text pasted into chat, encode or decode it directly without creating a temporary file. The input is already in the conversation.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/html-entities.mjs encode --input markup.txt --output encoded.txt
```
