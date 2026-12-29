# Contributing to FlixMonkey

Thank you for your interest in contributing to FlixMonkey! This is the primary
contributor guide.

## Development setup

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/fran2889/flix-monkey.git
    cd flix-monkey
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

    Use the Node.js version in [`.nvmrc`](.nvmrc). `npm install` rejects
    unsupported versions.

3.  **Run the tests:**

    ```bash
    npm test               # unit and UI tests
    npm run test:coverage  # same tests with a coverage report
    ```

4.  **Lint and format:**

    The project uses ESLint and Prettier. Run the read-only checks first:

    ```bash
    npm run lint
    npm run format:check
    ```

    Apply fixes with:

    ```bash
    npm run lint:fix
    npm run format
    ```

5.  **Build:** `npm run build` writes the userscript and both extensions to
    `dist/`. Use `npm run dev` for a watch build.

## Code conventions

Most code conventions are enforced by ESLint. Run `npm run lint` and read
`eslint.config.js` for the full rule set; it covers the SPDX header, JSDoc on
exports, import order, member group order, the four-parameter limit, and raw
`console` outside the logger and bootstrap files. Use `src/core/logger.ts` for
application logging.

The conventions ESLint cannot check are reviewed by hand:

- Step-down order inside a member group: primary entry point first, then its
  helpers in first-use order, then secondary workflows, then teardown. Never
  group by visibility. When both exist, place a getter and its setter together,
  ordered by first use.
- Module-level declarations: after imports, place types and interfaces,
  constants, the primary export, then helpers. Do not alphabetize.
- Interfaces and type literals: dependency-object fields are alphabetical, and
  other members follow parameter or consumption order.
- Positional parameters: infrastructure dependencies first, then the subject or
  data, then configuration, then callbacks and optional arguments.
- A constructor that would exceed the four-parameter limit takes one dependency
  object; `ApiClientDeps` is the pattern.
- Exported APIs document the contract a caller needs, including injected
  dependencies; handle untrusted input as `unknown`.
- Prose: no em-dashes; use a colon, a semicolon, or two sentences. Use the
  Oxford comma.

## Testing

- Add or update tests for every business-logic change.
- Name a test for the behavior it proves: third-person present tense, no leading
  `should`, and a title that reads as a statement
  (`writes a prefixed warning to the console`).
- Use one top-level `describe` per file, named after the unit or module under
  test. Group with nested `describe` blocks by behavior or operation in
  lower-case sentence case, and add a nested group only when it holds several
  related tests or a parameterized group. Group by method or function only when
  it is the public boundary; move a test to the group it belongs to instead of
  renaming it to fit.
- Collapse repeated cases into `it.each`, with titles that read correctly after
  interpolation.
- Pair a log assertion with the observable result or side effect it accompanies,
  and assert the side effect before the log. A log call alone does not prove the
  behavior.
- Control time with fake timers and advance them explicitly. Do not use real
  sleeps, elapsed-time assertions, fixed promise tick counts, or `vi.waitFor`
  while fake timers are active; use `advanceTimersByTimeAsync`,
  `runAllTimersAsync`, or the shared `flushAsyncWork()` helper
  (`tests/helpers/async.ts`) for boundaries that only need queued work flushed.
- A test belongs in `tests/ui/` if it loads a streaming-service surface fixture
  from `tests/fixtures/`; otherwise `tests/unit/`. If it would pass against a
  synthetic `<div>`, it is a unit test.
- Fixtures are TypeScript modules exporting `{name, html, expected}` entries,
  one surface per entry; `tests/fixtures/netflix-surfaces.ts` also exports a
  More Like This section fixture. Shared assertions live in
  `tests/helpers/surface-tests.ts`; mock factories live in `tests/mocks/`.
- `tests/integration/` hits live APIs. Run it with `npm run test:integration`;
  it needs `XMDB_API_KEY` and `OMDB_API_KEY` and fails fast when a key is
  missing. Copy `.env.example` to `.env` (ignored by Git) or export both
  variables. Do not mock HTTP there.
