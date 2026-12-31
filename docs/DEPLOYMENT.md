# ESP32 deployment, provenance and rollback

## Current verified deployment

FIG-13 is the combined FIG-11–13 development candidate for supervised operator acceptance. Read the [stage report](FORK-PASS-FIG-13.md) for build/verification evidence and limitations. The previously accepted FIG-09A package remains the exact rollback; nothing is automatically installed or published.

| Identity | Value |
| --- | --- |
| Approved runtime pass | FIG-09A |
| Source development commit | `c9a94a0dcc278769d5d2c770bdb81bab413e2f30` |
| Delivered archive | `FigUI-FIG-09A-ESP32.zip` |
| Delivered `index.html.gz` | 172,318 bytes (168.3 KiB) |
| SHA-256 | `55a6595f7c35d23950f446bc6f3b6e26027a46ecd8fab255f3539f21724c869d` |
| Exact preceding rollback (FIG-09) | 172,030 bytes |
| Rollback SHA-256 | `79f1bf5ec5c2973041252cef05dd6709e4b30c50a24c57fac23610afe4729cb3` |

Source provenance and previous pack/test details: [FIG-09A report](FORK-PASS-FIG-09A.md). This is the package previously delivered to the operator; not a newly published GitHub release. Do not infer the deployed file from the upstream About version or npm version. Compare its artifact identity/features and source commit. Different build inputs, exact file bytes, catalog/build ID and toolchain may change an otherwise functionally equivalent gzip.

## FIG-13 development candidate

The [FIG-13 report](FORK-PASS-FIG-13.md) records the combined FIG-11–13 design, tests and outstanding acceptance. The packed candidate is 175,239 bytes (171.1 KiB), SHA-256 `0afb1aa76190f5c2196d54e719089c3f535cc694e5229f190349b970dae5830b`. Keep the exact FIG-09A rollback above. The operator must explicitly accept the candidate after actual controller and iPad testing.

## Windows one-click build

After cloning the fork and selecting a clean `develop` branch, double-click [`build-deployment.bat`](../build-deployment.bat) in the repository root. Git, Node.js 24 (recommended) and npm must be available on PATH. For an existing checkout, first pull the change introducing the launcher.

The launcher calls [the portable build helper](../scripts/build-deployment.mjs). It fast-forwards only from `origin/develop`, rejects a dirty tracked working tree or local-only commits, preserves prior generated artifacts, runs locked `npm ci`, `npm test` and `npm run build:esp32`, and verifies the gzip.

- **Upload candidate:** `artifacts/deployments/latest/index.html.gz` (a copy of the verified `dist/index.html.gz`).
- **Archive:** `artifacts/deployments/archive/<sha256>/index.html.gz` with source commit, timestamp, locale, build tool versions, byte size and hash in `build-<commit>.json`. Existing files with unknown origin are preserved and labeled `preexisting.json` rather than assigned an incorrect commit.
- If a pull, test, build or validation fails, the script reports failure and retains the last successful latest copy and archives. Do not use an incomplete `dist/` result.
- Run only one build at a time. For terminal/automation use, run `build-deployment.bat --no-pause` (Windows) or `node scripts/build-deployment.mjs` (other platforms from the repo root).

This produces a **local development deployment candidate**, not a published release, and makes no controller changes. The previous operator-approved package remains authoritative until a new candidate is accepted. Do not mistake a successful build for hardware acceptance.

## Build and package an approved runtime pass

Use the locked dependencies and Node 24. Clean checkout with known source head:

```sh
npm ci
npm test
npm run build:esp32
gzip -t dist/index.html.gz
wc -c dist/index.html.gz
sha256sum dist/index.html.gz
```

On Windows PowerShell after build:

```powershell
(Get-Item "dist/index.html.gz").Length
Get-FileHash "dist/index.html.gz" -Algorithm SHA256
```

The packer compresses the single embedded WebUI with Zopfli; `dist/index.html.gz` is the uploadable file, not the expanded `index.html`, demo or ordinary Vite build. Do not run another build that overwrites `dist/` before archiving it. Measure against the previous known-good artifact. The current 178 KiB budget and 3 KiB growth warning are review thresholds, not proof of sufficient flash or RAM on every controller. Verify actual filesystem space.

Recommended archive structure for each approved runtime pass:

```text
FigUI-FIG-xx-ESP32.zip
  index.html.gz                         # exact new upload
  rollback/index-FIG-previous.html.gz   # exact previous approved deployment
  release-notes.md                      # commit, pass, locale, tests/limits
  SHA256SUMS.txt                        # both byte sizes and hashes in notes
```

Preserve the old artifact by copying it, not rebuilding old source and assuming equivalence. Include exact commit, locale, Node/npm versions, sizes, SHA-256, verification and known limitations. If rollback file is absent or its identity is uncertain, say so and do not label a regenerated file as the exact rollback. Keep packages in the operator's archive/release storage, not in the tracked source tree. Do not manufacture a new build number for docs-only changes.

## Manual installation

