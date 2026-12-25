import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SCRIPT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../scripts/generate-release-notes.mjs',
);

function git(args: string[], cwd: string): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function makeRepo(remote = 'https://github.com/example/example-repo.git'): string {
  const dir = mkdtempSync(join(tmpdir(), 'release-notes-'));
  git(['init', '-q'], dir);
  git(['config', 'user.email', 'test@example.com'], dir);
  git(['config', 'user.name', 'Test'], dir);
  git(['remote', 'add', 'origin', remote], dir);
  return dir;
}

function commit(dir: string, message: string): void {
  writeFileSync(join(dir, 'notes.txt'), `${message}\n${Math.random()}\n`);
  git(['add', '.'], dir);
  git(['commit', '-q', '-m', message], dir);
}

function runNotes(
  args: string[],
  cwd?: string,
  env: NodeJS.ProcessEnv = process.env,
): { stdout: string; stderr: string; status: number | null } {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd,
    env,
    encoding: 'utf8',
  });
  return {
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    status: result.status,
  };
}

describe('generate-release-notes', () => {
  it('groups commits between the previous stable tag and current tag without dropping any', () => {
    const dir = makeRepo();
    commit(dir, 'Add editor foundation');
    git(['tag', 'v1.0.0'], dir);
    commit(dir, 'Add built-in local video and attachment insertion');
    commit(dir, 'Fix release tag filters and enforce semver tag check');
    commit(dir, 'Normalize colors when matching toolbar palettes');
    commit(dir, 'Update README guides');
    commit(dir, 'Add CI workflow and test coverage reporting');
    commit(dir, 'Miscellaneous cleanup');
    git(['tag', 'v1.1.0'], dir);

    const { stdout } = runNotes(['--tag', 'v1.1.0', '--cwd', dir, '--repo', 'owner/lib']);

    expect(stdout).toContain('## What\'s Changed');
    expect(stdout).toContain('### Features\n\n- Add built-in local video and attachment insertion');
    expect(stdout).toContain('### Bug Fixes\n\n- Fix release tag filters and enforce semver tag check');
    expect(stdout).toContain('### Improvements\n\n- Normalize colors when matching toolbar palettes');
    expect(stdout).toContain('### Documentation\n\n- Update README guides');
    expect(stdout).toContain('### Build & Maintenance\n\n- Add CI workflow and test coverage reporting');
    expect(stdout).toContain('### Other Changes\n\n- Miscellaneous cleanup');
    expect(stdout).not.toContain('Add editor foundation');
    expect(stdout).toContain('**Full Changelog**: https://github.com/owner/lib/compare/v1.0.0...v1.1.0');

    const bullets = stdout.split('\n').filter((line) => line.startsWith('- '));
    expect(bullets).toHaveLength(6);
    bullets.forEach((line) => expect(line).toMatch(/\(`[0-9a-f]{7}`\)$/));
  });

  it('supports conventional commit prefixes', () => {
    const dir = makeRepo();
    commit(dir, 'feat(toolbar): add font picker');
    commit(dir, 'fix(emoji): keep plain unicode output');
    commit(dir, 'docs: describe keyboard shortcuts');
    commit(dir, 'chore: refresh dependencies');
    git(['tag', 'v1.0.0'], dir);

    const { stdout } = runNotes(['--tag', 'v1.0.0', '--cwd', dir, '--repo', 'owner/lib']);

    expect(stdout).toContain('### Features\n\n- feat(toolbar): add font picker');
    expect(stdout).toContain('### Bug Fixes\n\n- fix(emoji): keep plain unicode output');
    expect(stdout).toContain('### Documentation\n\n- docs: describe keyboard shortcuts');
    expect(stdout).toContain('### Build & Maintenance\n\n- chore: refresh dependencies');
    expect(stdout).toContain('**Full Changelog**: https://github.com/owner/lib/commits/v1.0.0');
  });

  it('ignores prerelease tags when locating the previous stable tag', () => {
    const dir = makeRepo();
    commit(dir, 'Add initial editor');
    git(['tag', 'v1.0.0'], dir);
    commit(dir, 'Add beta feature');
    git(['tag', 'v1.1.0-beta.1'], dir);
    commit(dir, 'Fix beta regression');
    git(['tag', 'v1.1.0'], dir);

    const { stdout } = runNotes(['--tag', 'v1.1.0', '--cwd', dir, '--repo', 'owner/lib']);

    expect(stdout).toContain('- Add beta feature');
    expect(stdout).toContain('- Fix beta regression');
    expect(stdout).not.toContain('Add initial editor');
    expect(stdout).toContain('compare/v1.0.0...v1.1.0');
  });

  it('infers the repository slug from the origin remote before the Actions env', () => {
    const dir = makeRepo('git@github.com:example-org/example-lib.git');
    commit(dir, 'Add initial editor');
    git(['tag', 'v1.0.0'], dir);

    const { stdout } = runNotes(
      ['--tag', 'v1.0.0', '--cwd', dir],
      undefined,
      { ...process.env, GITHUB_REPOSITORY: 'other-org/other-lib' },
    );

    expect(stdout).toContain('https://github.com/example-org/example-lib/commits/v1.0.0');
    expect(stdout).not.toContain('other-org/other-lib');
  });

  it('supports --ref for previewing commits of an untagged release', () => {
    const dir = makeRepo();
    commit(dir, 'Add initial editor');
    git(['tag', 'v1.0.0'], dir);
    commit(dir, 'Add unreleased feature');

    const { stdout } = runNotes([
      '--tag', 'v1.1.0',
      '--ref', 'HEAD',
      '--cwd', dir,
      '--repo', 'owner/lib',
    ]);

    expect(stdout).toContain('- Add unreleased feature');
    expect(stdout).toContain('compare/v1.0.0...v1.1.0');
  });

  it('writes notes to --output and rejects invalid tags or ranges', () => {
    const dir = makeRepo();
    commit(dir, 'Add initial editor');
    git(['tag', 'v1.0.0'], dir);
    const outputFile = join(dir, 'notes.md');

    const ok = runNotes([
      '--tag', 'v1.0.0',
      '--cwd', dir,
      '--repo', 'owner/lib',
      '--output', outputFile,
    ]);
    expect(ok.status).toBe(0);
    expect(ok.stderr).toContain('Generated 1 commit entries');

    const badTag = runNotes(['--tag', 'v1.0.0-rc.1', '--cwd', dir]);
    expect(badTag.status).not.toBe(0);
    expect(badTag.stderr).toContain('Not a stable semver tag');

    const badRange = runNotes(['--tag', 'v1.0.0', '--from', 'missing-tag', '--cwd', dir]);
    expect(badRange.status).not.toBe(0);
    expect(badRange.stderr).toContain('Error:');
  });
});
