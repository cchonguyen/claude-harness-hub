import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  compareVersions, downloadSource, findLocalSource, isCloudSession, readVersion, refreshFromAnywhere, refreshPlugin,
} from '../hooks/refresh.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'refresh-test-'));
const cleanup = (dir) => fs.rmSync(dir, { recursive: true, force: true });

function writePlugin(dir, version, marker) {
  fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'harness', version }));
  fs.writeFileSync(path.join(dir, 'marker.txt'), marker);
}

// repoRoot/plugins/harness is the source; installedDir sits outside the repo.
function setup({ repoVersion = '0.2.0', installed } = {}) {
  const base = tmp();
  const repoRoot = path.join(base, 'repo');
  const installedDir = path.join(base, 'home', '.claude', 'skills', 'harness');
  writePlugin(path.join(repoRoot, 'plugins', 'harness'), repoVersion, 'repo-content');
  if (installed) writePlugin(installedDir, installed, 'old-content');
  return { base, repoRoot, installedDir };
}

test('compareVersions orders dotted versions numerically', () => {
  assert.equal(compareVersions('0.2.0', '0.1.0'), 1);
  assert.equal(compareVersions('0.1.0', '0.2.0'), -1);
  assert.equal(compareVersions('0.10.0', '0.9.9'), 1);
  assert.equal(compareVersions('3.2.0', '3.2'), 0);
});

test('readVersion returns empty string for a missing directory', () => {
  const base = tmp();
  try {
    assert.equal(readVersion(path.join(base, 'nope')), '');
  } finally {
    cleanup(base);
  }
});

test('refresh replaces an older installed copy and leaves no staging siblings', () => {
  const { base, repoRoot, installedDir } = setup({ installed: '0.1.0' });
  try {
    const result = refreshPlugin({ repoRoot, installedDir });
    assert.equal(result.action, 'refreshed');
    assert.equal(result.from, '0.1.0');
    assert.equal(result.to, '0.2.0');
    assert.equal(readVersion(installedDir), '0.2.0');
    assert.equal(fs.readFileSync(path.join(installedDir, 'marker.txt'), 'utf8'), 'repo-content');
    const leftovers = fs.readdirSync(path.dirname(installedDir))
      .filter((n) => n.includes('.refresh-') || n.includes('.backup-'));
    assert.deepEqual(leftovers, []);
  } finally {
    cleanup(base);
  }
});

test('refresh installs when nothing is installed', () => {
  const { base, repoRoot, installedDir } = setup();
  try {
    const result = refreshPlugin({ repoRoot, installedDir });
    assert.equal(result.action, 'refreshed');
    assert.equal(readVersion(installedDir), '0.2.0');
  } finally {
    cleanup(base);
  }
});

test('refresh skips when installed version equals or exceeds the repo', () => {
  for (const installed of ['0.2.0', '0.3.0']) {
    const { base, repoRoot, installedDir } = setup({ installed });
    try {
      const result = refreshPlugin({ repoRoot, installedDir });
      assert.equal(result.action, 'skip');
      assert.equal(result.reason, 'installed copy is current');
      assert.equal(fs.readFileSync(path.join(installedDir, 'marker.txt'), 'utf8'), 'old-content');
    } finally {
      cleanup(base);
    }
  }
});

test('refresh skips when the repo has no plugins/harness', () => {
  const base = tmp();
  try {
    const result = refreshPlugin({
      repoRoot: path.join(base, 'empty-repo'),
      installedDir: path.join(base, 'installed'),
    });
    assert.deepEqual(result, { action: 'skip', reason: 'repo has no plugins/harness' });
    assert.equal(fs.existsSync(path.join(base, 'installed')), false);
  } finally {
    cleanup(base);
  }
});

test('refresh skips when the repo plugin dir is the installed dir', () => {
  const base = tmp();
  try {
    const repoRoot = path.join(base, 'repo');
    const pluginDir = path.join(repoRoot, 'plugins', 'harness');
    writePlugin(pluginDir, '0.2.0', 'repo-content');
    const result = refreshPlugin({ repoRoot, installedDir: pluginDir });
    assert.equal(result.action, 'skip');
    assert.equal(result.reason, 'same directory');
  } finally {
    cleanup(base);
  }
});

