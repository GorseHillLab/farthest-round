#!/usr/bin/env python3
"""leakscan: keep machine paths, emails, secrets and compiled files out of this public repo.
Standard library only; needs Python 3.10+.

Modes (exactly one):
  --tree [REV]          scan every file of a committed tree (default HEAD)
  --range BASE..TIP     scan the lines added by, and the messages of, the commits in BASE..TIP.
                        BASE may be all zeros or an object this clone lacks: then the whole
                        history of TIP is scanned
  --pre-push REMOTE URL read git's pre-push stdin and scan every commit the remote lacks

Rules: home-path, email, secret, compiled-file, claude-session (commit messages only), names.
Output is one line per hit, `where:line: rule`, then a count. The matched text is NEVER printed.
Exit 0 clean, 1 hits, 2 error.

Allow-list: tracked file `.leakscan-allow`, one entry per line, `path-glob rule  # reason`.
For --range and --pre-push the allow-list of the scanned tip applies. `names` hits cannot be allowed.

Optional names file: set LEAKSCAN_NAMES_FILE to a file of terms, one per line (# comments ok).
Any case-insensitive occurrence in an added line, file, path or commit message is a `names` hit.
The file is read from the environment only, never from the repo; neither it nor its terms are printed.
"""
import argparse
import fnmatch
import os
import re
import subprocess
import sys

ZEROS = "0" * 40
ALLOW_FILE = ".leakscan-allow"

# Placeholder account names that identify nobody.
GENERIC_USERS = {"user", "username", "you", "name", "me", "runner", "example", "yourname", "someone"}
HOME_RE = re.compile(r"(?:/home|/Users)/([A-Za-z0-9._-]+)")
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
SECRET_RES = [
    re.compile(r"\b(?:AKIA|ASIA|AGPA|AIDA|AROA)[0-9A-Z]{16}\b"),
    re.compile(r"\bgh[pousr]_[A-Za-z0-9]{36,}\b"),
    re.compile(r"\bgithub_pat_[A-Za-z0-9_]{40,}\b"),
    re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}"),
    re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b"),
    re.compile(r"-----BEGIN (?:[A-Z]+ )*PRIVATE KEY"),
    re.compile(
        r"(?i)(?:api[_-]?key|secret|token|passw(?:or)?d|auth)[\w-]*[\"']?\s*[:=]\s*[\"']?[A-Za-z0-9_/+=-]{32,}"
    ),
]
COMPILED_RE = re.compile(r"(?:^|/)__pycache__(?:/|$)|\.py[co]$")
SESSION_RE = re.compile(r"claude-session|claude\.ai/code/session", re.I)


def git(*args: str) -> bytes:
    p = subprocess.run(["git", *args], capture_output=True)
    if p.returncode != 0:
        raise RuntimeError("git " + args[0] + " failed")
    return p.stdout


def git_ok(*args: str) -> bool:
    return subprocess.run(["git", *args], capture_output=True).returncode == 0


def load_names() -> list[str]:
    path = os.environ.get("LEAKSCAN_NAMES_FILE")
    if not path:
        return []
    try:
        with open(path, encoding="utf-8") as f:
            lines = [ln.strip().lower() for ln in f]
    except OSError:
        raise RuntimeError("LEAKSCAN_NAMES_FILE is set but cannot be read") from None
    return [t for t in lines if t and not t.startswith("#")]


def parse_allow(text: str) -> list[tuple[str, str]]:
    out = []
    for raw in text.splitlines():
        parts = raw.split("#", 1)[0].split()
        if len(parts) == 2:
            out.append((parts[0], parts[1]))
    return out


class Scanner:
    def __init__(self, allow: list[tuple[str, str]], names: list[str]):
        self.allow = allow
        self.names = names
        self.hits: list[str] = []

    def allowed(self, path: str, rule: str) -> bool:
        return rule != "names" and any(r == rule and fnmatch.fnmatchcase(path, g) for g, r in self.allow)

    def hit(self, where: str, line: int, rule: str, path: str | None = None) -> None:
        if path is not None and self.allowed(path, rule):
            return
        self.hits.append(f"{where}:{line}: {rule}")

    def text_rules(self, text: str) -> list[str]:
        rules = []
        if any(m.group(1).lower() not in GENERIC_USERS for m in HOME_RE.finditer(text)):
            rules.append("home-path")
        for m in EMAIL_RE.finditer(text):
            addr = m.group(0).lower()
            local, _, domain = addr.partition("@")
            if not (local.endswith("noreply") or domain == "users.noreply.github.com"):
                rules.append("email")
                break
        if any(r.search(text) for r in SECRET_RES):
            rules.append("secret")
        low = text.lower()
        if any(t in low for t in self.names):
            rules.append("names")
        return rules

    def scan_path(self, where: str, path: str) -> None:
        if COMPILED_RE.search(path):
            self.hit(where, 0, "compiled-file", path)
        if any(t in path.lower() for t in self.names):
            self.hit(where, 0, "names")

    def scan_line(self, where: str, path: str, no: int, text: str) -> None:
        for rule in self.text_rules(text):
            self.hit(where, no, rule, path)

    def scan_message(self, commit: str, msg: str) -> None:
        where = "commit " + commit[:10] + " message"
        for no, line in enumerate(msg.splitlines(), 1):
            for rule in self.text_rules(line):
                self.hit(where, no, rule)
            if SESSION_RE.search(line):
                self.hit(where, no, "claude-session")


