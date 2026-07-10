"use strict";

const fs = require("node:fs");

const tag = process.argv[2];
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const versions = JSON.parse(fs.readFileSync("versions.json", "utf8"));

if (!tag) throw new Error("Usage: node scripts/verify-release.js <tag>");
if (manifest.version !== tag) throw new Error(`manifest version ${manifest.version} does not match tag ${tag}`);
if (packageJson.version !== tag) throw new Error(`package version ${packageJson.version} does not match tag ${tag}`);
if (versions[tag] !== manifest.minAppVersion) throw new Error(`versions.json has no compatible entry for ${tag}`);

console.log(`Release ${tag} is internally consistent.`);
