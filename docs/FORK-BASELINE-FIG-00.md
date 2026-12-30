# FIG-00 — Fork baseline

Upstream: figamore/FigUI, main at 96861b1b2812517b55c70ff5977fc5cec99128e8 (Save 3 KB by optimizing packer). Fork main remains pristine; develop is the customization branch. Retain GPLv3 and attribution.

## Architecture

- src/App.tsx: connection lifecycle, job tracking, responsive layout selection and composition.
- src/components/TabletMainShell.tsx: standard and compact landscape tablet composition.
- TabletTabbedPanel.tsx and TabletAccordion.tsx: existing controller-backed panels.
- src/store.ts and src/store/: Zustand machine and job state.
- src/lib/ws and src/lib/http: controller transport.
- vite.config.ts: React compatibility via Preact, generated icons and ESP32 single-file bundling.
- scripts/build-esp32.mjs: compressed dist/index.html.gz; warns above 178 KiB (not a verified device capacity).
- Config Studio: separate version-specific published assets; preserve matching asset availability.

## Development rules

Retain original layouts as fallback. Introduce an optional fixed-viewport iPad workspace and DarkScreen-inspired theme using existing components. Preserve command handling, motion safeguards, controller state and job lifecycle. Do not duplicate transport or simulator. Defer new CAM features until live workflows are validated. No upstream PRs without owner review. Keep versioned rollback artifacts and measure compressed size at every deployment pass.

## Baseline validation (pending execution)

From a clean checkout, record Node/npm versions, run npm ci, npm test, npm run build, npm run build:esp32, npm run test:config and npm run test:studio. Record artifact bytes and SHA256. Validate original UI on iPad and desktop; test reconnect, jog release/cancel, hold, alarm, reset and probing with motion disabled before controlled hardware testing. Confirm matching Studio assets and preserve existing controller UI and configuration backups before deployment.

## Next pass

FIG-01: audit layout/component dependencies, including mount/unmount behavior, global prompts, plugin slots, and active job state. Define optional workspace integration boundary before changing presentation. FIG-02: theme. FIG-03: tabbed workspace. Subsequent passes integrate existing panels and validate hardware.

This commit is documentation only. No tests or builds have been executed in this pass; no deployment or machine-control changes.
