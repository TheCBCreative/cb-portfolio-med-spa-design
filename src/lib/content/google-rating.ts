/* Review rating shown on the homepage. The demo has no real reviews, so this is
   a fixed placeholder figure. */

export interface GoogleRating {
  /* 0–5, one decimal. */
  score: number;
  /* Total number of ratings. */
  count: number;
  source: 'api' | 'fallback';
}

export async function getGoogleRating(): Promise<GoogleRating> {
  return { score: 5, count: 100, source: 'fallback' };
}

/* "100 reviews on Google" — singular-aware. */
export function formatRatingCount(count: number): string {
  return `${count} placeholder review${count === 1 ? '' : 's'}`;
}
