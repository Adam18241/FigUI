# Current architecture

This source map describes the FIG-13 development candidate. FIG-09A remains the previously accepted deployment; the FIG-10P design is recorded in [UI redesign plan](UI-REDESIGN-PLAN.md). The upstream FigUI foundation is retained; the fork adds a purpose-built DarkScreen workspace and shared operating logic. [Historical FIG-01](FORK-ARCHITECTURE-FIG-01.md) captures the original design intent, not current contracts.

## Layers and source map

| Layer | Primary paths | Responsibility |
| --- | --- | --- |
| Shell | [App.tsx](../src/App.tsx), [viewport.tsx](../src/lib/viewport.tsx), [DarkScreenWorkspace.tsx](../src/components/DarkScreenWorkspace.tsx) | Controller startup, viewport, workspace selection, global holds/ATC/prompts and navigation. |
| Original layouts | `DesktopLayout`, `TabletMainShell`, `TabletTabbedPanel`, `TabletCompactLandscapeLayout`, `TabletAccordion` in `src/components/` | Retained alternative and responsive layouts. |
| Run and preview | `JobControl`, `ProgramExecutionPanel`, `GCodeViewer`, `DRO`; `src/store/gcode.ts`, `gcodeSender.ts` | Program identity, rendering, controller/local sender state, execution and recovery. |
| Jog and position | `JogPad`, `AxisPositionDialog`; `src/lib/workspaceUi.ts`, `axisPosition.ts`, `jog.ts`, `continuousJog.ts`, `jogWatchdog.ts` | Position actions, modal and activity guards, continuous jog lifecycle. |
| Probing | [ProbePanel.tsx](../src/components/ProbePanel.tsx), `src/lib/probeUi.ts`, `probeCapabilities.ts` | Cycle diagrams, presets, reported probe evidence, admissibility, contact reporting and execution. |
| Operations | [OperationsPanel.tsx](../src/components/OperationsPanel.tsx), [cam.ts](../src/lib/cam.ts) | Basic operation planning, parameter validation, geometry/preview, generated G-code and reviewed handoff. |
| Tools | [WorkspaceToolLibrary.tsx](../src/components/WorkspaceToolLibrary.tsx), `workspaceTools.ts`, `ManualATCPanel` | Browser reference records versus distinct actual machine/tool-change state. |
| Files/resources | `FileManager`, `Macros`, `Terminal`, `controllerFiles.ts`, `controllerResources.ts`, `gcodeCache.ts` | File source and availability, upload/download, terminal and origin-scoped preview cache. |
| Settings | `SettingsPanel`, `MachineConfigView`, `ConfigStudio`, `RemoteConfigStudio`; `controllerConfig.ts`, `fluidSchema.ts`, `machineConfigViews.ts` | Reported configuration, detailed groups, config validation and editor. |
| Styling | [index.css](../src/index.css), Tailwind configuration, shared components | Theme tokens, workspace layout/control styles; see [UI style guide](UI-STYLE-GUIDE.md). |
| State and transport | [store.ts](../src/store.ts), `src/store/`, [ws.ts](../src/lib/ws.ts), [http.ts](../src/lib/http.ts), `parser.ts` | Shared machine snapshot, jobs, connection lifecycle, commands and acknowledgements, parsed reports. |
| Simulation | `src/demo/`, `.env.demo`; optional `fluidnc-web-sim.py` | Simulated/test responses. Not a production hardware capability source. |
| Build | `vite.config.ts`, `scripts/build-esp32.mjs`, `scripts/generate-icons.mjs`, `locales/` | Preact aliasing, local icons, catalogs, embedded pack/minify/compression. |

## FIG-13 presentation architecture (FIG-11–13)

The underlying stores, WebSocket/HTTP transport, existing layouts/plugins, sender/hold/ATC, probe sequencer and CAM engine remain the functional foundation. The candidate changes presentation, grouping and routing, not the meaning of machine actions. The existing Run control markup is rendered in the cycle panel via a portal; the viewer remains the owner of action state and handlers.

