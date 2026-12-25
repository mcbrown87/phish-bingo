import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '../server/auth';
import { SignOutButton } from './sign-out-button';
import { searchSongs } from './phishnet';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [{ q }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  const songs = query && apiKey ? await searchSongs(query, apiKey).catch(() => null) : null;

  return (
    <main>
      <header className="home-header">
        <h1>Phish Bingo</h1>
        {session?.user ? (
          <div className="account-controls">
            <span>{session.user.name ?? session.user.email}</span>
            <SignOutButton />
          </div>
        ) : <Link href="/login">Sign in</Link>}
      </header>
      <form action="/" method="get">
        <label htmlFor="song-search">Search songs</label>
        <div className="search-controls">
          <input id="song-search" name="q" type="search" defaultValue={query} maxLength={100} required />
          <button type="submit">Search</button>
        </div>
      </form>
      {!apiKey && <p>Set PHISH_NET_API_KEY in .env.local to enable song search.</p>}
      {query && apiKey && songs === null && <p>Phish.net search is unavailable right now.</p>}
      {songs?.length === 0 && <p>No songs found for “{query}”.</p>}
      {songs && songs.length > 0 && (
        <>
          <p>Showing {Math.min(songs.length, 50)} of {songs.length} matches.</p>
          <ul className="song-results">
            {songs.slice(0, 50).map((song) => (
              <li key={song.songid}>
                <strong>{song.song}</strong>
                {song.artist && <span>{song.artist}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="attribution">Song data courtesy of <a href="https://phish.net/">Phish.net</a>.</p>
    </main>
  );
}
