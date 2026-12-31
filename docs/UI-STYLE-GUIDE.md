# DarkScreen UI style guide

**Revision 2 — FIG-10, based on the accepted FIG-09A runtime.**

This is the authoritative design and implementation standard for the fork. The CSS and components in the current runtime are the implementation reference; the rules below define the intended standard for future work. Where an inherited component differs, address it deliberately in an approved pass, not through indiscriminate global restyling.

## 1. Design principles

The interface is a dedicated milling HMI, not a general-purpose dashboard or a recolored copy of another CNC application. Prioritize operator confidence, speed and clarity under workshop conditions.

- **Task-first:** each tab has one recognizable job. A control belongs where the operator needs it, with an obvious next step. Keep context where it matters rather than duplicating every control in every tab.
- **Purposeful density:** large touch targets, compact labels, aligned fields, meaningful diagrams and sufficient breathing room. Empty area is preferable to filler; do not introduce decorative cards, branding, animation, repeated headings or status badges merely to occupy space.
- **Consistency:** common controls, dimensions, icon vocabulary, semantic colors, alignment and status language across all tabs. Shared primitives and tokens take precedence over ad hoc styling.
- **Truthful feedback:** controller data, local reference data, preview and commanded actions are explicitly distinguished. Unknown, stale, disabled and busy are real states, not blank or false-ready placeholders.
- **Touch-first:** normal landscape operation needs no page scrolling, pinch zoom, right-click, hover or precision mouse movement. Desktop/portrait/supporting workflows remain usable without weakening the landscape design.
- **Safety-aware:** clarity, hierarchy and real state guards are more important than decorative simplicity. Do not remove meaningful confirmations, restrictions or recovery controls.

## 2. Interaction hierarchy and layout

### Workspace shell

The primary navigation is fixed and ordered: **Run | Jog | Probing | Operations | Tools | Files | Setup**. Use text with the existing small functional icon set. Selected state uses a filled selection surface, border and underline; it does not rely on color alone. Use explicit secondary tabs (e.g. tool setup/library) and stages instead of a crowded toolbar. Preserve tab identity and stable order.

- Header: product identity, machine status, connection indicator and existing global reset/fullscreen/help affordances. Keep state visible; do not use reset as a normal navigation action.
- Main: aligned left context and right task area. Readout and program context share the same visual language. Do not duplicate context that is already clearly present.
- Footer: concise active modes, input/tool status and relevant information; the strip must not turn into a scrolling log.
- Modals/overlays: one clear purpose, meaningful title, understandable cancel/close and action. Preserve keyboard/focus behavior. Critical hold/ATC/status dialogs are global and must remain legible on any tab.
- Place commit/next actions toward the bottom of the relevant task panel; keep equal peer card bottoms aligned where the workflow permits. Secondary action stays next to the data/object it acts on.

The normal layout is a flexible grid/flex shell rather than a scaled desktop page. Use `minmax(0, …)`, `min-width:0`, `min-height:0`, stable flex sizing and safe-area padding. Where primary workspace uses a two-column grid, roughly 29% left, 71% main is the ordinary starting point; Jog uses more room (roughly 36% left) for position context. Respect actual component sizing rather than forcing absolute pixels. Nested cards should share top/bottom edges and gutters. Size the task panel to available height; avoid fixed viewport-dependent empty blocks.

### Supported sizes and fallback

| CSS viewport (landscape) | Review focus |
| --- | --- |
| 1024×650 | Short landscape with browser chrome; compact spacing, reachability and no inaccessible bottom actions. |
| 1024×768 | Base iPad-class landscape layout. |
| 1180×820 | Common landscape tablet working area. |
| 1366×1024 | Larger iPad landscape; preserve purposeful use of space and readability. |

Measure actual **CSS visual viewport**, not screen hardware pixels. The workspace is selected by Tabbed layout, landscape, sufficient visible height (at least 640 CSS px) and absence of competing plugin content; compact spacing applies at 720 px or less. Theme is selectable independently. At shorter heights, portrait, plugin contexts or original layout preferences, retain existing adaptive layouts; a running probe keeps access to its workspace. Never hide a control behind a panel simply to pass a screenshot. Lists use pagination or a deliberately bounded list/editor area. Advanced editor, terminal, plugins and exceptional data-heavy dialogs may scroll internally; they are not routine CNC controls.

