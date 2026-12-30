# FIG-09A — Probing availability on real FluidNC controllers

Baseline: `develop` at `b0fde277c824d49926b0f80528995236d2fa6594` (FIG-09).

## Report and correction

The user's connected-Idle ESP32 screenshot had no Probing tab. FIG-09 used
`settings.hasProbe || settings.hasToolsetter` both for the DarkScreen primary
navigation and the probe panel itself. Its simulator reported a probe; controllers
with no reported probe capability did not display the tab.

- DarkScreen Probing is now a permanent primary tab and the Tool Setup → Probe Z
  reference shortcut always navigates to it. Original alternate-layout behavior
  is unchanged.
- Missing, unassigned or unconfirmed inputs display the full cycle preview and
  parameters plus a clear diagnostic; the execution action remains disabled.
  Input status says "Not confirmed" instead of implying a live inactive input.
- Use the controller's `$SS` probe/toolsetter pin report and the exact
  `probe/pin`, `probe/toolsetter_pin` fields in the existing `[ESP400]`
  configuration query. An explicit unassigned or conflicting pin does not grant
  permission. An absent report does not rule out a valid reported config pin.
  Ignore unrelated probe informational messages; do not mistake NO_PIN/void
  placeholders for assigned pins.
- Clear capability evidence on new socket connection/disconnection and refresh
  configuration on connection. Do not enable a new workspace cycle while startup
  discovery is pending. Recheck the current store at the execution handler.
  A toolsetter alone allows only the Z-surface cycle.

The UI only verifies reported configuration, not electrical function or safe
machine conditions. An unknown or conflicting configuration stays disabled until
fresh controller evidence is received. No firmware, pin assignment, machine
configuration, or physical motion was changed. Verify wiring, input state,
polarity, and real machine operation before using any probing cycle.

## Verification

- Packed ESP32 UI exercised against five isolated mock controller scenarios:
  no I/O; configured probe from configuration with no startup report;
  toolsetter only; startup report only; contradictory assignment/disabled report.
  All passed, including permanent tab, disabled execution in unconfirmed cases,
  Z-only restriction, Tool Setup shortcut and enabled execution control with
  confirmed capability. No probe movement command sent. The no-I/O view fit
  1180×820 and 1024×650 without measured panel overflow.
- Native `npm run build:esp32` and gzip integrity check passed. Artifact:
  172,318 bytes (168.3 KiB), +288 bytes versus FIG-09, 94.5% of the 178 KiB
  advisory budget. SHA-256 `55a6595f7c35d23950f446bc6f3b6e26027a46ecd8fab255f3539f21724c869d`.
- Exact rollback FIG-09: 172,030 bytes, SHA-256
  `79f1bf5ec5c2973041252cef05dd6709e4b30c50a24c57fac23610afe4729cb3`.
- Real ESP32, its actual configuration and iPad Safari remain untested here.
- Full final npm test: all 56 discovered test files plus WebUI, resource-loading and strict translation checks passed.
