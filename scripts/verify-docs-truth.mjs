#!/usr/bin/env node
/**
 * Standalone TraceMason-docs Semantic Single-Source-of-Truth, Link & Zero-Residue Verifier.
 * Runs cleanly inside GitHub Actions CI (`npm test`) with zero sibling-repo dependency.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsRoot = path.resolve(__dirname, "..");

const SKIP_DIRS = new Set([".git", "node_modules", "archive"]);
const RESIDUE_RE = /\b(?:Option\s+[AB]|Direction\s+[AB]|Wave\s*[0-9]+|F-0[1-9]|F-1[0-2])\b|方案\s*[AB]/;
const RETIRED_SKILL_RE =
  /\btracemason-(?:ui-design|web-ergonomics|product-ux-critique|runtime-audit|release-freeze|adversarial-parity-audit|cross-stack-architecture|macos-window-ux)\b/;
const STALE_CLAIM_RE =
  /(?:286\s*KB|292K|293K|14(?:\s*|-)(?:文件|file)\s*Universal\s*VSIX|16\s*个纯净|77\/77|彻底移除冗余\s*Activity\s*Bar|cab982da203e5d23ad89d56856c75f4b8d379a43e6354e97bee4cc0a92e71ae4|:18769)/;

function walkActive(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkActive(full));
    else out.push(full);
  }
  return out;
}

const matrix = JSON.parse(fs.readFileSync(path.join(docsRoot, "versions/release-matrix.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(docsRoot, "versions/manifest.json"), "utf8"));
const readme = fs.readFileSync(path.join(docsRoot, "README.md"), "utf8");
const ledger = fs.readFileSync(path.join(docsRoot, "releases/RELEASE_LEDGER.md"), "utf8");
const srv = matrix.components.service;
const cli = matrix.components.client;
const curRelNotesName = `v${srv.version}-release-notes.md`;
const curAcceptName = `v${srv.version}-acceptance-criteria.md`;
const relNotes = fs.readFileSync(path.join(docsRoot, "releases", curRelNotesName), "utf8");
const acceptDoc = fs.readFileSync(path.join(docsRoot, "acceptance", curAcceptName), "utf8");

// 1. Matrix <-> Manifest semantic alignment
assert.equal(manifest.current, `v${srv.version}`, "manifest.current must match service version");
const cur = manifest.versions.find((v) => v.status === "current");
assert.ok(cur, "manifest.json must have a status=current entry");
assert.equal(cur.repos["TraceMason-Service"].branch, "main");
assert.equal(cur.repos["TraceMasonOne"].branch, "main");
assert.equal(cur.repos["TraceMason-docs"].branch, "main");
assert.equal(cur.repos["TraceMasonOne"].tag, `v${cli.version}`);
assert.equal(cur.artifacts.marketplaceExtension, `${cli.marketplaceId}@${cli.version}`);
assert.equal(cur.artifacts.marketplaceVsixSha256, cli.marketplaceVsixSha256);

// 2. Active canonical directory hygiene (no historical clutter mixed into active folders)
const rootHtmls = fs.readdirSync(docsRoot).filter((n) => n.endsWith(".html")).sort();
assert.deepEqual(rootHtmls, ["architecture.html", "index.html"], `Unexpected root HTMLs: ${rootHtmls}`);

const activeAcceptance = fs.readdirSync(path.join(docsRoot, "acceptance")).sort();
assert.ok(
  activeAcceptance.includes(`v${srv.version}-acceptance-criteria.md`),
  `acceptance/ must contain current baseline v${srv.version}-acceptance-criteria.md`,
);
for (const fn of activeAcceptance) {
  assert.match(
    fn,
    /^v(?:0\.0\.1[1-9]|0\.[1-9]\.\d+|[1-9]\.\d+\.\d+)-acceptance-criteria\.md$/,
    `Historical clutter or invalid filename in acceptance/: ${fn}`,
  );
}

const activeReleases = fs.readdirSync(path.join(docsRoot, "releases")).sort();
assert.deepEqual(activeReleases, ["RELEASE_LEDGER.md", curRelNotesName], `Historical clutter in releases/: ${activeReleases}`);

const activeVersions = fs.readdirSync(path.join(docsRoot, "versions")).sort();
assert.deepEqual(activeVersions, ["manifest.json", "release-matrix.json"], `Historical snapshot folders left in active versions/: ${activeVersions}`);

const requiredCanonicalDesign = [
  "adr-005-direct-gateway-codex-migration-skills.md",
  "adr-006-sync-space-visibility-acl.md",
  "adr-007-portable-server-backup-and-mcp-takeover.md",
  "adr-008-enterprise-api-v1-dual-storage-architecture.md",
  "adr-009-web-console-modern-spa-openapi-sdk-sse.md",
  "adr-010-sync-space-mn-bindings-and-migration.md",
  "adr-011-tracemason-one-ts-native-sdk-mcp.md",
  "adr-012-protocol-bridge-otel-usage-subagent-graph.md",
  "soul-and-craft-charter.md",
  "v0.0.12-foundation-closure-design.md",
];
const activeDesign = fs.readdirSync(path.join(docsRoot, "design")).sort();
for (const reqFn of requiredCanonicalDesign) {
  assert.ok(activeDesign.includes(reqFn), `Missing required canonical design doc: ${reqFn}`);
}
for (const fn of activeDesign) {
  if (requiredCanonicalDesign.includes(fn)) continue;
  assert.match(
    fn,
    /^(?:adr-(?:01[2-9]|0[2-9]\d|[1-9]\d{2})-[a-z0-9-]+\.md|v(?:0\.0\.1[2-9]|0\.[1-9]\.\d+|[1-9]\.\d+\.\d+)-[a-z0-9-]+-design\.md)$/,
    `Unexpected historical transition draft in active design/: ${fn}`,
  );
}

// 3. Semantic metric parity across README, Ledger, Release Notes, Acceptance & Portals
for (const [label, doc] of [
  ["README.md", readme],
  ["RELEASE_LEDGER.md", ledger],
  [curRelNotesName, relNotes],
  [curAcceptName, acceptDoc],
]) {
  assert.ok(doc.includes(`${srv.openapiPaths}`), `${label} must cite exact OpenAPI path count (${srv.openapiPaths})`);
  assert.ok(doc.includes(`${cli.handwrittenModules}`), `${label} must cite exact client module count (${cli.handwrittenModules})`);
  assert.ok(doc.includes(`v${cli.version}`), `${label} must cite exact client version v${cli.version}`);
}
assert.ok(relNotes.includes(cli.marketplaceVsixSha256), "Release notes must cite exact Marketplace VSIX SHA-256");

// 4. Full active-tree link verification (Markdown + HTML) & zero conversational/stale residue
const mdLinkRe = /\[[^\]]+\]\(([^)]+)\)/g;
const htmlLinkRe = /(?:href|src)="([^"]+)"/g;

let activeDocCount = 0;
for (const file of walkActive(docsRoot)) {
  const rel = path.relative(docsRoot, file);
  if (!/\.(?:md|html|json)$/.test(file) || rel === "package-lock.json" || rel === "package.json") continue;
  activeDocCount += 1;
  const text = fs.readFileSync(file, "utf8");

  if (rel !== "AGENTS.md" && rel !== "CLAUDE.md") {
    const resMatch = text.match(RESIDUE_RE);
    assert.equal(resMatch, null, `Conversational residue "${resMatch?.[0]}" found in active doc ${rel}`);
    const skillMatch = text.match(RETIRED_SKILL_RE);
    assert.equal(skillMatch, null, `Retired skill reference "${skillMatch?.[0]}" found in active doc ${rel}`);
    const staleMatch = text.match(STALE_CLAIM_RE);
    assert.equal(staleMatch, null, `Stale contradicted metric/claim "${staleMatch?.[0]}" found in active doc ${rel}`);
  }

  if (file.endsWith(".md")) {
    for (const m of text.matchAll(mdLinkRe)) {
      const ref = m[1].trim();
      if (/^(?:https?:|mailto:|#|file:)/.test(ref)) continue;
      const clean = ref.split("#")[0].split("?")[0];
      if (!clean) continue;
      if (clean.startsWith("../.agents/")) continue; // parent workspace governance reference in AGENTS.md
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), clean)), `Broken Markdown link in ${rel}: ${ref}`);
    }
  } else if (file.endsWith(".html")) {
    for (const m of text.matchAll(htmlLinkRe)) {
      const ref = m[1].trim();
      if (/^(?:https?:|mailto:|#|javascript:|data:)/.test(ref) || ref.includes("${")) continue;
      const clean = ref.split("#")[0].split("?")[0];
      if (clean) {
        assert.ok(fs.existsSync(path.resolve(path.dirname(file), clean)), `Broken HTML link in ${rel}: ${ref}`);
      }
    }
  }
}

console.log(
  `[docs-truth] PASS — ${activeDocCount} active canonical & pre-code docs verified (Service v${srv.version} [${srv.openapiPaths} paths] + TraceMasonOne v${cli.version} [${cli.handwrittenModules} modules], 0 broken links, 0 residue).`,
);