Use safe-area insets, respect visual viewport changes, and verify browser chrome, orientation and on-screen keyboard transitions. Current viewport prevents routine page zoom; non-editable operating surfaces suppress selection/drag, but text inputs, editors and terminal must support normal text selection. Do not disable pinch/drag needed by the toolpath viewer. Native iPad Safari and home-screen/standalone behavior require separate hardware validation; no service-worker/offline-PWA guarantee is implied.

## 3. Color system

Theme values below are the current `.darkscreen-dark` definitions in [src/index.css](../src/index.css). Consume CSS variables; do not hardcode values on individual buttons. Existing original themes must remain functional.

| Token | Hex | Meaning |
| --- | --- | --- |
| `--bg` | `#111519` | Base workspace background |
| `--surface` | `#1b2127` | Main panels/cards |
| `--elevated` | `#252c33` | Secondary surfaces, neutral buttons |
| `--workspace-surface` | `#0d1216` | Recessed instrumentation/preview surface |
| `--border` | `#414b55` | Standard component boundary/divider |
| `--border-strong` | `#697782` | Interactive field/strong boundary |
| `--text-primary` | `#e6ebef` | Main label and readable content |
| `--text-muted` | `#a8b5bf` | Secondary labels, context and units |
| `--text-dim` | `#8998a4` | Tertiary information; not critical instructions |
| `--accent` / `--info` | `#75b8d9` | Selection, information, primary neutral workflow |
| `--accent-hover` | `#96cce6` | Hover (where available) |
| `--selected-bg` | `#294b60` | Selected tab, row or mode |
| `--selected-text` | `#e6ebef` | Selected control text |
| `--dro-color` / `--teal` | `#7be4c4` | Coordinate/instrumentation numbers, graphical entry |
| `--ok` | `#50d890` | Positive status/valid evidence |
| `--warn` | `#f4c46a` | Caution/hold/attention/rapid depiction |
| `--danger` | `#ff8585` | Alarm, error, dangerous action, X axis |
| `--purple` | `#bea0f5` | Existing specialized accent (avoid arbitrary extra colors) |

Solid semantic button variants use dark green `#235b42`, dark red `#7e3535` and dark amber `#66502a` with light text. Primary blue uses dark text `#111519`. Use existing `btn-primary`, `btn-ok-solid`, `btn-danger-solid`, `btn-warn-solid` classes and shared states. No glossy gradients, broad neon glows, decorative shadows or random accent colors. A subtle semantic axis selection glow is already present.

**Axis identity**: X red, Y green, Z blue; always include X/Y/Z text, sign and consistent coordinate convention. Do not use these axis colors as a declaration of status. The readout values retain teal. Draw feature boundary neutral, cut path blue, rapid amber/dashed, entry teal (with legend and line style). Use the same meanings in probe/cam diagrams wherever applicable. A positive/confirmed state does not imply electrical/mechanical safety.

## 4. Typography, spacing and dimensions

Use existing platform/system sans-serif for interface text, monospaced/tabular numerals for DRO, coordinates, code, numerical summaries and aligned file sizes. Keep units close to associated values; don't crop minus signs, decimals, tool numbers or filenames. Case should be consistent: readable sentence/title case controls, concise section headings, firmware literals unchanged. Use local icon subset, not decorative images, external fonts or new icon libraries.

| Shared token / component | Normal | Short landscape (≤720 px) |
| --- | --- | --- |
| `--ds-gap` | 8 px | 5 px |
| `--ds-pad` | 10 px | 6 px |
| `--ds-radius` | 4 px | 4 px |
| `--ds-touch` | 44 px | 44 px |
| `--ds-label` | 13 px | 12 px |
| `--ds-body` | 14 px | 13 px |
| `--ds-title` | 15 px | 14 px |
| Numeric/text inputs and selects | 16 px, routine controls ≥44 px high | Same |
| Run action controls | ≥48 px min-height | Same |
| Routine action icon target | ≥44×44 px | Same |
| Readout, single mode | `clamp(20px, 2.8vw, 37px)` | Responsive |
| Dual Work/Machine readout | `clamp(14px, 1.68vw, 24px)` | Responsive |