1. Make the machine stationary and safe; ensure no job/ATC/probe/jog is active and that independent physical controls are available. Use a supervised installation, not an agent's automated test.
2. Save the currently deployed WebUI (if possible), supported controller configuration/YAML and relevant local preferences; keep a known-good versioned gzip off the controller.
3. Confirm the new package, size, hash and sufficient local filesystem capacity. Extract the archive locally but leave `index.html.gz` compressed.
4. Upload that exact file to the FluidNC local/internal filesystem root as `index.html.gz` using the controller's existing supported file transfer method. Do not overwrite config, erase flash, change firmware or install the rollback file alongside it by mistake.
5. Reload the controller's LAN page, using a fresh browser tab/cache refresh if necessary. Select Tabbed layout and DarkScreen theme if preferences are new. Check status and that the expected tabs/actions load. If a stale cached interface remains, assess site data carefully: clearing it can erase tool records, presets, cached programs and Studio assets.
6. Do read-only checks first, then supervised non-cutting acceptance below. If the new UI fails, restore the previous exact file **under the filename `index.html.gz`** through the supported recovery/file upload procedure and refresh. If file transfer is unavailable, follow FluidNC's supported recovery procedure rather than guessing flash addresses or commands.

A browser URL pointing to the controller is not a reason for agents or automated tests to connect to it. Use a trusted LAN; no Internet exposure, firmware flash or remote configuration change is part of this project workflow. A separate PC is not required for normal tablet use, but supported recovery tooling may be necessary if the WebUI cannot load.

## Upstream release and Config Studio boundary

The fork inherits several upstream asset sources:

| Source | Current behavior / limitation |
| --- | --- |
| [updateCheck.ts](../src/lib/updateCheck.ts) | `GITHUB_REPO = 'figamore/FigUI'`; About/update metadata refers to upstream release versions, not fork pass identities. |
| [language.ts](../src/lib/language.ts) | Language-specific file URLs use upstream Pages `firmware/v…`; installing one may replace the fork UI. |
| [remoteConfigStudio.ts](../src/lib/remoteConfigStudio.ts) | Studio downloads reference upstream Pages. The requested exact build-ID/locale assets may not be hosted there for a custom fork. A successfully downloaded compatible build may be cached for that browser origin. |
| [plugins.ts](../src/lib/plugins.ts) | Registry/asset locations reference upstream GitHub raw/CDN; plugin functionality and compatibility depend on the plugin. |
| [.github/workflows/release.yml](../.github/workflows/release.yml) | Existing manual version publishing flow builds releases and Pages assets; it has not been converted to a fork-release pipeline in FIG-10. |

Keep using manual, verified fork packages. Do not approve upstream automatic updates or language replacements as a fork installation. Prefer the existing Machine Config/raw YAML routes when remote Studio cannot load. Developer Studio loads local source in `npm run dev` and standalone assets can be built locally with `npm run build:studio`; check requested build ID and matching hosted assets before any separate publication. The inherited Pages pipeline preserves older Studio builds using `scripts/prepare-config-studio-pages.mjs` and `config-studio/archive.json.gz`; keep that compatibility contract if release isolation is later implemented. `scripts/config-studio-build-id.mjs` hashes exact inputs and locale, so separate builds need matching assets. Internet access, successful asset caching and the same origin affect availability; do not claim complete offline/PWA functionality.

Future work: separately approve fork-specific versioning, update/language URLs, Studio and plugin asset hosting/matching contracts, tests and release process. No URL, version, workflow or production behavior was changed in FIG-10. Until then the fork's `FIG-xx` pass and SHA-256 are the reliable release identifiers (npm and inherited upstream version labels are not).

## Controller acceptance

These checks require the operator, actual configured FluidNC and iPad Safari. They are not evidence that automatic tests passed on physical hardware. Use a supervised stationary/non-cutting sequence, independent emergency stop, adequate clearance and known physical constraints. Stop when anything is unexpected.

- [ ] Confirm controller identity and status, exact expected UI, network loss/recovery, browser refresh and language/layout behavior. No unexpected reset, config or file write.
- [ ] Read-only check Work/Machine positions, WCS, mode, units, feed/spindle feedback, all tabs, tool/file/program identity and setup groups; compare to controller.
- [ ] Inspect actual physical iPad viewport with Safari chrome, orientation and keyboard. Check touch accuracy, selection, input entry, modal reachability, no clipped controls and layout fallback.
- [ ] Confirm independent emergency stop and physical safety controls; verify jog release/cancel and hold/abort behavior in a safe supervised test, including connection loss.
- [ ] Confirm real probe/toolsetter assignments, input wiring/polarity and state changes independently. Verify probing clearance, contact report and subsequent retract/offset outcome under supervised non-cutting conditions; never bypass an unavailable control.
- [ ] Verify actual installed tool, correct work offset/units and preview vs frame behavior. Review generated operations program and clearances separately. Check job state, hold/recovery and source identity before cutting.
- [ ] Record machine/firmware, UI artifact, observations, mismatches and any skipped tests; retain rollback. Do not declare the whole system production-safe from demo/packed mock testing.

When reporting a fault include the exact deployed file/pass (hash if obtainable), FluidNC firmware/configuration evidence relevant to the issue, screenshot, active state and reproduction steps. Remove private addresses/credentials from public logs.
