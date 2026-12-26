import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '../server/auth';
import { AppHeader } from './app-header';
import { getPhishShow, getSetlistSongIds, listShows, listSongs } from './phishnet';
import { prisma } from '../server/prisma';
import { CardGrid } from './card-grid';
import { CustomCardBuilder } from './custom-card-builder';
import { DeleteCardForm } from './delete-card-form';
import { CreateCardForm } from './create-card-form';
import { countBingoLines } from './card-positions';
import { ShowPicker } from './show-picker';
import { formatShowDate, isUpcomingShow, showCalendarToday } from './show-dates';

type Card = Awaited<ReturnType<typeof loadCards>>[number];

function loadCards(email: string) {
  return prisma.bingoCard.findMany({
    where: { user: { email } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: { squares: true },
  });
}

function SavedCards({ cards, songTitles, playedSongs, editable = true }: {
  cards: Card[];
  songTitles: ReadonlyMap<string, string>;
  playedSongs?: ReadonlySet<string>;
  editable?: boolean;
}) {
  return cards.map((card, index) => {
    const squares = new Map(card.squares.map((square) => [square.position, songTitles.get(square.songId) ?? `Song #${square.songId}`]));
    const matchedPositions = playedSongs && new Set(
      card.squares.filter((square) => playedSongs.has(square.songId)).map((square) => square.position),
    );
    const lines = matchedPositions ? countBingoLines(matchedPositions) : 0;
    const title = `Card ${cards.length - index}`;

    return (
      <details className="bingo-card saved-card" key={card.id} open={index === 0}>
        <summary>
          {title}
          {matchedPositions && (
            <span className="card-result">
              {matchedPositions.size}/{card.squares.length} played · {lines ? `Bingo! (${lines})` : 'No bingo'}
            </span>
          )}
        </summary>
        <CardGrid label={title} matchedPositions={matchedPositions} renderSquare={(position) => squares.get(position)} />
        {editable && <DeleteCardForm cardId={card.id} title={title} />}
      </details>
    );
  });
}

function loadShowCards(showId: string) {
  return prisma.bingoCard.findMany({
    where: { showId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: { squares: true, user: { select: { id: true, name: true } } },
  });
}

function PlayerCards({ cards, ownCards, songTitles, playedSongs }: {
  cards: Awaited<ReturnType<typeof loadShowCards>>;
  ownCards: Card[];
  songTitles: ReadonlyMap<string, string>;
  playedSongs?: ReadonlySet<string>;
}) {
  const ownIds = new Set(ownCards.map((card) => card.id));
  const players = new Map<string, { name: string; cards: Card[]; owned: boolean }>();
  for (const card of cards) {
    const player = players.get(card.user.id) ?? { name: card.user.name, cards: [], owned: false };
    player.cards.push(card);
    player.owned ||= ownIds.has(card.id);
    players.set(card.user.id, player);
  }
  const groups = [...players].sort(([, a], [, b]) => Number(b.owned) - Number(a.owned)
    || a.name.localeCompare(b.name));

  if (!groups.length) return <p>No cards have been created for this show yet.</p>;

  return (
    <section className="player-cards" aria-labelledby="players-heading">
      <h4 id="players-heading">Players</h4>
      {groups.map(([userId, player]) => (
        <details className="player-cards-group" key={userId}>
          <summary>
            <strong>{player.name}{player.owned && ' (you)'}</strong>
            <span>{player.cards.length} {player.cards.length === 1 ? 'card' : 'cards'}</span>
          </summary>
          <SavedCards cards={player.cards} songTitles={songTitles} playedSongs={playedSongs} editable={player.owned} />
        </details>
      ))}
    </section>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; show?: string; createShow?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  const view = params.view === 'results' ? 'results' : 'create';
  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  const email = session?.user?.email;
  const today = showCalendarToday();
  const year = Number(today.slice(0, 4));
  const [cards, schedules, showsWithCards] = await Promise.all([
    email ? loadCards(email) : [],
    email && apiKey
      ? Promise.allSettled([listShows(year, apiKey), listShows(year + 1, apiKey)])
      : [],
    email && view === 'results' ? prisma.bingoCard.findMany({
      where: { showId: { not: null } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      distinct: ['showId'],
      select: { showId: true },
    }) : [],
  ]);
  const scheduled = schedules.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  const scheduledById = new Map(scheduled.map((show) => [String(show.showid), show]));
  const upcoming = scheduled
    .filter((show) => isUpcomingShow(show.showdate, today) || show.showdate === today)
    .map((show) => ({ id: String(show.showid), date: show.showdate, venue: show.venue }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const upcomingIds = new Set(upcoming.map((show) => show.id));
  const savedShowIds = showsWithCards.flatMap(({ showId }) => showId && !upcomingIds.has(showId) ? [showId] : []);
  const savedResultShows = await Promise.all(savedShowIds.map(async (id) => {
    const show = scheduledById.get(id) ?? (apiKey ? await getPhishShow(id, apiKey).catch(() => undefined) : undefined);
    return { id, date: show?.showdate ?? null, venue: show?.venue ?? null, hasCards: true };
  }));
  savedResultShows.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const ownShowIds = new Set(cards.map((card) => card.showId));
  const upcomingOptions = upcoming.map((show) => ({ ...show, hasCards: ownShowIds.has(show.id) }));
  const createOptions = upcomingOptions.filter((show) => show.date > today || show.hasCards);
  const requestedCreateShow = view === 'create' ? params.show : params.createShow;
  const selectedUpcoming = createOptions.find((show) => show.id === requestedCreateShow)
    ?? createOptions.find((show) => show.hasCards);
  const createShow = selectedUpcoming?.id;
  const sharedShowIds = new Set(showsWithCards.map((show) => show.showId));
  const options = view === 'create' ? createOptions : [
    ...upcoming.map((show) => ({ ...show, hasCards: sharedShowIds.has(show.id) })),
    ...savedResultShows,
  ];
  const selected = view === 'create' ? selectedUpcoming
    : options.find((show) => show.id === params.show) ?? options[0];
  const showHasPassed = Boolean(selected?.date && selected.date < today);
  const selectedCards = selected ? cards.filter((card) => card.showId === selected.id) : [];
  const legacyCards = view === 'results' ? cards.filter((card) => !card.showId) : [];
  const [showCards, playedSongs] = await Promise.all([
    email && view === 'results' && selected ? loadShowCards(selected.id) : [],
    view === 'results' && selected && showHasPassed && apiKey
      ? getSetlistSongIds(selected.id, apiKey).catch(() => null)
      : null,
  ]);

  const renderedCards = [...selectedCards, ...showCards, ...legacyCards];
  const songs = apiKey && renderedCards.length ? await listSongs(apiKey).catch(() => []) : [];
  const songTitles = new Map(songs.map((song) => [String(song.songid), song.song]));
  const missingSongTitles = renderedCards.some((card) => card.squares.some(({ songId }) => !songTitles.get(songId)));

  return (
    <main className="app-shell">
      <AppHeader view={view} createShow={createShow} userLabel={email ? session?.user?.name || email : undefined} />
      {email ? (
        <>
          <section className="view-panel" aria-labelledby="view-heading">
            <h2 id="view-heading">{view === 'create' ? 'Create cards' : 'Show results'}</h2>
            {options.length > 0 && <ShowPicker view={view} shows={options} showId={selected?.id} createShow={createShow} />}
            {missingSongTitles && <p role="status">Some song titles are unavailable. Saved squares show their song IDs.</p>}
            {view === 'create' ? (
              <>
                {!apiKey && <p>Connect Phish.net to find upcoming shows.</p>}
                {schedules.some((result) => result.status === 'rejected') && <p>Some upcoming shows couldn’t be loaded. Try again shortly.</p>}
                {schedules.length > 0 && schedules.every((result) => result.status === 'fulfilled') && !createOptions.length && (
                  <p>No upcoming Phish shows are listed.</p>
                )}
                {options.length > 0 && !selected && <p>Choose a show to start a card. Card creation closes on the show date.</p>}
                {selected && (
                  <div className="show-content" key={selected.id}>
                    {selected.date && isUpcomingShow(selected.date, today) ? (
                      <>
                        <CreateCardForm showId={selected.id} />
                        <CustomCardBuilder showId={selected.id} />
                      </>
                    ) : <p>Card creation has closed for this show.</p>}
                    {selectedCards.length > 0 && (
                      <section aria-label="Your cards for this show">
                        <h3>Your cards for this show</h3>
                        <SavedCards cards={selectedCards} songTitles={songTitles} />
                      </section>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                {schedules.some((result) => result.status === 'rejected') && <p>Some upcoming shows couldn’t be loaded.</p>}
                {!selected && <p>Upcoming shows and past shows with saved cards will appear here.</p>}
                {selected && (
                  <div className="show-content" key={selected.id}>
                    <h3>{selected.venue ?? (selected.date ? formatShowDate(selected.date) : `Show #${selected.id}`)}</h3>
                    {selected.venue && selected.date && <p className="show-date">{formatShowDate(selected.date)}</p>}
                    {!selected.date ? <p>Show details are unavailable. Your saved cards are still here.</p> : showHasPassed ? (
                      <>
                        {!apiKey && <p>Connect Phish.net to score these cards.</p>}
                        {apiKey && playedSongs === null && <p>The setlist couldn’t be loaded. Try again shortly.</p>}
                        {playedSongs?.size === 0 && <p>The setlist hasn’t been published yet.</p>}
                      </>
                    ) : (
                      <>
                        <p>Results will be available after the show once the setlist is published.</p>
                        {!selectedCards.length && selected.date > today && (
                          <p><Link href={{ pathname: '/', query: { show: selected.id } }}>Create a card for this show</Link></p>
                        )}
                      </>
                    )}
                    <PlayerCards cards={showCards} ownCards={selectedCards} songTitles={songTitles}
                      playedSongs={playedSongs?.size ? playedSongs : undefined} />
                  </div>
                )}
                {legacyCards.length > 0 && (
                  <details className="legacy-cards">
                    <summary>Cards without a show ({legacyCards.length})</summary>
                    <SavedCards cards={legacyCards} songTitles={songTitles} />
                  </details>
                )}
              </>
            )}
          </section>
        </>
      ) : <p>Sign in to create cards and see your show results.</p>}
      <p className="attribution">Song and show data courtesy of <a href="https://phish.net/">Phish.net</a>.</p>
    </main>
  );
}
