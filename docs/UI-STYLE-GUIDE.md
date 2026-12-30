# FigUI custom workspace — UI style guide

**Revision 1.2 | FIG-09 | 2026-12-31**

This is the normative design standard for the custom iPad workspace in Adam18241/FigUI. Read before every UI pass. It supersedes FIG-01's allowance for routine internal scrolling in the custom workspace; original upstream layouts remain unchanged. Functional parity and safe machine operation take precedence over cosmetics.

## 1. Design intent

A dedicated industrial CNC HMI, not a responsive website. Inspired by Mach3 PA DarkScreen: compact dark graphite panels, crisp rectangular controls, high-contrast numerical readouts, restrained blue accents and explicit machine-state colours. Use original artwork and CSS, not copied proprietary screen assets. Retain FigUI's controller integration, configuration, job tracking, plugins and safeguards. Never substitute simulated data in live mode.

## 2. Navigation and viewport

- Landscape iPad is the primary target. Design at 1024×768 CSS px first; also validate 1180×820, 1366×1024 and actual Safari available viewport with browser chrome and safe areas.
- One persistent header, one horizontal primary tab strip, one flexible workspace and one persistent status/control strip. No hamburger menu for primary tasks.
- Primary tabs in order: Run, Jog, Probing, Operations, Tools, Files, Setup. Operations is introduced only when functional; capability-dependent tools show an explicit unavailable state or are omitted consistently.
- Tabs switch workspace content without reloading, reconnecting or resetting state. Keep active tab visually unmistakable. Subtabs and paginated groups are preferred to long forms.
- No page scrolling, nested scrolling panels or browser zoom in the custom operating workspace. Use bounded pagination, fixed rows, page selectors, search/filter and progressive disclosure instead. Editors, terminal history and file lists use explicit paging/navigation; if a third-party plugin or original Studio cannot fit, offer an explicitly identified original-layout escape rather than clipping or silently dropping functionality.
- Disable accidental browser pinch/double-tap zoom, text selection on controls, drag ghosts and overscroll where supported. Do not disable text editing, keyboard input, selection/copy in editors or deliberate toolpath zoom/pan. Browser/OS accessibility zoom must not be defeated; Safari limitations require device verification.
- Use viewport-aware sizing, safe-area insets, min-height:0 and min-width:0. Never shrink the entire interface to fit. Unsupported portrait/compact sizes offer a clear landscape prompt or original layout. During active operations, do not remount critical components on orientation change.
- Support standalone/home-screen operation where available. No website-style banners, links as primary controls, hover-only actions, decorative animation or unexpected navigation.

## 3. Visual system

Proposed initial tokens (sRGB hex; tune against actual iPad screenshots, not claimed exact PA DarkScreen colours):

| Token | Value | Use |
|---|---|---|
| canvas | #111519 | application background |
| surface | #1B2127 | cards and panels |
| raised | #252C33 | header, tabs, controls |
| input | #0D1216 | editable fields and DRO background |
| border | #414B55 | panel boundaries |
| text | #E6EBEF | primary text |
| muted | #A8B5BF | labels and secondary data |
| accent | #75B8D9 | selection, focus, toolpath |
| selected | #294B60 | active tab fill |
| dro | #7BE4C4 | coordinate digits |
| ready | #50D890 | connected/ready indicator |
| start | #235B42 | cycle start fill |
| hold | #F4C46A | hold/warning indicator |
| stop | #7E3535 | stop action fill |
| alarm | #FF8585 | alarm text/icon |

Use semantic CSS variables, not scattered literal colours. Keep original themes selectable. Verify contrast of actual foreground/background pairs (4.5:1 normal text, 3:1 large text and meaningful UI boundaries); never encode state solely in colour. Red is reserved for stop/alarm/destructive actions, amber for hold/warning, green for ready/start; neutral grey for unavailable controls. Selected and pressed states must be distinguishable from disabled. No glossy gradients, excessive shadows or rounded consumer-style pills.

Typography: system sans-serif, tabular monospaced DROs. Starting targets: 14–16px body, 12–13px secondary labels, 15–18px section titles, 30–42px DRO digits; never use tiny text to solve overflow. Use consistent units, decimal precision and explicit coordinate frame. Uppercase short control labels only.

Geometry: 4px spacing grid; 8–12px panel gaps, 12px panel padding, 4–6px corner radii, 1px borders. Align card edges and bottoms. Minimum 44×44 CSS px touch targets; prefer 48–56px for routine controls and larger separated motion controls. Icons supplement text, not replace ambiguous actions. Avoid unnecessary cards, redundant titles and decorative borders.