Small existing technical captions, legends and dense summary cells may use 11–12 px; never make these the sole warning, key value or tiny touch action. Inherited low-density panel corners may be 5 px and jog clusters 6 px. Treat those as deliberate exceptions, not new defaults. Reduce gaps, pad and nonessential metadata first to fit a short workspace; do not shrink operational buttons below touch minimum. Use 4/6/8/10/12 px increments in existing contexts; avoid unmotivated per-tab values.

## 5. Shared component patterns

| Pattern | Standard |
| --- | --- |
| Panel | Surface, one-pixel border, compact head if needed, aligned content edge. Borders/grouping must explain hierarchy. |
| Buttons | Existing `.btn` variants, clear verb+object, one primary next action per group, consistent icon/label alignment. Dangerous/reset/abort actions distinguishable with label and semantic styling. Never use a destructive color just to attract attention. |
| Select/segmented control | Same size/typography as input, current choice readable, selected fill/border/underline, `aria-pressed` or native selection semantics. |
| Numeric input | Label + units, sign/decimal, persistent real value, validation near input; native/numeric entry appropriate to Safari. Apply existing parsing and units helpers. Do not silently clamp or reinterpret an invalid measurement. |
| List/row | Header only where useful; meaningful name and associated type/size aligned; consistent action columns; pagination when needed. Truncate long text intentionally with access to full identity. |
| Empty state | Say what is absent and what action can create/load it. Never invent data, demo values or UI-only connected status. |
| Information/status | Brief text beside the object or within stable status region, long detail in a purposeful panel. Reserve badges for meaningful state. |
| Graphic | Responsive SVG or existing WebGL viewer; scale without clipping; legend, origin, axes, units and relevant dimensions near geometry. No illustration that implies inaccurate motion. |
| Modal/editor | Clear context and cancel/back; retain confirmation and unsaved edit warnings. Do not obscure critical live status unnecessarily. |

Use existing `ds-*` and `btn-*` shared classes instead of repeating CSS. Keep packer-reserved classes stable (see [Development](DEVELOPMENT.md)). Use hover only as an enhancement; `focus-visible` with a clear 2 px accent outline, selected and pressed states must be perceivable without hover. Disabled controls must look unavailable and be truly disabled in behavior. Provide a short cause near the implicated action (no probe, startup pending, active job, invalid value). Prefer a disabled action with explanation when it would otherwise disappear and confuse the operator.

### Feedback and accessibility

- Use semantic buttons/labels, native controls where practical, accessible names for icon buttons and diagrams, programmatically expressed active/expanded/disabled state, logical focus order and restored focus on modal close. Preserve keyboard use in original layouts, without inventing unsafe shortcuts.
- Don't rely on color alone: add meaningful text, icons, border, line style or state labels. Aim for WCAG AA contrast of meaningful text and controls; check actual computed colors including disabled, hovered, selected, focused and alarm states. Do not claim formal accessibility compliance without testing.
- Use readable status terms: Connected/Disconnected, Idle/Run/Hold/Alarm and explicit pending/unknown. An action status should say whether accepted, sent, reported or completed; never promise completion purely on click or acknowledgement.
- Prevent repeated submission while busy. Avoid animation that distracts or obscures state; preserve feedback immediately at action, then current controller result.
- Long translations must wrap or resize within a bounded control without losing meaning. Test longer localized labels, numeric units, precision and menus, not just English.

## 6. Workspace standards

### Run

Prioritize program identity, live position, viewer and execution controls. Make Work/Machine/Both, active WCS, units and modal state unambiguous. Keep the job controls aligned and physically accessible; distinguish hold/abort/recovery and actual controller progress from an unavailable or cached preview. Viewer is for understanding the program, not proving collision safety. Frame is a motion operation, not another preview/simulation button. Avoid hidden job controls when moving between tabs.

### Jog

