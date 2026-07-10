"use strict";

function calculateColumnMetrics(containerWidth, minCardWidth, gap) {
  const width = Math.max(0, Number(containerWidth) || 0);
  const minimum = Math.max(1, Number(minCardWidth) || 1);
  const gutter = Math.max(0, Number(gap) || 0);
  const columnCount = Math.max(
    1,
    Math.floor((width + gutter) / (minimum + gutter)),
  );
  const columnWidth = Math.max(
    0,
    (width - gutter * (columnCount - 1)) / columnCount,
  );

  return { columnCount, columnWidth };
}

function placeItems(columnCount, gap, itemHeights) {
  const count = Math.max(1, Math.floor(Number(columnCount) || 1));
  const gutter = Math.max(0, Number(gap) || 0);
  const columnHeights = Array(count).fill(0);
  const positions = [];

  for (const rawHeight of itemHeights) {
    const height = Math.max(0, Number(rawHeight) || 0);
    let column = 0;

    for (let candidate = 1; candidate < count; candidate += 1) {
      if (columnHeights[candidate] < columnHeights[column]) {
        column = candidate;
      }
    }

    positions.push({ column, top: columnHeights[column] });
    columnHeights[column] += height + gutter;
  }

  const tallestColumn = Math.max(0, ...columnHeights);
  const containerHeight = Math.max(
    0,
    tallestColumn - (itemHeights.length > 0 ? gutter : 0),
  );

  return { positions, containerHeight };
}

module.exports = {
  calculateColumnMetrics,
  placeItems,
};
