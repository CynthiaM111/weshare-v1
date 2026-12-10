import {
  formatRatingSummary,
  MAX_REVIEW_COMMENT_LENGTH,
  parseAvgRating,
  validateReview,
} from './review-rules';

describe('validateReview', () => {
  it('accepts whole-star ratings from 1 to 5 with an optional comment', () => {
    expect(validateReview(1, '')).toBeNull();
    expect(validateReview(5, 'Great driver')).toBeNull();
  });

  it('requires a star rating', () => {
    expect(validateReview(0, '')).toMatch(/star rating/);
    expect(validateReview(6, '')).toMatch(/star rating/);
    expect(validateReview(3.5, '')).toMatch(/star rating/);
  });

  it('limits comment length (ignoring surrounding whitespace)', () => {
    expect(validateReview(4, `  ${'a'.repeat(MAX_REVIEW_COMMENT_LENGTH)}  `)).toBeNull();
    expect(validateReview(4, 'a'.repeat(MAX_REVIEW_COMMENT_LENGTH + 1))).toMatch(/under 500/);
  });
});

describe('parseAvgRating', () => {
  it('reads numbers and numeric strings', () => {
    expect(parseAvgRating(4.8)).toBe(4.8);
    expect(parseAvgRating('4.5')).toBe(4.5);
  });

  it('treats missing or invalid values as no public average', () => {
    expect(parseAvgRating(null)).toBeNull();
    expect(parseAvgRating(undefined)).toBeNull();
    expect(parseAvgRating('')).toBeNull();
    expect(parseAvgRating('abc')).toBeNull();
  });
});

describe('formatRatingSummary', () => {
  it('formats the average with one decimal and the rating count', () => {
    expect(formatRatingSummary(4.75, 12)).toBe('4.8 · 12 ratings');
    expect(formatRatingSummary(5, 3)).toBe('5.0 · 3 ratings');
  });

  it('hides the summary until the driver has enough ratings', () => {
    expect(formatRatingSummary(5, 2)).toBeNull();
    expect(formatRatingSummary(null, 10)).toBeNull();
  });
});