- Coverage thresholds and the jsdom environment are configured in
  `vitest.config.js`.

## Issue and PR titles and bodies

Every issue and pull request template under [`.github/`](.github/) follows these
rules. Issue templates for [bugs](.github/ISSUE_TEMPLATE/bug-report.yml) and
[enhancements](.github/ISSUE_TEMPLATE/enhancement.md) live in
`.github/ISSUE_TEMPLATE/`; choose the template that matches the report and fill
in the requested details.

- Reference related issues and pull requests by number, for example `#123`.
  Write `Resolves #123` so the issue closes when the pull request merges. Do not
  point at "previous work" or "remaining changes", and give the context in the
  body instead of naming another document.
- Keep the body short. Stay under roughly 1500 characters for an issue and 1000
  for a pull request; write at length only when the problem is genuinely
  complex. Pasted diagnostics, headings, and the bug form's fixed fields do not
  count.
- In a Markdown template, omit a section that does not apply instead of leaving
  it empty.
- Issue titles start with a capital letter, are imperative and descriptive, and
  carry no Conventional Commits type prefix or trailing period. Example:
  `Add dependency review as a required check`.
- Pull request titles are Conventional Commits; see
  [Pull request process](#pull-request-process).
- Issue templates apply `bug` and `enhancement`; add other labels deliberately.
- Issues state acceptance criteria as plain `-` bullets: what must be true, not
  which file changes. Do not use "CI passes" as an acceptance criterion; the
  required checks are the gate. Do not add Markdown checkbox items (`- [ ]`) to
  an issue body; they belong to a pull request Test Plan, where each box records
  a check that was run.

## Pull request process

1.  **Create a feature branch:** Name branches `type/kebab-case-slug`, 2 to 4
    words, where `type` is a Conventional Commits type (for example `feat`,
    `fix`, `docs`, or `test`). Match the branch prefix to the type in your PR
    title.

    ```bash
    git checkout -b feat/add-metacritic-fallback
    ```

2.  **Conventional Commits:** We follow the
    [Conventional Commits](https://www.conventionalcommits.org/) specification.
    Husky hooks enforce commit messages, and the `Semantic Pull Request`
    workflow validates PR titles. Types: feat, fix, docs, style, refactor, perf,
    test, build, ci, chore, revert. Match the scope to the changed directory's
    final name (`src/core/cache/` becomes `cache`, `src/core/services/` becomes
    `services`). Pull requests are squash-merged, so the PR title becomes the
    squash commit title that release-please parses. Write the PR title as a
    Conventional Commit. The workflow rejects a subject that starts with an
    uppercase letter or ends with a period, except for an ellipsis. Example
    commit message: `feat: add support for new streaming service`

3.  **Write tests and update docs:** See [Testing](#testing) for the test
    location and conventions. Update [`README.md`](README.md) when the change is
    user-facing.

4.  **Run the checks:** Run the local equivalents of the
    [CI checks](.github/workflows/ci.yml) before you push:

    ```bash
    npm run check:full
    ```

    `npm run check` runs format, lint, type-check, and the tests.
    `npm run check:full` adds the workflow and link checks, audit, build,
    Firefox lint, and coverage; it needs actionlint, zizmor, and lychee on
    `PATH`, plus network for the audit, zizmor's online audits, and web-ext. The
    CI workflow pins the versions. zizmor runs online when `GH_TOKEN` or
    `GITHUB_TOKEN` is set, offline otherwise. For workflow or documentation
    changes only, `npm run check:repo` runs actionlint, zizmor, and lychee.

5.  **Submit your PR:** Push your branch and open a Pull Request against the
    `main` branch. Follow the [body template](.github/PULL_REQUEST_TEMPLATE.md)
    and its inline guidance.

## Store publishing

Store publishing is a separate manual deployment from the GitHub release. See
[docs/STORE_PUBLISHING.md](docs/STORE_PUBLISHING.md) for the workflow, required
secrets, Greasy Fork webhook setup, and AMO source-build instructions.

## License

By contributing to FlixMonkey, you agree that your contributions will be
licensed under GPL-3.0-only.