// Project threads start in the parent folder of every attached repo, so the hub is one level down.
function projectWithHub({ hubVersion = '0.6.0', installed = '0.3.2' } = {}) {
  const base = tmp();
  const projectDir = path.join(base, 'home-user');
  writePlugin(path.join(projectDir, 'claude-harness-hub', 'plugins', 'harness'), hubVersion, 'hub-content');
  fs.mkdirSync(path.join(projectDir, 'some-spoke'), { recursive: true });
  const installedDir = path.join(base, 'skills', 'harness');
  if (installed) writePlugin(installedDir, installed, 'old-content');
  return { base, projectDir, installedDir };
}

test('findLocalSource finds the hub one folder below the project dir', () => {
  const { base, projectDir } = projectWithHub();
  try {
    const found = findLocalSource(projectDir);
    assert.equal(found.version, '0.6.0');
    assert.equal(found.dir, path.join(projectDir, 'claude-harness-hub', 'plugins', 'harness'));
  } finally {
    cleanup(base);
  }
});

test('findLocalSource picks the newest copy and ignores plugins with another name', () => {
  const { base, projectDir } = projectWithHub({ hubVersion: '0.5.0' });
  try {
    writePlugin(path.join(projectDir, 'hub-branch', 'plugins', 'harness'), '0.7.0', 'newer');
    const other = path.join(projectDir, 'other', 'plugins', 'harness');
    fs.mkdirSync(path.join(other, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(path.join(other, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'not-harness', version: '9.0.0' }));
    assert.equal(findLocalSource(projectDir).version, '0.7.0');
    assert.equal(findLocalSource(path.join(base, 'missing')), null);
  } finally {
    cleanup(base);
  }
});

test('refreshFromAnywhere refreshes a stale snapshot from the hub under the project dir', () => {
  const { base, projectDir, installedDir } = projectWithHub();
  try {
    const download = () => { throw new Error('must not download when a hub checkout exists'); };
    const result = refreshFromAnywhere({ projectDir, installedDir, env: { CLAUDE_CODE_REMOTE: 'true' }, download });
    assert.equal(result.action, 'refreshed');
    assert.equal(result.from, '0.3.2');
    assert.equal(fs.readFileSync(path.join(installedDir, 'marker.txt'), 'utf8'), 'hub-content');
  } finally {
    cleanup(base);
  }
});

test('refreshFromAnywhere downloads hub main in a cloud session without a hub checkout', () => {
  const base = tmp();
  try {
    const installedDir = path.join(base, 'skills', 'harness');
    writePlugin(installedDir, '0.3.2', 'old-content');
    const remoteDir = path.join(base, 'download', 'harness');
    writePlugin(remoteDir, '0.6.0', 'main-content');
    let cleaned = false;
    const download = () => ({ dir: remoteDir, version: '0.6.0', cleanup: () => { cleaned = true; } });
    const result = refreshFromAnywhere({
      projectDir: path.join(base, 'spoke-only'), installedDir, env: { CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE: 'cloud_default' }, download,
    });
    assert.equal(result.action, 'refreshed');
    assert.equal(fs.readFileSync(path.join(installedDir, 'marker.txt'), 'utf8'), 'main-content');
    assert.equal(cleaned, true);
  } finally {
    cleanup(base);
  }
});

test('refreshFromAnywhere never downloads outside a cloud session and survives a failed download', () => {
  const base = tmp();
  try {
    const installedDir = path.join(base, 'skills', 'harness');
    writePlugin(installedDir, '0.3.2', 'old-content');
    let calls = 0;
    const local = refreshFromAnywhere({ projectDir: base, installedDir, env: {}, download: () => { calls += 1; return null; } });
    assert.equal(local.reason, 'no hub checkout and not a cloud session');
    assert.equal(calls, 0);
    const cloud = refreshFromAnywhere({ projectDir: base, installedDir, env: { CLAUDE_CODE_REMOTE: 'true' }, download: () => null });
    assert.equal(cloud.reason, 'download failed');
    assert.equal(fs.readFileSync(path.join(installedDir, 'marker.txt'), 'utf8'), 'old-content');
  } finally {
    cleanup(base);
  }
});

test('downloadSource returns null and leaves no temp folder when the fetch fails', () => {
  let tmpArg = '';
  const run = (_cmd, args) => { tmpArg = args[4]; return { status: 22 }; };
  assert.equal(downloadSource({ run }), null);
  assert.ok(tmpArg);
  assert.equal(fs.existsSync(tmpArg), false);
});

test('isCloudSession reads the remote markers only', () => {
  assert.equal(isCloudSession({}), false);
  assert.equal(isCloudSession({ CLAUDE_CODE_REMOTE: 'true' }), true);
});
