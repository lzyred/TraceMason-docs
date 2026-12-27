# TraceMason-docs Agent Rules

- **Pre-Output Quality Gate (`principal-output-gate` · Universal Tier)**: Apply `../.agents/skills/principal-output-gate/SKILL.md` (`GATE-1..6`) before outputting any roadmap, spec, ADR, or audit report. Never cite versions, commit hashes, module counts, or route counts without checking `versions/release-matrix.json` and live code artifacts first.
- **Single Source of Truth & Clean Directory Rules**:
  - `versions/release-matrix.json` is the canonical machine-verified baseline for `TraceMason-Service` (`https://t.l2do.com`) and `TraceMasonOne` (VS Code Marketplace).
  - Active directories (`design/`, `acceptance/`, `releases/`, `roadmap/`, `deployment/`, `versions/`, and root `index.html` / `architecture.html`) reflect **100% current active triad truth** with zero conversational patch nicknames (`Option A` / `Direction A` / `Wave N`) and zero broken links; historical pre-baseline milestones live exclusively under read-only `archive/`.
  - Validate new `v0.1.0+` design specs (`design/vX.Y.Z-*-design.md`, `design/adr-NNN-*.md`) and acceptance contracts (`acceptance/vX.Y.Z-acceptance-criteria.md`) with `audit_design_spec.py`, `audit_acceptance_criteria.py`, and `npm test`.
