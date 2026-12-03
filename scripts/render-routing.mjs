// Regenerates (--write) or checks (--check) the routing blocks of every Istari SKILL.md.
import { fileURLToPath } from 'node:url';
import { loadRegistry } from '../plugins/istari/lib/registry.mjs';
import { syncBlocks } from '../plugins/istari/lib/routing.mjs';

const write = process.argv.includes('--write');
const root = fileURLToPath(new URL('../plugins/istari', import.meta.url));
const { changed } = syncBlocks(root, loadRegistry(), { write });
for (const f of changed) console.log(`${write ? 'updated' : 'stale'}: ${f}`);
if (!write && changed.length) process.exit(1);
