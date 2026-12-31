# Development and contribution guide

## Setup

Work against the fork's `develop` branch. Match the current Node 24 build workflow and npm lockfile.

```sh
git clone https://github.com/Adam18241/FigUI.git
cd FigUI
git switch develop
git status --short
git pull --ff-only
npm ci
```

On a user-owned checkout do not pull over uncommitted changes. If changing an existing branch, check its expected remote head and use a topic branch or worktree as needed. Keep the branch's upstream/main history, third-party license, lockfile and original functionality. Do not force-push or accidentally open a pull request against upstream.

## Local modes

| Command | Purpose |
| --- | --- |
| `npm run dev -- --host 127.0.0.1 --mode demo` | Simulator for day-to-day UI changes. Open the Vite URL (demo base `/FigUI/`). Explicit demo mode sets `VITE_DEMO_MODE=true`. |
| `npm run dev -- --host 127.0.0.1` | Normal controller-backed development server; use isolated simulated/mock controller setup, not live workshop hardware for automated testing. |
| `npm run build` | TypeScript check and ordinary web bundle. Not the production ESP32 upload. |
| `npm run build:demo` | Compile simulator for browser/aesthetic tests. |
| `npm run build:studio` | Build enabled-language standalone Config Studio assets under `dist/config-studio/<build-id>/`; inspect output/build IDs separately. |
| `npm run build:esp32` | Type check, bundle, pack and compress single-file embedded WebUI. Final output `dist/index.html.gz`. |
| `npm run preview` | Vite preview of ordinary/demo build. Not a substitute for packed fixture test. |
| `npm test` | Discovered tests and dedicated WebUI/resource/i18n checks. |
| `npm run test:config`, `npm run test:studio` | Targeted configuration/Studio contract tests. |
| `npm run test:pack`, `npm run test:i18n-coverage` | Embedded packing and strict localization checks. |