def is_binary(data: bytes) -> bool:
    return b"\0" in data[:8000]


def read_allow(rev: str) -> list[tuple[str, str]]:
    try:
        return parse_allow(git("show", f"{rev}:{ALLOW_FILE}").decode("utf-8", "replace"))
    except RuntimeError:
        return []


def scan_tree(rev: str, names: list[str]) -> Scanner:
    s = Scanner(read_allow(rev), names)
    listing = git("ls-tree", "-r", "--name-only", "-z", rev).decode("utf-8", "replace")
    for path in filter(None, listing.split("\0")):
        s.scan_path(path, path)
        data = git("show", f"{rev}:{path}")
        if is_binary(data):
            continue
        for no, line in enumerate(data.decode("utf-8", "replace").splitlines(), 1):
            s.scan_line(path, path, no, line)
    return s


def scan_commits(commits: list[str], tip: str, names: list[str]) -> Scanner:
    s = Scanner(read_allow(tip), names)
    hunk = re.compile(r"^@@ -\S+ \+(\d+)")
    for c in commits:
        s.scan_message(c, git("show", "-s", "--format=%B", c).decode("utf-8", "replace"))
        diff = git("diff-tree", "-r", "-p", "-U0", "--root", "--no-commit-id", "--no-renames", "--no-ext-diff", c)
        path, no, binary = "", 0, False
        for line in diff.decode("utf-8", "replace").splitlines():
            if line.startswith("diff --git "):
                path, binary = "", False
            elif line.startswith("+++ b/"):
                path = line[6:]
                s.scan_path(f"{c[:10]}:{path}", path)
            elif line.startswith("Binary files"):
                binary = True
            elif (m := hunk.match(line)):
                no = int(m.group(1)) - 1
            elif line.startswith("+") and path and not binary:
                no += 1
                s.scan_line(f"{c[:10]}:{path}", path, no, line[1:])
    return s


def commits_in(base: str | None, tip: str) -> list[str]:
    if base and base != ZEROS and git_ok("cat-file", "-e", base + "^{commit}"):
        args = ["rev-list", "--reverse", f"{base}..{tip}"]
    else:
        args = ["rev-list", "--reverse", tip]
    return git(*args).decode().split()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--tree", nargs="?", const="HEAD", metavar="REV")
    g.add_argument("--range", metavar="BASE..TIP")
    g.add_argument("--pre-push", action="store_true")
    ap.add_argument("remote", nargs="*", help="with --pre-push: the remote's name and URL")
    a = ap.parse_args()
    try:
        names = load_names()
        hits: list[str] = []
        if a.tree:
            hits = scan_tree(a.tree, names).hits
        elif a.range:
            base, sep, tip = a.range.partition("..")
            if not sep or not tip:
                raise RuntimeError("--range wants BASE..TIP")
            hits = scan_commits(commits_in(base, tip), tip, names).hits
        else:
            for line in sys.stdin.read().splitlines():
                parts = line.split()
                if len(parts) != 4 or parts[1] == ZEROS:
                    continue
                tip = parts[1]
                if a.remote:
                    # Only this remote's own refs count as published; a first push scans everything.
                    revs = git("rev-list", "--reverse", tip, "--not", f"--remotes={a.remote[0]}").decode().split()
                else:
                    revs = commits_in(parts[3], tip)
                hits += scan_commits(revs, tip, names).hits
    except RuntimeError as e:
        print(f"leakscan error: {e}", file=sys.stderr)
        return 2
    unique = list(dict.fromkeys(hits))
    for h in unique:
        print(h)
    print(f"leakscan: {len(unique)} hit(s)")
    return 1 if unique else 0


if __name__ == "__main__":
    sys.exit(main())
