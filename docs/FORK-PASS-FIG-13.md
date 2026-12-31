# FIG-13 — CNC/UI-inspired combined workspace development candidate

**Decision date:** 31 December 2026 (operator local date). **Planning checkpoint:** FIG-10P, `b8a434e2bceadb8cab405b837588c8e2eb2b0338`. **Previous accepted operating package:** FIG-09A. **Delivery status:** development candidate for supervised acceptance; not stable, not automatically deployed.

## Implementation

| Approved stage | Delivered presentation |
| --- | --- |
| FIG-11 — shell | Integrated primary header: Run, Setup, Probing, Tools, Operations, Files, Diagnostics, Settings. FluidNC identity, controller state and utility access retained. Horizontal read-only Work/Machine/Both DRO, active WCS and units; compact configured-axis grouping. Blue-grey panels, amber selection, title strips, shared spacing and semantic status. Status footer carries current connection, relevant job/source, modes, tool and input information. |
| FIG-12 — workpiece preparation | Manual jog remains on the left; direct Reference & zero, Position, Work offsets and MDI tasks on the right. Existing home/zero/position handlers and confirmations, current state checks, existing Terminal and G54–G59 actions. Six graphical probe family cards and direct direction/axis controls map to all eleven original cycles. Existing graphic, cycle presets, params, capability evidence, sequencer and active/hold/cancel behavior retained; Z-only toolsetter gating and no-input preview retained. |
| FIG-13 — remaining workspaces | Run has prominent existing viewer, existing cycle-control content integrated in the right panel, actual program identity, feed/spindle values and overrides. Tools keeps reference library, tool setup/spindle/overrides. Operations has seven illustrated feature cards, direct work-offset/cutter-side choices, Geometry/Cutting/Review and the existing reviewed handoff. Compact parameter grids keep the forward action visible. Files/macros/plugins stay grouped; Terminal and controller status are accessible in Diagnostics. Settings opens the existing detailed configuration and preferences. |

No new probe sequence, CAM algorithm, command protocol, automatic tool compensation, simulator contact setting or simulated machine value is introduced. Navigation retains existing internal tab IDs/plugins and alternative layouts; Settings is the existing overlay rather than a new configuration engine. The user's earlier simulated inside/outside corner and boss-centre routines are **not** asserted to be real supported cycles. The Probing result area shows actual last reported contact, not invented multi-contact history. Existing Run viewer tool-colour palette is unchanged; Operations cut paths use the informational colour.

New labels are keyed in all 16 catalogs. New strings use English fallback where a human translation is not available; localized review is not complete.

## Verification and reproducibility

- Full repository `npm test`: 57 discovered files plus WebUI startup/recovery, resource/viewer tests, and strict localization coverage. TypeScript compilation and the ESP32 build pass. Node 24.24.0, npm 11.21.3; Vite demo build also passes (non-fatal ordinary large-chunk advisory).
- Actual compressed production WebUI tested in isolated Chromium with intercepted HTTP/WebSocket fixtures: no I/O, contradictory probe evidence, reported configuration fallback, toolsetter-only, startup-report-only and synthetic six-axis. Tab visible in all; all 11 probe cycles selectable with general-probe evidence, Z-only on toolsetter-only, no unsupported action enabled. Read-only selection/navigation and Tool setup → Z handoff send no motion/configuration commands. Six-axis compact reference/DRO checked. Reproduce with `scripts/smoke-workspace.mjs`; no live controller was contacted.
- Demo Chromium audit: all eight main workspaces, 1180×820, 1024×650, 1024×768, 1366×1024; four Setup task sections and Work/Machine/Both; six probe families/all directions; seven CAM kinds and three stages. Program loaded from demo Files; generated pocket reviewed, replacement explicitly confirmed, opened in Run without starting a cycle. `scripts/audit-workspace-demo.mjs` asserts sampled panel bounds and page errors, and can capture screenshots. Screenshots are demo or mock, not operator hardware evidence.
- During visual review, fixed navigation word wrapping, operation cutting-path legend colour and compact CAM stage overflow; verified the corrected stage layouts, including compact Cutting/Review. Gzip integrity checked. Runtime files and catalogs are recorded against the planning base; no generated build or screenshot files are tracked.

## Candidate package

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| FIG-13 `index.html.gz` | 175,239 | `0afb1aa76190f5c2196d54e719089c3f535cc694e5229f190349b970dae5830b` |
| Exact FIG-09A rollback | 172,318 | `55a6595f7c35d23950f446bc6f3b6e26027a46ecd8fab255f3539f21724c869d` |

Growth 2,921 bytes (2.85 KiB), below the 3 KiB review threshold; 171.1 KiB of 178 KiB (96.1%). Package notes identify the exact source commit and both checksums. Builds can differ with toolchain/inputs; preserve the actual gzip above rather than assuming a rebuild is identical. The one-click Windows build helper is unchanged; native Windows execution was not tested in this pass.

## Outstanding acceptance / FIG-14

This candidate is **not** a physical or stable-release signoff. Actual FluidNC 4.1.1 and iPad Safari testing, touch/jog-release, probe contact/retract/offset and hold/cancel, physical interlocks/limits/spindle, disconnected/stale and busy/ATC interactions in every new view, active program/recovery UI, long translated labels/RTL, two-axis and further multi-axis/large-coordinate visual states, accessibility/focus/keyboard and original alternative layouts/plugins in browsers need expanded acceptance. Existing unit tests remain the regression floor; they do not prove all of these UI-state combinations. Full physical config edits, firmware update, machine moves and controller writes were intentionally not attempted. The optional Python/robot integration and native Windows launcher were not run independently. Upstream release, remote Studio and locale distribution remain separate work; no new tag, release or automatic firmware upload.

Use the [deployment and controller acceptance checklist](DEPLOYMENT.md#controller-acceptance) and [style guide](UI-STYLE-GUIDE.md) before treating FIG-13 as routine operation. Retain the exact FIG-09A rollback. Report operator feedback and resolve any defects in FIG-14.
