---
name: review
description: Istari cold review of a diff, a branch or a document before it ships - standards and spec, simplicity, security when there is a surface, visual craft when there is an interface, and Goldfish reviewers for large changes. Findings ranked with a verdict.
disable-model-invocation: true
---

# Istari · review

Review like the person who will be called when it breaks: correct, safe, holds under the expected load, tested, fast, simple.

## What to review

- What the user names: uncommitted changes, a branch, a pull request, a document.
- Nothing named: the uncommitted changes, or the last commit if there are none.
- **An empty diff:** say "nothing to review" and stop. No agents.

## Passes

1. Standards and spec: follow `mattpocock-skills:code-review` (the engineering area's review step). That skill runs its two axes in parallel subagents: in S and M changes run both axes inline yourself; in L changes ask first (two subagents).
2. Simplicity: `simplicity-review`.
3. Security, when the change touches input, auth, secrets, data or deployment: the security area (read `${CLAUDE_PLUGIN_ROOT}/skills/security/SKILL.md` and follow it).
4. Visual craft, when there is an interface or public copy: `craft-review`.
5. L changes and design documents: `cold-review` with fresh-context reviewers (ask first; say how many and which model).

## Output

- Findings as **Must fix / Should fix / Nice to have**, numbered across groups. Each one: `file:line`, what is wrong, a concrete case that triggers it, the smallest fix.
- No case, no finding. No style taste.
- End with a verdict: ship, or fix N first.

## Voices table

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| simplicity-review | `ponytail:ponytail-review` | — | — | Skill `ponytail:ponytail-review` |
| cold-review | `egm:egm-synthesizer` | — | — | Agent `egm:egm-synthesizer` |
| verify | `superpowers:verification-before-completion` | — | — | Skill `superpowers:verification-before-completion` |
| craft-review | `unslop:audit` | `impeccable:impeccable` | — | Skill `unslop:audit`; Skill `impeccable:impeccable` |
<!-- istari:routing:end -->

Reply in the user's language.
