type Song = {
  songid: string | number;
  song: string;
  artist: string | null;
};

async function fetchPhishNet<Row>(path: string, apiKey: string, revalidate: number | false = 3600) {
  const response = await fetch(`https://api.phish.net/v5/${path}`, {
    headers: {
      'X-API-KEY': apiKey,
      'User-Agent': 'Phish Bingo/0.1',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    next: { revalidate },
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

export type Show = {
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

export async function getPhishShow(showId: string, apiKey: string) {
  const shows = await fetchPhishNet<Show>(`shows/showid/${encodeURIComponent(showId)}.json`, apiKey, 0);
  return shows.find((show) => show.artist_name === 'Phish' && String(show.showid) === showId);
}

type Performance = { songid: string | number; set: string };
type HistoricalPerformance = Performance & {
  showid: string | number;
  showdate: string;
  artist_name: string;
};

function isSetlistSong(row: Performance) {
  return row.set !== 'S' && /^[1-9]\d*$/.test(String(row.songid));
}

export async function getSetlistSongIds(showId: string, apiKey: string) {
  const rows = await fetchPhishNet<Performance>(
    `setlists/showid/${encodeURIComponent(showId)}.json`,
    apiKey,
  );
  return new Set(rows.filter(isSetlistSong).map((row) => String(row.songid)));
}

export async function listHistoricalSetlists(year: number, apiKey: string) {
  const rows = await fetchPhishNet<HistoricalPerformance>(`setlists/showyear/${year}.json`, apiKey);
  const shows = new Map<string, { date: string; songIds: Set<string> }>();
  for (const row of rows) {
    if (row.artist_name !== 'Phish' || !isSetlistSong(row)) continue;
    const showId = String(row.showid);
    const show = shows.get(showId) ?? { date: row.showdate, songIds: new Set<string>() };
    show.songIds.add(String(row.songid));
    shows.set(showId, show);
  }
  return [...shows.values()].sort((a, b) => b.date.localeCompare(a.date));
}
