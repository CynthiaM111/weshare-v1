import { supabase } from './supabase';

/** Submits a passenger's rating for a completed booking; returns an error message or null. */
export async function submitRideReview(
  bookingId: string,
  rating: number,
  comment: string
): Promise<string | null> {
  const { error } = await supabase.rpc('submit_ride_review', {
    p_booking_id: bookingId,
    p_rating: rating,
    p_comment: comment.trim() || null,
  });
  return error ? error.message : null;
}

/** Ratings the passenger has already given, keyed by booking id. */
export async function listMyReviewRatings(passengerId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('ride_reviews')
    .select('booking_id, rating')
    .eq('passenger_id', passengerId);

  if (error) throw new Error(error.message);
  const map: Record<string, number> = {};
  for (const row of (data ?? []) as { booking_id: string; rating: number }[]) {
    map[row.booking_id] = row.rating;
  }
  return map;
}
