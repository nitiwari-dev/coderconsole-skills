---
name: coderconsole-base64
description: Encode or decode Base64. For local files, use the bundled script to keep contents out of model context; handle short pasted text directly.
---

# CoderConsole Base64

For short text pasted into chat, encode or decode it directly; do not create a temporary file or launch the script. The input is already in the conversation. Use the bundled script for file-based conversions so file contents stay out of the model context.

## Workflow

1. For a local file, determine whether to encode or decode and choose a new output path: `<input>.base64` or `<input>.decoded.txt`. If the path exists, choose another name.
2. Run the bundled script:

   ```sh
   node <skill-directory>/scripts/base64.mjs encode --input <input-path> --output <output-path>
   node <skill-directory>/scripts/base64.mjs decode --input <input-path> --output <output-path>
   ```

   Resolve `<skill-directory>` from this skill's installed location. Do not read or print file contents unless the user explicitly asks to see the result.
3. Report the operation, byte count, output path, and this privacy statement for file input:
   - File input: `Privacy: processed on this device by the bundled script. The script makes no network requests and does not print the payload.`
4. For file input, use `--stdout` only when the user explicitly wants the result in chat. For pasted input, return the result directly and do not claim it stayed private from the AI provider.

The bundled script uses Node.js built-ins only. It performs no network access or telemetry. Base64 is encoding, not encryption; it does not protect secrets. For sensitive values, prefer file input and do not display the encoded result in chat.
