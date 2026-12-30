# FIG-06B — Detailed graphical configuration

Baseline: `develop` at `51970529b7a17cfd77ed6e3b388a83f9d45140ca` (FIG-06A).

## Implemented

- DarkScreen tabbed Setup retains a graphical topology overview. Selecting a reported axis or section opens a dedicated panel rather than search results.
- Axis motion/travel, homing direction, each reported motor/driver and its limit inputs, spindle types, probe/toolsetter and other config groups use exact ESP400 paths. Unknown fields remain reachable in grouped panels; no fabricated live settings.
- Pages contain at most three setting rows (two on shorter viewports). All runtime writes use the existing ESP401 validation/save path, including the existing close-time config YAML persistence prompt. Boolean changes in the detailed view require explicit Save. The original layouts, raw search and Config Studio remain available.
- Connection/state checks and serialized setting writes guard runtime configuration changes; Alarm is permitted for commissioning when no job is active. Schematics are configuration aids, not real-time pin monitors or dimensional machine drawings.
- Demo transport now reports a matching simulated config tree, updates known runtime values and provides a corresponding config.yaml fixture. Live mode does not import the demo fixture.
- Fixed the inherited React 18 inert typing problem and file pagination translation audit findings. New message keys use existing translations where identical; remaining new strings use English fallbacks pending localization review.

## Verification

- TypeScript check, demo build, settings-value tests, new machine config model/demo tests, config compatibility, WebUI, resource-loading, translation build/catalog/audit and bundle-size tests passed locally.
- Headless Chromium demo: inspected overview, motion/travel, homing, limit, spindle and probe screens at 1024×768; verified numeric and boolean saves, updated diagram and pagination. Checked probe panel overflow at 1024×768, 1180×820, 1366×1024 and 1024×650 (no overflow in checked scene).
- ESP32 build completed locally. Size is below the repository's 178 KiB advisory threshold; it is not proof that a particular controller has sufficient available flash. No deployment or firmware configuration change was made.

## Outstanding

Full all-plugin regression suite, real iPad Safari (browser and standalone), actual ESP400 responses from different FluidNC machines, ESP401 write/readback and persisted YAML on hardware remain to be verified. Do not treat the simulation as hardware acceptance. Further translations and viewport/accessibility review are pending. FIG-07 adds native graphical CAM operations; FIG-08 completes real-machine validation and versioned deployment.
