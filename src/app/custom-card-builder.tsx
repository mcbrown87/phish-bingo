'use client';

import { useActionState, useState } from 'react';
import { createCustomCard, searchCardSongs } from './card-actions';
import { CardGrid } from './card-grid';
import { songPositions } from './card-positions';

type Song = { songId: string; songTitle: string };

export function CustomCardBuilder({ showId }: { showId: string }) {
  const [draft, setDraft] = useState<Partial<Record<number, Song>>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [search, submitSearch, searching] = useActionState(searchCardSongs, { songs: [], message: null });
  const [saveStatus, submitCard, saving] = useActionState(async () => {
    const error = await createCustomCard(
      showId,
      songPositions.flatMap((position) => {
        const song = draft[position];
        return song ? [{ position, songId: song.songId }] : [];
      }),
    );
    if (error) return { error, saved: false };

    setDraft({});
    setSelected(null);
    return { error: null, saved: true };
  }, { error: null, saved: false });

  const placed = Object.values(draft);
  const nextOpen = songPositions.find((position) => !draft[position]);
  const target = selected ?? nextOpen;
  const targetSong = target === undefined ? undefined : draft[target];

  function addSong(song: Song) {
    if (target === undefined || placed.some((placedSong) => placedSong?.songId === song.songId)) return;
    setDraft({ ...draft, [target]: song });
    setSelected(null);
  }

  function removeSong() {
    if (target === undefined) return;
    const remaining = { ...draft };
    delete remaining[target];
    setDraft(remaining);
  }

  return (
    <details className="bingo-card card-builder">
      <summary>Build your own card</summary>
      <p aria-live="polite">{placed.length} of 24 songs placed</p>
      <CardGrid label="Draft Phish card" renderSquare={(position) => (
        <button
          type="button"
          className="draft-square"
          aria-pressed={position === target}
          aria-label={`Row ${Math.floor(position / 5) + 1}, column ${position % 5 + 1}: ${draft[position]?.songTitle ?? 'empty'}`}
          onClick={() => setSelected(position)}
          disabled={saving}
        >
          {draft[position]?.songTitle ?? 'Empty'}
        </button>
      )} />
      <p>Choose a square, then pick a song from the search results.</p>
      {targetSong && (
        <button type="button" className="text-button" disabled={saving} onClick={removeSong}>
          Remove {targetSong.songTitle}
        </button>
      )}
      <form action={submitSearch}>
        <label htmlFor="card-song-search">Search for a song to add</label>
        <div className="search-controls">
          <input id="card-song-search" name="query" type="search" value={query}
            onChange={(event) => setQuery(event.target.value)} required maxLength={100} />
          <button type="submit" disabled={searching}>{searching ? 'Searching…' : 'Search'}</button>
        </div>
      </form>
      {search.message && <p role="status">{search.message}</p>}
      {search.songs.length > 0 && (
        <ul className="song-results">
          {search.songs.map((song) => {
            const used = placed.some((placedSong) => placedSong?.songId === song.songId);
            return (
              <li key={song.songId}>
                <span>{song.songTitle}</span>
                <button type="button" disabled={used || target === undefined || saving} onClick={() => addSong(song)}>
                  {used ? 'On card' : targetSong ? 'Replace' : 'Add'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form className="save-card-form" action={submitCard}>
        <button type="submit" disabled={placed.length !== songPositions.length || saving}>
          {saving ? 'Saving…' : 'Save custom card'}
        </button>
      </form>
      {saveStatus.error && <p role="alert">{saveStatus.error}</p>}
      {saveStatus.saved && placed.length === 0 && <p role="status">Card saved.</p>}
    </details>
  );
}
