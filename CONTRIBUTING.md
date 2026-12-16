# Contributing to Farthest Round

Read `CLAUDE.md` first: it lists what may never enter this public repo (copied art or text, real people or companies, personal details, secrets, network calls).

## Set up

```
npm ci
git config core.hooksPath .githooks
```

The second line turns on the pre-push hook, which runs the leak scan on every commit you are about to push. Hooks are local to each clone, so the same scan also runs in CI and blocks the deploy.

## Before you commit

`npm test`, `npm run typecheck` and `npm run build` must pass. Python 3.10+ is needed for the scanner.

## The leak scan

`python3 tools/leakscan.py --tree` scans the committed tree; `--range BASE..TIP` scans the lines and commit messages a push adds. It looks for home-directory paths, email addresses (other than noreply), secret-shaped strings, committed compiled files and caches, session links in commit messages, and, optionally, any term from a private names file named by the `LEAKSCAN_NAMES_FILE` environment variable. It prints the rule, file and line only, never the matched text.

A justified exception goes in `.leakscan-allow` as `path-glob rule  # reason`. Keep that file short.
