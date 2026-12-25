'use client';

import { useActionState } from 'react';
import { createCard } from './card-actions';

export function CreateCardForm({ showId }: { showId: string }) {
  const [error, submit, pending] = useActionState(createCard, null);

  return (
    <form action={submit}>
      <input type="hidden" name="show" value={showId} />
      <div className="search-controls">
        <button type="submit" name="mode" value="weighted" disabled={pending}>Create show-weighted card</button>
        <button className="secondary-button" type="submit" disabled={pending}>Create random card</button>
      </div>
      {pending && <p role="status">Creating card…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
