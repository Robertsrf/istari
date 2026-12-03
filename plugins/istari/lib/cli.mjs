#!/usr/bin/env node
// istari-locate <id> | istari-doctor
import { homedir } from 'node:os';
import { loadRegistry } from './registry.mjs';
import { locate, doctor, formatDoctor } from './skills-index.mjs';

const [cmd, arg] = process.argv.slice(2);
const home = homedir();

if (cmd === 'locate') {
  const p = arg ? locate(arg, { home }) : null;
  if (p) console.log(p);
  else { console.error(`not found: ${arg ?? ''}`); process.exit(1); }
} else if (cmd === 'doctor') {
  try { console.log(formatDoctor(doctor({ home, registry: loadRegistry() }))); }
  catch (e) { console.log(`Istari doctor could not finish: ${e.message}`); }
} else {
  console.error('usage: cli.mjs locate <id> | doctor');
  process.exit(2);
}
