# CNC/UI-inspired workspace redesign — FIG-11 to FIG-13

**Status:** approved design direction, implemented in the FIG-13 development candidate with outstanding acceptance in the [stage report](FORK-PASS-FIG-13.md). **Previously accepted operating baseline:** FIG-09A. **Source baseline:** `04b3cd217848b0d18c9d0b1f651ef584e959174c` (FIG-10 plus local Windows build helper). See [Roadmap](ROADMAP.md) and [UI style guide](UI-STYLE-GUIDE.md).

## 1. Intent and references

The operator reviewed three screenshots from their own earlier CNC/UI project, v0.1.32 (Run, Setup, Probing at 1180×820; user-provided references `01-run.webp`, `02-setup.webp`, `03-probing.webp`). They prefer that interface's integrated main tab bar, horizontal position instrumentation, useful blue-grey panel hierarchy, amber selection treatment, graphical feature cards, and direct setup controls without dropdown-heavy interaction. It is an owned design reference, not third-party artwork. The screenshots are a simulator: do not copy sample coordinates, "SIM ONLY" status, virtual contact response dropdown, example file/program, or fictional capabilities into the production build. Retain the existing FigUI/FluidNC project identity unless a separate branding decision is made.

The new workspace becomes the primary design standard, not a second theme or cosmetic recolor. Keep Tabbed layout and DarkScreen theme as independent preferences; preserve other original layouts and themes. Extend the existing engine, components, stores and guards rather than porting the earlier incomplete application's controller code. The useful tested FIG-09A behavior is the functional floor.

## 2. Navigation and shell (FIG-11)

Primary navigation, in workflow order:

**Run | Setup | Probing | Tools | Operations | Files | Diagnostics | Settings**

- One compact integrated header: identity, eight labeled icon+text tabs, real machine state/connection. Reserve room for global reset, help/about, fullscreen and pinned macros without dropping existing access; move secondary utilities to a deliberate compact action menu or a reachable, clearly labeled workspace. Reset must remain explicit/confirmed, never a navigation action. Display Demo only in actual demo mode. Global hold, alarm/abort, active probe and ATC behavior must not regress.
- Work/Machine/Both horizontal common DRO across tab content; X/Y/Z in a single row on normal three-axis machines, real configured extra axes A/B/C handled via compact grouping or well-labeled paging without dropping an axis. Avoid a permanent vertical DRO column. Show WCS, units, true coordinate mode, distinguish unavailable/stale values, maintain readable dynamic precision. Mode selection is read-only; motion/coordinate edit belongs to Setup. If additional axes or Both mode need two rows, prioritize full readable coordinates and reachability.
- Work and machine coordinate views must use existing status and conversion helpers. Selection may never silently send a WCS, home, zero or change machine state. Actual work-system selection stays in Setup and uses current position permission.
- Responsive central content stretches to available height and width; bottom status remains stable: job identity/source when relevant, modes, input/tool status, connection/stale indicator. Preserve informative existing footer content and availability of active job controls across tabs.
- Standard button/input heights, panel header strip, consistent gutters, subtle selected state, amber selection separate from semantic alarms. Use actual component state, not illustration/status filler.
- Fit 1024×650, 1024×768, 1180×820 and 1366×1024 CSS px; measure safe area, keyboard, compact landscape and multi-axis. Existing normal/short/portrait/plugin fallbacks remain functional.

## 3. Setup and Probing (FIG-12)

### Workpiece Setup is not firmware Settings

Map existing Jog to **Setup**. Design two purposeful panels: manual jogging left; task-specific setup right. Primary navigation remains stable during work.

| Setup subtab | Required content / boundary |
| --- | --- |
| Reference & zero | Clearly labeled Home X/Y/Z (all configured axes) and Set work zero for each axis; all-axis actions keep existing confirmation; pending stop/abort remains accessible. Distinguish homing from assigning a coordinate. |
| Position | Axis selection as labeled direct buttons, Work/Machine coordinate readouts, existing coordinate Set vs Go and Go to Zero actions. Preserve numerical entry and units. |
| Work offsets | Direct G54–G59 cards/buttons, active reported WCS highlighted; no false table of unreported offset values. Select only using the existing gated work-origin command; actual numerical offset editing is separate if not supported. |
| MDI | Reuse existing terminal/command input and current transport, permissions and history. Do not introduce a new raw send path or bypass busy/ATC/probe restrictions. |

Jog retains existing step and continuous behavior, fine-step, feed by axis, all configured axes, keyboard and release/cancel/watchdog. Mode/step values should be readily visible as segmented buttons when practical; do not silently change step sizes or feed semantics. Keep direction labels and signs, and available stop action, aligned with actual machine state. Actual "Setup" machine configuration view moves to Settings and retains its full original capability; update all cross-links (e.g. missing-probe diagnostic and Tools positioning shortcut).

### Graphical Probing

