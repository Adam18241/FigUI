# Fork changelog

The fork uses development pass identifiers independently of the inherited upstream version and npm metadata. Read the individual records for exact scope and evidence; this is a concise navigation aid.

## FIG-13 — Combined CNC/UI-inspired workspace candidate (2026-12-31)

- FIG-11: integrated eight-tab header and horizontal live DRO; common blue-grey surfaces and amber selection.
- FIG-12: manual jog and direct reference/zero, position, work-offset and MDI task tabs; six genuine probe families map to all eleven existing cycles.
- FIG-13: refined Run layout with shared cycle control, machining feedback and overrides; graphical seven-kind Operations selector; retained Tools, Files and Settings; dedicated Diagnostics.
- Existing motion, probing, CAM and job engines retained. Updated catalogs, production fixture and current guides.
- Candidate only; physical/iPad acceptance, expanded regression and release isolation remain outstanding. FIG-09A remains exact rollback.

[Pass report](docs/FORK-PASS-FIG-13.md).

## FIG-10P — Approved new design direction (2026-12-31)

- Operator approved their original CNC/UI-inspired style: integrated header, horizontal DRO, direct graphical cards, amber/blue-grey palette and workpiece Setup distinct from machine Settings.
- Added [roadmap](docs/ROADMAP.md) and [combined FIG-11–13 implementation plan](docs/UI-REDESIGN-PLAN.md), revised the style guide and AGENTS instructions and clarified current-versus-planned documentation.
- Preserved the working FIG-09A runtime/package and all original historical records. No runtime change or new deployment.

[Pass report](docs/FORK-PASS-FIG-10P.md).

## FIG-10 — Repository maintenance (2026-12-31)

- Reoriented the root README for the current milling HMI; created authoritative operator, architecture, development and deployment references, documentation index and agent instructions.
- Consolidated the comprehensive UI style guide against the accepted FIG-09A implementation, including shared tokens, touch/layout standards, each workspace and state/verification rules.
- Improved ignore rules for local artifacts/secrets and made the production probing smoke fixture repeatable as an optional developer script.
- Preserved source history, existing upstream assets/plugin guidance, production code and the known-good FIG-09A deployment. Documented inherited upstream download/asset limitations; no new WebUI release.

[Pass report](docs/FORK-PASS-FIG-10.md).

**Tooling follow-up:** added a Windows one-click deployment builder with fast-forward-only updates, tests, verified gzip and content-addressed rollback archives. No runtime or release change.

## FIG-09A — Real controller probing navigation (2026-12-31)

Always display DarkScreen Probing, even with no confirmed probe capability. Resolve pin evidence from startup and machine configuration; fail closed for unassigned/conflicting evidence and restrict toolsetter-only to Z reference. Correct Tool Setup handoff. Five packed mock-controller scenarios, full tests and ESP32 build passed; actual physical acceptance remains separate. Latest recommended deployment.

[Pass report](docs/FORK-PASS-FIG-09A.md).

## FIG-09 — Workflow and operating detail (2026-12-31)

Shared spacing/control consistency, clearer Run/Jog actions, graphical/persisted probing details, staged Operations with cutter handoff and review, local tool library, aligned Files and grouped Setup. 193 browser layout/state checks, full tests and embedded build recorded; actual hardware/Safari work remains.

[Pass report](docs/FORK-PASS-FIG-09.md).

## Earlier development

- [FIG-08](docs/FORK-PASS-FIG-08.md) — workspace maturity.
- [FIG-07](docs/FORK-PASS-FIG-07.md).
- [FIG-06B](docs/FORK-PASS-FIG-06B.md).
- [Initial fork architecture (FIG-01)](docs/FORK-ARCHITECTURE-FIG-01.md) and [baseline (FIG-00)](docs/FORK-BASELINE-FIG-00.md).

Older records and upstream Git history remain intact. No absent pass details are inferred.