## 4. Workspace specification

| Tab | Primary content | Graphical requirement |
|---|---|---|
| Run | DRO, job state, toolpath, cycle controls, feed/spindle overrides | Existing interactive toolpath, live position, progress and clear loaded-file identity |
| Jog | DRO, axis jog, increments, feed, homing, work zero | Spatially arranged axis controls, axis orientation and active direction feedback |
| Probing | Cycle selection, parameters, result and existing probe execution | Cycle-specific plan/side diagrams showing contact surface, direction, retract, dimensions and selected datum; distinguish commanded from measured |
| Operations | Facing, contour, pocket/slot, boring, drilling and circular patterns as supported | Parameter-linked dimensioned geometry and toolpath preview, validation, explicit generation and review before execution |
| Tools | Existing tool setting/change capabilities and tool data where supported | Tool geometry, length/diameter, toolsetter and change sequence illustration |
| Files | Existing controller/local file management, macros, terminal and plugin entry | Fixed-height paged list, selected-file details, preview where available; explicit upload/delete confirmations |
| Setup | Existing configuration Studio, firmware and application preferences | Graphical machine/axis topology, homing/limits, spindle, probe, I/O and connection diagrams where data supports them; structured fields, validation, dirty state and guarded save/restart |

Run and Jog share authoritative DRO and status values. Setup is graphical-first, not a raw YAML editor replacement: retain advanced/raw access and existing validation. Do not invent configuration values or capabilities. Graphical controls must reflect real state and use existing command paths. Every graphic has labels, units and a useful empty/error state. Use SVG/CSS for lightweight diagrams and existing viewer for toolpaths; avoid new rendering dependencies unless justified.

## 5. Interaction and machine safety

- Persistent machine state, connection state, active job and hold/stop access across tabs; do not label software stop as a physical emergency stop.
- Reuse existing FigUI motion, job, probing and configuration safeguards. No automatic motion on tab entry, preview, parameter change or reconnect.
- Preserve continuous jog release/cancel on pointer up/cancel, blur, backgrounding and navigation; never leave a hidden keyboard jog handler active.
- Active probe lifecycle and response subscriptions must survive navigation or explicitly prevent unsafe transitions. Never silently abandon a cycle.
- Preserve global HoldPrompt, ManualATCPrompt, reconnect/restart overlays and settings close guard. No confirmation bypass to achieve fewer taps.
- Clearly distinguish disabled, pending, active, success, alarm, disconnected and stale data. Do not show stale position as live.
- Use native-feeling dialogs and numeric entry; keyboard appearance must not hide required confirmation or cancellation controls. Confirm destructive writes/deletes and job start according to existing safeguards.
- Maintain plugin access and original layout fallback. No feature is considered migrated until equivalent real-controller behaviour is demonstrated.

## 6. Implementation and review gates

1. FIG-02B: implement optional theme only; verify theme persistence, contrast, CSS mangling and original themes.
2. FIG-03: optional shell and viewport contract, navigation and global controls; resolve lifecycle ownership before exposing active operations.
3. FIG-04–06: migrate existing panels and graphical setup/probing with functional parity.
4. FIG-07: graphical CAM only after baseline workflows pass.
5. FIG-08: purpose-built operating workspace refinement and software validation; real iPad and machine acceptance remains pending.

For every pass: record changed files, screenshots at target viewport sizes, overflow/zoom checks, touch targets, state/contrast checks, functional regression results, npm test/build/build:esp32, compressed bytes and delta, unresolved issues and rollback reference. Use existing 178 KiB warning and 3 KiB growth warning; do not treat these as verified hardware capacity. Keep upstream main pristine, commit to develop, retain versioned deployment rollback and do not publish unverified artifacts.

Acceptance: no clipped controls, no routine scroll or browser zoom, no fake functionality, no duplicated controller logic, no inaccessible safety prompts, no lost upstream features. Test real Safari in browser and standalone modes; automated viewport tests do not establish hardware safety.

## 7. Decisions and open items

Palette, spacing, target viewports and tab ordering are initial design defaults. Exact iPad model and final palette require visual review. Original FigUI remains selectable. Strict no-scroll applies to the custom workspace, not upstream fallback. Intentional graphical zoom is distinct from browser page zoom. See the pass records for runtime implementation and verification.


## 8. FIG-08 operating workspace refinement (revision 1.1)

