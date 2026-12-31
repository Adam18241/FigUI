# CNC/UI-inspired DarkScreen style guide

**Revision 3 — approved at FIG-10P, implemented by the FIG-13 development candidate.** This is the house design contract; FIG-09A remains the previously accepted runtime. Its exact previous design guide is available in [FIG-10 history](https://github.com/Adam18241/FigUI/blob/e5063f6469941bd06330baa7bc0b499db12f51a0/docs/UI-STYLE-GUIDE.md). See [implementation plan](UI-REDESIGN-PLAN.md) for the migration and [roadmap](ROADMAP.md) for milestones.

The operator's own CNC/UI v0.1.32 Run, Setup and Probing screenshots are the visual references: single integrated navigation, full-width DRO, compact blue-grey panels and amber selection, clear graphical task cards and two-pane workspaces. They depict a simulator; do not reproduce simulator-only labels, controls or fictitious machine data in the actual WebUI. This house style is a deliberate evolution of the current fork, not a copy of an unrelated commercial HMI or a recolor of upstream FigUI.

## 1. Design goals

- **Operator-first:** Navigation follows actual machine work (run, set up a part, probe, tool, generate, file, diagnose, configure). A control belongs where the operator needs it; every visual has a purpose.
- **Direct manipulation:** Prefer visible graphical cards for features and segmented controls for small fixed choices. The user should recognize a feature and select it with one touch, then see the parameters and direction. Avoid dropdown-heavy routine work; reserve dropdowns for long/variable sets or advanced editors.
- **Purposeful density:** Consistent touch targets, alignment, meaningful graphics and readable state; no gratuitous whitespace or filler icons/badges, but do not crowd readouts or warnings.
- **Machine truth and safety:** Readouts, conditions, reported status and local planning are distinct. Never fake data or display a command as completed before controller evidence. Unavailable or stale means unavailable.
- **Consistency:** Shared tokens/components and spacing across all tabs. Preserve accessible native control behavior, touch, keyboard and focus across original layouts.
- **No scrolling or zoom for routine landscape:** Prioritize a native-app-like workflow on the dedicated iPad. Permit bounded navigation/pagination for large files, editor, terminal, config and plugin contexts.

## 2. Layout and navigation

### Persistent regions

```text
+--------+------------------------------------------------+----------+
| ID     | Run Setup Probing Tools Operations Files ...   | STATE    |
+--------+------------------------------------------------+----------+
| Work / Machine / Both | X value | Y value | Z value | WCS / units  |
+--------------------------------------------------------------------+
| Task panel with title/status strip | Secondary task/detail panel   |
|                                    |                               |
|                                    |                               |
+--------------------------------------------------------------------+
| Active program / source | Modes | Inputs | Tool | Connection       |
+--------------------------------------------------------------------+
```

The approved primary tabs, exact order: **Run | Setup | Probing | Tools | Operations | Files | Diagnostics | Settings**.

- Header: one compact horizontal band with existing project identity, labelled navigation, machine state and connection. Navigation uses a small functional icon beside the label. Neutral tabs merge into header; selected one is amber with warm surface, outline and strong bottom/pressed signal. Active tab is apparent without color. Compact accessible secondary utilities for About, reset, fullscreen and pinned macros; no hidden critical controls. Preserve active job/ATC/probe and alarm prompts independent of tab.
- Common horizontal DRO: three primary axes side by side in dark inset cards; mode controls and WCS/units clearly labelled. More axes and Both mode must remain available/readable, group into a compact second line or explicit pager if necessary, never hide coordinates without access. On non-Setup tabs read-only rather than moving by touching position. Work coordinate editing, WCS selection and home/zero/position operations belong inside Setup. Show unavailable values rather than fabricated zero. Numeric values white/light, axis labels semantically colored.
- Body: full available width, two adaptive panels where tasks benefit. Run viewer roughly 60–62% and controls 38–40%; Setup and Probing roughly 50/50; Operations flexible editor and preview; Tools/Files/Diagnostics/Settings adapt to actual task. These are starting ratios, not rigid pixel locks. Align top/bottom edges and gutters, let meaningful content use space; no redundant permanent left DRO column. Use CSS grid/flex with min-width/min-height zero, bounded overflow, safe-area padding and actual visual viewport.
- Panel: contrasting blue-grey header bar with title and only meaningful status/context to right. Main surface lower contrast, recessed diagrams/input fields. One purposeful final action row at bottom of task panel. Controls aligned and labeled consistently; no repeated page heading when header already establishes context.
- Footer: stable job identity/source (active/loaded), relevant reported modes, tool, input and connection. Avoid verbose repeated status. Use latest real evidence; keep actual job actions accessible elsewhere during a job.

### Viewports

| CSS viewport | Review requirement |
| --- | --- |
| 1080×810 | Primary intended 7th-generation iPad landscape at DPR 2 (2160×1620 physical pixels); capture native-resolution screenshots and check actual Safari visible viewport. Specific reference-size verification pending FIG-14. |
| 1024×650 | Compact landscape (browser chrome); all routine primary actions fully reachable. |
| 1024×768 | Base iPad-class landscape; all task card labels and inputs readable. |
| 1180×820 | Original reference size; assess original screenshot proportions, modern functional improvements. |
| 1366×1024 | Large tablet; panels use space purposefully without oversizing labels or tiny central content. |

The existing Tabbed layout selection (landscape visible height ≥640 CSS px, no competing plugin slot, active probe keeps workspace access) remains the starting boundary. At ≤720 px use compact spacing, not undersized touch targets. Original portrait, very short landscape, desktop and plugin/adaptive layouts remain viable. Do not remove them. Preserve theme/layout independence; DarkScreen uses the target palette, other themes use corresponding shared variables. Respect real visual viewport, iPad browser chrome, orientation and keyboard. Routine operating surfaces suppress unintended selection/drag; allow text selection/editing in inputs, text editors and terminal and purposeful viewer gestures. Do not promise Safari or PWA behavior without physical verification.

## 3. Target color palette and semantic tokens

Use the existing CSS variable system in `src/index.css`, with scoped DarkScreen target values approximating the operator's source screenshots; these are agreed implementation defaults, verify actual contrast and make purposeful adjustments in the combined pass. Don't hardcode one-off values or change all themes at once.

| Token / role | Target DarkScreen value | Purpose |
| --- | --- | --- |
| `--bg` | `#19222C` | Shell/background |
| `--surface` | `#1E2A36` | Main panel |
| `--elevated` | `#293844` | Panel header, neutral controls |
| `--workspace-surface` | `#111C25` | DRO, fields, toolpath and diagrams |
| `--border` | `#414E5B` | Standard boundaries/dividers |
| `--border-strong` | `#627584` | Interactive/strong boundaries |
| `--text-primary` | `#ECF2F6` | Main text, readout values |
| `--text-muted` | `#AAB9C5` | Labels and units |
| `--text-dim` | `#8D9EAC` | Tertiary information only |
| `--accent` | `#E9AE68` | Neutral action/selection |
| `--accent-hover` | `#F3C48D` | Hover/focus enhancement |
| `--selected-bg` | `#443428` | Active navigation, cards, segment |
| `--selected-text` | `#E9AE68` | Selected label |
| `--dro-color` | `#ECF2F6` | High-contrast coordinates |
| `--info` | `#75B8D9` | Informational state and cyan cut path |
| `--ok` | `#7ACBA3` | Positive/confirmed status |
| `--warn` | `#F4C46A` | Hold/attention; label and icon distinguish from selection |
| `--danger` | `#FF8585` | Alarm/danger/destructive action |
| `--teal` | `#7BE4C4` | Entry/probe graphic hint |
| `--purple` | `#BEA0F5` | Existing specialized accent only |

Positive solid button uses dark green `#23513E`; red `#7E3535` for danger and dark amber `#66502A` for explicit caution. Use existing semantic button classes (`btn-ok-solid`, `btn-danger-solid`, `btn-warn-solid`) and readable light text; primary amber fill requires dark text. Selected cards use amber text and border on warm dark background, not warning icon. Keep selection and warning semantically separate even though both are warm colors. Disabled controls are real disabled state, not merely lower opacity; use readable explanatory text for why unavailable.

Axis labels X soft red (`#E99A9A`), Y soft green (`#98C9AC`), Z blue (`#99BCE7`), A/B/C existing differentiated semantic colors with explicit text. Prefer scoped axis-role tokens where necessary rather than conflating state colors. Axis color is identity, not status; use axis and sign labels always. Use cyan/blue for actual cut path, neutral feature boundary, dashed amber for rapid, teal for planned entry; legends and line styles distinguish. Actual report/command/motion status uses separate labels. Toolpath may use existing renderer palette if visually compatible; do not change path semantics to use selection color. Avoid decorative gradients/gloss, neon shadows or new fonts.

## 4. Typography and spacing

Retain system UI sans-serif and monospaced/tabular coordinate/code/number values. Purposeful compact text, clear labels, nearby units, sign and precision; do not crop decimals/minus signs or long tool/file identity. Uppercase small technical labels only when readable; normal case for navigation/actions. Existing local icon subset; use familiar symbols (no decorative assets or new packs).

| Shared standard | Normal | Compact ≤720px |
| --- | --- | --- |
| `--ds-gap` | 8 px | 5–6 px |
| `--ds-pad` | 10 px | 6 px |
| `--ds-radius` | 5–6 px panels; 5 px controls | Same |
| `--ds-touch` | ≥44 px | Same |
| `--ds-label` | 13 px | 12 px |
| `--ds-body` | 14 px | 13 px |
| `--ds-title` | 15 px, semibold/bold | 14 px |
| Header navigation | 48–56 px band, ≥44px buttons | ≥44px |
| Horizontal DRO | ≈52 px coordinate cards, bold 28–32 px at reference size, responsive | ≥44px coordinate cards; readable 23–28 px depending width/axes |
| Input / select | 16 px, ≥44 px routine controls | Same |
| Primary machine action | ≥48 px; Run start prominent | Same |
| Feature cards | Three columns × two rows for six probe families, roughly 80–94px high at 1180×820 | Compact ~64–76px target, never under 44px or clip labels |

Use 4/6/8/10/12 px spacing increments and consistent card gutters. Existing dense technical captions/legends may be 11–12 px but never be the sole warning, key coordinate or undersized touch action. Reduce duplicate metadata, gaps, padding or use purposeful pagination before shrinking controls. Align corresponding fields/buttons with consistent widths and label baselines. Don't force short screens to use huge type or crop long translated labels.

## 5. Component and interaction standards

| Component | Standard |
| --- | --- |
| Navigation | Integrated single strip, visible labels/icon, selected amber border and underline, predictable original adaptive fallback. |
| Graphical choice card | Neutral surface, clear small schematic, concise feature name; selected surface/border and normal semantic state. Use existing SVG paths/helper imagery, not irrelevant photos or generic decorative icons. `aria-pressed` and focus state; disabled reason and actual disabled semantics; one direct selection action, never command/execution. |
| Segmented choices | Small fixed sets e.g. axis, direction, WCS, stages, coordinate mode, tool sub-tabs. Display all choices when practical. |
| Button | Existing shared classes, verb+object, touch target, primary next action per group, status-specific colors; visual position stable. |
| Numeric field | Consistent label/unit, 16 px input, sign/decimal correct, error near affected parameter. Use current parsing, conversion and validation; never silently adjust invalid measurement. |
| Readout | Recessed card, axis label and value, explicit Work/Machine/Both, WCS and units; numeric tabular. No synthetic value on stale/disconnected. |
| List/detail | Useful header, columns aligned, explicit identity and action. Large list navigation/pagination; purposeful truncation with full identity accessible. |
| Diagram | Responsive SVG/renderer matching real feature/direction/parameter, dimension labels and legends; meaningful sketch, not a claim of physical clearance or success. |
| Results and diagnostics | Real controller or generated data only, distinguish planned/action/report/completed; empty state explains next step. Never add filler "SIM READY" status to live UI. |
| Modal/editor | Clear purpose, accessible focus/cancel/close, meaningful confirmations, no accidental state change. Preserve global prompts and deliberate editor scroll. |

Use semantic buttons, native input controls, labels, accessible names for icon-only buttons, programmatically conveyed selected/disabled state, focus-visible 2 px outline, logical keyboard order and touch interactions. Hover is an enhancement; selected, pressed and focus states must work without hover. Aim for WCAG AA contrast on all meaningful controls/text; don't claim compliance without testing. Avoid relying on color alone. Respect direction in diagrams (XY orientation, Z, selected approach), use labels for status and result. Keep busy submission prevention and actual per-action state gates; do not use a visual disabled state instead of the handler guard. Preserve translated strings/keys and long labels in the existing locale catalogs.

## 6. Workspace-specific standards

### Run
Large program/viewer card and vertically stacked Cycle control/Machining panels. Real filename/source, actual viewer controls, progress and active program, green start only where executable, Hold/Abort/Resume/recovery with clear meaning. Show live spindle/feed and overrides. Preserve Frame as motion distinct from Preview and SIM. SD/local sender and job/global prompts remain accessible across tabs; cached toolpath is not current-file confirmation. No suggested machine state from example screenshot.

### Setup
Split manual jogging and part setup. Direct arrow cluster X/Y/Z (configured additional axes accessible), signed color+labels, step/fine/continuous selection and feed; release cancellation/watchdog retained. Right sub-tabs **Reference & zero | Position | Work offsets | MDI** with direct controls. Home/zero matrix, selected-axis action, Set vs Go, active WCS cards and terminal input. Distinguish view/mode selection from controller command; don't implement guessed offsets. Confirm all-axis home/zero, preserve original busy/alarm/ATC guards and pending stop. Navigation from Tools uses Setup. Configuration is in Settings, not part preparation.

### Probing
Left six families mapped to existing 11 cycle IDs (see [plan](UI-REDESIGN-PLAN.md#graphical-probing)), context-specific directional/axis segment, accurate feature/approach diagram, clear physical setup instructions. Right actual parameters with units, reported input, results/contact data and stable guarded execution area. Parameters/result/contact tabs only for genuinely useful data; maintain per-cycle presets and accessible active/held/error state. Never offer simulated response selection in live UI. Probing tab always visible. Unsupported/unconfirmed/conflicting inputs disable execution, toolsetter-only Z surface; stale "Not confirmed" is not inactive. A card never probes automatically; Z shortcut selects only. Do not add unsupported corner/boss routines or imply offset/retract completion from PRB alone.

### Tools
Direct subtabs for library, tool setup, spindle and overrides as applicable; consistent selected rows, detailed tool graphic, add/edit/delete/use actions, validation. Browser-local reference vs actual controller tool/ATC distinct; diameter handoff not compensation/installed-tool proof. Home/position in Setup, Z reference to Probing without motion.

### Operations
Graphical selector for the seven actual generators (facing, rectangular contour, rectangular pocket, rounded slot, circular bore, drilling, circular hole pattern). Compact state-aware Geometry → Cutting → Review. Exact dynamic feature/paths and linked parameter dimensions. Stage/draft retained; explicit validated tool/WCS, feed/cut data, reviewed program and Download/Load in Run with no implicit execution. Feed-only estimate, no stock/collision verification or fictional full CAM. Keep WCS small direct choices where feasible.

### Files
Purposeful controller/SD/local source, visible location, aligned filename metadata and consistent actions/row heights. Deliberate pagination, no fake empty in unavailable/error state. Preserve editor, macros, plugins, transfer actions and load without start. Terminal access in Diagnostics; provide intuitive route if appropriate.

### Diagnostics
Useful controller/connection, state/alarms, reported inputs, terminal and actual status/commands. No fake E-stop feedback, no unauthenticated diagnostic "health" guarantee, no new high-frequency polling merely for visualization. Keep technical message text copyable and terminal intentionally bounded. Follow existing permissions; not a bypass.

### Settings
Application preferences and machine configuration distinct. Existing grouped report/axis views and searchable settings, config editor/Studio, network/device data and plugin lifecycle fully accessible; unavailable data stays unavailable. Preserve explicit config edit/save/restart and backups. Layout/theme independent, advanced editors retain their purpose-built controls.

## 7. Review and test checklist

- [ ] Check all 8 primary tabs, selected state, meaningful global status, and horizontal Work/Machine/Both DRO at 1080×810 (DPR 2), 1024×650, 1024×768, 1180×820, 1366×1024 and multi-axis cases.
- [ ] All routine touch targets ≥44 px, no body scrolling/zoom requirement, clipping or inaccessible action; sensible responsive fallback, safe-area, keyboard and existing viewer gestures.
- [ ] Common palette, contrast, typography, spacing, header and bottom alignment, semantic color and direct controls. No redundant headings, dropdowns for small fixed sets, gratuitous filler, fake simulator status or missing feature access.
- [ ] Accurate diagrams and all supported cycle/kind routes with live context, persistence and no implicit motion. Verify absence of "runnable" unsupported routines.
- [ ] Real reported vs planning/local data, state transitions, missing/stale/disabled/busy/alarms/job/ATC and probe input conditions. Test actual handler guards, not only visuals.
- [ ] Original alternative layouts, localization (long strings, numeric inputs), accessibility/focus and plugin/advanced editors.
- [ ] Test simulator and **actual packed ESP32 gzip against isolated mocked controller responses**; no real hardware contacts; ensure UI build/size/gzip and record provenance.
- [ ] Capture representative screenshots at true CSS sizes, with mode/commit and evidence; inspect them before delivery. Report untested iPad/FluidNC and physical checks.

See [development](DEVELOPMENT.md), [deployment](DEPLOYMENT.md) and [implementation plan](UI-REDESIGN-PLAN.md). During implementation update this guide only where an agreed/verified deviation is necessary. The target is not evidence of completed code.
