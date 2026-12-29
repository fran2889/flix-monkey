# AGENTS.md

Agent-specific operating rules for this repository. Read
[CONTRIBUTING.md](./CONTRIBUTING.md) first: it is the primary source for setup,
commands, branch and PR rules, tests, and issue bodies. This file adds the
constraints agents tend to violate or that are easy to miss, plus pointers to
the code that owns each rule.

**FlixMonkey** is a browser extension and userscript that overlays IMDb ratings
on Netflix, HBO Max, and Disney+ thumbnails and banners. Some rating providers
also supply Metacritic and Rotten Tomatoes scores, but not every title has them.
A shared TypeScript codebase in `src/` is bundled by Rollup into three targets:
a userscript (`dist/FlixMonkey.user.js`), a Firefox MV3 extension
(`dist/firefox/`), and a Chrome MV3 extension (`dist/chrome/`). Platform
differences are hidden behind a `PlatformAdapter` abstraction.

Stack: TypeScript (ES2022, ESM), Node.js 24.x, Rollup, ESLint, Prettier,
Vitest + jsdom.

## Change discipline

- Make the smallest change that satisfies the request. Do not add unrequested
  files, abstractions, or scope. Tests and documentation that the repository
  rules require are part of the request, not unrequested additions.
- Cite paths and line ranges. Do not paste or restate code the reader can open.
- Report the behavior change and the verification. Do not enumerate every edit
  or restate the plan.
- When a rule lives in a config or another document, link to it instead of
  copying it.
- Run the smallest relevant check while iterating; `npm run check` is the fast
  gate. Before claiming a change is complete or pushing, run
  `npm run check:full` as the completion gate. If tooling or network is
  unavailable, state which gates you did not run. Read `package.json` for the
  scripts and [CONTRIBUTING.md](./CONTRIBUTING.md) for prerequisites.
- Do not claim a change has shipped. release-please cuts a GitHub release only
  when its release PR is merged; store publishing is a separate manual step (see
  Releases).

## Hard constraints

- All platform-specific I/O goes through the `adapter` (`adapter.httpFetch()`,
  `adapter.storage*`, `adapter.configGet()`). Never call `fetch`, `GM_*`, or
  `browser.*` from platform-agnostic code.
- Streaming-service pages block direct `fetch()` to external APIs. Extensions
  proxy through the background page or service worker via
  `browser.runtime.sendMessage`; userscripts use `GM_xmlhttpRequest`.
- `src/core/domains.ts` (`ALLOWED_DOMAINS`, `validateDomain()`) gates every
  external request in all targets. Adding an API endpoint requires adding its
  host to `ALLOWED_DOMAINS`, to `host_permissions` in both extension manifests,
  and to `@connect` in the userscript metadata. Keep the three lists in sync.
- In extensions, config changes arrive asynchronously via
  `browser.storage.onChanged`. Do not assume a config value read at init stays
  current.
- `PlatformAdapter.configGet()` has no no-op default. Unlike
  `registerMenuCommand` and `setConfigData`, every adapter must implement it.
- `manifest.json` carries `__...__` placeholders for `name`, `version`,
  `description`, and `homepage_url`. `rollup.config.js` overwrites those four
  fields from `package.json` at build time; it does not substitute arbitrary
  placeholders. Do not hardcode them in `manifest.json`, and add a matching
  assignment to the manifest plugin for any new injected field.
- Do not edit generated output under `dist/` or `coverage/`.
- Preserve unrelated working-tree changes in any file you edit.

### Persistent storage migrations

Stored data carries an `fm_data_version`. When changing a persisted shape,
append a new migration to `MIGRATIONS` (`src/core/migrations.ts`) with the next
integer version, and add tests for transformed, already-current, and malformed
data. Never edit or reuse a released version. `runMigrations()` advances the
stored version even when a migration fails, on purpose, so a broken migration
cannot trap startup.

## Superpowers plans

Plans live in [`docs/superpowers/plans/`](docs/superpowers/plans/) and track
work with `- [ ]` checkboxes. Tick a step only when it is complete: verification
steps once they pass, and artifact steps once the file, commit, branch, or tag
exists. Do not leave finished work unchecked or batch the updates at the end.

