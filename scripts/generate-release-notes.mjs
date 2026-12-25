#!/usr/bin/env node
/**
 * Generate GitHub Release notes from commits between stable semver tags.
 * No external dependencies: uses only Node built-ins and git.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STABLE_TAG = /^v\d+\.\d+\.\d+$/;

const CATEGORY_ORDER = [
  'features',
  'fixes',
  'improvements',
  'documentation',
  'maintenance',
  'other',
];

const CATEGORY_TITLES = {
  features: 'Features',
  fixes: 'Bug Fixes',
  improvements: 'Improvements',
  documentation: 'Documentation',
  maintenance: 'Build & Maintenance',
  other: 'Other Changes',
};

const CONVENTIONAL_TYPES = {
  feat: 'features',
  fix: 'fixes',
  revert: 'fixes',
  perf: 'improvements',
  refactor: 'improvements',
  style: 'improvements',
  docs: 'documentation',
  build: 'maintenance',
  ci: 'maintenance',
  chore: 'maintenance',
  test: 'maintenance',
};

const VERB_RULES = [
  {
    category: 'fixes',
    pattern: /^(?:fix(?:es|ed)?|resolve(?:s|d)?|correct(?:s|ed)?|prevent(?:s|ed)?|repair(?:s|ed)?|patch)\b/i,
  },
  {
    category: 'features',
    pattern: /^add\b.*\b(?:locale|localization|i18n|emoji|attachment|image|video|insertion|format)\b/i,
  },
  {
    category: 'documentation',
    pattern: /^(?:update|add|link|document|rewrite|expand)\b.*\b(?:readmes?|docs?|documentation|changelog)\b/i,
  },
  {
    category: 'maintenance',
    pattern: /^(?:add|fix|update|set up|configure|bump|upgrade|publish|release)\b.*\b(?:ci|workflow|release|badge|pages|coverage|codecov|npm|tag filters|repository metadata)\b/i,
  },
  {
    category: 'improvements',
    pattern: /^(?:improve|normalize|unify|standardize|refactor|code\s+refactor(?:ing)?|simplify|optimize|enhance|refine|reorganize|restructure|polish|streamline|clean ?up|remove|replace|use|localize|preserve|store)\b/i,
  },
  {
    category: 'features',
    pattern: /^(?:add|introduce|support|enable|allow|expand|include|implement|built-in|show|provide|create)\b/i,
  },
];

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function parseArgs(argv) {
  const options = { cwd: ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    const key = arg.startsWith('--') ? arg.slice(2) : '';
    if (!['tag', 'from', 'ref', 'repo', 'output', 'cwd'].includes(key)) {
      throw new Error(`Unknown argument: ${arg}`);
    }
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${arg}`);
    }
    options[key] = value;
    i += 1;
  }
  return options;
}

function isAncestor(ancestor, descendant, cwd) {
  try {
    git(['merge-base', '--is-ancestor', ancestor, descendant], cwd);
    return true;
  } catch {
    return false;
  }
}

function findPreviousTag(ref, cwd, exclude = []) {
  const excluded = new Set([ref, ...exclude]);
  const tags = git(
    ['tag', '--list', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname'],
    cwd,
  )
    .split('\n')
    .map((item) => item.trim())
    .filter((item) => STABLE_TAG.test(item) && !excluded.has(item));

  return tags.find((candidate) => isAncestor(candidate, ref, cwd)) ?? null;
}

function inferRepoSlug(cwd) {
  try {
    const remote = git(['remote', 'get-url', 'origin'], cwd);
    const match = remote.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/);
    if (match) return match[1];
  } catch {
    // Fall back to the Actions environment when no GitHub remote is configured.
  }
  return process.env.GITHUB_REPOSITORY || null;
}

function getCommits(from, to, cwd) {
  const range = from ? `${from}..${to}` : to;
  const output = git(
    ['log', range, '--no-merges', '--format=%H%x1f%s%x1f%b%x1e'],
    cwd,
  );
  return output
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash = '', subject = '', body = ''] = entry.split('\x1f');
      return { hash: hash.trim(), subject: subject.trim(), body: body.trim() };
    })
    .filter((commit) => commit.hash && commit.subject);
}

function conventionalType(subject) {
  const conventional = subject.match(/^(\w+)(?:\([^)]+\))?!?:\s*.+/);
  return conventional ? conventional[1].toLowerCase() : null;
}

export function classifyCommit(subject) {
  const type = conventionalType(subject);
  if (type && CONVENTIONAL_TYPES[type]) return CONVENTIONAL_TYPES[type];
  for (const rule of VERB_RULES) {
    if (rule.pattern.test(subject)) return rule.category;
  }
  return 'other';
}

function formatSubject(subject) {
  if (conventionalType(subject)) return subject;
  return subject.charAt(0).toUpperCase() + subject.slice(1);
}

export function formatReleaseNotes({ commits, tag, previousTag, repoSlug }) {
  const grouped = Object.fromEntries(CATEGORY_ORDER.map((key) => [key, []]));
  for (const commit of commits) {
    grouped[classifyCommit(commit.subject)].push({
      ...commit,
      subject: formatSubject(commit.subject),
    });
  }

  const lines = ['## What\'s Changed', ''];
  for (const key of CATEGORY_ORDER) {
    const items = grouped[key];
    if (items.length === 0) continue;
    lines.push(`### ${CATEGORY_TITLES[key]}`, '');
    for (const { hash, subject } of items) {
      lines.push(`- ${subject} (\`${hash.slice(0, 7)}\`)`);
    }
    lines.push('');
  }

  if (commits.length === 0) {
    lines.push('_No changes recorded for this release._', '');
  }

  if (repoSlug) {
    const server = (process.env.GITHUB_SERVER_URL || 'https://github.com').replace(/\/$/, '');
    const url = previousTag
      ? `${server}/${repoSlug}/compare/${previousTag}...${tag}`
      : `${server}/${repoSlug}/commits/${tag}`;
    lines.push(`**Full Changelog**: ${url}`);
  }

  return `${lines.join('\n').trim()}\n`;
}

export function generateReleaseNotes(options = {}) {
  const cwd = options.cwd ?? ROOT;
  const tag = options.tag ?? process.env.GITHUB_REF_NAME;
  if (!tag) throw new Error('A release tag is required (--tag or GITHUB_REF_NAME)');
  if (!STABLE_TAG.test(tag)) throw new Error(`Not a stable semver tag: ${tag}`);

  const ref = options.ref ?? tag;
  const previousTag = options.from ?? findPreviousTag(ref, cwd, [tag]);
  if (options.from && !isAncestor(options.from, ref, cwd)) {
    throw new Error(`--from ${options.from} is not an ancestor of ${ref}`);
  }

  const commits = getCommits(previousTag, ref, cwd);
  const repoSlug = options.repo ?? inferRepoSlug(cwd);
  const notes = formatReleaseNotes({ commits, tag, previousTag, repoSlug });
  return { notes, tag, previousTag, commitCount: commits.length, repoSlug };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(
      'Usage: node scripts/generate-release-notes.mjs [--tag v1.2.3] [--from v1.1.0] [--ref HEAD] [--repo owner/name] [--cwd dir] [--output file]\n',
    );
    return;
  }

  const result = generateReleaseNotes(options);
  if (options.output) {
    const target = resolve(options.cwd ?? ROOT, options.output);
    writeFileSync(target, result.notes, 'utf8');
    process.stderr.write(
      `Generated ${result.commitCount} commit entries (${result.previousTag ?? 'initial'} -> ${result.tag}) at ${target}\n`,
    );
  } else {
    process.stdout.write(result.notes);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

export { findPreviousTag, getCommits, parseArgs };
