/* Placeholder events for the concept demo. They are generated relative to the build
   date, so the page always has some "upcoming" and some "past" events. */

const EVENT_TZ = 'America/Los_Angeles';

export interface SiteEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  startsAt: Date;
  endsAt: Date;
  rsvpLabel?: string;
  rsvpUrl?: string;
}

const DAY = 86_400_000;

/* A date `days` from `now`, at a fixed local hour. */
function at(now: Date, days: number, hour: number): Date {
  const d = new Date(now.getTime() + days * DAY);
  d.setUTCHours(hour + 8, 0, 0, 0); // roughly Pacific time
  return d;
}

function demoEvents(now: Date): SiteEvent[] {
  return [
    {
      id: 'open-house',
      title: 'Winter open house',
      description: 'Placeholder event. Meet the team, tour the studio and try a skin consultation.',
      location: 'Cascade Aesthetics studio',
      startsAt: at(now, 12, 16),
      endsAt: at(now, 12, 19),
      rsvpLabel: 'RSVP',
      rsvpUrl: '/contact/',
    },
    {
      id: 'skincare-class',
      title: 'Skincare basics class',
      description: 'Placeholder event. A small-group class on building a simple daily routine.',
      location: 'Cascade Aesthetics studio',
      startsAt: at(now, 26, 18),
      endsAt: at(now, 26, 19),
    },
    {
      id: 'spring-social',
      title: 'Spring social',
      description: 'Placeholder past event.',
      startsAt: at(now, -40, 16),
      endsAt: at(now, -40, 19),
    },
    {
      id: 'membership-night',
      title: 'Membership night',
      description: 'Placeholder past event.',
      startsAt: at(now, -75, 17),
      endsAt: at(now, -75, 20),
    },
  ];
}

export function getUpcomingEvents(now: Date = new Date()): SiteEvent[] {
  return demoEvents(now)
    .filter((e) => e.endsAt > now)
    .sort((a, b) => +a.startsAt - +b.startsAt);
}

export function getPastEvents(now: Date = new Date(), limit = 12): SiteEvent[] {
  return demoEvents(now)
    .filter((e) => e.endsAt <= now)
    .sort((a, b) => +b.startsAt - +a.startsAt)
    .slice(0, limit);
}

/* ---------- Display ---------- */

const part = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: EVENT_TZ, ...opts }).format(d);

/* "4 PM", "4:30 PM" (minutes only when needed). */
function clock(d: Date, withPeriod = true) {
  const s = part(d, { hour: 'numeric', minute: '2-digit', hour12: true });
  const [time, period] = s.split(' ');
  const t = time.endsWith(':00') ? time.slice(0, -3) : time;
  return withPeriod ? `${t} ${period}` : t;
}

const sameDay = (a: Date, b: Date) => {
  const day = (d: Date) => part(d, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return day(a) === day(b);
};

/* "Friday, January 1"; across days: "January 1 – 3" or "January 30 – February 1". */
export function formatEventDate(e: Pick<SiteEvent, 'startsAt' | 'endsAt'>): string {
  if (sameDay(e.startsAt, e.endsAt)) return part(e.startsAt, { weekday: 'long', month: 'long', day: 'numeric' });
  const sameMonth = part(e.startsAt, { month: 'long' }) === part(e.endsAt, { month: 'long' });
  const end = sameMonth ? part(e.endsAt, { day: 'numeric' }) : part(e.endsAt, { month: 'long', day: 'numeric' });
  return `${part(e.startsAt, { month: 'long', day: 'numeric' })} – ${end}`;
}

/* "4–7 PM", "10:30 AM–1 PM"; across days, the daily hours read the same way. */
export function formatEventTime(e: Pick<SiteEvent, 'startsAt' | 'endsAt'>): string {
  const period = (d: Date) => part(d, { hour: 'numeric', hour12: true }).slice(-2);
  const samePeriod = period(e.startsAt) === period(e.endsAt);
  return `${clock(e.startsAt, !samePeriod)}–${clock(e.endsAt)}`;
}

/* "January 2027" for the Past list. */
export function formatEventMonth(e: Pick<SiteEvent, 'startsAt'>): string {
  return part(e.startsAt, { month: 'long', year: 'numeric' });
}
