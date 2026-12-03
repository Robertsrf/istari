// Builds a copy of the plugin without `dependencies` for `claude plugin eval`.
// Eval runs load only the plugin under test, so a plugin with unmet dependencies would not load at all;
// without them, Istari's director runs and falls back to its backups, which is what the cases measure.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../plugins/istari', import.meta.url));

export function buildStandalone(out) {
  rmSync(out, { recursive: true, force: true });
  cpSync(SRC, out, { recursive: true, filter: (p) => !p.includes(join('evals', 'results')) });
  const file = join(out, '.claude-plugin', 'plugin.json');
  const pj = JSON.parse(readFileSync(file, 'utf8'));
  delete pj.dependencies;
  writeFileSync(file, `${JSON.stringify(pj, null, 2)}\n`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = buildStandalone(fileURLToPath(new URL('../.eval-build/istari', import.meta.url)));
  console.log(`built ${out}\nrun: claude plugin eval "${out}" --trust-plugin -j 2 --allow-tools Edit Write`);
}
