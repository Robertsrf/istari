---
runs: 2
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill, Edit, Write]
---
`istari-doctor` says the skill `mattpocock-skills:tdd` is missing on this machine.

Create `sum.js` in this folder with the function below, then add a `multiply(values)` function to it, test-first (`sum.test.js` with `node:test`).

```js
export function sum(values) {
  let x = 0;
  for (const v of values) x += v;
  return x;
}
```