- **Run is for monitoring and operating a reviewed program.** Keep the preview, actual controller/loaded program identity, position, feed/rapid override and job actions together. Idle/unloaded view provides an explicit Open file action. Preserve controller and local-stream controls, including Hold/Abort outside Run.
- **Jog is the place for positioning.** Show the selected work coordinate system, selectable Work/Machine/Both readout, selected axis, and clearly separated zero, go-to-zero and home actions. Confirm all-axis actions. Position values on other tabs are read-only; unavailable status is shown as unavailable, never as a simulated zero. Multi-axis Jog banks the selected axis. Short multi-axis Run layouts may route overrides to their dedicated tab.
- **Probing is a procedure, not a grid of unexplained commands.** Show selected cycle, probe input state, relevant parameters with units, a cycle-specific diagram, explanatory status and only one primary cycle action. Invalid values and an already-triggered input prevent starting; active cycles keep their lifecycle and cancellation controls.
- **Tools shows reported capabilities.** Make the reference, current tool and supported ATC/toolsetter/spindle functions explicit. Do not imply a toolsetter is installed or add fictional tool data.
- **Files is a content workspace.** Primary Load previews a G-code file, never starts it. Menus are for secondary actions; lists, terminal history, macros and plugins page within the available height. A macro editor, raw configuration or third-party plugin may require deliberate internal navigation/scrolling; the normal operating screens must fit.
- **Setup opens machine configuration.** Preserve original settings, graphical configuration and Config Studio access, with existing validation and save/restart controls.
- Use a plainly marked DEMO state, label the software reset Soft Reset and retain physical E-stop distinction. Never interpret the absence of an active input flag as proof of safe machinery.

FIG-08 software validation at 1024×650, 1024×768, 1180×820 and 1366×1024 is a desktop browser check; actual iPad touch/keyboard/standalone and real machine acceptance remain separate.


## 9. FIG-09 visual and workflow standard (revision 1.2)

- Primary task controls share 44 CSS px minimum nominal height, 4 px radii, consistent borders and selection, 8 px gutters and 10 px panel padding; short landscape uses 5 px gutters and 6 px padding without global scaling. Keep deliberate compact exceptions for viewer toolbar controls and captions, not for motion controls.
- Axis identity is semantic: X red, Y green and Z blue, always with text labels; these are axis indicators, not alarm/ready meanings. Probe plan views use +Y upward and +X right; edge-center elevation/procedure views label their own axis direction. Dimensional annotations must correspond to the active parameters rather than static decorative geometry.
- Separate reference data from machine state. Tools opens the local cutter library; records hold tool number, description, type and metric diameter. Tool selection must not activate, install, compensate or command a tool. Actual controller tool is reported independently. A diameter transfer opens Operations at Cutting, retains the draft and requires explicit verification of the installed cutter. Incompatible milling/drilling records block generation handoff until corrected.
- Operations keeps Geometry/Cutting/Review context on tab changes. Field focus links to dimension/path detail. Review shows work offset, cutter, spindle speed, motion span and clearly labelled feed-only estimate; excludes rapids, spindle delay and acceleration. Review is never a command to start cutting.
- Probe parameters are retained separately for each cycle in metric storage. Latest contact shows raw reported machine coordinates converted to display units; contact report is not proof that subsequent offset or retract commands completed. Tool setup's Probe Z reference action selects the Z-surface cycle, without moving.
- Machine setup uses selectable reported axis summaries and direct Motion, Homing, Limits and Motor/I/O shortcuts where actual data exists. Original configuration editing, validation and raw access remain available. No invented values or implied hardware.
- Show an active job's program identity outside Run; work coordinates and live inputs remain visible. Guard new jog/spindle/probe starts against stale, reset, active job/sender or ATC state. Stop/cancel functions remain available as appropriate.
- Keep the canonical iPad landscape checks at 1024×650, 1024×768, 1180×820 and 1366×1024. Test every cycle, operation stage, tool editor, file utility and setup navigation in addition to key workflows. These checks cannot establish physical machine safety or iPad Safari behavior.

### FIG-09A primary navigation capability rule

In the purpose-built DarkScreen workspace, Probing is a permanent primary tab,
including while offline, during capability discovery, or with no confirmed probe
input. The workspace still shows the procedure and parameters for preview.
Configuration availability changes execution permissions and explicit status, not
the primary navigation. Probe and toolsetter capabilities come from fresh
controller reports and reported configuration; unassigned, unknown or conflicting
pin evidence does not allow motion. Toolsetter-only controllers permit the Z
surface reference cycle only. The original upstream layouts retain their existing
capability-dependent behavior.
