"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const manifest = readJson("manifest.json");
const packageJson = readJson("package.json");
const versions = readJson("versions.json");

assert.match(manifest.id, /^[a-z][a-z-]*$/);
assert.ok(!manifest.id.includes("obsidian"));
assert.ok(!manifest.id.endsWith("plugin"));
assert.equal(packageJson.name, manifest.id);
assert.equal(packageJson.version, manifest.version);
assert.equal(versions[manifest.version], manifest.minAppVersion);
assert.equal(manifest.isDesktopOnly, false);

for (const name of ["README.md", "LICENSE", "manifest.json", "main.js", "styles.css"]) {
  assert.ok(fs.existsSync(path.join(root, name)), `${name} must exist`);
}

const runtime = fs.readFileSync(path.join(root, "main.js"), "utf8");
assert.ok(!runtime.includes('require("node:'), "runtime must not import Node modules");
assert.ok(!runtime.includes("fetch("), "runtime must not make network requests");

console.log("package tests passed");
