# FIG-10 — Repository housekeeping and documentation

Date: 31 December 2026. Baseline `develop` commit `c9a94a0dcc278769d5d2c770bdb81bab413e2f30` (FIG-09A).

## Scope

The operator accepted the FIG-09A interface and requested repository housekeeping, up-to-date documentation, a comprehensive style guide and instructions for future agentic development. This pass is deliberately maintenance-only; the existing runtime, version metadata, firmware, assets, release workflows and dependency lockfile remain unchanged.

- Root README now describes the actual DarkScreen fork, selection of preferences, seven workspaces, local build and manual upload.
- Root AGENTS.md and changelog establish branch, scope, verification, safety, review and pass reporting discipline.
- A documentation index identifies the current operator, architecture, development, deployment and UI standards. The style guide supersedes older accumulated design rules with measured implementation tokens, cross-workspace behavior, accessibility and validation requirements.
- Targeted ignore rules keep local test outputs, Python caches, logs and secret overrides out of source control. Historical notes, upstream screenshots, plugin guide, existing assets, upstream contribution expectations and license are retained rather than deleted.
- The isolated packed WebUI smoke harness (`scripts/smoke-workspace.mjs`) is now reusable without adding Playwright to application dependencies or the default test suite. HTTP/WS traffic is intercepted, no connection to a real machine is permitted, and unexpected controller commands fail the test.

## Verification

- Read the exact baseline Git tree and compared reconstructed local tracked source bytes with remote blob IDs. Normalized the extra EOF line feed introduced by the earlier file retrieval for 179 files locally; 83 were already exact, and 80 files absent from the test workspace (unrelated to required runtime source/tests) were preserved in the repository base tree. No differing tracked runtime source bytes after normalization/build. The remote tree remains the authoritative source; no normalization changes are submitted.
- Node v24.24.0, npm v11.21.3. `npm test`: all 56 discovered test files plus WebUI startup/recovery, resource loading and strict localization checks passed.
- `npm run build:esp32`: passed (including TypeScript and packer); `gzip -t dist/index.html.gz`: passed. Rebuilt from exact baseline source: **172,276 bytes (168.2 KiB)**, SHA-256 `23e7e20badb6745c9bbc7e851fa375a6d862724957adf71dde91334212065225`. This verification build is 42 bytes smaller than the delivered FIG-09A artifact. Earlier local retrieval differed by trailing newlines; Studio's build ID hashes exact source/catalog bytes. Do not call this a bit-identical rebuild or use it to silently replace the previous deployment.
- `node --check scripts/smoke-workspace.mjs`: passed. Ran optional Chromium/Playwright smoke against the rebuilt gzip, not demo: all five scenarios (no I/O, conflicting capability, config fallback, toolsetter-only, startup report) passed. No unapproved controller request, probe motion or page error. Two no-I/O viewport checks at 1180×820 and 1024×650; no measured panel overflow. Tool Setup → Z reference handoff checked with no execution.
- Current guidance relative paths and internal heading links checked against the baseline tree and proposed additions. No production code/lockfile edit. Optional Python tests and fresh full visual audit of all tabs were not rerun; prior FIG-09/09A evidence remains in its own pass. Actual iPad Safari, physical probing and machine acceptance still require supervised operator verification.

## Deployment and decisions

Keep **the exact previously delivered FIG-09A package** as the current recommended deployment (172,318 bytes, SHA-256 `55a6595f7c35d23950f446bc6f3b6e26027a46ecd8fab255f3539f21724c869d`), with FIG-09 rollback archived. No new deployment package, tag or release created; no GitHub Actions run requested and no physical ESP32/configuration operation performed. Docs-only changes should not require the operator to upload anything.

Inherited About update, language download, Config Studio and plugin URLs still reference upstream. These are documented in [Deployment](DEPLOYMENT.md#upstream-release-and-config-studio-boundary); automated replacement of this fork must not be mistaken for a fork update. A future isolated release/asset distribution pass requires its own scope and verification. No unsupported fixes or functional changes in FIG-10.

The current guides are now the source of design/development standards; historical pass records are kept for original context.
