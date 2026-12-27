# TraceMason-docs Agent Rules

- **Pre-Output Quality Gate (`principal-output-gate`)**: Apply `../.agents/skills/principal-output-gate/SKILL.md` (`GATE-1..5`) before outputting any roadmap, spec, ADR, or audit report. Never cite versions, commit hashes, or route counts without checking `versions/release-matrix.json` and real repository state first.
- **Single Source of Truth Rules**:
  - `versions/release-matrix.json` is the canonical machine-verified component matrix for `TraceMason-Service` (`https://t.l2do.com`) and `TraceMasonOne` (VS Code Marketplace).
  - Never describe the archived `TraceMason-App` (`v0.0.7-legacy-final`, `:18769` Bridge) as an active component in live root docs or `v0.1.0+` specs/roadmaps; historical `versions/v0.0.1..v0.0.11/` snapshots are immutable read-only archives.
  - Validate new design specs (`design/vX.Y.Z-*-design.md`, `design/adr-NNN-*.md`) and acceptance contracts (`acceptance/vX.Y.Z-acceptance-criteria.md`) with `audit_design_spec.py` and `audit_acceptance_criteria.py`.
