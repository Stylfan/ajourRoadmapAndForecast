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

### Programs, slice 1: the program type, its periods, sizes and milestones

**Files:** `docs/adr/0015-programs-roadmap-and-forecast.md`,
`src/core/db/schema/programs.ts`, `drizzle/0015_programs.sql`,
`drizzle/0016_programs_rls_audit.sql`, `src/modules/programs/`,
`src/components/program/`, `src/app/[locale]/(app)/programs/`, plus small
touches to the projects list, the project page, the export list, the
messages and the RLS isolation test.

**Why.** The fork takes Ajour toward large programmes: a roadmap in
quarters near at hand and half-years further out, cards with a size
rather than dates, and a forecast per milestone from what has been
delivered. ADR 0015 records the decision and the product principles it
bends on purpose.

**Change.** A project now has a kind, `project` (unchanged) or `program`.
A program has:

- **Settings**: one of three period models (calendar Q1–Q4, the seasons
  with autumn from 1 September, or quarters from a start date of its own),
  how many quarters are shown before half-years, a cost per quarter and
  the deviation (default 10 %) at which a goal's breakdown is flagged.
- **Sizes**: points per size for features (XS–XL, default 20/40/60/100/150)
  and business goals (XS–XXL, default 100/150/250/400/600/1000).
- **Milestones** M1, M2, … in order and cumulative: each one's scope is
  its own plus every earlier one's, computed later from the goals and
  overridable by hand today.
- A page at `/programs/[id]` with a preview of the roadmap's columns, and
  "Nyt program" next to "Nyt projekt" on the front page.

The three new tables carry `org_id`, forced RLS, an audit trigger and rows
in the isolation test, and they are part of the workspace export.

**Not yet.** Business goals and features on the board (slice 2) and the
quarter ledger with the forecast (slice 3).

**Verified** with tests of the period arithmetic (including the Djøf
columns from November 2026), sizes, cumulative scope and the service
against the database, and by hand in the browser in a demo workspace.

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
