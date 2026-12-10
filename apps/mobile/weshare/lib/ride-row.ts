import type { RideDriverPublic } from './ride-drivers';
import { parseAvgRating } from './review-rules';

export type Ride = {
  id: string;
  postedByUserId: string;
  from: string;
  fromShort: string;
  fromLat: number | null;
  fromLng: number | null;
  to: string;
  toShort: string;
  toLat: number | null;
  toLng: number | null;
  departAtISO: string;
  seats: number;
  priceRwf: number;
  note?: string;
  status: 'active' | 'started' | 'completed' | 'cancelled';
  createdAtISO: string;
  driver?: RideDriverPublic;
};

export function rideFromRow(row: any): Ride {
  return {
    id: row.id,
    postedByUserId: row.posted_by,
    from: row.from_address,
    fromShort: row.from_short,
    fromLat: row.from_lat,
    fromLng: row.from_lng,
    to: row.to_address,
    toShort: row.to_short,
    toLat: row.to_lat,
    toLng: row.to_lng,
    departAtISO: row.depart_at,
    seats: row.seats,
    priceRwf: row.price_rwf,
    note: row.note ?? undefined,
    status: row.status ?? 'active',
    createdAtISO: row.created_at,
  };
}

/** Maps a `search_rides` RPC row; driver is set only for approved drivers. */
export function rideFromSearchRow(row: any): Ride {
  const ride = rideFromRow(row);
  if (!row.driver_verified) return ride;
  return {
    ...ride,
    driver: {
      driverId: row.posted_by,
      displayName: row.driver_display_name || 'WeShare Driver',
      driverVerified: true,
      carModel: row.driver_car_model?.trim() || 'Vehicle',
      carColor: row.driver_car_color?.trim() || 'Silver',
      avgRating: parseAvgRating(row.driver_avg_rating),
      ratingCount: row.driver_rating_count ?? 0,
    },
  };
}
