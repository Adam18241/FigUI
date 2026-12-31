# Agent instructions — FigUI DarkScreen fork

These instructions apply to the whole repository. Follow more specific directory instructions if present. Read the task and confirm the current source before making changes.

## Mission and scope

- Preserve a dependable, professional, tablet-first milling HMI that runs directly on FluidNC's ESP32. An operator should not need to zoom, scroll around the normal landscape workspace, or navigate a desktop application's dense controls.
- FIG-09A is the previously tested deployment and exact rollback. FIG-10P records the operator-approved CNC/UI-inspired design; the FIG-13 development candidate implements the combined FIG-11–13 structural redesign. Read the [roadmap](docs/ROADMAP.md), [implementation plan](docs/UI-REDESIGN-PLAN.md) and [candidate report](docs/FORK-PASS-FIG-13.md). Do not describe desktop fixture results as real controller/iPad acceptance or redesign outside the agreed scope.
- Keep upstream controller functionality, original adaptive layouts, localization, plugins, and configuration editor compatibility unless an explicitly scoped change requires otherwise.
- A pass must provide a small, understandable, testable improvement. Do not add dependencies, settings, tabs, generated assets, or decorative UI without a clear operator/developer need.

## Before editing

1. Read [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md) first for the latest handover, operator feedback, reference hardware and next-pass scope. Then read [docs/README.md](docs/README.md), [roadmap](docs/ROADMAP.md), [UI redesign plan](docs/UI-REDESIGN-PLAN.md), [CHANGELOG.md](CHANGELOG.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the relevant pass report. For any visible change, read [docs/UI-STYLE-GUIDE.md](docs/UI-STYLE-GUIDE.md) (Revision 3 house standard).
2. Inspect Git status, current branch, head SHA and remote head. Use `develop` as the integration branch. Preserve user changes and work in an isolated branch/worktree when needed. If using a file connector rather than a checkout, obtain the exact base tree, preserve unchanged blobs and verify the resulting diff. Never overwrite unrelated work or force-push.
3. Reproduce the problem against the current code. Establish what is confirmed, inferred, and still hardware-dependent. Identify affected stores, state gates, firmware commands, translations, other layouts and ESP32 output.
4. Keep scope explicit: plan the smallest complete solution, include regressions and evidence, and escalate uncertain behavior or conflicting requirements rather than guessing.

## Non-negotiable machine boundaries

- **Never** connect an automated test to real hardware or send physical motion, spindle, probing, homing, reset, flash, offset, or machine-configuration commands to a real controller. Use demo, isolated mocks or an explicitly configured bench harness. No real machine actions without separate human authorization and supervision.
- Controller status, connection freshness, running-job ownership, ATC, alarm/hold/reset state and reported capability are authoritative. Do not bypass guards to make an action appear available. Recheck safety conditions at the handler, not just when the component renders. Unknown or stale state must not imply safe permission.
- Preserve existing jog release/cancel/watchdog behavior, hold/abort semantics, sender acknowledgements, job ownership, reconnect recovery, ATC and probe sequencing. Distinguish firmware acknowledgement, reported contact, commanded position, and actual completion.
- Always show DarkScreen Probing navigation, even if no probe is reported. The graphical six-family picker must map to all 11 exact existing cycle IDs (see plan). Do not invent or label existing cycles as simulated corner/boss routines; do not run on family/direction selection. Never fabricate the pin, electrical status or contact data. Explicit unassigned or conflicting capability evidence fails closed; toolsetter-only is Z-surface only. See `probeCapabilities.ts`.
- Keep Operations generation/preview, tool records and configuration read views free of implicit controller writes or motion. A frame is motion, not simulation; loading G-code is not starting it; local tool records are not compensation or installed-tool proof.
- A physical emergency stop and supervised acceptance remain necessary. Do not describe simulation, mocked status or unit tests as proof of electrical or mechanical safety.

## Implementation standards

- Use existing Preact/React-compatible TypeScript components, Zustand stores, transport, number parsing, unit conversion, and shared state gates; prefer extending one canonical helper to duplicating logic.
- Implement the approved integrated header and horizontal DRO; primary order Run | Setup | Probing | Tools | Operations | Files | Diagnostics | Settings. Setup is workpiece preparation (Jog, Reference & zero, Position, Work offsets, MDI); Settings retains firmware and UI preferences. Reuse existing controllers/guards, preserve every prior feature and adaptive fallback.
- Use amber selection, blue-grey panels, high-contrast readouts, graphical feature selection and direct axis/WCS/stage controls for small fixed choices. Avoid routine dropdowns; reserve them for meaningful long/variable sets or advanced editors. Operations seven actual feature cards preserve generation/review/handoff. Do not fake diagnostics, simulator data or unavailable functions.
- Follow the shared style tokens and component patterns; retain theme and layout independence, 44 px routine targets, visible focus, status semantics and fixed landscape workflow. Avoid one-off CSS, excessive whitespace, decorative badges, new icon packs and unlabelled controls.
- All new user-visible strings need localization coverage using existing helpers and stable keys. Update locale catalogs together; document fallback authorship honestly. Do not manually modify generated icon code.
- Preserve Vite aliases, embedded packer constraints and stable CSS class prefixes. Keep source, fixtures, lockfile, GPL and upstream attribution; don't format/rewrite unrelated files, remove original layouts or delete old pass records. Prefer existing modules and avoid redundant dependencies.
- Review and understand every changed line, including AI-generated code. Do not mass-generate PRs or submit unreviewed changes, particularly to upstream.
- Do not add credentials, controller addresses, private machine configs, browser profiles, build directories or logs to source control. Do not run destructive cleanup on a user workspace. See [.gitignore](.gitignore).

## Validation gates

Use Node 24 and the lockfile from the current checkout; run `npm ci` in a fresh checkout. See [development](docs/DEVELOPMENT.md) for details.

| Gate | Minimum |
| --- | --- |
| All changes | Review the complete diff and relative doc links; run `npm test` where applicable. Record exact commands and outcomes. |
| Runtime changes | Add/extend targeted tests for normal, disabled, disconnected, stale, busy, alarm and reconnect cases relevant to the change; run `npm test` and `npm run build:esp32`. |
| UI changes | Examine demo and **packed production UI** against isolated controller responses. Check all affected states at 1080×810 CSS pixels (primary intended 7th-generation iPad, DPR 2), 1024×650, 1024×768, 1180×820 and 1366×1024 CSS pixels, Work/Machine/Both, multi-axis, long content, fallback and translations. Capture actual screenshots of all eight target tabs; test feature/card routing and handoffs with no unintended motion. |
| Embedded delivery | Gzip integrity, size, SHA-256 and packed startup; review growth >3 KiB or total >178 KiB. Verify version and provenance. |
| Machine acceptance | Record what only an operator can verify on actual FluidNC and iPad Safari; never substitute simulated checks for it. |

FIG-11, FIG-12 and FIG-13 were combined into the FIG-13 candidate. FIG-14 extends acceptance and hardening; close the recorded test gaps, review feature parity, and do not silently drop capabilities or skip release gates. Do not publish a new binary on a docs-only pass. For a runtime release, manually package the current verified gzip and exact previous known-good gzip, with pass number, commit, size and SHA-256; preserve the rollback. Build outputs are ignored. Never silently trigger upstream release/update flows or GitHub Actions; use local validation first. See [deployment](docs/DEPLOYMENT.md).

## Finish a pass

- Update [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md) as the living handover every pass and after new operator decisions; record latest runtime/rollback, feedback, verified vs pending evidence, artifact locations, known issues and next scope. A new session must be able to resume without prior chat. Keep detailed historical evidence in the existing pass reports and changelog.
- Update current documentation/guide when behavior or constraints change, add `docs/FORK-PASS-FIG-xx.md` with scope, verification (including skipped/failed tests), operational limitations, build size/hash and rollback identity as appropriate, and update [CHANGELOG.md](CHANGELOG.md). Keep historical reports historical.
- Verify the branch hasn't moved and review changed paths/line diffs; commit logical changes to the correct branch when authorized. Preserve original upstream/main and never create a production tag/release or deploy hardware silently.
- Summarize what changed and why, exactly what was validated, artifact/commit identity, outstanding issues, user decisions and hardware checks. If anything cannot be completed, say so plainly. A pass isn't complete merely because it builds or looks good in demo.
