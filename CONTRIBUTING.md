# Contributing to FlixMonkey

Thank you for your interest in contributing to FlixMonkey! This document
provides guidelines for human contributors to ensure a smooth development
process.

## Development Setup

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

    Code ordering for classes, interfaces, and module-level declarations follows
    the [code ordering rules](./AGENTS.md#code-ordering); ESLint enforces the
    group order, and step-down order is reviewed by hand.

## Issue and PR bodies

Every issue and pull request template under [`.github/`](.github/) follows these
rules.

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
- Issues state acceptance criteria as plain `-` bullets: what must be true, not
  which file changes. Do not add checkbox items (`- [ ]`) to a body; they belong
  to a pull request Test Plan, where each box records a check that was run.

## Pull Request Process

1.  **Create a feature branch:** Name branches `type/kebab-case-slug`, where
    `type` is a Conventional Commits type (for example `feat`, `fix`, `docs`, or
    `test`). Match the branch prefix to the type in your PR title.

    ```bash
    git checkout -b feat/add-metacritic-fallback
    ```

2.  **Conventional Commits:** We follow the
    [Conventional Commits](https://www.conventionalcommits.org/) specification.
    Husky hooks enforce commit messages, and the `Semantic Pull Request`
    workflow validates PR titles, plus the commit title of a one-commit pull
    request, because that title becomes the squash commit title. PR titles
    follow the same format: they become the squash commit message when a pull
    request has more than one commit. The workflow rejects a subject that starts
    with an uppercase letter or ends with a period, except for an ellipsis.
    Example commit message: `feat: add support for new streaming service`

3.  **Write tests:** Add or update tests for behavior changes. New tests go in
    [`tests/unit/`](tests/unit/) or [`tests/ui/`](tests/ui/); use the UI suite
    when a test needs real streaming-service markup. Live-API integration tests
    live in [`tests/integration/`](tests/integration/).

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
    changes only, `npm run check:repo` runs those three.

5.  **Submit your PR:** Push your branch and open a Pull Request against the
    `main` branch. Follow the [body template](.github/PULL_REQUEST_TEMPLATE.md)
    and its inline guidance.

    Issue templates for [bugs](.github/ISSUE_TEMPLATE/bug-report.yml) and
    [enhancements](.github/ISSUE_TEMPLATE/enhancement.md) live in `.github/`.
    Choose the template that matches your report and fill in the requested
    details.

## AI Agents

If you are an AI agent, please refer to [AGENTS.md](./AGENTS.md) for specialized
instructions on codebase conventions, architectural patterns, and tool usage.

## Store publishing

Store publishing is a separate manual deployment from the GitHub release. See
[docs/STORE_PUBLISHING.md](docs/STORE_PUBLISHING.md) for the workflow, required
secrets, Greasy Fork webhook setup, and AMO source-build instructions.

## License

By contributing to FlixMonkey, you agree that your contributions will be
licensed under GPL-3.0-only.