For a Windows one-click update, test, build and archive workflow, use [`build-deployment.bat`](../build-deployment.bat). It is documented in [Deployment](DEPLOYMENT.md#windows-one-click-build); its portable helper has a local Git fixture regression test.

Only run one build writing `dist/` at a time. Preserve a known-good gzip outside `dist/` before rebuilding. Do not send dev/demo artifacts to FluidNC. `npm test` discovers `scripts/test-*.ts` and `scripts/test-*.mjs` via `scripts/run-tests.mjs`, with extra WebUI/resources/strict i18n commands in package.json. Optional Python simulator and robot-workspace tests are separate; run relevant ones with prerequisites and record if skipped. See [package.json](../package.json) for other named commands.

## Code and UI quality

The FIG-13 candidate combines FIG-11, FIG-12 and FIG-13. Read the [roadmap](ROADMAP.md), [implementation plan](UI-REDESIGN-PLAN.md), [UI guide](UI-STYLE-GUIDE.md) and [stage report](FORK-PASS-FIG-13.md). Preserve the FIG-09A functional floor and exact approved rollback; close outstanding acceptance in FIG-14.

Retain the upstream contribution standard: humans remain responsible for reading, understanding and reviewing every submitted change, including AI-generated code. Explain the behavior, scope, safety and verification; do not submit code you cannot explain or flood upstream with agent-generated pull requests. Focus on one reviewed improvement at a time.

- Read [AGENTS.md](../AGENTS.md), current [architecture](ARCHITECTURE.md) and [style guide](UI-STYLE-GUIDE.md). Work on a bounded, approved scope and retain useful upstream features.
- Reuse explicit types, stores, derived selectors, existing numeric parsers, unit conversion and state guards. Pure helpers and isolated fixture tests are preferable to duplicated conditionals. Keep lifecycle, reconnection, job ownership and acknowledgement paths intact.
- Bundle size is a first-class constraint. Compare before/after gzip bytes with matching Node/npm and each revision’s lockfile. Reuse repeated controls, diagrams and pure helpers where measurement justifies it; choose optional plugins for specialized features. Import splitting alone does not shrink an inlined single-file ESP32 build. Do not remove safeguards to save bytes.
- Do not add dependencies to solve trivial styling, icon or validation needs. Build uses Vite aliases to React-compatible Preact and generated local icon subset. Add required icon imports through the existing process; `scripts/generate-icons.mjs` runs during app builds. Don't manually rewrite generated icons.
- CSS uses Tailwind and shared theme/workspace tokens in `src/index.css`. Preserved component class prefixes `ds-`, `btn-`, `hl-`, `resize-handle`, `studio-`, `probe-step-`, `lucide` and named theme classes have special handling in the Vite mangler. Changes to the packer/class generation require actual packed UI validation.
- Avoid broad autoformatting or file renames that add noise, especially locale catalogs and generated files. Preserve CRLF/LF provenance when comparing hashes. Don't commit generated `dist`, node_modules, temporary test screenshots, browser data, local machine configs, secrets or verbose logs. Store deliberate visual references/releases separately with provenance.
- Keep the plugin host and resource-loading contracts intact; see [plugin authoring](../plugins/PLUGIN_GUIDE.md). Keep original layouts working when changing shared components.

### Localization

Use the existing translation helpers (including `uiText`/its alias and `formatUi`), stable strings/keys and catalog conventions. Preserve interpolation placeholders, units, plural variants and language identifiers (e.g. `zh-Hans`), not only English. The enabled list is in `locales/languages.json`; validate the catalogs, not a hardcoded list. English fallback is acceptable where intentionally documented, but not a claim of reviewed translation.

Translations are machine-assisted and require linguistic and in-context review. Build a specific language using `VITE_FIGUI_LOCALE` according to the active shell:

```sh
VITE_FIGUI_LOCALE=en npm run build:esp32
```

```powershell
$env:VITE_FIGUI_LOCALE = "en"
npm run build:esp32
Remove-Item Env:VITE_FIGUI_LOCALE
```

Check long labels, wrapping, specificity of warnings, decimal handling, and actual CSS viewports. Do not use the on-device language installer to test the fork: inherited firmware downloads reference upstream.

## Validation matrix

| Change type | Checks |
| --- | --- |
| Documentation only | Link/path review, source/diff integrity; full suite and embedded build when feasible, no automatic new deployment. |
| Commands, stores, job/probe/jog | Targeted unit/fixture tests: normal, denied, stale state, startup, alarm, busy/job/ATC, hold, interrupted/reconnect, changing evidence at action time. Validate no motion in test. |
| UI | Review all eight target workspaces/stages at reference sizes, horizontal DRO Work/Machine/Both and multi-axis/long labels, original fallbacks; keyboard, touch, status and focus; test with production pack plus controller fixture. |
| Graphical selection and navigation | Direct card/family/axis/stage mapping, every existing 11 probe cycles and seven CAM generators, retained draft/presets, disabled/unsupported states, no commands on selection, and no lost feature access. |
| Operations/tools/resources | Validate boundaries and invalid input, draft/preset/cache persistence, provenance, handoff, no implicit execution and disconnect handling. |
| Config/transport/plugins | Existing tests plus impacted contract, failure/retry/recovery, original layouts and safe command restrictions. |
| All runtime changes | Full suite, ESP32 build, gzip integrity, bundle comparison and packed boot. Physical verification is an Operator acceptance item, not a simulator result. |

### Packed UI browser smoke test

The FIG-09A missing Probing tab was observable on a real FluidNC deployment but not in demo. Test the actual gzip against an isolated mocked HTTP/WebSocket controller, not just the simulator. The optional [smoke-workspace.mjs](../scripts/smoke-workspace.mjs) harness exercises five capability scenarios (unconfigured, conflicting, configuration-only, toolsetter-only, startup report only) plus a synthetic six-axis response in Chromium. It verifies tab availability, all 11 supported cycles in general-probe scenarios, disabled/enabled action state, compact layout, read-only DRO/subtab selection and tool setup handoff without clicking Run or connecting a controller. It rejects external network requests from its fixture context. The test is deliberately separate from `npm test`; Playwright is not a production dependency.

After `npm run build:esp32`, with Playwright/Chromium available in an isolated dev tooling environment:

```sh
node scripts/smoke-workspace.mjs
```

If Playwright is installed outside this repository, set `FIGUI_PLAYWRIGHT_MODULE` to its absolute JavaScript module path. If needed, set `FIGUI_CHROMIUM_EXECUTABLE` to a provisioned Chromium executable and `FIGUI_CHROMIUM_ARGS` to a JSON array of additional launch arguments. The default artifact path is `dist/index.html.gz`; override using the first script argument. The optional `FIGUI_SMOKE_SCREENSHOTS=1` writes screenshots under ignored `artifacts/workspace-smoke/`. Run from the repo root. A successful Chromium fixture is not a real FluidNC, Safari, electrical, motion or full-browser acceptance test.

### Demo workspace browser audit

With the same Playwright environment as the packed test, run:

```sh
npx vite build --mode demo --outDir artifacts/workspace-demo --emptyOutDir
node scripts/audit-workspace-demo.mjs
```

The [audit script](../scripts/audit-workspace-demo.mjs) visits the eight primary workspaces, four target landscape sizes, Setup tasks/DRO modes, every probe family/direction and every CAM kind/stage. It asserts measured panel bounds and no JavaScript page errors, then verifies a demo file and a reviewed CAM-to-Run handoff without running motion. Set `FIGUI_SMOKE_SCREENSHOTS=1` to capture its screenshots. It blocks external network requests and all WebSockets. Visual review of actual screenshots and physical iPad/controller acceptance remain separate.

### Manual visual/review procedure

Record exact commit and artifact SHA, browser/viewport, scenario and the presence of mock/demo/controller. Follow the [style guide checklist](UI-STYLE-GUIDE.md#7-review-and-test-checklist) at all reference sizes (the intended iPad's 1080×810 at DPR 2 is the primary target; extend the automated audit in FIG-14 as recorded in [Project status](PROJECT-STATUS.md)). Check all affected stages/actions, overflow, tab order, long content, selected/focus/disabled and error states. Capture current screenshots instead of republishing upstream or historical ones. Review diagnostic/action correspondence and safe state changes. Document untested real-device scenarios for the operator.

## Git and pass completion

1. Establish scope and baseline head; capture baseline verification first where useful.
2. Make coherent code/doc/test edits, then inspect all changed files and generated outputs. Keep `.gitignore` precise.
3. Run required checks locally. CI workflow `bundle-size.yml` is a bundle review gate on relevant PRs, not evidence of a complete test or physical acceptance. Prefer local execution to consume no Actions minutes; don't change workflows or publish releases without approval.
4. Record a concise versioned `docs/FORK-PASS-FIG-xx.md` and [changelog](../CHANGELOG.md), with actual pass results and limits. Update current guide(s) only when standards or behavior change. Compare size/hash against the known-good deployment where applicable.
5. Confirm branch head and intended diff before committing/pushing or opening a fork PR. No forced updates. Update the latest deployment package and retain exact versioned rollback only for an approved runtime release. Documentation-only passes do not supersede a verified binary.

See [Deployment](DEPLOYMENT.md) for the packaging contract and release constraints.
