# Project status — living handover

**Last updated:** 1 January 2027 • **Branch:** `develop` • **Next pass:** FIG-14 (acceptance and refinement)

Start here when resuming the project in a new chat, Codex session or other agent. This document is a snapshot of current decisions, evidence and open work, not a substitute for the actual Git history, implementation or machine state. Read [AGENTS.md](../AGENTS.md) first and verify the current remote branch before editing. Use the [documentation index](README.md) for authoritative detailed guides. Do not depend on a previous conversation.

## 1. Mission and operator preferences

- Build a professional, tablet-first CNC milling HMI for FluidNC on ESP32, based on the existing FigUI fork, serving the interface directly over the local network without a dedicated PC for normal operation.
- The intended machine is the operator's 6040 router used for milling, transitioning from a Mach3-based controller. Exact current wiring, configuration, installed firmware and physical acceptance must be confirmed by the operator. Earlier ESP32 bench work used FluidNC 4.1.1; that is not proof of the current machine configuration.
- Retain FigUI's functional depth, controller integration, existing adaptive layouts, configuration and plugins. Use the operator's own earlier CNC/UI v0.1.32 design as visual inspiration: integrated tab bar, horizontal DRO, blue-grey panels, amber selection, meaningful graphical cards rather than routine dropdowns, consistent alignment, spacing, sizing and states. Every visual element should have a purpose.
- Normal landscape workflow should fit the available viewport without page scrolling, pinching/zooming or unintended selection/drag. Keep touch controls usable and preserve text editing where appropriate. Separate workpiece Setup from firmware Settings; follow [Revision 3 style guide](UI-STYLE-GUIDE.md) rather than rediscovering design from old screenshots.

## 2. Current baseline and operator feedback

| Milestone | Status |
| --- | --- |
| FIG-10P | Approved redesign plan, planning commit `b8a434e2bceadb8cab405b837588c8e2eb2b0338`. |
| FIG-11–13 | Implemented and combined as FIG-13, runtime source commit `ebeaee825db4fcbfc2a81c1097323232c5204409`. |
| FIG-09A | Previously accepted runtime and exact rollback; source commit `c9a94a0dcc278769d5d2c770bdb81bab413e2f30`. |
| FIG-13 | Latest delivered development candidate; not stable or physically accepted. |
| FIG-14 | Next: acceptance, targeted corrections and reference-device validation, not a new feature expansion. |

On 1 January 2027, the operator reported that the FIG-13 screenshots look excellent and that the revised layout is preferred. **Only screenshots had been reviewed:** no FIG-13 physical iPad or controller test had been reported. Do not equate visual approval with operational acceptance or assume which gzip is presently installed. No stable release has been declared.

The current eight-tab order is Run | Setup | Probing | Tools | Operations | Files | Diagnostics | Settings. Setup integrates jogging and direct reference/zero, position, work-offset and MDI tasks. Six probe families expose the eleven existing supported cycles; seven illustrated Operations cards preserve the actual CAM engine and explicit reviewed Run handoff. See the [FIG-13 report](FORK-PASS-FIG-13.md) for the exact implemented scope, design decisions and limits.

## 3. Primary target device and design validation

The operator intends to use a dedicated **7th-generation iPad** (model to be confirmed on the physical device), 10.2-inch Retina display, landscape. Expected native display resolution 2160 × 1620, device pixel ratio 2, nominal CSS screen 1080 × 810, aspect ratio 4:3. Safari/browser chrome, keyboard, orientation and display settings can reduce the actual visible viewport. Do not treat the hardware pixels as the CSS viewport.

- FIG-13 passed desktop Chromium demo layout audits at 1024×650, 1024×768, 1180×820 and 1366×1024 CSS px. The specific 1080×810 reference size, Retina DPR 2 capture and real iPad/WebKit acceptance were not performed.
- FIG-14 should add 1080×810 as the primary reference audit, capture full-size 2160×1620 screenshots using DPR 2, verify reduced-height landscape views and retained fallback layouts, and assess actual Safari visual viewport, touch/keyboard, zoom, rendering responsiveness and 3D viewer behavior.
- An emulated viewport or WebKit desktop run can establish useful evidence but is not a physical iPad acceptance result. Record actual viewport and test mode. Keep lower-resolution regression coverage.

## 4. Verified candidate and retrieval

| Artifact | Size | SHA-256 |
| --- | ---: | --- |
| FIG-13 `index.html.gz` | 175,239 bytes | `0afb1aa76190f5c2196d54e719089c3f535cc694e5229f190349b970dae5830b` |
| Exact FIG-09A rollback gzip | 172,318 bytes | `55a6595f7c35d23950f446bc6f3b6e26027a46ecd8fab255f3539f21724c869d` |

