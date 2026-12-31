# Operator guide

**Applies to the FIG-13 development candidate.** FIG-09A remains the previously accepted deployment. The candidate requires supervised operator acceptance before routine machine operation; see [FIG-13 report](FORK-PASS-FIG-13.md).

## Start a session

Use the controller's LAN address in Safari (or another supported modern browser). Select Tabbed layout and DarkScreen theme in interface settings. Preferences belong to that browser origin. In normal landscape use the top row to switch tasks; machine state, connection status and relevant position/job context stay visible. Portrait and short screens retain adaptive layouts.

Before operating, confirm the machine is the intended controller, the connection and status are current, units/work offset are correct, and the physical machine is clear. If status is missing, settings are unknown or the controller is busy, resolve the underlying condition. Never treat a greyed control as something to work around.

The inherited DRO supports available configured axes (up to X/Y/Z/A/B/C); interface preferences, feed settings and units may persist locally. DarkScreen, Light, Dark, Anthracite and Midnight themes are independent of layout. Use the controller-backed interface for actual status, not the public upstream simulator.

## Workspaces

### Run

Load a program from Files or a reviewed Operations draft. Confirm source, program identity, coordinate system, units, installed tool, workholding and preview. Preview/simulation is separate from a **Frame**, which can command physical movement. Review the toolpath; a viewer is not collision/stock verification. Use the available Run, hold, recovery or abort controls according to machine state and existing firmware/sender rules. Loading a file or previewing it must not start cutting. Do not infer completion from a disconnected browser. A previously prepared or running controller file preview may be restored from this browser’s IndexedDB with a Cached label; it does not establish that a file edited elsewhere is unchanged. Very large files may omit live toolhead progress tracking to retain responsiveness.

### Setup

The left panel contains manual jog, with step/continuous mode and feed. The right panel contains Reference & zero, Position, Work offsets and MDI. The horizontal DRO is read-only: Work/Machine/Both changes the display, not the actual WCS. Reference & zero provides Home and Set work zero per configured axis; Position uses the selected axis and existing Go/Set controls; Work offsets selects G54–G59 under the existing guard; MDI uses the existing terminal command path.

Select the intended axis/direction, step or continuous mode, feed and units. Check travel clearance and displayed Work/Machine position. Zero and Go to Zero refer to the selected axis where indicated; zero changes a reference, while go-to-zero moves. Confirm the WCS and the axis in each action. Release held jog buttons to stop jogging; the application has cancellation/watchdog mechanisms, but the physical emergency stop is the independent safety device. Home and position actions are restricted by current status/job state.

### Probing

The DarkScreen tab is visible even when probing is unavailable. Choose one of six graphical families (Edge finding, Internal centre, Bore centre, Rectangular centre, External edge centre, Z surface). For edge/internal/external routines select the direction or axis; the 11 supported sequences are unchanged. Inspect the graphic and directions, enter dimensions and feed for the actual probe and workpiece, and check the work offset and clearance. Presets are saved per cycle locally. The diagnostic explains missing/unconfirmed pin assignment; a toolsetter-only machine can use the Z-surface cycle only. `Not confirmed` is not an electrical inactive status. Inspect wiring, input polarity, probe travel and physical clearance independently before enabling a real cycle. A reported contact coordinate does not establish that subsequent retract or offset commands completed.

### Operations

Choose one of the seven graphical operation cards: facing, rectangular contour, rectangular pocket, slot, circular bore, drilling or a circular hole pattern.

1. Geometry: establish feature dimensions, position and work offset using the diagram.
2. Cutting: verify diameter, depths, feed, spindle and clearances; select a compatible local cutter if useful.
3. Review: check the resulting path, extents, warnings and generated program. The time estimate considers feed movement, not the full machine cycle.
4. Download the program or explicitly Load in Run; independently check it there before execution.

This is basic single-operation CAM, not collision detection, stock simulation, fixture avoidance or a substitute for a machining plan. The currently installed tool and machine limits have to be independently checked. There is no motion in preview/generation itself.

### Tools

The local library records tool number, short description, kind and diameter (metric). Up to 100 unique records; numbers 0–999, description up to 64 characters, diameter 0.01–1000 mm. A compatible record can fill the cutting diameter in Operations; verify the actual tool. A local record is not a firmware tool table, a commanded tool change or automatic length/diameter compensation. Browser data is local and may be lost when site data is cleared. The Tool setup, spindle and overrides retain their separate controller functions. **Probe Z reference** opens the corresponding Probing cycle; it does not initiate motion.

### Files

Distinguish controller/SD files from browser-local files; check the source and filename when loading or modifying a file. Existing file actions, macros and plugins remain accessible here; the terminal is in Diagnostics or Setup → MDI. A macro or terminal command can cause machine motion/configuration changes—review it before issuing it. Avoid using those tools to bypass unavailable normal controls. Controller macros can contain command sequences or reference controller files and are stored on the controller; local cutter/probe records are distinct. Existing file manager actions include browsing, upload/download, moving via rename where supported, creation/deletion of files or directories, and text editing. Verify the target, especially when saving changes to controller storage.

### Diagnostics

Review controller connection, actual reported state, active inputs, confirmed or unconfirmed probe evidence and alarms. The existing terminal is available here. Inspect and understand commands before sending; use normal guarded workspaces for ordinary machine actions.

### Settings

Use the reported machine overview and group navigation for motion, homing, limits and motor settings when available. The controller's reported settings are not a guarantee that wiring, homing directions or physical travel are correct. Advanced editor/Config Studio operations are distinct from the overview. Back up configuration, verify every edit against the actual machine and apply only under the existing controller rules. Some remote Studio assets refer upstream; use the supported local/configuration paths if assets cannot load. See [deployment limitations](DEPLOYMENT.md#upstream-release-and-config-studio-boundary).

## State and feedback

- Idle and connected are necessary for many actions, not blanket permission.
- Hold, Alarm, reset/startup, job execution and ATC are different conditions; follow the explicit state and guards.
- Green means positive/ready or action-specific confirmation; amber indicates selection (or a separately labeled caution); red means alarm/danger; blue indicates information and cutting paths. Read the label, not color alone.
- Work coordinate and Machine coordinate displays are distinct. The active WCS, units, job identity and modes should be checked before any movement.
- On a lost connection do not assume jogging, probing, or a job stopped. Use the independent physical controls as necessary and reconcile controller state before resuming.

Use the [controller acceptance checklist](DEPLOYMENT.md#controller-acceptance) for the first installation or after a significant runtime change. No physical machine or iPad Safari validation is implied by the development simulator.
