import type { listShows } from './phishnet';

export function ShowPicker({
  query, year, currentYear, shows, showId,
}: {
  query: string;
  year: number;
  currentYear: number;
  shows: Awaited<ReturnType<typeof listShows>> | null;
  showId: string;
}) {
  return (
    <div className="show-picker">
      <form action="/" method="get">
        {query && <input type="hidden" name="q" value={query} />}
        <label htmlFor="show-year">Show year</label>
        <div className="search-controls">
          <select id="show-year" name="year" defaultValue={year} key={year}>
            {Array.from({ length: currentYear - 1983 + 1 }, (_, index) => currentYear - index)
              .map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <button type="submit">Load shows</button>
        </div>
      </form>
      {shows === null && <p>Phish.net shows are unavailable right now.</p>}
      {shows?.length === 0 && <p>No Phish shows found for {year}.</p>}
      {shows && shows.length > 0 && (
        <form action="/" method="get">
          <input type="hidden" name="year" value={year} />
          {query && <input type="hidden" name="q" value={query} />}
          <label htmlFor="bingo-show">Show</label>
          <div className="search-controls">
            <select id="bingo-show" name="show" defaultValue={showId} key={`${year}:${showId}`}>
              <option value="">Choose a show</option>
              {shows.map((show) => (
                <option key={show.showid} value={show.showid}>
                  {[show.showdate, show.venue, show.city, show.state].filter(Boolean).join(' · ')}
                </option>
              ))}
            </select>
            <button type="submit">Select show</button>
          </div>
        </form>
      )}
    </div>
  );
}
