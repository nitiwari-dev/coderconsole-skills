---
name: coderconsole-jwt
description: Decode JWT headers and claims. For local token files, use the bundled script; decoding never verifies the signature.
---

# JWT viewer

Treat JWTs as credentials. Never repeat the full token. If the user pasted the token into chat, decode it directly from the supplied text and avoid creating temporary files or invoking the file-based script. Show only the claims needed to answer the request, and redact identity and device identifiers unless explicitly requested. For a token stored in a local file, use the bundled script so the token contents stay out of the model conversation. State clearly that decoding does not verify the signature, issuer, audience, expiry, or trustworthiness. Do not send tokens to online decoders. Interactive local viewer: https://www.coderconsole.com/tools/jwt/.

## Execute the tool

Run the bundled script from its installed skill directory with Node.js. File-based tools read local input paths. When a command writes a file, it refuses to overwrite an existing destination. Use `--stdout` only when that command supports it and the user explicitly wants terminal output; tools that take inline values print their results directly. Run the documented example exactly as written. Do not inspect the shared runtime or call `--help` first. If the command fails, use its error output to decide whether further inspection is needed. Example:

```sh
node <skill-dir>/scripts/jwt.mjs --input token.txt --output decoded.json
```