| Transition | Owning modules |
| --- | --- |
| Integrated workflow header and horizontal read-only DRO | `App.tsx`, `Header.tsx`, `DarkScreenWorkspace.tsx`, `DRO.tsx`, shared CSS/viewport. Retain existing global callbacks and fallback layouts. |
| Setup vs Settings | Existing Jog/axis-position helpers and SettingsPanel/MachineConfigView; separate workpiece actions from firmware/preferences. Preserve TabletTabId/plugin compatibility. |
| Graphical probe families | `ProbePanel.tsx` presentation, six families → 11 existing IDs with direct direction/axis choices; reuse capability/sequence/preset logic. |
| Graphical CAM selection | `OperationsPanel.tsx` presentation, seven existing kinds → current validation/preview/generator/Run handoff. |
| Other workspace presentation | Existing GCodeViewer/JobControl, WorkspaceToolLibrary, FileManager/Macros/PluginLauncher, Terminal and configuration components; map diagnostics and settings access without dropping features. |

No new controller protocol, unverified probing algorithms, arbitrary offset-write paths, fake reported results, or simulated hardware controls are part of the approved scope. See [plan](UI-REDESIGN-PLAN.md) for precise acceptance mapping. Update this architecture map after verified implementation.

## Data and control flow

```text
Operator → workspace component → current shared state/guard → command/transport
                                                         ↓
                     UI ← parsed status and acknowledgement ← FluidNC
                     UI ← preview/generator/cache (local, separate from machine)
```

A control that becomes enabled must still re-evaluate the current shared state when invoked. HTTP requests are used for controller resources/configuration and some commands; WebSocket carries realtime status/command traffic. Do not invent independent sending channels or bypass the existing queue. Respect sender/job ownership, firmware status freshness, acknowledgement and connection lifecycle. Hold and ATC prompts span tabs, rather than being scoped to one visual panel.

### State ownership and interpretation

- Controller reports: position, WCO/WCS, modal state, feed/spindle, state, active inputs, job identity, configuration, confirmed pins. Unknown values must not be rendered as known-good zeroes or configured features.
- The sender/job tracking stores manage local streaming and runtime context independently of the currently selected tab. Reconnect and cache validity must not imply a job is complete.
- Browser preferences include theme, layout, per-cycle probe presets and local tool library. Tool records are origin-scoped (`figui.workspace.tools.v1`); G-code cache uses browser storage and source identity. Changing the controller URL or clearing storage may change the available local data.
- CAM draft, stage, parameter and preview data are planning, not live machine state. Generated program must be separately reviewed and loaded.
- Setup's overview reflects the reported configuration; it is not a validation of wiring, travel or firmware suitability.

### Probe capability and positioning

`probeCapabilities.ts` combines applicable `$SS` startup messages and exact `[ESP400]` entries for `/probe/pin` and `/probe/toolsetter_pin`. Evidence is scoped to a connection and cleared/refreshed at reconnect. Missing reports alone are not proof of absence; explicit unassigned/conflicting evidence fails closed. Startup pending cannot enable cycles. A toolsetter alone enables Z surface only. The permanent DarkScreen tab is independent of permission to run.

`workspaceUi.ts` centralizes position/home eligibility: connected, fresh status, no reset/startup, tracked job, busy sender, active ATC, SD job or pending axis action. Position commands require Idle; existing home policy admits Idle/Alarm. Preserve these gates and controller-side requirements. A `[PRB:...]` contact coordinate is a reported contact, not proof that retract, offset or subsequent movements succeeded.

### Layout flow

One viewport provider tracks visual dimensions. Tabbed layout is selected independently of the theme. Routine workspace is landscape with visible height at least 640 CSS px, without competing plugin content; short/portrait and plugin contexts fall back to adaptive layouts. At 720 px and below compact spacing applies; active probing keeps its workspace available during orientation changes. Do not create separate stores or command paths for fallback layouts.

### Build and external services

The app uses TypeScript with React-compatible Preact aliases and a generated local Lucide icon subset. The ESP32 build collects/mangles CSS, bundles and packages inline resources into a single compressed file; maintain packer compatibility, dynamic import behavior and stable class prefixes. Config Studio is separately versioned via a build ID computed from source/catalog inputs. Remote asset sources, language packs and About update links currently inherit upstream locations. See [deployment](DEPLOYMENT.md#upstream-release-and-config-studio-boundary) before consuming or publishing assets. Plugins have their own documented host contract; avoid changing it in a workspace-only pass.
