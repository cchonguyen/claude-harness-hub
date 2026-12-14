#!/usr/bin/env node
// SessionStart self-refresh (Slice 10.6, 21.269). Copies a newer plugins/harness over the installed copy.
// Cloud sessions start from a cached snapshot, so the setup script's install can be days old.
// Source order: the project dir, then each repo folder directly under it (project threads start in the
// parent of all attached repos, so the hub sits one level down), then, in cloud sessions only, hub main.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO_PLUGIN = path.join('plugins', 'harness');

export function readVersion(dir) {
  try {
    const text = fs.readFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), 'utf8');
    return JSON.parse(text).version || '';
  } catch {
    return '';
  }
}

function readName(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), 'utf8')).name || '';
  } catch {
    return '';
  }
}

export const HUB_TARBALL = 'https://codeload.github.com/cchonguyen/claude-harness-hub/tar.gz/refs/heads/main';

// The newest plugins/harness in projectDir or in any folder directly under it, or null.
export function findLocalSource(projectDir) {
  if (!projectDir) return null;
  const roots = [projectDir];
  try {
    for (const entry of fs.readdirSync(projectDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) roots.push(path.join(projectDir, entry.name));
    }
  } catch {}
  let best = null;
  for (const root of roots) {
    const dir = path.join(root, REPO_PLUGIN);
    const version = readVersion(dir);
    if (!version || readName(dir) !== 'harness') continue;
    if (!best || compareVersions(version, best.version) > 0) best = { dir, version };
  }
  return best;
}

// Downloads plugins/harness from hub main into a new temp folder. Returns { dir, version, cleanup } or null.
export function downloadSource({ run = spawnSync, url = HUB_TARBALL, timeoutMs = 15000 } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-refresh-'));
  const cleanup = () => fs.rmSync(tmp, { recursive: true, force: true });
  const script = 'curl -fsSL --max-time 12 "$1" | tar -xz -C "$2" --strip-components=2 claude-harness-hub-main/plugins/harness';
  const r = run('sh', ['-c', script, 'sh', url, tmp], { timeout: timeoutMs, stdio: 'ignore' });
  const dir = path.join(tmp, 'harness');
  const version = r && r.status === 0 && readName(dir) === 'harness' ? readVersion(dir) : '';
  if (!version) {
    cleanup();
    return null;
  }
  return { dir, version, cleanup };
}

export const isCloudSession = (env = process.env) =>
  Boolean(env.CLAUDE_CODE_REMOTE || env.CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE);

export function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => Number(n) || 0);
  const pb = String(b).split('.').map((n) => Number(n) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

export function refreshPlugin({ repoRoot, installedDir, source = path.join(repoRoot, REPO_PLUGIN) }) {
  const repoVersion = readVersion(source);
  if (!repoVersion) return { action: 'skip', reason: 'repo has no plugins/harness' };
  if (path.resolve(source) === path.resolve(installedDir)) {
    return { action: 'skip', reason: 'same directory' };
  }
  const installed = readVersion(installedDir);
  if (installed && compareVersions(repoVersion, installed) <= 0) {
    return { action: 'skip', reason: 'installed copy is current', installed, repoVersion };
  }
  const staged = `${installedDir}.refresh-${process.pid}`;
  const backup = `${installedDir}.backup-${process.pid}`;
  fs.rmSync(staged, { recursive: true, force: true });
  fs.cpSync(source, staged, { recursive: true });
  fs.mkdirSync(path.dirname(installedDir), { recursive: true });
  if (fs.existsSync(installedDir)) fs.renameSync(installedDir, backup);
  fs.renameSync(staged, installedDir);
  fs.rmSync(backup, { recursive: true, force: true });
  return { action: 'refreshed', from: installed, to: repoVersion };
}

// Refreshes from the best source it can find. Never throws for a missing source; the caller logs errors.
export function refreshFromAnywhere({ projectDir, installedDir, env = process.env, download = downloadSource }) {
  const local = findLocalSource(projectDir);
  const installed = readVersion(installedDir);
  if (local) return refreshPlugin({ installedDir, source: local.dir });
  if (!isCloudSession(env)) return { action: 'skip', reason: 'no hub checkout and not a cloud session' };
  const remote = download();
  if (!remote) return { action: 'skip', reason: 'download failed', installed };
  try {
    return refreshPlugin({ installedDir, source: remote.dir });
  } finally {
    remote.cleanup();
  }
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const installedDir = process.env.CLAUDE_PLUGIN_ROOT
    || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    refreshFromAnywhere({ projectDir, installedDir });
  } catch (err) {
    process.stderr.write(`harness refresh failed: ${err.message}\n`);
  }
  process.exit(0);
}
