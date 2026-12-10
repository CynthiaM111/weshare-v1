import { rideFromRow, rideFromSearchRow } from './ride-row';

const baseRow = {
  id: 'ride-1',
  posted_by: 'driver-1',
  from_address: 'Remera, Gasabo, Kigali',
  from_short: 'Remera',
  from_lat: -1.9578,
  from_lng: 30.1092,
  to_address: 'Nyabugogo Bus Station, Kigali',
  to_short: 'Nyabugogo',
  to_lat: -1.9395,
  to_lng: 30.0447,
  depart_at: '2026-12-11T08:00:00.000Z',
  seats: 3,
  price_rwf: 2000,
  note: null,
  status: 'active',
  created_at: '2026-12-10T08:00:00.000Z',
};

describe('rideFromRow', () => {
  it('maps database columns to the app Ride shape', () => {
    expect(rideFromRow(baseRow)).toEqual({
      id: 'ride-1',
      postedByUserId: 'driver-1',
      from: 'Remera, Gasabo, Kigali',
      fromShort: 'Remera',
      fromLat: -1.9578,
      fromLng: 30.1092,
      to: 'Nyabugogo Bus Station, Kigali',
      toShort: 'Nyabugogo',
      toLat: -1.9395,
      toLng: 30.0447,
      departAtISO: '2026-12-11T08:00:00.000Z',
      seats: 3,
      priceRwf: 2000,
      note: undefined,
      status: 'active',
      createdAtISO: '2026-12-10T08:00:00.000Z',
    });
  });
});

describe('rideFromSearchRow', () => {
  it('attaches public driver info for approved drivers', () => {
    const ride = rideFromSearchRow({
      ...baseRow,
      driver_display_name: 'Thierry',
      driver_verified: true,
      driver_car_model: ' KIA ',
      driver_car_color: 'Grey',
      driver_avg_rating: null,
      driver_rating_count: 2,
    });
    expect(ride.driver).toEqual({
      driverId: 'driver-1',
      displayName: 'Thierry',
      driverVerified: true,
      carModel: 'KIA',
      carColor: 'Grey',
      avgRating: null,
      ratingCount: 2,
    });
  });

  it('maps the public rating average and count', () => {
    const ride = rideFromSearchRow({
      ...baseRow,
      driver_display_name: 'Thierry',
      driver_verified: true,
      driver_car_model: 'KIA',
      driver_car_color: 'Grey',
      driver_avg_rating: '4.7',
      driver_rating_count: 9,
    });
    expect(ride.driver).toMatchObject({ avgRating: 4.7, ratingCount: 9 });
  });

  it('falls back to defaults when driver fields are blank', () => {
    const ride = rideFromSearchRow({
      ...baseRow,
      driver_display_name: '',
      driver_verified: true,
      driver_car_model: null,
      driver_car_color: '  ',
    });
    expect(ride.driver).toMatchObject({
      displayName: 'WeShare Driver',
      carModel: 'Vehicle',
      carColor: 'Silver',
      avgRating: null,
      ratingCount: 0,
    });
  });

  it('leaves driver unset when the poster is not an approved driver', () => {
    const ride = rideFromSearchRow({
      ...baseRow,
      driver_display_name: null,
      driver_verified: false,
      driver_car_model: null,
      driver_car_color: null,
    });
    expect(ride.driver).toBeUndefined();
  });
});
