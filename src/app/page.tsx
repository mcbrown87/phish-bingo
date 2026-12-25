import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '../server/auth';
import { SignOutButton } from './sign-out-button';
import { getSetlistSongIds, listShows, searchSongs } from './phishnet';
import { prisma } from '../server/prisma';
import { CardGrid } from './card-grid';
import { CustomCardBuilder } from './custom-card-builder';
import { DeleteCardForm } from './delete-card-form';
import { CreateCardForm } from './create-card-form';
import { countBingoLines } from './card-positions';
import { ShowPicker } from './show-picker';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; year?: string | string[]; show?: string | string[] }>;
}) {
  const [{ q, year: yearParam, show }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  const email = session?.user?.email;
  const [songs, cards] = await Promise.all([
    query && apiKey ? searchSongs(query, apiKey).catch(() => null) : null,
    email ? prisma.bingoCard.findMany({
      where: { user: { email } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { squares: true },
    }) : [],
  ]);

  const currentYear = new Date().getFullYear();
  const requestedYear = typeof yearParam === 'string' && /^\d{4}$/.test(yearParam) ? Number(yearParam) : currentYear;
  const year = requestedYear >= 1983 && requestedYear <= currentYear ? requestedYear : currentYear;
  const shows = apiKey && email ? await listShows(year, apiKey).catch(() => null) : null;
  const selectedShow = typeof show === 'string' ? shows?.find((entry) => String(entry.showid) === show) : undefined;
  const playedSongs = selectedShow && apiKey
    ? await getSetlistSongIds(String(selectedShow.showid), apiKey).catch(() => null)
    : null;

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
        {email && <input type="hidden" name="year" value={year} />}
        {selectedShow && <input type="hidden" name="show" value={String(selectedShow.showid)} />}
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
      {email && (
        <section className="bingo-cards" aria-labelledby="bingo-heading">
          <h2 id="bingo-heading">Your bingo cards</h2>
          {apiKey && (
            <ShowPicker query={query} year={year} currentYear={currentYear} shows={shows}
              showId={selectedShow ? String(selectedShow.showid) : ''} />
          )}
          <CreateCardForm key={selectedShow?.showid ?? year} year={year}
            showId={selectedShow ? String(selectedShow.showid) : undefined} />
          <CustomCardBuilder key={email} />
          {cards.length === 0 && <p>You haven’t created any cards yet.</p>}
          {selectedShow && playedSongs === null && <p>Couldn’t load the setlist. Try checking the cards again.</p>}
          {playedSongs?.size === 0 && <p>No setlist songs are available for this show yet.</p>}
          {cards.map((card, index) => {
            const squares = new Map(card.squares.map((square) => [square.position, square.songTitle]));
            const matchedPositions = playedSongs?.size
              ? new Set(card.squares.filter((square) => playedSongs.has(square.songId)).map((square) => square.position))
              : undefined;
            const bingoLines = matchedPositions ? countBingoLines(matchedPositions) : 0;
            const title = `Card ${cards.length - index}`;
            return (
              <details className="bingo-card" key={card.id} open={index === 0}>
                <summary>
                  {title}
                  {matchedPositions && (
                    <> · {matchedPositions.size}/{card.squares.length} songs played · {bingoLines > 0 ? `Bingo! (${bingoLines})` : 'No bingo'}</>
                  )}
                </summary>
                <CardGrid label={title} matchedPositions={matchedPositions} renderSquare={(position) => squares.get(position)} />
                <DeleteCardForm cardId={card.id} title={title} />
              </details>
            );
          })}
        </section>
      )}
      <p className="attribution">Song data courtesy of <a href="https://phish.net/">Phish.net</a>.</p>
    </main>
  );
}