Candidate delivered as `FigUI-FIG-13-ESP32.zip` with exact rollback, notes and checksums. Visual evidence delivered as `FigUI-FIG-13-UI-screenshots.zip` (demo and packed-fixture screenshots, not real hardware). These are in the operator's saved files/archive **outside the Git repository**; keep independent copies before deleting chat history. If unavailable in a new session, ask the operator to provide the exact archive; do not claim a rebuilt gzip is byte-identical. The earlier user-owned CNC/UI v0.1.32 Run, Setup and Probing references were supplied as screenshots (`01-run.webp`, `02-setup.webp`, `03-probing.webp`); the current style guide records the design even if these external references are unavailable. Do not commit private archives or machine configuration.

Use [Deployment](DEPLOYMENT.md) for provenance, installation and rollback. The final deployable file is `dist/index.html.gz`, not the ordinary expanded or demo HTML. On Windows, the root `build-deployment.bat` pulls and builds from clean `develop`, preserves generated versions and verifies the result. No automatic upload or new GitHub release is authorized. Documentation-only work does not change candidate identity or require a new binary.

## 5. Evidence and open technical work

**Verified during FIG-13:** full `npm test` (57 discovered files), TypeScript, strict localization, ESP32 build, gzip integrity, six actual packed-controller fixture scenarios (including unconfigured/conflicting capability, toolsetter-only and synthetic six-axis), all eleven probe selections and all seven CAM choices/stages, eight-tab demo bounds at the four existing widths/heights, reviewed file/CAM-to-Run handoff without starting motion. Node 24.24.0 / npm 11.21.3; gzip 171.1 KiB of 178 KiB budget. Reuse `scripts/smoke-workspace.mjs` and `scripts/audit-workspace-demo.mjs` as documented in [Development](DEVELOPMENT.md).

**Not verified / known limitations:** real FluidNC and iPad commissioning, physical jog release, probe contact/retract/offset behavior, hold/abort, physical interlocks, limits and spindle, expanded active/stale/disconnected/ATC/recovery combinations, long translated/RTL labels, keyboard/focus, additional-axis states, original fallback layouts and plugins in browsers. New strings have English fallbacks where translations are not reviewed. Native Windows one-click execution and optional Python/robot tests were not independently run. Earlier simulated corner and boss-centre probing routines were intentionally not introduced; no claims of new physical capability. See the full [FIG-13 report](FORK-PASS-FIG-13.md).

**Deferred beyond FIG-14:** fork-specific release/locale/Studio/plugin distribution, deeper recovery/performance and other operator-driven features. Upstream downloads are not valid fork upgrades. Do not silently introduce new algorithms or protocols; retain the existing safety gates, functionality and GPL attribution.

## 6. Next pass — FIG-14

| Priority | Acceptance evidence |
| --- | --- |
| Reference-device layout | 1080×810 CSS with DPR 2 screenshots of all eight tabs, compact browser-height cases, no clipped controls or normal landscape page overflow; keep existing regression sizes. |
| Browser and interaction | WebKit/Safari where available; confirm touch, numeric input, focus, zoom/scroll behavior and viewer responsiveness. Record what requires the physical iPad. |
| Controller-state regression | Isolated packed mock tests for stale/disconnected, alarms, busy/ATC, active/held job, probe capability, reconnect/recovery; no unintended motion/configuration from navigation or previews. |
| Operator feedback and actual hardware | Gather actual iPad/ESP32 observations and resolve confirmed defects. Supervised manual acceptance only, following [deployment checklist](DEPLOYMENT.md#controller-acceptance). If physical hardware unavailable, explicitly leave those gates pending. |
| Delivery | Full relevant tests, ESP32 build and checksum on runtime changes, exact FIG-09A rollback retained, review size budget and updated screenshots/report; no stable declaration without operator acceptance and no silent feature loss. |

Do not run automated tests against the physical controller or dispatch physical motion/reset/flash/configuration commands. Follow the machine boundaries in [AGENTS.md](../AGENTS.md). No new feature pass should be presumed approved solely from a handover note.

## 7. Maintaining this file

Update this document at the end of every development pass and when the operator establishes a new decision, device target or test result. Keep current facts concise; link detailed historical reports, changelog and design specifications rather than duplicating them. Record source commit/pass, previously accepted rollback, actual deployment/acceptance status, exact candidate/artifact identities, outcome of tests and skipped checks, operator feedback, priorities/blockers and next-pass acceptance criteria. Distinguish reported and verified evidence. Leave undocumented/unknown details marked as such; do not rewrite history or claim stable if pending. When the status update is docs-only, refer to the last runtime commit rather than inventing a new build.

A new session can be started with: “Read `AGENTS.md` and `docs/PROJECT-STATUS.md` on `develop` in Adam18241/FigUI, verify the current branch/source, then continue the next planned pass within the recorded scope and validation gates.”
