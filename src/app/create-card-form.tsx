'use client';

import { useActionState } from 'react';
import { createCard } from './card-actions';

export function CreateCardForm({ showId, year }: { showId?: string; year: number }) {
  const [error, submit, pending] = useActionState(createCard, null);

  return (
    <form action={submit}>
      {showId && <input type="hidden" name="year" value={year} />}
      <div className="search-controls">
        {showId && <button type="submit" name="show" value={showId} disabled={pending}>Create show-weighted card</button>}
        <button type="submit" disabled={pending}>Create random card</button>
      </div>
      {pending && <p role="status">Creating card…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
