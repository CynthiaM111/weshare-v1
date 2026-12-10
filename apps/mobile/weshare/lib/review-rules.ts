/** Riders see a driver's average only after this many visible ratings (also enforced in SQL). */
export const MIN_PUBLIC_RATINGS = 3;
export const MAX_REVIEW_COMMENT_LENGTH = 500;

/** Returns a user-facing error, or null when the review can be submitted. */
export function validateReview(rating: number, comment: string): string | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return 'Tap a star rating from 1 to 5.';
  }
  if (comment.trim().length > MAX_REVIEW_COMMENT_LENGTH) {
    return `Keep your comment under ${MAX_REVIEW_COMMENT_LENGTH} characters.`;
  }
  return null;
}

/** Postgres numeric can arrive as a number or a string; anything else means "no public average". */
export function parseAvgRating(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** e.g. "4.8 · 12 ratings"; null when the driver doesn't have enough ratings to show. */
export function formatRatingSummary(avgRating: number | null, ratingCount: number): string | null {
  if (avgRating === null || ratingCount < MIN_PUBLIC_RATINGS) return null;
  return `${avgRating.toFixed(1)} · ${ratingCount} rating${ratingCount === 1 ? '' : 's'}`;
}
