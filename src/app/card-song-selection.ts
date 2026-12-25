import { randomInt } from 'node:crypto';
import { songPositions } from './card-positions';

export const recentShowCount = 30;

type Setlist = { date: string; songIds: ReadonlySet<string> };

export function recentSongWeights(setlists: Setlist[], beforeDate: string) {
  const recent = setlists
    .filter((show) => show.date < beforeDate)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, recentShowCount);
  const weights = new Map<string, number>();
  for (const show of recent) {
    for (const songId of show.songIds) {
      weights.set(songId, (weights.get(songId) ?? 0) + 1);
    }
  }
  return weights;
}

export function drawCardSongs(
  catalog: ReadonlyMap<string, string>,
  weights?: ReadonlyMap<string, number>,
) {
  const candidates = Array.from(catalog, ([songId, songTitle]) => ({
    songId, songTitle, weight: weights ? (weights.get(songId) ?? 0) : 1,
  }));
  const weighted = candidates.filter(({ weight }) => weight > 0);
  const remaining = candidates.filter(({ weight }) => weight === 0);
  let totalWeight = weighted.reduce((total, { weight }) => total + weight, 0);

  const drawn = songPositions.map(() => {
    if (totalWeight === 0) {
      return remaining.splice(randomInt(remaining.length), 1)[0];
    }
    let ticket = randomInt(totalWeight);
    const index = weighted.findIndex(({ weight }) => {
      ticket -= weight;
      return ticket < 0;
    });
    const [song] = weighted.splice(index, 1);
    totalWeight -= song.weight;
    return song;
  });

  return songPositions.map((position, index) => {
    const selected = randomInt(index, drawn.length);
    [drawn[index], drawn[selected]] = [drawn[selected], drawn[index]];
    const { songId, songTitle } = drawn[index];
    return { position, songId, songTitle };
  });
}

export function drawShowCardSongs(
  catalog: ReadonlyMap<string, string>,
  weights: ReadonlyMap<string, number>,
) {
  const pool = new Map([...weights]
    .filter(([songId]) => catalog.has(songId))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 32));
  const card = drawCardSongs(catalog, pool);

  const diagonal = [0, 6, 18, 24];
  const positions = [...diagonal, ...songPositions.filter((position) => !diagonal.includes(position))];
  const strongest = [...card].sort((a, b) =>
    (weights.get(b.songId) ?? 0) - (weights.get(a.songId) ?? 0),
  ).slice(0, diagonal.length);

  return [...strongest, ...card.filter((square) => !strongest.includes(square))]
    .map((square, index) => ({ ...square, position: positions[index] }));
}
