# FIG-01 — Architecture audit and workspace contract

Baseline: upstream 96861b1; FIG-00 documentation ff5141d. Source audit only; no runtime changes.

## Integration map

| Area | Existing source | Contract |
|---|---|---|
| Root | src/App.tsx:55–82, 280–755, 828–981 | Keep one AppContent, ControllerJobTracker and ViewportProvider; do not duplicate connection, startup, watchdog or file events. |
| Tablet | TabletMainShell.tsx, TabletCompactLandscapeLayout.tsx, TabletAccordion.tsx, TabletTabbedPanel.tsx | Add optional shell at existing tablet composition boundary; preserve original shell and mobile/desktop. |
| Navigation | src/lib/tabletTabs.ts; App.tsx:736–755 | Existing gcode:load and gcode:preview-upload must select Run/viewer; config:show-studio must select Files. |
| Machine | src/store.ts, src/store/gcode.ts, src/store/gcodeSender.ts | Use existing stores as authoritative state; no duplicate machine model. |
| Global controls | App.tsx:834–865, 960–981; Header.tsx | Keep reconnect/restart overlays, ManualATCPrompt, HoldPrompt, settings close guard, About and full plugin outside tabs. |
| Jog | JogPad.tsx:259–273, 897–913 | One active jog control instance; preserve release/cancel, blur, pagehide, visibility and cleanup. |
| Probe | ProbePanel.tsx:727–755 | Local running state and response subscriptions; unmount clears timeout and resumes traffic, not proof of motion cancellation. Do not unmount an active cycle or silently discard its state. |
| Viewer | GCodeViewer.tsx; TabletTabbedPanel.tsx:70–78 | Existing viewer uses shared model but local rendering state; validate fit/resize on reveal, avoid duplicate WebGL contexts. |
| Setup | SettingsPanel.tsx:1720–1758 | Reuse existing settings modal and request-close guard; preserve job and restart guards. |
| Updates | src/lib/updateCheck.ts | GITHUB_REPO currently figamore/FigUI; custom deployment must not silently install upstream UI over fork. Audit release and Studio URLs before distributing. |

## Workspace design

Run: existing DRO, GCodeViewer, JobControl and overrides; keep job control reachable from all tabs when job active. Jog: existing TabletJogPad and DRO. Probing: existing ProbePanel, capability gated using original probe/toolsetter detection. Tools: ManualATCPanel when supported. Files: FileManager, macros and terminal reachable without losing functionality. Setup: existing guarded SettingsPanel. Plugins: retain full/jog/workspace/controls launch and close paths; until equivalent slot handling is verified, use original shell for plugin sessions. CAM deferred; no empty or misleading operational controls.

Prefer separate persisted workspace preference over changing automatic viewport classification. Default remains original FigUI. Only enable custom shell on supported landscape viewport; fall back to original on unsupported sizes. Do not force page-wide touch-action:none; preserve editor input, viewer gestures and accessibility. No page scrolling in supported landscape; allow bounded internal scrolling where necessary. Keep minimum touch targets and safe-area insets. Use existing i18n mechanism for new strings and existing generated icons.

## Lifecycle acceptance criteria

- Tab changes never reconnect or reset controller state.
- Active probe cannot lose its response handler or timeout through navigation, orientation, plugin launch or layout change; design explicit lifecycle ownership before enabling new shell.
- Jog release/cancel remains effective when switching tabs or backgrounding; no hidden keyboard jog instance.
- Active job hold/resume/abort and global prompts remain accessible regardless of selected tab.
- File selection and preview upload select Run; Config Studio navigation selects Files.
- Preserve capability gates, settings dirty-close behavior, plugin close behavior, cached preview recovery and original fallback.
- Test at 1024x768, 1180x820, 1366x1024 and compact landscape; real Safari verification required.
- Theme changes must preserve alarm, disabled, focus and active-state contrast; reserve new theme class in Vite mangler and extend store validation, CSS selectors and settings choices together.

## Build and release gates

Existing .github/workflows/bundle-size.yml runs base/PR builds with Node 24, compares gzip bytes, warns at 3072-byte growth or 182272-byte total. It is not a full test workflow. Record baseline npm ci, npm test, build, build:esp32, test:config and test:studio results before implementation; measure same Node/npm and lockfile. Do not publish a custom controller image until update provenance and matching Studio assets are verified. Preserve rollback image.

## FIG-02 scope

Add optional DarkScreen-inspired theme only, retaining four original themes. No layout or controller changes. Validate persistence, theme switching, CSS mangling, i18n, visual contrast and gzip size. FIG-03 then adds optional workspace shell after lifecycle risks above are resolved.

## Verification status

Source inspection completed for App, tablet shell/tab components, Header, SettingsPanel, JogPad, ProbePanel, GCodeViewer, tabletTabs, types, updateCheck and bundle workflow. No build, automated test or physical machine test executed in this audit. FIG-00 execution gates remain open. No runtime code changed.
