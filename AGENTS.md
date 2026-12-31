# AGENTS.md

Guide for agents working in this fork. The README is upstream's and is not changed here.

## What this repository is

A fork of `dapr/docs` (the Dapr documentation, a Hugo site) that dapr-cn uses to publish the Chinese translation and to prepare upstream pull requests.

- Workflow form: `local-hub-source-fork`.
- `origin`: `dapr-cn/fork-docs` on the local hub. Commits and pushes go here.
- `upstream`: `dapr/docs` on GitHub. Fetch from it; never push to it.
- Default branch: `origin/v1.17` (read from `origin/HEAD`). The checked-out branch can be a version branch such as `translations-v1.19`; check with `git branch --show-current` before committing.

To bring upstream changes in: fetch `upstream`, merge into the current branch, then push to `origin`. Do not rebase history that is already on the hub. Do not force-push.

## Layout

| Path | Content |
| --- | --- |
| `hugo.yaml` | Hugo configuration; `version_menu` (currently `v1.19 (latest)`) is read by the v1.19 deploy workflow as its gate |
| `daprdocs/` | The Hugo site: `content`, `layouts`, `data`, `static`, `assets`, `archetypes`, `staticwebapp.config.json` |
| `sdkdocs/` | SDK documentation per language (and `pluggable-components/`), mounted into the site by `module.mounts` in `hugo.yaml` |
| `scripts/` | Shell scripts for tabpane formatting, backup-file cleanup and devcontainer setup |
| `translations/docs-zh` | Submodule of `dapr/docs-zh`, pinned to a commit |
| `diagrams/` | Diagram export and measurement scripts with their `*.test.mjs` |
| `skills/vector-2d-diagrams/` | Diagram skill (its `*.test.mjs` files run under `test:diagrams`) |
| `tests/` | Playwright specs: layout, diagrams, images, fonts, the Dapr University card |
| `.hagicode/` | HagiCode declarations: `project.yaml` (workflow `local-hub-source-fork`, Skill Kits) and `kit.yaml` (the fixed scan Skill Kit name `dapr-cn:fork-docs`; keep it stable, because a repository loads the Kit by this name) |
| `.github/workflows/` | CI (see below) |

`daprdocs/public` is build output and is ignored by git.

## Commands

Run `npm install` first (it is not part of any command below; do not run it just to read the repository). The pinned Hugo is `hugo-extended` 0.147.8 in `devDependencies`.

- `npm run build`, `npm run build:production`, `npm run build:preview`: Hugo build.
- `npm run serve`: local server with the site rendered in memory.
- `npm run test:diagrams`: `node --test` over `diagrams/**` and `skills/**`.
- `npm run test:layout`: Playwright layout tests (`test:layout:ui` opens the UI runner).
- `npm run export:diagrams`, `npm run export:pngs`, `npm run check:pngs`: diagram exports.

Traps:

- `npm test` (and `npm run check:links`) does not check anything: it only prints `IMPLEMENTATION PENDING for check-links`. Use `test:diagrams` and `test:layout` instead.
- `package.json`'s `version` (1.15) is not the docs version. The current version is in `hugo.yaml`.
- `.gitmodules` says `branch = v1.0_content`, which is stale. The submodule is pinned by commit, and `git submodule status` shows it at a `v1.19_content` commit. Do not change `.gitmodules` without asking.

## Translation submodule and upstream PRs

`translations/docs-zh` is the Chinese translation. The `dapr-docs-upstream-pr` skill in `dapr-cn/agent-skills` moves its pointer to a pushed commit (`upstreamPr.forkDocs.submodulePath` in `release.yaml`) and prepares the pull request from this repository. That skill confirms each push and each PR creation separately. Do not move the submodule pointer by hand.

## CI

- `.github/workflows/website-v1-19.yml` and `website-root.yml` (Azure Static Web App) run on pushes and pull requests to `v1.19`. A push to `v1.19` can deploy.
- `layout_tests.yaml` runs on pushes to any `v*` branch. `link_validation.yaml` runs on `v*` branches and tags.
- The other workflows in `.github/workflows/` (for example `dapr-automerge.yml`, `backport.yaml`, `stale-pr-monitor.yml`) are not part of the translation flow. Do not change them without asking.
