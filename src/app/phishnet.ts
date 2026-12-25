type Song = {
  songid: string | number;
  song: string;
  artist: string | null;
};

async function fetchPhishNet<Row>(path: string, apiKey: string) {
  const response = await fetch(`https://api.phish.net/v5/${path}`, {
    headers: {
      'X-API-KEY': apiKey,
      'User-Agent': 'Phish Bingo/0.1',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error('Phish.net request failed');
  }

  const result: { error: boolean | number | string; data: Row[] } = await response.json();
  if (
    (result.error !== false && result.error !== 0 && result.error !== '0') ||
    !Array.isArray(result.data)
  ) {
    throw new Error('Phish.net returned an API error');
  }

  return result.data;
}

export function listSongs(apiKey: string) {
  return fetchPhishNet<Song>('songs.json?order_by=song', apiKey);
}

type Show = {
  showid: string | number;
  showdate: string;
  artist_name: string;
  venue: string;
  city: string;
  state: string | null;
};

export async function listShows(year: number, apiKey: string) {
  const shows = await fetchPhishNet<Show>(`shows/showyear/${year}.json`, apiKey);
  return shows
    .filter((show) => show.artist_name === 'Phish')
    .sort((a, b) => b.showdate.localeCompare(a.showdate));
}

export async function getSetlistSongIds(showId: string, apiKey: string) {
  const rows = await fetchPhishNet<{ songid: string | number; set: string }>(
    `setlists/showid/${encodeURIComponent(showId)}.json`,
    apiKey,
  );
  return new Set(rows.filter((row) => row.set !== 'S').map((row) => String(row.songid)));
}

export async function searchSongs(query: string, apiKey: string) {
  const songs = await listSongs(apiKey);
  const needle = query.toLowerCase();
  return songs.filter(({ song }) => song.toLowerCase().includes(needle));
}
