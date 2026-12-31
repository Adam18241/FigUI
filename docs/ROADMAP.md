# Fork development roadmap

**Decision date:** 31 December 2026. **Planning baseline:** FIG-10P. **Development candidate:** FIG-13. **Previously accepted deployment/rollback:** FIG-09A. FIG-14 is next for extended and physical acceptance.

The operator has approved the design direction from their own CNC/UI v0.1.32 project, retaining FigUI's functioning FluidNC integration. The previous release-infrastructure-first ordering is superseded by this design-led roadmap; independent release infrastructure remains important but is not part of the visual implementation.

## Approved next delivery

| Stage | Scope | Completion evidence |
| --- | --- | --- |
| FIG-10P | Planning and design contract | Current guides/AGENTS updated; explicit workflow and feature-parity map; no code or deployment change. |
| FIG-11 | Shared workspace shell and visual foundations | Integrated navigation, horizontal DRO, amber selection, common blue-grey panels, touch-safe controls and adaptive behavior. |
| FIG-12 | Workpiece Setup and Probing | Jog integrated with workpiece setup; direct controls and graphical cycle families; all existing 11 cycles reachable with equivalent guards; existing machine settings relocated, not removed. |
| FIG-13 | Complete workspace migration | Run, Tools, Operations, Files, Diagnostics and Settings follow the same design, with full existing functional access and graphical CAM selection. |
| FIG-14 | Acceptance and hardening | Expanded state/viewport/long-content visual and production audit; supervised iPad/FluidNC commissioning and defects resolved. |
| Subsequent | Release isolation and reliability | Fork-specific update and locale downloads, matching Config Studio and plugin release sources; connection recovery, performance and further operator-driven features. |
| Stable milestone | First stable version | Operator-approved runtime and documented machine acceptance, reproducible packaging, rollback and independent release path. |

**FIG-11, FIG-12 and FIG-13 were combined into the FIG-13 development candidate.** See the [stage report](FORK-PASS-FIG-13.md) for completed work and explicitly recorded verification gaps. FIG-14 follows for extended regression and actual operator acceptance. Do not call FIG-13 stable or assume the physical machine is validated.

See [UI redesign implementation plan](UI-REDESIGN-PLAN.md) for detailed scope, requirements, risks, feature mapping and tests. See [style guide](UI-STYLE-GUIDE.md) for the new approved design contract. [Deployment](DEPLOYMENT.md) governs version provenance and rollback.

The [living project status](PROJECT-STATUS.md) records current operator feedback and FIG-14 acceptance details, including the intended 7th-generation iPad (1080×810 nominal landscape CSS at DPR 2). The specific device-size audit and hardware acceptance are pending.

## Scope discipline

- Adopt the old CNC/UI operator experience, **not** its simulator-only behavior or missing FluidNC functionality.
- Preserve the working FIG-09A binary and previous rollback until the new candidate is reviewed/accepted. No automatic firmware/configuration update, tags or upstream release.
- Do not expand machining algorithms or probe motion sequences just to match a screenshot. New corner or external boss routines, full CAM, advanced tool compensation and other new machine functions require separate approved specifications and hardware verification.
- Prioritize machine feedback, workflow, real-world ergonomics and reliability. Avoid adding features for visual completeness.
