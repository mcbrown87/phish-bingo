export const freePosition = 12;
export const cardPositions = Array.from({ length: 25 }, (_, position) => position);
export const songPositions = cardPositions.filter((position) => position !== freePosition);
