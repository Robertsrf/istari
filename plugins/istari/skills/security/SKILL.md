---
name: security
description: Istari security area. Checklist with fixes for secrets, server-side validation, auth, forms and abuse, HTTP headers, dependencies and a final review before shipping. Works for any stack; asks for the framework and hosting when the project does not say.
disable-model-invocation: true
---

# Istari · security

Apply the list in order. For each point: check the code, fix what fails, leave evidence (`file:line` or the command and its output). Finish with a ✅/❌ summary.

**Never assume the stack or the hosting.** Read them from `.istari/profile.md`, the project's `CLAUDE.md` or its manifests; if they are still unclear, ask. Apply only the stack notes that match the project.

## What to explain to the user

**Frontend code cannot be hidden.** The browser must download HTML, CSS and JS to show the page. What you can do: minify, do not publish source maps, and keep every secret off the client. Security lives on the server, not in hiding code.

## 1. Secrets and configuration

- No API key, token or password in the code or the repository history. Search: `git grep -nE "(api[_-]?key|secret|token|password)\s*[:=]"`, and check `.env*` in the history.
- Variables exposed to the browser (for example `NEXT_PUBLIC_*`, `VITE_*`) never hold a secret.
- `.env*` is in `.gitignore`, with a `.env.example` that has no values.
- A secret that reached the repository is **rotated** (revoked and replaced). Deleting it from the code is not enough.

## 2. Validation on the server

- Validate every input on the server with a schema (zod, pydantic, the framework's validator): lengths, formats, and reject unknown fields.
- Client-side validation only improves the experience; it never protects.
- Normalize: trim, strip control characters, normalize Unicode (NFKC).
- Never render user input as HTML. If an email is sent as HTML, escape the content or send plain text.
- Email headers: subject and `reply-to` never contain `\r` or `\n`; `from` is always a fixed address you own.
- Errors to the client are generic; details go only to server logs.

## 3. Auth and sessions

- Passwords hashed with a slow algorithm (bcrypt, scrypt, argon2). Sessions or tokens expire and can be revoked.
- Every protected route checks the session on the server, including API routes the UI does not call.
- Rate-limit login and PIN attempts.

## 4. Forms and abuse

- Honeypot field: if it arrives filled, drop the submission silently.
- Invisible captcha (Cloudflare Turnstile or hCaptcha) **verified on the server**.
- Rate limit per IP (for example 5 per hour on a contact form).
- Minimum fill time (drop submissions made in under 2–3 s).

## 5. HTTP headers

- `Content-Security-Policy` restrictive: `default-src 'self'`, plus only the domains needed.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` (or `frame-ancestors 'none'`).
- `Permissions-Policy` that turns off what is not used (camera, microphone, geolocation).
- HTTPS always; `Strict-Transport-Security` on your own domain.

## 6. Dependencies

- The package manager's audit (`npm audit --omit=dev`, `pip-audit`, …) and update what is critical.
- The `dependencies` step in the table for abandoned packages or odd install scripts.
- Lockfile committed.

## 7. Final review

- The `static-analysis` and `final-review` steps in the table on the pending changes.
- Manual test of each form: `<script>alert(1)</script>` arrives as text; a subject with `\r\nBcc:` is rejected; 10 quick submissions get blocked; a filled honeypot is dropped.

## Stack notes (apply only what the project uses)

- **Next.js:** headers in `next.config` `headers()` or middleware; `productionBrowserSourceMaps: false`; secrets only in server components, route handlers or server actions.
- **Express:** `helmet` for headers, a body-size limit, validation middleware before handlers, `express-rate-limit` on auth routes.
- **Python (FastAPI, Streamlit):** pydantic models at the edge; Streamlit never uses `unsafe_allow_html=True` with user data and keeps secrets in `st.secrets`; validate uploaded files by type and size.
- **Android:** no secrets in the APK; network security config with cleartext off; exported components declared deliberately.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| dependencies | `supply-chain-risk-auditor:supply-chain-risk-auditor` | — | — | Skill `supply-chain-risk-auditor:supply-chain-risk-auditor` |
| static-analysis | `static-analysis:semgrep` | `static-analysis:codeql` | — | Skill `static-analysis:semgrep`; Skill `static-analysis:codeql` |
| backend | `backend-api-security:backend-api-security-backend-security-coder` | — | — | Agent `backend-api-security:backend-api-security-backend-security-coder` |
| final-review | `security-review` | — | — | Skill `security-review` |
| edit-warnings | — | — | `security-guidance` | automatic (hook) |
| guardrails | — | — | `git-guardrails-claude-code` | Skill `git-guardrails-claude-code` |
<!-- istari:routing:end -->

## Never

- Say the code "is hidden" or that the site is "100 % secure".
- Turn off a protection to make something work without telling the user.
- Commit a secret, not even "temporarily".

Reply in the user's language.

---
Adapted from *seguridad-web* by nova-cz (Miguel Angel Cruz Reyes), MIT License. Trail of Bits skills are invoked, not adapted (CC-BY-SA-4.0).
