import { getSupabaseAdmin } from "./driver-verification-admin";

/** Must match MIN_PUBLIC_RATINGS in the mobile app and driver_rating_stats() in SQL. */
export const MIN_PUBLIC_RATINGS = 3;
const LOW_RATING_MAX = 2;

export type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  hidden: boolean;
  hiddenReason: string | null;
  createdAt: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  passengerName: string;
  passengerPhone: string;
  route: string;
};

export type DriverRatingRow = {
  driverId: string;
  driverName: string;
  driverPhone: string;
  ratingCount: number;
  avgRating: number;
  lowRatingCount: number;
  publiclyShown: boolean;
  lastReviewAt: string;
};

export type ReviewsSummary = {
  periodDays: number;
  minPublicRatings: number;
  totals: {
    allTime: number;
    inPeriod: number;
    avgRating: number;
    lowInPeriod: number;
    hidden: number;
    distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  };
  drivers: DriverRatingRow[];
  recent: ReviewRow[];
};

type ProfileJoin = { full_name: string | null; phone: string | null } | null;

type RawReview = {
  id: string;
  rating: number;
  comment: string | null;
  hidden: boolean;
  hidden_reason: string | null;
  created_at: string;
  driver_id: string;
  driver: ProfileJoin;
  passenger: ProfileJoin;
  ride: { from_short: string | null; to_short: string | null } | null;
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function displayPhone(phone: string | null | undefined): string {
  const p = (phone ?? "").trim();
  if (!p) return "";
  return p.startsWith("+") ? p : `+${p}`;
}

function toReviewRow(r: RawReview): ReviewRow {
  return {
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    hidden: r.hidden,
    hiddenReason: r.hidden_reason,
    createdAt: r.created_at,
    driverId: r.driver_id,
    driverName: r.driver?.full_name?.trim() || "Unknown driver",
    driverPhone: displayPhone(r.driver?.phone),
    passengerName: r.passenger?.full_name?.trim() || "Passenger",
    passengerPhone: displayPhone(r.passenger?.phone),
    route: r.ride ? `${r.ride.from_short ?? "?"} → ${r.ride.to_short ?? "?"}` : "Ride removed",
  };
}

export async function getReviewsSummary(periodDays = 30): Promise<ReviewsSummary> {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - periodDays * 86_400_000).toISOString();

  const { data, error } = await supabase
    .from("ride_reviews")
    .select(
      `id, rating, comment, hidden, hidden_reason, created_at, driver_id,
       driver:profiles!ride_reviews_driver_id_fkey (full_name, phone),
       passenger:profiles!ride_reviews_passenger_id_fkey (full_name, phone),
       ride:rides (from_short, to_short)`
    )
    .order("created_at", { ascending: false })
    .limit(2000);

  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as RawReview[]).map(toReviewRow);
  const visible = rows.filter((r) => !r.hidden);

  const distribution: ReviewsSummary["totals"]["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of visible) distribution[r.rating as 1 | 2 | 3 | 4 | 5] += 1;

  const inPeriod = visible.filter((r) => r.createdAt >= since);

  const byDriver = new Map<string, ReviewRow[]>();
  for (const r of visible) {
    const list = byDriver.get(r.driverId) ?? [];
    list.push(r);
    byDriver.set(r.driverId, list);
  }

  const drivers: DriverRatingRow[] = [...byDriver.entries()]
    .map(([driverId, list]) => ({
      driverId,
      driverName: list[0].driverName,
      driverPhone: list[0].driverPhone,
      ratingCount: list.length,
      avgRating: round1(list.reduce((sum, r) => sum + r.rating, 0) / list.length),
      lowRatingCount: list.filter((r) => r.rating <= LOW_RATING_MAX).length,
      publiclyShown: list.length >= MIN_PUBLIC_RATINGS,
      lastReviewAt: list[0].createdAt,
    }))
    .sort((a, b) => a.avgRating - b.avgRating || b.ratingCount - a.ratingCount);

  return {
    periodDays,
    minPublicRatings: MIN_PUBLIC_RATINGS,
    totals: {
      allTime: visible.length,
      inPeriod: inPeriod.length,
      avgRating: visible.length
        ? round1(visible.reduce((sum, r) => sum + r.rating, 0) / visible.length)
        : 0,
      lowInPeriod: inPeriod.filter((r) => r.rating <= LOW_RATING_MAX).length,
      hidden: rows.length - visible.length,
      distribution,
    },
    drivers,
    recent: rows.slice(0, 50),
  };
}

export async function setReviewHidden(
  reviewId: string,
  hidden: boolean,
  reason?: string
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("ride_reviews")
    .update({
      hidden,
      hidden_reason: hidden ? reason?.trim() || null : null,
      hidden_at: hidden ? new Date().toISOString() : null,
    })
    .eq("id", reviewId);
  if (error) throw new Error(error.message);
}
