"use strict";

const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

class StubBasesView {
  constructor(queryController) {
    this.app = queryController.app;
    this.queryController = queryController;
  }
}

class StubPlugin {
  registerBasesView(type, registration) {
    this.registration = { type, registration };
    return true;
  }
}

class StubValue {}
class StubLinkValue extends StubValue {}
StubLinkValue.parseFromString = () => null;

const obsidianStub = {
  BasesView: StubBasesView,
  FileValue: StubValue,
  ImageValue: StubValue,
  Keymap: { isModEvent: () => false },
  LinkValue: StubLinkValue,
  ListValue: StubValue,
  Menu: { forEvent: () => ({ addSections() {} }) },
  Notice: class {},
  Plugin: StubPlugin,
  StringValue: StubValue,
  TFile: class {},
  getLinkpath: (value) => value,
  setIcon() {},
};

const originalLoad = Module._load;
Module._load = function loadWithObsidianStub(request, parent, isMain) {
  if (request === "obsidian") return obsidianStub;
  return originalLoad.call(this, request, parent, isMain);
};

try {
  const pluginPath = path.resolve(__dirname, "..", "main.js");
  const PluginClass = require(pluginPath);
  const plugin = new PluginClass();
  plugin.onload();

  assert.equal(plugin.registration.type, "masonry");
  assert.equal(plugin.registration.registration.name, "Masonry");
  assert.equal(typeof plugin.registration.registration.factory, "function");
  assert.equal(typeof plugin.registration.registration.options, "function");
  assert.ok(Array.isArray(plugin.registration.registration.options()));
  console.log("plugin load test passed");
} finally {
  Module._load = originalLoad;
}