## Engineering conventions

- License header: every `{src,tests}/**/*.ts` and `scripts/**/*.{js,ts}` file
  starts with the SPDX header matching `LICENSE_HEADER.template`. ESLint
  enforces this; `src/targets/userscript/metadata.ts` is exempt from the rule
  because it is a comment-only template, but it still carries the header. Do not
  hand-add headers to generated bundles.
- Exports are the boundary: ESLint requires a description plus `@param` and
  `@returns` where applicable on exported functions, classes, and interfaces,
  exported arrow and function constants, abstract methods in exported classes,
  and interface method signatures. Destructured options are documented as one
  root object. Class methods, constructors, fields, and object function
  properties are not lint-enforced; document them when a caller cannot infer the
  contract. See `eslint.config.js` for the exact rules.
- Declare exports at their declaration site (`export function`, `export class`,
  `export const`). Local export lists without a `from` clause in `src/`,
  including `export type { ... }`, are rejected because the JSDoc rule cannot
  see the exported declaration through them. Re-exports in `index.ts` barrels
  are allowed.
- The shared rule for documenting exports is in
  [code conventions](./CONTRIBUTING.md#code-conventions). In addition, cover
  abstract and cross-platform contracts, injected dependencies, and persistence,
  messaging, HTTP, and external-data behavior, and use named `@typedef`s for
  reused shapes.
- Omit JSDoc for private helpers, non-exported DOM and UI glue, concrete getters
  and setters, and self-evident non-exported signatures. Keep an accessor
  comment only when it explains behavior a caller cannot see, such as a
  fallback. The lint rule checks exported declarations, abstract methods, and
  interface signatures, and it checks that documentation exists rather than that
  it is warranted.
- Relative imports name a file. Directory modules go through their `index.ts`
  barrel with an explicit extensionless path (`../core/config/index`), never as
  a bare directory or with a `.ts` suffix.
- Strict TypeScript: no `any`, explicit return types, sorted imports. Full rule
  set in `eslint.config.js`.
- Application logging goes through `src/core/logger.ts`; the shared rule and its
  exceptions are in [code conventions](./CONTRIBUTING.md#code-conventions).
- Prose rules live in [CONTRIBUTING.md](./CONTRIBUTING.md#code-conventions).
- Do not include `Generated by ...` or `Co-Authored-By:` footers in commit
  messages. A configured global hook may strip them; do not rely on it.

### Code ordering

ESLint enforces the class and interface group order through
`@typescript-eslint/member-ordering`. The general manual ordering rules
(step-down order, module-level declarations, dependency-object fields, and
positional parameters) live in
[CONTRIBUTING.md](./CONTRIBUTING.md#code-conventions). Apply both the enforced
group order and the manual conventions when adding or moving code, and do not
reorder untouched code to satisfy them.

The field source-order and override rules below stay here because human
contributors are unlikely to reorder existing fields, while agents may.

- Class groups: index signatures; static fields and static blocks; instance and
  abstract fields; constructor; static methods; instance and abstract methods;
  getters, setters, and auto-accessors. Keep overload signatures adjacent.
- Interfaces and type literals: index signatures, fields, construct signatures,
  then methods.
- Fields keep source order within the static and instance groups. Do not reorder
  initialized fields or static blocks. Overrides keep the base class order.

See `eslint.config.js` for the exact member types, and `Title`, `CacheEntry`,
and `ApiClientDeps` for the data-class and dependency-object patterns.

## Testing

Testing conventions live in [CONTRIBUTING.md](./CONTRIBUTING.md#testing). Agents
must also:

- Do not test what TypeScript already enforces, such as interface shapes, field
  types, or trivial getter and method existence.
- Do not duplicate coverage across tests or layers; each behavior has one test
  that proves it.
- Do not add a test for a trivial accessor only to raise coverage.

## GitHub

### Issue and PR titles and bodies

Follow [CONTRIBUTING.md](./CONTRIBUTING.md#issue-and-pr-titles-and-bodies) for
the title and body rules. The issue and pull request templates in
[`.github/`](.github/) add the per-template shape. Bug reports use an issue
form, which only renders on the web: `gh issue create --template` cannot read
it, so write a body matching the form's fields and pass it with `--body-file`.
The enhancement and PR templates are Markdown; `gh` can start from one with
`--template`, but that flag cannot combine with `--body-file`, so write a filled
copy to a file and pass `--body-file`.

- Do not cite a plan, review, scratch note, or committed design spec as context;
  restate the relevant point in the body.

### CI and required checks

- The `merge-gate` job in `.github/workflows/ci.yml` aggregates the required CI
  jobs. The `Protect main` ruleset also requires `dependency-review`,
  `semantic-pull-request`, and CodeQL; CodeQL is GitHub-managed. `merge-gate`
  covers the jobs in `ci.yml`; run `npm run check:full` locally to match them.
- The `Semantic Pull Request` workflow is a required check and runs on `opened`,
  `reopened`, `edited`, and `synchronize`. It uses the action's default
  Conventional Commits types; the title rules are in
  [CONTRIBUTING.md](./CONTRIBUTING.md#pull-request-process).
- Workflows read Node from `.nvmrc`. CI and nightly use the composite action in
  `.github/actions/setup` (referenced as `$/.github/actions/setup`), which also
  runs `npm ci --ignore-scripts --no-audit`; the audit gate is `npm run audit`
  in `lint-and-audit`. Publish workflows keep inline setup because they check
  out released tags that may predate the action; update-store-description keeps
  inline setup because it only needs Node and does not install dependencies.
  release-please uses the composite action with `cache-mode: none` so a release
  build cannot read a cache a pull request can write.

### Releases

release-please runs on pushes to `main`. It authenticates with a short-lived
installation access token for the GitHub App installed on this repository
(`RELEASE_APP_ID` and `RELEASE_APP_PRIVATE_KEY`), not `GITHUB_TOKEN`, so CI runs
automatically on its release PR. It cuts the release as a draft so the same
workflow can build the distribution artifacts, attach them with
`gh release upload`, and then finalize the release with
`gh release edit --draft=false`. Publishing to the Chrome Web Store and Firefox
Add-ons is a separate manual step: `.github/workflows/publish-to-stores.yml` is
`workflow_dispatch` only and downloads the attached assets for the chosen tag.
Greasy Fork is updated by the repository's GitHub `release` webhook, and the
workflow's `publish-greasyfork` job verifies that the listing serves the
released version.

A failed release build is not retried. Delete only the draft GitHub Release and
roll forward with the next version; `v*` tags are immutable, so do not change
the tag ruleset. See
[docs/STORE_PUBLISHING.md](./docs/STORE_PUBLISHING.md#recovering-a-failed-release-build)
for the recovery procedure.

## Where to look

- `package.json`: scripts and `lint-staged` globs.
- `eslint.config.js`: lint, TypeScript, JSDoc, header, and member-order rules.
- `rollup.config.js`: build targets, manifest injection, and icon generation.
- `vitest.config.js`, `vitest.integration.config.js`: test environment and
  coverage.
- `src/core/`: business logic and orchestration.
- `src/platform/`: the `adapter.ts` contract and both platform implementations.
- `src/targets/`: entry points, the fetch proxy, manifests, and background
  scripts.
- `tests/`: `unit/`, `ui/`, `fixtures/`, `helpers/`, `mocks/`, `integration/`.
- `src/core/constants.ts`, `src/core/rate-limits.ts`: timing and rate-limit
  values.
- `src/core/config/config-fields.ts`: the settings source of truth.
- `src/core/migrations.ts`: persisted-data migrations.
- `src/core/domains.ts`: allowed external hosts.
- `.github/`: templates and workflows.
- [`CONTRIBUTING.md`](CONTRIBUTING.md),
  [`docs/STORE_PUBLISHING.md`](docs/STORE_PUBLISHING.md): contributor and
  store-publishing guidance.

## Chromium debugging

Attach Chrome DevTools CLI to Chromium launched from the repository root with a
persistent profile:

```bash
chromium --remote-debugging-port=9222 --user-data-dir="$PWD/.chromium-debug-profile"
```

Reuse that profile. Do not use fresh or temporary user-data directories.
