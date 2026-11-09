# This fork

This repository, [Stylfan/ajourRoadmapAndForecast](https://github.com/Stylfan/ajourRoadmapAndForecast),
is a fork of [MartinNymannVinther/ajour](https://github.com/MartinNymannVinther/ajour).
The original is the `upstream` remote; this fork is `origin`.

- Forked from upstream at `0f6f4be` (chore(deps): bump the minor-and-patch
  group, better-auth 1.7.5 without issuer).
- Work happens on `main`.

This file lists what the fork changes compared with upstream and why, so
every change can be offered back or dropped on its own. Newest first.

## Changes

### Text files are stored and checked out with LF

**Files:** `.gitattributes` (new)

**Problem.** On Windows, Git with `core.autocrlf=true` (the default from
Git for Windows) checks every text file out with CRLF line endings. Two
things break:

- The dev database does not start. The Postgres container runs
  `docker/postgres-init/01-roles.sh` on Linux, which cannot execute a
  script whose first line ends in CR. The container exits with code 127
  and the log says `cannot execute: required file not found`.
- `pnpm format:check` reports every file, because Prettier expects LF.

**Change.** `* text=auto eol=lf`: Git stores and checks out text files with
LF on every platform and still leaves binaries (images, fonts) alone. The
files in the repository were already LF, so no file content changes.

**Windows is still supported.** Node, pnpm, TypeScript, Next.js, Docker,
Git and every common editor read LF. Only Windows batch files (`.bat`,
`.cmd`) need CRLF, and the repository has none. If one is added, give it
its own line: `*.bat text eol=crlf`.

**An existing checkout** keeps its CRLF files until Git rewrites them. After
pulling this change, with no uncommitted work:

```bash
git rm --cached -r -q . && git reset --hard
```

### The database init script passes the role passwords correctly

**Files:** `docker/postgres-init/01-roles.sh`

**Problem.** The script handed the passwords into the `DO` block as
`:'app_pw'`, but psql does not substitute variables inside a dollar-quoted
body. On a fresh, empty database volume the script fails with
`syntax error at or near ":"`, the container exits with code 3 and the
dev database never comes up. An existing volume hides the bug, because
Postgres runs init scripts only when the data directory is empty.

**Change.** The passwords cross into the block through session settings:
`set_config()` outside the block, where psql quotes them as literals, and
`current_setting()` inside it. `\gset` swallows the output, so no password
reaches the container log. Quoting inside the block still goes through
`format(%L)`.

**Verified** on a throwaway `postgres:16` container: the script runs, both
roles log in with their passwords (one of them containing a quote and an
attempted `DROP ROLE`), the `postgres` role is still there, and the log
holds neither password.

## Known local issues, not changed

- `tests/core/xlsx.test.ts` and `tests/core/workbook.test.ts` (11 tests)
  check the generated spreadsheets with `python3`. Without Python on the
  PATH they fail; the spreadsheet export itself is untested then. On
  Windows, install Python and make sure `python3` resolves to it, not to
  the Microsoft Store stub.
