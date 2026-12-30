# FIG-07 — Native graphical machining operations

Baseline: `develop` at `c0fc9c69ade8dbc2ba0c4f0321a3e3547ecaf31f` (FIG-06B).

## Implementation

- Added an Operations primary tab to the DarkScreen tablet workspace. Geometry, Cutting and Review stages stay within the panel without requiring routine scrolling. The live DRO remains visible and draft parameters persist when changing tabs.
- Seven single-tool metric 2.5D generators: facing, compensated inside/outside rectangular contour, rectangular raster pocket with finishing perimeter, rounded slot, circular bore/pocket, single-hole drilling and circular hole patterns. Drilling uses explicit full-retract pecks.
- One shared geometry model drives both the rendered XY feature/tool-centre path and the NC moves. Entry markers, rapid/cutting segments, work offset, depth/clearance diagram, passes, tool envelope and path span are shown. The initial approach from the machine's current position is not included in the Operations preview.
- Supports G54–G59, cutter diameter, depth, maximum stepdown and stepover, clearance, spindle speed and cut/plunge feeds. Validates input, cutter fit, hole overlap and program complexity. Known reported spindle/rate/travel-span limits and laser mode block handoff when incompatible.
- Exports ordinary metric absolute G-code with explicit modal setup, linear moves (nominal 0.01 mm curved-path chord tolerance), separate Z retracts and XY rapids, spindle start/stop and program end. No canned cycles, offset writes, or automatic tool changes.
- Download the .nc file, or explicitly review and load it into the existing Run preview. Loading requires received Idle status, no active/tracked job, upload, reset or preview load; replacing a loaded file requires confirmation. No motion is sent by Operations. Execution remains the existing Run workflow.
- New UI keys are present in every catalogue; identical existing messages reuse translations where available and other new messages use an English fallback.

## Verification

- Native CAM tests check all seven operations, emitted G-code/preview parity, parser compatibility, bounds, exact final depth, rapid ordering, bad inputs, complexity and handoff state guards.
- The 53 automatically discovered JS/TS test files passed (52 on the main run; the cycloidal-robot test initially lacked a fixture in the reconstructed checkout and passed on immediate retry after restoring SHA-verified upstream fixtures). Separate WebUI, resource-loading and strict translation checks also passed; no unkeyed display strings were reported.
- TypeScript, demo and native ESP32 builds succeeded. The resulting `dist/index.html.gz` is 163,146 bytes (159.3 KiB), up 5,201 bytes from FIG-06B (157,945 bytes), still below the 178 KiB advisory budget (89.5%). Gzip integrity passed; packed artifact booted in Chromium without script errors and correctly reported no controller connection. Demo build emitted the existing large-chunk advisory. Build products are local only; no release or device deployment changes.
- Headless Chromium demo: all seven previews, invalid geometry, guarded review, .nc download, Run preview loading and draft retention. Geometry/Cutting/Review at 1024×768, and Cutting/Review at 1180×820, 1366×1024 and 1024×650 had no measured panel scroll overflow.

## Scope and hardware acceptance

This is a basic single-tool CAM generator, not full stock simulation or collision checking. Travel span checks do not establish that absolute machine coordinates are reachable; the work offset, tool/length, starting position, material, feeds/speeds, holding method and all clearances must be verified independently. The example parameters are not recommendations. There is no automatic selection from the tool table, holding-tab generation, ramp/helical entry, arbitrary contour import, or multi-operation combining. The default tool is a centre-cutting mill for milling operations; drilling requires the selected drill. All internal corners reflect the cutter radius.

Real FluidNC execution, controller command acceptance/behavior, and iPad Safari/browser/standalone validation remain pending. FIG-08 should perform those checks, with a harmless dry-run workflow, then version and archive the deployable build before installing it. No firmware, machine settings or controller files were changed in this pass.
