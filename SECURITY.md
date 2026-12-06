# Security Policy

## Supported Versions

Security updates are applied to the active `main` branch of `apex-pursuit-3d`.

| Branch | Supported |
| ------ | --------- |
| `main` | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability in this project, please report it responsibly:

1. **Do not** open a public GitHub issue with exploit details or sensitive information.
2. Report privately via [GitHub Security Advisories](https://github.com/xedotech/apex-pursuit-3d/security/advisories/new) or contact `Oviezibe.official@gmail.com`.
3. Include steps to reproduce, affected files, and potential impact.

We will acknowledge receipt within 72 hours and work on a fix promptly.

## Security Architecture Notes

- **Client-side only**: `apex-pursuit-3d` runs entirely in the browser using Three.js, React, and Web Audio API.
- **No bundled secrets**: `vite.config.ts` does not inject server-side API keys or secrets into the client bundle. Never place private credentials in `VITE_*` variables or client-side source files.
