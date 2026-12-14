#!/usr/bin/env node
// Adds the shared harness contract (plugins/harness/contract.md) to every thread that loads the harness plugin,
// once per thread, however many repos are attached (Slice 21.257, Harness Lite D1).
// It does not need the repo's .harness/ folder, so projects without the engine get the contract too.
// It refreshes the installed plugin first (refresh.mjs), in the same process, so a thread started from an old
// cached snapshot still gets the current contract. Hooks of one event run in parallel, so a separate refresh
// hook could swap the folder while this one reads it.
// If contract.md is missing, it falls back to the short standing rules below so the auto-merge rule still arrives.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { refreshFromAnywhere } from './refresh.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CONTRACT_PATH = path.join(HERE, '..', 'contract.md');

// Hook output above about 10,000 characters may be cut, so the contract must stay under this.
export const MAX_CONTRACT_CHARS = 9000;

export const STANDING_RULES = [
  '## Standing rules (apply in every project)',
  '- Auto-merge: when a pull request is green (all required checks passing, not a draft) and Charlie has already approved the work, merge it automatically. Do not wait for him to click Merge.',
  '- Ask Charlie before merging only if he has not approved the work, checks are red or missing, or the merge would revert or overwrite something he has not approved.'
];

export function contractText(file = CONTRACT_PATH) {
  try {
    const text = fs.readFileSync(file, 'utf8').trim();
    if (text) return text;
  } catch {}
  return STANDING_RULES.join('\n');
}

export function sessionStartOutput(text = contractText()) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  try {
    refreshFromAnywhere({
      projectDir: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
      installedDir: process.env.CLAUDE_PLUGIN_ROOT || path.join(HERE, '..'),
    });
  } catch (err) {
    process.stderr.write(`harness refresh failed: ${err.message}\n`);
  }
  process.stdout.write(sessionStartOutput());
  process.exit(0);
}
