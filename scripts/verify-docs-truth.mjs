#!/usr/bin/env node
/**
 * Standalone TraceMason-docs Single-Source-of-Truth & Link Integrity Verifier.
 * Runs cleanly inside GitHub Actions CI (`npm test`) with zero sibling-repo dependency.
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsRoot = path.resolve(__dirname, "..");

const matrix = JSON.parse(fs.readFileSync(path.join(docsRoot, "versions/release-matrix.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(docsRoot, "versions/manifest.json"), "utf8"));
const readme = fs.readFileSync(path.join(docsRoot, "README.md"), "utf8");
const ledger = fs.readFileSync(path.join(docsRoot, "releases/RELEASE_LEDGER.md"), "utf8");
const archHtml = fs.readFileSync(path.join(docsRoot, "architecture.html"), "utf8");

const srvVer = matrix.components.service.version;
const oneVer = matrix.components.client.version;
const oaPaths = matrix.components.service.openapiPaths;

// 1. Manifest <-> Release Matrix alignment
assert.equal(manifest.current, `v${srvVer}`, "manifest.current must match service version");
const cur = manifest.versions.find((v) => v.status === "current");
assert.ok(cur, "manifest.json must have a status=current entry");
assert.equal(cur.repos["TraceMason-Service"].branch, "main");
assert.equal(cur.repos["TraceMasonOne"].branch, "main");
assert.equal(cur.repos["TraceMason-docs"].branch, "main");
assert.equal(cur.repos["TraceMasonOne"].tag, `v${oneVer}`);
assert.equal(cur.artifacts.marketplaceExtension, `TraceMason.tracemason-one@${oneVer}`);
assert.equal(cur.artifacts.vsixSha256, matrix.components.client.vsixSha256);

// 2. README, Ledger & Architecture Portal parity
assert.ok(readme.includes(`v${oneVer}`), `README.md must reference client v${oneVer}`);
assert.ok(ledger.includes(`TraceMasonOne v${oneVer}`), `RELEASE_LEDGER.md must reference TraceMasonOne v${oneVer}`);
assert.ok(!archHtml.includes(":18769"), "Live architecture.html must not contain retired :18769 bridge port");
assert.ok(fs.existsSync(path.join(docsRoot, "roadmap/v0.1.0-v0.3.0-architecture-roadmap.md")), "Active roadmap missing");

// 3. Root HTML hygiene (no pre-v0.0.8 clutter at root)
const rootHtmls = fs.readdirSync(docsRoot).filter((n) => n.endsWith(".html"));
assert.deepEqual(rootHtmls.sort(), ["architecture.html", "index.html"], `Unexpected root HTML files: ${rootHtmls}`);

// 4. Live HTML link integrity + SNAPSHOT_MANIFEST sha256 verification
for (const liveName of ["index.html", "architecture.html"]) {
  const htmlPath = path.join(docsRoot, liveName);
  const text = fs.readFileSync(htmlPath, "utf8");
  for (const m of text.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(?:https?:|mailto:|#|javascript:|data:)/.test(ref) || ref.includes("${")) continue;
    const clean = ref.split("#")[0].split("?")[0];
    if (clean) {
      assert.ok(fs.existsSync(path.resolve(docsRoot, clean)), `Broken link in ${liveName}: ${ref}`);
    }
  }
}

const snapManifestPath = path.join(docsRoot, `versions/v${srvVer}/SNAPSHOT_MANIFEST.json`);
if (fs.existsSync(snapManifestPath)) {
  const sm = JSON.parse(fs.readFileSync(snapManifestPath, "utf8"));
  for (const [rel, expectedSha] of Object.entries(sm.files || {})) {
    const target = path.join(docsRoot, `versions/v${srvVer}`, rel);
    assert.ok(fs.existsSync(target), `Missing snapshot file: ${rel}`);
    const actualSha = crypto.createHash("sha256").update(fs.readFileSync(target)).digest("hex");
    assert.equal(actualSha, expectedSha, `Snapshot SHA-256 mismatch for ${rel}`);
  }
}

console.log(
  `[docs-truth] PASS — Service v${srvVer} (${oaPaths} OpenAPI paths) + TraceMasonOne v${oneVer} aligned across matrix, manifest, ledger, portal, and snapshots.`,
);
