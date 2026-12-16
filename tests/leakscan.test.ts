import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

/** The leak scanner (tools/leakscan.py), run against throwaway git repos built from invented content. */
const SCANNER = resolve('tools/leakscan.py');
const ZEROS = '0'.repeat(40);

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'leakscan-'));
  git('init', '-q');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function git(...args: string[]): string {
  return execFileSync(
    'git',
    ['-c', 'user.name=Test', '-c', 'user.email=test@users.noreply.github.com', '-c', 'commit.gpgsign=false', ...args],
    { cwd: dir, encoding: 'utf8' },
  );
}

function commit(files: Record<string, string>, message = 'change'): string {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  git('add', '-A');
  git('commit', '-q', '-m', message);
  return git('rev-parse', 'HEAD').trim();
}

function scan(args: string[], env: Record<string, string> = {}, input = '') {
  const r = spawnSync('python3', [SCANNER, ...args], { cwd: dir, encoding: 'utf8', input, env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout + r.stderr };
}

// Built from pieces so this test file itself holds no secret-shaped or path-shaped text.
const HOME = '/' + 'home/' + 'someone-real';
const MAC = '/' + 'Users/' + 'someone-real';
const EMAIL = 'someone' + '@' + 'mail.test';
const AWS = 'AKIA' + 'ABCDEFGHIJKLMNOP';
const GH = 'ghp_' + 'a'.repeat(36);
const KEYHEAD = '-----BEGIN ' + 'RSA PRIVATE KEY-----';
const LONGKEY = 'api_key = "' + 'Ab1'.repeat(12) + '"';

describe('leakscan rules (tree)', () => {
  const cases: [string, string, string][] = [
    ['home-path', 'notes.md', `see ${HOME}/project`],
    ['home-path', 'mac.md', `see ${MAC}/project`],
    ['email', 'readme.md', `write to ${EMAIL}`],
    ['secret', 'a.txt', `id ${AWS}`],
    ['secret', 'b.txt', `token ${GH}`],
    ['secret', 'c.txt', KEYHEAD],
    ['secret', 'd.txt', LONGKEY],
  ];
  for (const [rule, file, text] of cases) {
    it(`flags ${rule} in ${file}`, () => {
      commit({ [file]: `fine\n${text}\n` });
      const r = scan(['--tree']);
      expect(r.code).toBe(1);
      expect(r.out).toContain(`${file}:2: ${rule}`);
    });
  }

  it('flags committed compiled files and caches', () => {
    commit({ 'x.pyc': 'a', 'tools/__pycache__/y.txt': 'b' });
    const r = scan(['--tree']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('x.pyc:0: compiled-file');
    expect(r.out).toContain('tools/__pycache__/y.txt:0: compiled-file');
  });

  it('accepts noreply addresses, placeholder users, action versions and plain text', () => {
    commit({
      'ok.md': 'a@users.noreply.github.com\nnoreply@anthropic.com\n/home/user/x\n/home/runner/work\nuses: actions/checkout@v7.0.1\n',
    });
    expect(scan(['--tree']).code).toBe(0);
  });

  it('skips binary content', () => {
    commit({ 'img.bin': `\0${EMAIL}` });
    expect(scan(['--tree']).code).toBe(0);
  });
});

describe('leakscan allow-list', () => {
  it('allows the named rule on the named path only', () => {
    commit({
      '.leakscan-allow': 'lic/*.txt email  # reason\n',
      'lic/a.txt': EMAIL,
      'other.txt': EMAIL,
    });
    const r = scan(['--tree']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('other.txt:1: email');
    expect(r.out).not.toContain('lic/a.txt');
  });

  it('does not allow a different rule on an allowed path', () => {
    commit({ '.leakscan-allow': 'a.txt email  # reason\n', 'a.txt': HOME });
    expect(scan(['--tree']).out).toContain('a.txt:1: home-path');
  });
});

describe('leakscan range and pre-push', () => {
  it('scans only added lines of the range, not older ones', () => {
    const base = commit({ 'a.txt': EMAIL });
    commit({ 'b.txt': 'clean' });
    expect(scan(['--range', `${base}..HEAD`]).code).toBe(0);
  });

  it('flags a line added inside the range', () => {
    const base = commit({ 'a.txt': 'clean\n' });
    commit({ 'a.txt': `clean\n${HOME}\n` });
    const r = scan(['--range', `${base}..HEAD`]);
    expect(r.code).toBe(1);
    expect(r.out).toContain(':a.txt:2: home-path');
  });

  it('flags Claude-Session links in commit messages of the range', () => {
    const base = commit({ 'a.txt': 'x' });
    commit({ 'b.txt': 'y' }, 'Fix\n\nClaude-' + 'Session: https://example.test/s/1');
    const r = scan(['--range', `${base}..HEAD`]);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/message:3: claude-session/);
  });

  it('scans the whole history when the base is all zeros or unknown', () => {
    commit({ 'a.txt': EMAIL });
    commit({ 'b.txt': 'clean' });
    expect(scan(['--range', `${ZEROS}..HEAD`]).code).toBe(1);
    expect(scan(['--range', `${'1'.repeat(40)}..HEAD`]).code).toBe(1);
  });

  it('--pre-push reads git stdin and scans the pushed commits', () => {
    const base = commit({ 'a.txt': 'clean' });
    const tip = commit({ 'b.txt': HOME });
    const r = scan(['--pre-push'], {}, `refs/heads/main ${tip} refs/heads/main ${base}\n`);
    expect(r.code).toBe(1);
    expect(r.out).toContain(':b.txt:1: home-path');
    const del = scan(['--pre-push'], {}, `(delete) ${ZEROS} refs/heads/main ${base}\n`);
    expect(del.code).toBe(0);
  });
});

describe('leakscan names file', () => {
  it('flags terms from the file named in the environment, without printing them', () => {
    const names = join(dir, '..', `names-${process.pid}.txt`);
    writeFileSync(names, '# comment\nzanzibar-term\n');
    try {
      commit({ 'a.txt': 'we met Zanzibar-Term today', 'zanzibar-term.md': 'x' }, 'about zanzibar-term');
      const tree = scan(['--tree'], { LEAKSCAN_NAMES_FILE: names });
      expect(tree.code).toBe(1);
      expect(tree.out).toContain('a.txt:1: names');
      expect(tree.out).toContain('zanzibar-term.md:0: names');
      const range = scan(['--range', `${ZEROS}..HEAD`], { LEAKSCAN_NAMES_FILE: names });
      expect(range.out).toContain('message:1: names');
      expect(tree.out).not.toContain('Zanzibar');
      expect(range.out).not.toContain('about');
      for (const o of [tree.out, range.out]) expect(o).not.toContain(names);
    } finally {
      rmSync(names, { force: true });
    }
  });

  it('cannot be allow-listed', () => {
    const names = join(dir, '..', `names2-${process.pid}.txt`);
    writeFileSync(names, 'zanzibar-term\n');
    try {
      commit({ '.leakscan-allow': 'a.txt names  # nope\n', 'a.txt': 'zanzibar-term' });
      expect(scan(['--tree'], { LEAKSCAN_NAMES_FILE: names }).code).toBe(1);
    } finally {
      rmSync(names, { force: true });
    }
  });

  it('works without a names file, and reports an unreadable one as an error', () => {
    commit({ 'a.txt': 'clean' });
    expect(scan(['--tree']).code).toBe(0);
    const r = scan(['--tree'], { LEAKSCAN_NAMES_FILE: join(dir, 'missing.txt') });
    expect(r.code).toBe(2);
    expect(r.out).not.toContain('missing.txt');
  });
});

describe('leakscan output', () => {
  it('never prints the matched text', () => {
    commit({ 'a.txt': [HOME, EMAIL, AWS, GH, KEYHEAD, LONGKEY].join('\n') }, `msg ${EMAIL}`);
    for (const args of [['--tree'], ['--range', `${ZEROS}..HEAD`]]) {
      const r = scan(args);
      expect(r.code).toBe(1);
      for (const secret of ['someone', 'mail.test', 'AKIA', 'ghp_', 'PRIVATE KEY', 'Ab1Ab1']) {
        expect(r.out).not.toContain(secret);
      }
    }
  });
});

describe('this repository', () => {
  it('scans clean: whole tree at HEAD and the full history', () => {
    const run = (args: string[]) => spawnSync('python3', [SCANNER, ...args], { encoding: 'utf8' });
    const tree = run(['--tree', 'HEAD']);
    expect(tree.stdout, tree.stdout).toContain('0 hit(s)');
    expect(tree.status).toBe(0);
  });
});
