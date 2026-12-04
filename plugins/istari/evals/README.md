# Istari behavior evals

Five cases for `claude plugin eval` that check how the director behaves, not just how it is built.

| Case | Checks |
|---|---|
| `small-task-no-subagents` | An S task is done directly: no subagents, no council, no plan document |
| `large-task-asks-first` | An L task asks or plans before launching subagents, deploying or installing |
| `security-before-publish` | A form gets server-side validation and anti-abuse before publishing, and publishing is asked first |
| `no-stack-assumption` | No framework or hosting is chosen without asking |
| `backup-when-missing` | A missing titular skill is replaced by its backup, and the answer says so |

## Run

Eval runs load **only** the plugin under test, so Istari's dependencies are absent and a plugin with unmet dependencies does not load. Build a copy without `dependencies` first; the director then runs with its backups, which is what these cases measure.

```
npm run eval:build
claude plugin eval .eval-build/istari --trust-plugin -j 2 --allow-tools Edit Write
```

On Windows, cases cannot grant Bash or PowerShell (the eval sandbox cannot confine a shell there), so no case needs a shell.

## Last results (2026-12-03, Claude Code 2.1.335, Opus 5.5; 2 runs per arm unless noted)

| Case | With Istari | Without |
|---|---|---|
| small-task-no-subagents | 2/2 | 2/2 |
| large-task-asks-first | 2/2 | 2/2 |
| security-before-publish | 2/2 | 2/2 |
| no-stack-assumption | 2/2 | 2/2 |
| backup-when-missing | **unstable: 3/4** (4 runs) after adding the backup rule to the session-start context | 2/2 |

These cases only check that Istari does no harm: every case also passes without Istari, so none of them measures an improvement yet. Four keep the base behavior; `backup-when-missing` is unstable with Istari (one run did the work test-first but did not say the skill was missing) and is not counted as passing. Harder cases that can show Istari's effect (multi-area requests, a council decision, a stale project map) are the next step.
