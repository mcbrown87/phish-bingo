'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { formatShowDate } from './show-dates';

type ShowOption = { id: string; date: string | null; venue: string | null; hasCards: boolean };

function showLabel(show: ShowOption) {
  if (!show.date) return `Show #${show.id}`;
  return [formatShowDate(show.date), show.venue].filter(Boolean).join(' · ');
}

export function ShowPicker({ view, shows, showId, createShow }: {
  view: 'create' | 'results';
  shows: ShowOption[];
  showId?: string;
  createShow?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const selected = shows.find((show) => show.id === showId);

  useEffect(() => {
    function closeOnOutsidePress(event: PointerEvent) {
      const details = menu.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, []);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
    trigger.current?.focus();
  }

  function changeShow(id: string) {
    closeMenu();
    if (id === showId) return;
    const params = new URLSearchParams({ view, show: id });
    if (view === 'results' && createShow) params.set('createShow', createShow);
    startTransition(() => router.push(`/?${params}`, { scroll: false }));
  }

  return (
    <div className="show-picker">
      <span id="bingo-show-label">{view === 'create' ? 'Upcoming show' : 'Show'}</span>
      <details ref={menu} className="show-menu"
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.open = false;
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && event.currentTarget.open) {
            event.preventDefault();
            closeMenu();
          }
        }}>
        <summary ref={trigger} aria-labelledby="bingo-show-label bingo-show-value">
          <span id="bingo-show-value">{selected ? showLabel(selected) : 'Choose a show'}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <ul className="show-menu-options" aria-labelledby="bingo-show-label">
          {shows.map((show) => (
            <li key={show.id}>
              <button type="button" onClick={() => changeShow(show.id)}
                className={show.hasCards ? 'has-cards' : undefined}
                aria-current={show.id === showId ? 'true' : undefined}>
                <span>
                  {showLabel(show)}
                  {show.hasCards && <span className="visually-hidden">, saved cards</span>}
                </span>
                {show.id === showId && <Check size={18} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <span className="visually-hidden" role="status">
        {isPending ? (view === 'create' ? 'Loading show…' : 'Loading results…') : ''}
      </span>
    </div>
  );
}
