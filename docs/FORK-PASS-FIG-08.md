# FIG-08 — Purpose-built DarkScreen operating workspace

Baseline: `develop` at `30a71ceec1fd434c01a785a22d3b8317b876c302` (FIG-07).

## Review findings and decisions

| Area | Baseline issue | FIG-08 response |
|---|---|---|
| Navigation and header | Repeated actions and generic controls across tasks | Explicit icon/label tabs, active tab, connection and demo status, Soft Reset terminology, capability-gated fullscreen |
| Position | Motion and zero controls duplicated on non-positioning screens | Read-only coordinates in monitoring; explicit Jog axis, WCS, coordinate frame and guarded actions; unknown/stale status is not a live coordinate |
| Jog and overrides | Ambiguous step/continuous modes and resets | Explicit tap versus hold instruction, selected step, accessible pressed state, displayed override percentage and labelled 100% reset |
| Run | Program context and control availability could differ across views | Cycle start, actual program role/source, status and hold/abort outside Run; keep existing preview, streaming and tracking paths |
| Probing | Parameter form overflow at 1024×768; action/parameter ambiguity | Grouped cycle selector, diagram, bounded two-column inputs, probe input feedback, validity checks and no start with active probe input |
| Tools | Capability-dependent entry made tool setup easy to miss | Tool setup entry with reported spindle, toolsetter and manual ATC, active tool and relevant actions |
| Files and utilities | Lists and terminal history required scrolling; file row action unclear | Height-aware paging, primary Load preview action, secondary actions, terminal history paging and line detail, paged macros and plugin search |
| Setup | Entry focused application options rather than machine configuration | Open graphical Machine Config directly while preserving advanced and other settings |
| Simulator | Offset, spindle and job state did not reliably reflect commands | Model G54–G59, multi-axis zero, relative/absolute jog, spindle speed and hold/abort in demo; not a full controller emulator |

The existing upstream layout stays available. The native graphical CAM feature from FIG-07 retains all seven generators, review guards and existing Run handoff. The DarkScreen-specific controls use controller status and existing transport/command paths rather than a separate mock production controller.

## Verification

- Source typecheck and demo build succeeded. New unit test covers bounded pages, motion permissions, simulated work coordinates, jog, multi-axis zero, spindle and SD job hold/abort. Existing jog markup assertion now accepts the added accessibility attribute.
- 52 screenshots at four landscape sizes (1024×650, 1024×768, 1180×820, 1366×1024); no reported overflow in the audited main workspace panels and no script errors. Inspected key operating screens visually at 1024×650.
- Browser smoke checks used the demo only: position frame, simulated X jog and zero, all 11 probe cycle layouts and invalid parameter guard, all seven CAM Geometry/Cutting/Review stages at 1024×650, explicit review/Run handoff, Files, Tools and graphical Setup. This does not validate physical motion, actual hardware inputs, or iPad Safari. Existing 2D viewer tested; headless GPU/3D interaction was not verified.
- Every locale has the new translation keys; new wording without verified translations falls back to English. Catalog validation and strict unkeyed-string audit passed.
- Native ESP32 build succeeded, gzip integrity passed: 168,203 bytes (164.3 KiB), +5,057 bytes versus FIG-07; 92.3% of the 178 KiB advisory budget. SHA-256 `2c291ac53014fec8ab096c5da4e2f6f93501d94a26b5e7e0296b78dbd41c2bac`. Packed production artifact booted in Chromium without page errors and showed controller unavailable; no device installation was performed.
- FIG-07 rollback: rebuilt `index.html.gz`, 163,146 bytes, SHA-256 `ec0b25ba378c11488f0b44f8b71aa9b09882147f5983d51a01b76d9579bd92fe`.

## Acceptance still required

Perform real FluidNC + iPad browser and standalone testing with a safe stationary/non-cutting workflow first. Verify connection status, actual WCS, units, input pin interpretation, jog release/cancellation, homing, physical E-stop, probing cycles and job state through loss of connection. No controller firmware/configuration/file changes or physical motion were performed here. Most routine operating screens are bounded; advanced editors, original layout and third-party plugins may still need deliberate internal scrolling. Six-axis short-layout handling is implemented, but no physical multi-axis test was performed. Translation coverage is not a linguistic review. FIG-08 is a software/bench-test candidate, not a validated machining release.
