import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '../server/auth';
import { AppHeader } from './app-header';
import { getSetlistSongIds, listShows } from './phishnet';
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

function SavedCards({ cards, playedSongs }: { cards: Card[]; playedSongs?: ReadonlySet<string> }) {
  return cards.map((card, index) => {
    const squares = new Map(card.squares.map((square) => [square.position, square.songTitle]));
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
        <DeleteCardForm cardId={card.id} title={title} />
      </details>
    );
  });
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
  const [cards, schedules] = await Promise.all([
    email ? loadCards(email) : [],
    email && apiKey && view === 'create'
      ? Promise.allSettled([listShows(year, apiKey), listShows(year + 1, apiKey)])
      : [],
  ]);
  const upcomingCardIds = new Set(cards
    .filter((card) => card.showDate && card.showDate.toISOString().slice(0, 10) >= today)
    .map((card) => card.showId));
  const upcoming = schedules.flatMap((result) => result.status === 'fulfilled' ? result.value : [])
    .filter((show) => isUpcomingShow(show.showdate, today)
      || (show.showdate === today && upcomingCardIds.has(String(show.showid))))
    .map((show) => ({ id: String(show.showid), date: show.showdate, venue: show.venue }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const completed = new Map<string, { id: string; date: string; venue: string | null }>();
  for (const card of cards) {
    if (!card.showId || !card.showDate) continue;
    const date = card.showDate.toISOString().slice(0, 10);
    if (date < today) completed.set(card.showId, { id: card.showId, date, venue: card.showVenue });
  }
  const pastShows = [...completed.values()].sort((a, b) => b.date.localeCompare(a.date));
  const requestedCreateShow = view === 'create' ? params.show : params.createShow;
  const selectedUpcoming = upcoming.find((show) => show.id === requestedCreateShow)
    ?? upcoming.find((show) => upcomingCardIds.has(show.id));
  // Results does not load the upcoming schedule. Create validates the ID when reopened.
  const createShow = view === 'create' ? selectedUpcoming?.id
    : typeof requestedCreateShow === 'string' && /^[1-9]\d*$/.test(requestedCreateShow) ? requestedCreateShow : undefined;
  const options = view === 'create' ? upcoming : pastShows;
  const selected = view === 'create' ? selectedUpcoming
    : pastShows.find((show) => show.id === params.show) ?? pastShows[0];
  const selectedCards = selected ? cards.filter((card) => card.showId === selected.id) : [];
  const legacyCards = view === 'results' ? cards.filter((card) => !card.showId) : [];
  const playedSongs = view === 'results' && selected && apiKey
    ? await getSetlistSongIds(selected.id, apiKey).catch(() => null)
    : null;

  return (
    <main className="app-shell">
      <AppHeader view={view} createShow={createShow} userLabel={email ? session?.user?.name || email : undefined} />
      {email ? (
        <>
          <section className="view-panel" aria-labelledby="view-heading">
            <h2 id="view-heading">{view === 'create' ? 'Create cards' : 'Show results'}</h2>
            {options.length > 0 && <ShowPicker view={view} shows={options} showId={selected?.id} createShow={createShow} />}
            {view === 'create' ? (
              <>
                {!apiKey && <p>Connect Phish.net to find upcoming shows.</p>}
                {schedules.some((result) => result.status === 'rejected') && <p>Some upcoming shows couldn’t be loaded. Try again shortly.</p>}
                {schedules.length > 0 && schedules.every((result) => result.status === 'fulfilled') && !upcoming.length && (
                  <p>No upcoming Phish shows are listed.</p>
                )}
                {options.length > 0 && !selected && <p>Choose a show to start a card. Card creation closes on the show date.</p>}
                {selected && (
                  <div className="show-content" key={selected.id}>
                    {isUpcomingShow(selected.date, today) ? (
                      <>
                        <CreateCardForm showId={selected.id} />
                        <CustomCardBuilder showId={selected.id} />
                      </>
                    ) : <p>Card creation has closed for this show.</p>}
                    {selectedCards.length > 0 && (
                      <section aria-label="Your cards for this show">
                        <h3>Your cards for this show</h3>
                        <SavedCards cards={selectedCards} />
                      </section>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                {!selected && <p>Your results will appear here after the show and once the setlist is published.</p>}
                {upcomingCardIds.size > 0 && (
                  <p><Link href={{ pathname: '/', query: { show: createShow } }}>View cards for upcoming shows</Link></p>
                )}
                {selected && (
                  <div className="show-content" key={selected.id}>
                    <h3>{selected.venue ?? formatShowDate(selected.date)}</h3>
                    {selected.venue && <p className="show-date">{formatShowDate(selected.date)}</p>}
                    {!apiKey && <p>Connect Phish.net to score these cards.</p>}
                    {apiKey && playedSongs === null && <p>The setlist couldn’t be loaded. Try again shortly.</p>}
                    {playedSongs?.size === 0 && <p>The setlist hasn’t been published yet.</p>}
                    <SavedCards cards={selectedCards} playedSongs={playedSongs?.size ? playedSongs : undefined} />
                  </div>
                )}
                {legacyCards.length > 0 && (
                  <details className="legacy-cards">
                    <summary>Cards without a show ({legacyCards.length})</summary>
                    <SavedCards cards={legacyCards} />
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