Two panels: left feature-family selection cards (three columns × two rows when available), selected diagram and direct direction/axis controls; right parameters, results/contacts, real input diagnostic and run/hold/resume/abort. Align card bottoms and make visual labels meaningful. Selecting a family or direction never sends motion.

Current engine has **11** cycle IDs, not the six simulated screenshot labels. Use these six concrete families:

| Graphical family | Underlying supported IDs | Selection / diagram |
| --- | --- | --- |
| Edge finding | `x-negative`, `x-positive`, `y-negative`, `y-positive` | Four explicit X−/X+/Y−/Y+ direction buttons; picture and help must reflect actual approach side. |
| Internal centre | `x-center`, `y-center` | X/Y segmented selection; start inside opposing faces. |
| Bore centre | `bore-center` | Circular XY internal centre, existing sequence. |
| Rectangular centre | `rectangle-center` | Rectangular XY internal centre, existing sequence. |
| External edge centre | `edge-center-x`, `edge-center-y` | X/Y selection; existing outside-edge cross-over sequence and work-size/Z-lift/slow-feed inputs. |
| Z surface | `z-surface` | Vertical contact/plate thickness. |

Outside corner, inside corner and boss centre in old CNC/UI screenshots were simulated feature examples and are **not equivalent to existing FigUI cycle IDs**. Do not add runnable look-alike controls, represent an external edge-centre cycle as a boss cycle, or invent motion by composing commands. Future new routines require a dedicated algorithm/design/clearance review and supervised machine acceptance.

Use existing `ProbeGraphic`, `EdgeCenterGraphic`, instructions and unit/preset validation. Card family selection should choose a valid default or the last corresponding cycle deterministically; preserve per-cycle parameter values and exact selected ID. Show full existing 11-cycle reachability in fixture tests. Prefer Parameters / Results / Contacts direct sub-tabs if contact data supports them; otherwise a clear single result area with actual last reported contact and status is better than empty artificial history. If results/contacts are separate, keep the current cycle's inputs and execution state mounted; don't hide input error or active control. Never claim completed contact/retract/offset when only a report or acknowledgement exists.

**Critical FIG-09A contract:** Probing navigation always visible, even with no confirmed probe. Fail closed on startup pending, missing/unassigned/conflicting evidence, disconnected/stale state, unsuitable controller state or job/ATC. No-probe selection may preview any cycle but never run. Toolsetter-only allows Z surface, others unavailable. Input "Not confirmed" is not "Inactive"; out-of-date contact not live. Recheck handler guards and current store at dispatch. Keep actual cancellation/hold/resume and ATC handoff. Tool Setup → Probe Z reference always navigates/selects Z without initiating motion. No fake virtual-contact settings in real controller UI.

## 4. Other workspaces (FIG-13)

| Tab | Target layout and workflow | Preserve |
| --- | --- | --- |
| Run | Large left program/toolpath card, right Cycle control and Machining cards; clear file/source identity, preview versus Frame, reachable hold/abort, spindle/feed and override feedback; no example/demo program in live UI. | GCodeViewer actual rendering/cache/controls, local and SD streaming, single block/restart/recovery, real progress estimates, alarms, manual ATC. |
| Tools | Existing tool library and tool setup organized as consistent card/list/detail views; direct sub-tabs for library, setup, spindle/overrides when applicable. | Browser-local records/type guard/cutter handoff, actual tool/ATC separate, all spindle/override actions and Z reference shortcut. |
| Operations | Seven graphical selectable feature cards (Facing, rectangular contour, rectangular pocket, rounded slot, circular bore/pocket, drilling, circular hole pattern). Selection clearly shown, no routine kind dropdown. Full width geometry/cutting/review editor and accurate preview; compact stage row; keep selected draft, tool and explicit reviewed handoff. | All seven current CAM generators, dimensions and work coordinate selection, feed-time estimate, validation/guard, download and no-motion Load in Run. |
| Files | Controller/SD/local source, aligned filename metadata and actions; direct sub-tabs for existing macro/plugin access where sensible; intentional pagination. | Existing browsing, upload/download, edit, rename/delete, macros and plugins; no selection-triggered execution. |
| Diagnostics | Readable actual controller/connection/alarms/inputs and terminal; useful grouping, no fabricated diagnostic or safety status. | Existing terminal and status/report paths, command/history behavior; no additional polling unless justified. |
| Settings | Existing searchable preferences, setup/configuration groups and configuration editor, accessible through main Settings tab or modal-style workspace; no confusion with workpiece Setup. | Important original SettingsPanel options, MachineConfigView, raw YAML/Config Studio, network/device info, layout/theme, plugin handling and documented upstream asset caveats. |

For ordinary small choice sets (axis, cycle family, operation type, WCS, setup/stage), favor direct segmented or graphical cards, visible at a glance. Use dropdowns only for genuinely variable/long lists, inherited advanced editors or rare preferences where a complete grid would harm clarity. Do not remove functionality to avoid a dropdown. Keep all translations and keyboard/focus support.

## 5. Migration approach and source boundaries

