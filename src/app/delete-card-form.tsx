'use client';

import { useActionState, useState } from 'react';
import { deleteCard } from './card-actions';

export function DeleteCardForm({ cardId, title }: { cardId: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, submit, pending] = useActionState(() => deleteCard(cardId), null);

  if (!confirming) {
    return (
      <button className="text-button" type="button" onClick={() => setConfirming(true)} aria-label={`Delete ${title}`}>
        Delete card
      </button>
    );
  }

  return (
    <form action={submit}>
      <p>Delete {title} permanently?</p>
      <div className="account-controls">
        <button type="submit" disabled={pending}>{pending ? 'Deleting…' : 'Confirm delete'}</button>
        <button type="button" disabled={pending} onClick={() => setConfirming(false)}>Cancel</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
