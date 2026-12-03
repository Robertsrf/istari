---
name: docs
description: Istari documents area. Word, PDF, slides and spreadsheets, documents written for agents (CLAUDE.md, skills), living project documentation that does not rot, and documentation sites. Picks the format by where the document is going.
disable-model-invocation: true
---

# Istari · docs

## Pick the format by the destination

- To print, sign or send as a file: `word` or `pdf`.
- To present: `slides`.
- Numbers, tables and formulas someone will keep editing: `spreadsheet`.
- Instructions an agent will read (CLAUDE.md, AGENTS.md, a skill): `agent-docs`.
- A long-lived project whose docs drift from the code: `living-docs`.
- A library or product documentation site: `docs-site`.

If the user did not say the format and the destination does not settle it, ask.

## Rules

- Write for the reader who will open it, in their language and at their level.
- Figures and claims come from the user's data or the code; never invent them.
- Tables and charts only where they help someone decide or act.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| word | `document-skills:docx` | — | — | Skill `document-skills:docx` |
| pdf | `document-skills:pdf` | — | — | Skill `document-skills:pdf` |
| slides | `document-skills:pptx` | — | — | Skill `document-skills:pptx` |
| spreadsheet | `document-skills:xlsx` | — | — | Skill `document-skills:xlsx` |
| agent-docs | `mattpocock-skills:writing-for-agents` | — | — | Skill `mattpocock-skills:writing-for-agents` |
| living-docs | `living-docs-governance` | — | — | Skill `living-docs-governance` |
| docs-site | `perfect-docs` | — | — | Skill `perfect-docs` |
<!-- istari:routing:end -->

Reply in the user's language.