1. Confirm exact Git head, snapshot the accepted binary and inspect latest code. Retain original shell/fallbacks and plugin slots. Existing `DarkScreenWorkspace.tsx`, `Header.tsx`, `DRO.tsx`, `App.tsx`, `index.css`, `tabletTabs.ts` and `viewport.tsx` form the shell. Separate visual grouping/selection from command behavior; reuse current state and explicit handling without introducing parallel transport.
2. Introduce a shared navigation/card/tab design vocabulary and tokens; prefer small focused TSX components and SVGs built from existing graphic functions. Avoid additional icon libraries, assets, dependencies or broad global overrides.
3. Reuse `DRO` motion permissions/coordinate dialog and `TabletJogPad` in Setup; refactor reusable position/header presentation if required instead of duplicating dispatch. Do not weaken `workspaceMotionPermissions`, jog watchdog, sender/job status, ATC guards or existing confirmations. Preserve stop/homing pending state even when a user switches within Setup.
4. Wrap existing `ProbePanel` selection and parameter presentation without rewriting the cycle sequencer; retain `probeCapabilities.ts` and `probeUi.ts`; map six families to the existing IDs with targeted unit/production tests. Do the same for Operations `kind` selection; retain `cam.ts` and generate/validation/handoff behavior.
5. Integrate `GCodeViewer`/JobControl and existing file/tool/terminal/settings components. Audit every previous navigation link and "Back"/return path. Preserve underlying `TabletTabId` compatibility where possible; adapt presentation mapping rather than rewriting plugin and fallback routing.
6. Localize all new labels/reuse current keys; preserve translated and original views. Keep embedded class prefixes/packer support, avoid changing generated code manually. Run full build and packed fixtures, compare gzip size. Review 3 KiB growth/178 KiB advisory budget; don't remove safeguards to reduce size.
7. Update [operator guide](USER-GUIDE.md), [architecture](ARCHITECTURE.md), [changelog](../CHANGELOG.md) and implementation report to reflect actual behavior and tests after implementation. Do not mark target design as implemented merely because plan is approved.

## 6. Acceptance gates

Complete FIG-11→13 in order; run focused tests at each checkpoint, then the full suite for the combined delivery.

| Gate | Must demonstrate |
| --- | --- |
| Visual review | Fresh screenshots of all eight tabs and relevant stages at 1180×820 and critical compact 1024×650; inspect all four reference sizes. No clipping, overlap, horizontal overflow, unreachable controls, page scrolling for normal task, duplicate headings, unreadable values or blank decorative areas. Check two-axis/three-axis/additional axes, Work/Machine/Both, long localized content, empty/loaded files and active states. |
| Shell | No active-tab mismatch; header, status, global prompts/job controls, operation draft and navigation handoffs stable; no unintended command on tab/mode/card selection. Short/portrait and original alternative layouts/plugins unaffected. |
| Setup | Direct axis/WCS/step/subtab selection, guarded position/home/zero/Go and MDI behavior, units, selected/reported WCS separate, cancel/stop and stale/job/ATC restrictions. Mock tests only. |
| Probe | All 11 mapped cycles in production fixture, no I/O/conflicting/fallback/toolsetter-only/startup-only scenarios, selection and per-cycle persistence, accurate graphics, active/held/contact/error state and real guarded execution path preserved. No actual motion in an automated fixture; existing sequence tests remain passing. |
| Run/Operations | Local and controller file source/preview, all seven kinds/stages, tool match/handoff and review, disabled/loading/stale/busy, existing job/hold/recovery/preview/frame distinction. No automatic movement on load/generate. |
| Tools/Files/Diagnostics/Settings | Every previous capability reachable, functional state/empty/error, macro/plugin lifecycle, configuration view/edit access, no spurious file write or controller commands. |
| Release | `npm test`, TypeScript/ESP32 pack, gzip integrity, measured SHA-256 and size, production mock smoke against actual gzip, complete changed-path review; record test mode and skipped cases. |

No test contacts the live controller. Real FluidNC/iPad Safari commissioning is separate; only the operator can verify physical wiring, actual probe contacts and retract/offset results, motion/jog release, hold/abort, travel, spindle and machine safety. If a required implementation feature cannot be verified or safely mapped, report it as incomplete; do not silently discard it or call FIG-13 stable.

## 7. Deliverables

- Coherent combined FIG-13 candidate, exact commit and tested `index.html.gz` with size/hash and exact FIG-09A rollback; updated one-click builder still works. No automatic deployment or release.
- Review screenshots for every major workspace plus compact examples and probe/CAM selection. Clearly mark demo/fixture versus live. Archive reports/screenshots with pass identity outside source-control unless deliberately selected reference assets.
- Per-stage report showing implemented, verified, partial and deferred work. Document any deviations from approved design and ask operator before making substantial new scope decisions.

FIG-14 follows with expanded connected-state, real-device and physical acceptance, not permission to skip the baseline verification gates above.
