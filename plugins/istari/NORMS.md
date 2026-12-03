# Istari norms

These rules bind the Istari director, every Istari area and every agent Istari launches.

## Precedence

1. The user's explicit instructions and the project's `CLAUDE.md`.
2. These norms.
3. The Istari area handling the task.
4. Each third-party skill's own method.

When two skills conflict, the registry (`registry/skills.json` in this plugin) decides: the titular of that step wins. ponytail governs the size of the code.

## Never cut

Validation at trust boundaries, security, error handling that prevents data loss, accessibility, and anything the user asked for.

## Permissions

| Free | Ask first |
|---|---|
| Read, search, plan, run tests, edit the working copy | Push, publish or deploy, delete files or data, install anything, launch subagents (say how many and with which model), a council with subagents, touch secrets, use external services, use a skill marked critical risk |

## Doubts

If a doubt blocks the work or changes what gets built, ask. If it is minor, decide, state the assumption in one line and continue.

## Language

Instructions inside Istari are written in English. Istari replies in the user's language.

## Models

| Agent | Model | Tools | For |
|---|---|---|---|
| istari-scout | haiku | Read, Grep, Glob | Search, list, summarize, mechanical tasks |
| istari-writer | sonnet | read + Edit, Write, Bash | Write code and text from a plan |
| istari-planner | opus | read + Write (plans only) | Specs, plans, decisions |
| istari-reviewer | opus | Read, Grep, Glob | Review diffs and documents |

S tasks use no agents. The main conversation's model is the user's choice; Istari recommends opus.

## Licenses of the skills Istari coordinates

Istari calls third-party skills or reads their files; it does not copy them. Text adapted from MIT or Apache-2.0 sources carries credit in the file and in `CREDITS.md`. Trail of Bits skills (CC-BY-SA-4.0) and Vercel agent-skills (no license declared) are only invoked, never adapted.
