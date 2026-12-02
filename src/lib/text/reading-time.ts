/* Reading-time estimate. */

import { toPlainText } from '../content/post-store';

/* 200 wpm is the common convention for prose. */
const WPM = 200;

export function getReadingTime(body: string | undefined): number {
  if (!body) return 1;
  const words = toPlainText(body).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WPM));
}
