import { canBookBeforeDeparture } from './datetime';

describe('canBookBeforeDeparture', () => {
  const realNow = Date.now;

  afterEach(() => {
    Date.now = realNow;
  });

  it('allows booking when departure is far enough ahead', () => {
    Date.now = () => new Date('2026-06-01T12:00:00.000Z').getTime();
    expect(canBookBeforeDeparture('2026-06-01T13:00:00.000Z', 30)).toBe(true);
  });

  it('blocks booking inside the cutoff window', () => {
    Date.now = () => new Date('2026-06-01T12:00:00.000Z').getTime();
    expect(canBookBeforeDeparture('2026-06-01T12:20:00.000Z', 30)).toBe(false);
  });

  it('rejects invalid departure timestamps', () => {
    expect(canBookBeforeDeparture('not-a-date')).toBe(false);
  });
});
