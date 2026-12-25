import type { ReactNode } from 'react';
import { cardPositions, freePosition } from './card-positions';

export function CardGrid({
  label,
  renderSquare,
}: {
  label: string;
  renderSquare: (position: number) => ReactNode;
}) {
  return (
    <table aria-label={label}>
      <thead>
        <tr>{Array.from('PHISH', (letter, column) => <th key={column} scope="col">{letter}</th>)}</tr>
      </thead>
      <tbody>
        {[0, 5, 10, 15, 20].map((start) => (
          <tr key={start}>
            {cardPositions.slice(start, start + 5).map((position) => (
              <td key={position}>
                {position === freePosition ? <strong>Free</strong> : renderSquare(position)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
