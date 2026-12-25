import { formatShowDate } from './show-dates';

export function ShowPicker({ view, shows, showId, createShow }: {
  view: 'create' | 'results';
  shows: { id: string; date: string; venue: string | null }[];
  showId?: string;
  createShow?: string;
}) {
  return (
    <form action="/" method="get" className="show-picker">
      <input type="hidden" name="view" value={view} />
      {view === 'results' && createShow && <input type="hidden" name="createShow" value={createShow} />}
      <label htmlFor="bingo-show">{view === 'create' ? 'Upcoming show' : 'Completed show'}</label>
      <div className="search-controls">
        <select id="bingo-show" name="show" defaultValue={showId ?? ''} key={showId} required>
          <option value="" disabled>Choose a show</option>
          {shows.map((show) => (
            <option key={show.id} value={show.id}>
              {[formatShowDate(show.date), show.venue].filter(Boolean).join(' · ')}
            </option>
          ))}
        </select>
        <button type="submit">{view === 'create' ? 'Select show' : 'View results'}</button>
      </div>
    </form>
  );
}
