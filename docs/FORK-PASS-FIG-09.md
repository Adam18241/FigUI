# FIG-09 — Workflow consistency and operating detail

Baseline: `develop` at `31a130b691e51943526280b452721f28c513370b` (FIG-08).
The accepted review retains the DarkScreen operating layout rather than replacing it with another skin.

## Implemented

| Workspace | Purposeful changes |
|---|---|
| Shared | Common input/button dimensions, gutters, component boundaries, focus and selected states; compact landscape spacing; axis colors; job identity and mode feedback |
| Run | Explicit Frame (motion) versus Preview simulation; current program/source and mode feedback; existing viewer, stream and job controls retained |
| Jog | Prominent selected axis and explicit selected-axis zero/go-to-zero; fine-step mode, units and feed presentation; busy/stale controller guards |
| Probing | Corrected Y direction, inside-center direction and sequence diagrams, live dimensional parameter context, independent persisted presets, actual reported contact coordinates, Z reference entry from Tools |
| Operations | Persistent Geometry/Cutting/Review stage and draft, focused dimensional graphics, explicit cutter handoff, type mismatch protection, review feed-only time estimate; existing seven machining generators and explicit reviewed Run handoff retained |
| Tools | Local editable cutter records, capacity and duplicate validation, size/reference illustration, clear separation from actual controller tool and tool compensation; original tool setup, spindle and override tabs retained |
| Files | Aligned file-list columns and shared control styling; original loading, paging, utility, macro, terminal and plugin behavior retained |
| Setup | Reported axis travel/rate overview, meaningful group icons and direct access to available motion/homing/limits/motor sections; existing controller editor and Config Studio retained |

## Limits and acceptance still required

- Browser-only tool records are manual reference data, not firmware tool tables, active tool commands, length offsets or automatic compensation; records are local to the iPad/browser profile. A selected tool snapshot supplies diameter to the CAM draft; actual installed tool must be independently verified.
- Preview and generated geometry use the existing basic single-operation CAM engine, not stock simulation, clamp/collision detection or a full cycle-time prediction.
- A standard probe contact report confirms contact only. The UI does not claim the subsequently sent retract/offset commands were acknowledged or physically completed. Existing edge-center sequencing remains; real hardware verification is still required.
- New wording is covered by the locale catalogs with English fallback where not translated. This is not a linguistic review.
- Original layouts, advanced editors and plugins may still require deliberate internal navigation/scroll. The routine tab layout was exercised in Chromium, not physical iPad Safari or standalone/PWA mode.
- No controller configuration/file write, firmware deployment or physical motion was performed. Verify physical E-stop, connection loss, jog release, real probe contacts, WCS and job hold/abort before cutting; use a supervised stationary/non-cutting acceptance workflow.

## Verification and build

- Full `npm test` passed: all 55 discovered test files plus WebUI startup/recovery, resource loading and strict i18n coverage. The jog tests' DOM fixtures now supply event targets because the production Jog component subscribes to the existing job sender and ATC stores. New tests cover tool record validation, probe direction/preset storage and feed-time scaling.
- Final demo browser audit: 193 measured screen and state checks at 1024×650, 1024×768, 1180×820, 1366×1024; zero reported panel overflows and zero JS page errors. All 11 probe layouts, seven CAM kinds × three stages, tool editor, utilities and graphical configuration entry checked. Browser workflow assertions cover adding a cutter, transferring diameter, type mismatch, retained stage, explicit review and Run handoff, independent probe presets and Tool Setup → Z surface selection. Separate simulator Z contact report checked (X 0, Y 0, Z −1 mm); no real controller.
- TypeScript and demo build succeeded; the demo build retains a large-chunk advisory. Native ESP32 build passed and `gzip -t` succeeded. Packed production artifact booted in Chromium without JS errors and presented the controller-unavailable screen (HTTP 404 in the isolated test).
- `dist/index.html.gz`: **172,030 bytes (168.0 KiB)**, +3,827 bytes (+2.3%) versus FIG-08, 94.4% of the 178 KiB advisory budget. Growth exceeds the 3 KiB review warning; retained because the additions are functional and still fit the budget. SHA-256 `79f1bf5ec5c2973041252cef05dd6709e4b30c50a24c57fac23610afe4729cb3`.
- Exact FIG-08 rollback: 168,203 bytes, SHA-256 `2c291ac53014fec8ab096c5da4e2f6f93501d94a26b5e7e0296b78dbd41c2bac`. Separate, versioned deployment package includes both gzip artifacts; deploy only the FIG-09 file when ready, or restore FIG-08. Build artifacts are not source files in the repository.
