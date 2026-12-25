import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '../server/auth';
import { SignOutButton } from './sign-out-button';
import { searchSongs } from './phishnet';
import { prisma } from '../server/prisma';
import { CardGrid } from './card-grid';
import { CustomCardBuilder } from './custom-card-builder';
import { DeleteCardForm } from './delete-card-form';
import { CreateCardForm } from './create-card-form';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [{ q }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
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
      {email && (
        <section className="bingo-cards" aria-labelledby="bingo-heading">
          <h2 id="bingo-heading">Your bingo cards</h2>
          <CreateCardForm />
          <CustomCardBuilder key={email} />
          {cards.length === 0 && <p>You haven’t created any cards yet.</p>}
          {cards.map((card, index) => {
            const squares = new Map(card.squares.map((square) => [square.position, square.songTitle]));
            const title = `Card ${cards.length - index}`;
            return (
              <details className="bingo-card" key={card.id} open={index === 0}>
                <summary>{title}</summary>
                <CardGrid label={title} renderSquare={(position) => squares.get(position)} />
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
