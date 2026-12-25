'use client';

import { useActionState } from 'react';
import { createCard } from './card-actions';

export function CreateCardForm() {
  const [error, submit, pending] = useActionState(createCard, null);

  return (
    <form action={submit}>
      <button type="submit" disabled={pending}>{pending ? 'Creating…' : 'Generate bingo card'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
