"use strict";

const assert = require("node:assert/strict");
const {
  calculateColumnMetrics,
  placeItems,
} = require("../src/layout");

assert.deepEqual(calculateColumnMetrics(900, 280, 12), {
  columnCount: 3,
  columnWidth: 292,
});

assert.deepEqual(calculateColumnMetrics(220, 280, 12), {
  columnCount: 1,
  columnWidth: 220,
});

assert.deepEqual(placeItems(3, 12, [200, 100, 150, 80]), {
  positions: [
    { column: 0, top: 0 },
    { column: 1, top: 0 },
    { column: 2, top: 0 },
    { column: 1, top: 112 },
  ],
  containerHeight: 200,
});

assert.deepEqual(placeItems(2, 12, []), {
  positions: [],
  containerHeight: 0,
});

assert.deepEqual(calculateColumnMetrics(0, 0, -10), {
  columnCount: 1,
  columnWidth: 0,
});

assert.deepEqual(placeItems(2, 10, [0, -5, Number.NaN]), {
  positions: [
    { column: 0, top: 0 },
    { column: 1, top: 0 },
    { column: 0, top: 10 },
  ],
  containerHeight: 10,
});

const manyHeights = Array.from({ length: 10_000 }, (_, index) => 80 + (index % 17));
const largeLayout = placeItems(8, 12, manyHeights);
assert.equal(largeLayout.positions.length, manyHeights.length);
assert.ok(Number.isFinite(largeLayout.containerHeight));
assert.ok(largeLayout.containerHeight > 0);

console.log("layout tests passed");