Axis selection and live readout must agree; show which axis each zero/go-to-zero action targets. Separate coordinate set from physical movement. Group step/fine/continuous and feed by axis context; show units. Use a large directional cluster with consistent signs and axis color/labels; do not mirror a direction to suit visual arrangement. Preserve touch release, cancel, blur/pagehide and watchdog semantics. Keep motion restrictions clear during jobs, unavailable status, reset and ATC.

### Probing

Permanent primary navigation even with no configured input. Show cycle selection, truthful input state, diagram, relevant dimensions, live/persisted per-cycle values and explicit run status. Diagram must match cycle direction and actual sequence for edges, internal/external centres and Z; feature dimensions and approach/retract illustration must not assert physical success. Confirmed toolsetter-only means Z-surface only; unconfirmed/conflicting configuration shows diagnostic with disabled execution. Separate actual reported contact from any offset or retract. Tool setup shortcut populates/navigates, never runs the probe. Keep warnings/action visible at compact height.

### Operations

Keep stable Geometry → Cutting → Review stages with retained draft. Geometry points, axes, direction and feature dimensions should match entered values; focused parameter connects to the appropriate graphic dimension. Cutting groups tool diameter, feeds, depth and safe Z using explicit units. Review distinguishes machine envelope of generated path from verified machine travel, shows critical data/warnings and feed-only estimate, and requires explicit Run handoff/download. Use consistent blue cut, dashed amber rapid and teal entry; distinguish invalid preview from empty state. Tool selection copies local reference diameter only; incompatible type protected. No implicit controller motion or file execution.

### Tools

Separate manual library reference (browser-local, type, number, diameter) from controller-reported actual tool and ATC state. Stable list/detail editor; row selection obvious, validation inline, clear add/edit/delete/handoff actions. Tool graphic is a reference aid, not physical verification. Preserve existing tool setup/spindle/overrides and show what each action actually commands. Keep 44 px controls, labels and consistent number formatting.

### Files

Align filename, size/type and actions across rows. Keep location and source prominent; mark empty/loading/disconnected conditions without pretending an unavailable list is empty. Use explicit Load, download/edit/rename/delete as permitted by state; select does not execute. Use predictable pagination, stable row height and accessible actions. Keep terminal/editor scroll deliberate and preserve copy/selection.

### Setup

Start with reported machine configuration overview; axis/travel/rate summaries and group shortcuts should open the intended detailed area. Use consistent icon semantics for motion, homing, limits and motors. Show missing/unavailable fields as unavailable, never invented defaults; no graphical switch should imply a confirmed configuration unless controller evidence supports it. Separate application preferences from machine config; backups, explicit edits/validation and save/restart remain distinct. Advanced YAML/Config Studio retains editor-specific interaction.

## 7. Review checklist

Every UI pass should exercise **all affected tabs**, normal and compact viewport, navigation and stage persistence, blank states, long labels, numerical extremes, keyboard/typing, selected/focus/disabled/pressed styling, warning/hold/alarm/connect/reconnect states as relevant.

- [ ] At the four reference sizes, routine controls and panel bottoms aligned; no horizontal overflow, clipping or inaccessible action.
- [ ] Portrait/very short fallback and plugin lifecycle preserved; no viewport/selection regressions.
- [ ] All colors, typography, spacing and action semantics reuse shared standards; no unrelated visual clutter or copycat redesign.
- [ ] Graphics match exact parameters/axis direction, units and state; actual and planned data distinguished.
- [ ] Touch targets and focus behavior assessed; meaningful accessible names; translated text fits.
- [ ] Job/motion guards exercised in tests, not only disabled visually.
- [ ] Browser review includes demo **and a production packed UI with mocked real controller responses**; no external hardware calls.
- [ ] Record screenshot viewport, mode/scenario, current commit and bundle build; inspect every screenshot for alignment, omissions and status. Do not pass a simulator-only feature as production-ready.
- [ ] Report unresolved actual Safari and hardware checks, and compare new size/hash to the retained release.

See [Development](DEVELOPMENT.md) and [Deployment](DEPLOYMENT.md) for exact test/release workflow. The FIG-09/09A pass records describe prior visual and packed-browser audits, not a blanket future guarantee.
