export function showCalendarToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function isUpcomingShow(date: string, today = showCalendarToday()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date > today;
}

export function formatShowDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  }).format(new Date(date));
}
