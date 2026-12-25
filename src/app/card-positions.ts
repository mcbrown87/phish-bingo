export const freePosition = 12;
export const cardPositions = Array.from({ length: 25 }, (_, position) => position);
export const songPositions = cardPositions.filter((position) => position !== freePosition);

const bingoLines = [
  ...Array.from({ length: 5 }, (_, row) => cardPositions.slice(row * 5, row * 5 + 5)),
  ...Array.from({ length: 5 }, (_, column) => cardPositions.filter((position) => position % 5 === column)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

export function countBingoLines(matchedPositions: ReadonlySet<number>) {
  return bingoLines.filter((line) =>
    line.every((position) => position === freePosition || matchedPositions.has(position)),
  ).length;
}
