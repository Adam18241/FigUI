# FigUI — DarkScreen CNC workspace

A tablet-first CNC operating interface for FluidNC, developed in the [Adam18241/FigUI](https://github.com/Adam18241/FigUI) fork of [FigUI](https://github.com/figamore/FigUI). The goal is a cohesive, professional milling HMI for a dedicated iPad in landscape: touch-friendly controls, reliable machine feedback and a predictable workflow, without a separate PC in normal operation.

**Planning baseline:** FIG-10P (operator-approved CNC/UI-inspired redesign). **Current runtime:** FIG-09A, unchanged by FIG-10P. The approved next delivery combines FIG-11, FIG-12 and FIG-13; see the [roadmap](docs/ROADMAP.md) and [implementation plan](docs/UI-REDESIGN-PLAN.md). The latest recommended deployment is still **FIG-09A**, not a new firmware or binary release. See the [changelog](CHANGELOG.md) and [deployment guide](docs/DEPLOYMENT.md).

## Operating workspace (current FIG-09A runtime)

The planned redesign replaces the vertical context column with a horizontal DRO, integrates the header navigation and reorganizes Setup, Probing and machining choices. This is a target, not a statement that the new features are already deployed.

Select **Tabbed** layout and **DarkScreen** theme in interface settings. These are independent preferences. The workspace is designed for landscape; portrait, very short landscape and active plugins may use the existing adaptive layouts.

| Tab | Purpose |
| --- | --- |
| Run | Loaded program, toolpath, position, execution, hold/recovery and controller feedback. |
| Jog | Manual positioning, axis controls, step/continuous movement and position actions. |
| Probing | Graphical probe cycles, dimensions and contact results. Always visible in the DarkScreen workspace; execution depends on confirmed controller capability. |
| Operations | Geometry → Cutting → Review for basic milling operations, with graphical preview and explicit download or Run handoff. |
| Tools | Local cutter reference library, tool setup, spindle and override controls. |
| Files | Controller/SD and local program management, macros, terminal and plugin access. |
| Setup | Reported machine configuration, grouped configuration access and interface settings. |

The interface builds on existing FigUI controller communication, job handling, file management, macro, configuration and plugin functionality. It is not an independent motion controller, full CAM package or safety system.

## Install on FluidNC

1. Keep the versioned, known-good WebUI and back up controller configuration.
2. Obtain the verified FIG-09A package, or build the source using the steps below.
3. With the machine idle and safe, upload the **single compressed `index.html.gz`** to FluidNC's local filesystem (using the existing WebUI/file manager or the controller's supported upload process). Do not unpack or upload the development `dist/index.html` in its place.
4. Reopen the controller's LAN address, refresh the browser, select the workspace preferences and perform the [operator acceptance checks](docs/DEPLOYMENT.md#controller-acceptance).

> Important: the inherited About update, language-download and plugin/Config Studio sources still reference upstream FigUI. Do not use an automatic WebUI replacement as a fork upgrade. Use the versioned manual deployment process until fork release isolation is implemented.

The UI is designed to be served directly from the ESP32 over the trusted local network. Internet-facing access is not an intended installation. For physical operation verify the machine's wiring, limits, travel, probe polarity, emergency stop and work offsets independently. The UI does not replace a physical emergency stop.

## Develop locally

Node.js 24 (matching the build workflow) and npm are recommended. From the repository:

```sh
git clone https://github.com/Adam18241/FigUI.git
cd FigUI
git switch develop
npm ci
npm run dev -- --host 127.0.0.1 --mode demo
```

The demo is a simulator, not a real FluidNC acceptance test. Build and validate the actual embedded UI separately:

```sh
npm test
npm run build:esp32
```

The latter produces `dist/index.html.gz`. On Windows, double-click [`build-deployment.bat`](build-deployment.bat) to pull the latest `develop`, install locked dependencies, test, build and preserve exact previous artifacts. See [the one-click deployment instructions](docs/DEPLOYMENT.md#windows-one-click-build). See [Development](docs/DEVELOPMENT.md) for all build modes, local testing and contribution standards. The generated bundle is not tracked in Git.

## Documentation

- [Documentation index](docs/README.md) — current authoritative guides and historical records.
- [Operator guide](docs/USER-GUIDE.md) — workflow, limitations and machine-state feedback.
- [Roadmap](docs/ROADMAP.md) — approved development sequence and stable-release priorities.
- [UI redesign plan](docs/UI-REDESIGN-PLAN.md) — combined FIG-11–13 scope, current feature parity and acceptance gates.
- [UI style guide](docs/UI-STYLE-GUIDE.md) — approved Revision 3 target design system, touch interaction, workspaces and acceptance guidelines.
- [Architecture](docs/ARCHITECTURE.md) — source map, controller boundaries and data ownership.
- [Development](docs/DEVELOPMENT.md) — local setup, test gates and release hygiene.
- [Deployment and rollback](docs/DEPLOYMENT.md) — build packaging, provenance and bench checks.
- [AGENTS.md](AGENTS.md) — instructions for agent-assisted changes.
- [Changelog](CHANGELOG.md) — fork milestones and verification.

## Upstream and license

This fork retains upstream FigUI functionality, authorship and the [GNU GPL v3 license](LICENSE). Upstream-specific installation options, screenshots, ecosystem and original layout documentation remain available in the [original project](https://github.com/figamore/FigUI) and the fork's [main branch](https://github.com/Adam18241/FigUI/tree/main). The upstream plugin authoring reference is [plugins/PLUGIN_GUIDE.md](plugins/PLUGIN_GUIDE.md). Fork development takes place on `develop`; do not treat upstream screenshots or releases as current DarkScreen artifacts.
