# Documentation index

The current guides describe the fork's **FIG-09A runtime**, with maintenance work in FIG-10. They supersede earlier design proposals when those conflict with current implementation. Source and observed controller behavior are the final authority; discrepancies should be reported rather than hidden.

## Current standards

| Guide | Use it for |
| --- | --- |
| [Operator guide](USER-GUIDE.md) | Daily workflow, navigation, machine-state restrictions and feature limitations. |
| [UI style guide](UI-STYLE-GUIDE.md) | Layout, colors, typography, reusable controls, interactions, state language and review requirements. |
| [Architecture](ARCHITECTURE.md) | Components, stores, controller transport, data ownership and build boundaries. |
| [Development](DEVELOPMENT.md) | Setup, local builds, simulation, test matrix and contribution workflow. |
| [Deployment and rollback](DEPLOYMENT.md) | Versioned ESP32 bundles, validation, retained rollback and manual installation. |
| [Agent instructions](../AGENTS.md) | Instructions for agentic development. |
| [Changelog](../CHANGELOG.md) | Development milestones and current deployable baseline. |

## Historical records (do not use as current specifications)

These files preserve decisions and verification for their original passes. They are not maintained as living specifications.

- [FIG-00 — fork baseline](FORK-BASELINE-FIG-00.md)
- [FIG-01 — initial architecture](FORK-ARCHITECTURE-FIG-01.md)
- [FIG-06B](FORK-PASS-FIG-06B.md)
- [FIG-07](FORK-PASS-FIG-07.md)
- [FIG-08](FORK-PASS-FIG-08.md)
- [FIG-09](FORK-PASS-FIG-09.md)
- [FIG-09A — production probing correction](FORK-PASS-FIG-09A.md)
- [FIG-10 — documentation and repository maintenance](FORK-PASS-FIG-10.md)

The existing [screenshots](screenshots/) folder contains upstream-era illustrations; these are retained for attribution/history, not a current visual reference. FIG-09/09A audit screenshots exist in their separately delivered packages. Use fresh captures from the exact current artifact for visual review.

## Upstream references

[Original FigUI](https://github.com/figamore/FigUI) · [FluidNC](https://github.com/bdring/FluidNC) · [Plugin authoring](../plugins/PLUGIN_GUIDE.md) · [License](../LICENSE).

Maintain the current standards in the guides above instead of duplicating them in each pass. Record deviations and test evidence in the pass report.
