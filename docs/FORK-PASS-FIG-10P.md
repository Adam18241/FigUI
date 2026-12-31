# FIG-10P — Approved redesign planning

Date: 31 December 2026. Source baseline: `04b3cd217848b0d18c9d0b1f651ef584e959174c`. Operating baseline: FIG-09A.

The operator reviewed screenshots from their original CNC/UI v0.1.32 project and approved adopting its operator-focused visual and interaction direction into the FigUI fork. They requested a planning pass before a single development pass incorporating the proposed FIG-11, FIG-12 and FIG-13 stages.

## Planning changes

- [Roadmap](ROADMAP.md) sets approved sequencing and combined delivery, keeping extended FIG-14 acceptance and independent release infrastructure visible.
- [Implementation plan](UI-REDESIGN-PLAN.md) defines eight primary tabs, horizontal DRO, workpiece Setup distinct from machine Settings, six real probe families / 11 existing cycle mappings, seven CAM feature cards, all remaining workspaces, feature parity, source boundaries and checkable acceptance gates.
- [UI style guide](UI-STYLE-GUIDE.md) Revision 3 establishes the target visual/interaction contract; [AGENTS](../AGENTS.md) requires future agents to follow it. The design sample is operator-owned and simulator-only; the real UI must not copy its synthetic machine behavior.
- README, documentation index, source architecture, operator/development/deployment guides and changelog distinguish the planned interface from the current verified runtime. Historical pass reports and upstream assets remain unchanged.

## Decisions and limits

- Tabbed layout/DarkScreen theme remain independent; existing fallback layouts, controller engine, commands, job/probe/ATC safeguards, translations and plugin/configuration integration must stay available. Brand identity is left unchanged.
- The 11 real cycles cannot be equated with simulated outside/inside corner/boss features. Graphical selections must map to actual supported cycles; any future new motion sequence is separate scope. Use direct choices for routine work, preserve advanced dropdowns where space/data justify them.
- FIG-11–13 are staged within one development delivery, candidate identity FIG-13. FIG-14 is extended acceptance, not a substitute for baseline regression tests.
- Existing operating source and package remain unchanged in planning. No new deployment, tags, release or controller contact; independent release infrastructure remains deferred. Exact reviewed FIG-09A remains recommended.

## Verification

Planning source checks reviewed `DarkScreenWorkspace.tsx`, `Header.tsx`, `DRO.tsx`, `App.tsx`, `ProbePanel.tsx`, `OperationsPanel.tsx` and existing checkout documentation against the source baseline. New/changed Markdown link paths and internal targets checked; proposed repository tree verified to differ only in planning/documentation files. No runtime tests or rebuild required for this documentation-only pass; previous test/build evidence remains in FIG-09A, FIG-10 and the local build-helper follow-up. Actual physical acceptance remains outstanding.
