---
name: setup
description: Istari setup for a project - run once per project. Recommends automations for the codebase, asks the stack, hosting, test commands and language, writes .istari/profile.md, cleans duplicate skills and competing directors with permission, and offers the optional extras and the project map.
disable-model-invocation: true
---

# Istari · setup

## Steps

1. **Read the project:** its `CLAUDE.md`, manifests and folder layout. Run the `recommend` step for hooks, skills, MCP servers and agents that fit this codebase (report them; install nothing yet). For an unfamiliar codebase, the `onboarding` step gives a quick architecture overview first.
2. **Ask, in one message**, only what the project does not already say:
   - stack and frameworks;
   - hosting and how it deploys (never assume one);
   - the commands for tests, lint and types;
   - the language for replies and documents;
   - the project's own rules: changelog, manuals, review steps.
3. **Write `.istari/profile.md`** from `references/profile-template.md`. Every Istari area reads it before working.
4. **Run `istari-doctor`** and show the result. Then offer, asking for each point separately:
   - uninstall competing director plugins (`claude plugin uninstall <name>`);
   - remove loose skill copies that duplicate a plugin copy;
   - install the optional extras (`istari-extras` to show the plan, `istari-extras --yes` to install);
   - build the project map (the map skill: read `${CLAUDE_PLUGIN_ROOT}/skills/map/SKILL.md`, mode `init`).
5. **Offer the CLAUDE.md lines:** "Before non-trivial work, load the `istari` skill." and, when the map exists, "Before searching the code, read `.istari/map/INDEX.md`."

Nothing is installed, uninstalled or deleted without the user's yes to that specific point.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| recommend | `claude-code-setup:claude-automation-recommender` | — | — | read: `istari-locate claude-code-setup:claude-automation-recommender` |
| onboarding | — | `codebase-onboarding` | — | Skill `codebase-onboarding` |
<!-- istari:routing:end -->

Reply in the user's language.
