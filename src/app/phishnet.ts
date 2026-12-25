type Song = {
  songid: string | number;
  song: string;
  artist: string | null;
};

export async function listSongs(apiKey: string) {
  const response = await fetch('https://api.phish.net/v5/songs.json?order_by=song', {
    headers: {
      'X-API-KEY': apiKey,
      'User-Agent': 'Phish Bingo/0.1 (song search)',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error('Phish.net request failed');
  }

  const result: { error: boolean | number | string; data: Song[] } = await response.json();
  if (
    (result.error !== false && result.error !== 0 && result.error !== '0') ||
    !Array.isArray(result.data)
  ) {
    throw new Error('Phish.net returned an API error');
  }

  return result.data;
}

export async function searchSongs(query: string, apiKey: string) {
  const songs = await listSongs(apiKey);
  const needle = query.toLowerCase();
  return songs.filter(({ song }) => song.toLowerCase().includes(needle));
}
