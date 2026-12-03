// Converts between the form's text values ("2026-12-10", "18:30") and the Date objects
// the platform pickers use. Forms keep text values so validation and saved drafts don't
// depend on which picker filled them in.

export type DateTimeMode = 'date' | 'time';

const pad = (value: number) => String(value).padStart(2, '0');

/** The value as a Date for the picker, or a sensible starting point when it's empty. */
export function toPickerDate(mode: DateTimeMode, value: string, now = new Date()): Date {
  if (mode === 'date') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : now;
  }
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  const date = new Date(now);
  if (match) {
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  } else {
    // Most campus events start on the hour, so suggest the next one.
    date.setHours(now.getHours() + 1, 0, 0, 0);
  }
  return date;
}

export function fromPickerDate(mode: DateTimeMode, date: Date): string {
  return mode === 'date'
    ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    : `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** What the field shows: "Wed, Dec 10" or "6:30 PM"; null when nothing is picked. */
export function describeValue(mode: DateTimeMode, value: string): string | null {
  if (!value) return null;
  const date = toPickerDate(mode, value);
  return mode === 'date'
    ? date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
