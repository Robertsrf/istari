# Map templates

## INDEX.md

```markdown
# <Product> · project map
Updated: <date> · commit <short sha> · Istari <version>

<One paragraph: what the system does and for whom. [user]/[code]>

## Start here
- Build / run / test: `<commands>`
- Entry points: `<path>` (<what>), …

## Areas
| Area | What it does | Map file |
|---|---|---|
| <area> | <one line> | areas/<area>.md |

## Rules and calculations
See rules.md (<N> rules; <M> without a test).

## Flows
- <flow>: flows/<flow>.md

## Open questions
<N> open in questions.md.
```

## areas/<area>.md

```markdown
# <Area>

**Purpose:** <one line> [code]

## Interface
- `<function or route>` (`path:line`): <inputs> → <output>

## Invariants
- <what must always hold> [code|inferred]

## Side effects
- <writes, network calls, files, emails>

## Key files
- `path` — <role>

## Depends on / used by
- <areas>
```

## rules.md

```markdown
# Rules and calculations

| Rule | Formula / condition | Where | Test | Origin | Evidence |
|---|---|---|---|---|---|
| <name> | <formula> | `path:line` | `test name` or no test | <who and when, if known> | [code] |
```
