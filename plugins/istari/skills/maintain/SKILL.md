---
name: maintain
description: Istari maintenance. Updates Istari, its dependency plugins and the loose skills, audits what is installed against the registry (missing, duplicates, competing directors, critical risk, newly blocked skills, candidates) and proposes registry changes without applying them.
disable-model-invocation: true
---

# Istari · maintain

## 1. Update (ask first: it changes the user's installation)

```
claude plugin marketplace update
claude plugin update istari@emory-studios
npx -y skills@latest update -g -y
```
Then ask the user to run `/reload-plugins`.

## 2. Audit

Run `istari-doctor` and present each list in plain words:
- **Missing:** Istari uses the backup; offer to install.
- **Duplicates:** a loose copy and a plugin copy; offer to remove the loose one.
- **Other directors:** they compete with Istari; offer to uninstall.
- **Critical risk:** never used without permission.
- **Blocked:** registered as a skill but now `disable-model-invocation`; the registry entry must switch to `read-file`.
- **Candidates:** skills from dependency plugins that the registry does not use yet.

## 3. Propose, never apply on your own

For each finding, propose one concrete registry change: a new entry with its area, step and role; a role change; `skill` → `read-file`. One titular per step, at most one backup.

If the user accepts and the session is inside the Istari repository: edit `plugins/istari/registry/skills.json`, run `npm run routing:write` and `npm test`, and add the change to `CHANGELOG.md` under Skills. Outside the repository, explain how to propose it as a pull request to Istari.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
<!-- istari:routing:end -->

Reply in the user's language.
