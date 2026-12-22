import { canonicalRasi, indiaDate, parseReading } from './horoscope-source';

describe('horoscope source contract', () => {
  test('uses the Indian calendar date across UTC midnight', () => {
    expect(indiaDate(new Date('2026-12-07T20:00:00Z'))).toBe('2026-12-08');
  });
  test.each(['Karka', 'Cancer', 'Karkata'])('normalizes %s to the same sign', (value) => {
    expect(canonicalRasi(value)).toBe('Karkata');
  });
  test.each(['Vrushchika', 'Vrishchika', 'Bicha', 'Scorpio'])('normalizes %s', (value) => {
    expect(canonicalRasi(value)).toBe('Vrischika');
  });
  test('preserves the actual provider date and English language', () => {
    const reading = parseReading(
      {
        data: {
          sign: 'Aries',
          period: 'daily',
          date: '2026-12-07',
          horoscope: 'A provider reading.',
        },
      },
      'Mesha',
      'aries',
      '2026-12-08',
    );
    expect(reading).toMatchObject({
      providerDate: '2026-12-07',
      language: 'en',
      date: '2026-12-08',
    });
  });
  test.each([
    { sign: 'Leo', period: 'daily', date: '2026-12-08', horoscope: 'Wrong sign' },
    { sign: 'Aries', period: 'weekly', date: '2026-12-08', horoscope: 'Wrong period' },
    { sign: 'Aries', period: 'daily', date: '2026-12-05', horoscope: 'Old content' },
    { sign: 'Aries', period: 'daily', date: '2026-12-09', horoscope: 'Future content' },
    { sign: 'Aries', period: 'daily', date: '2026-12-08', horoscope: '' },
  ])('rejects unusable provider data', (data) => {
    expect(() => parseReading({ data }, 'Mesha', 'aries', '2026-12-08')).toThrow();
  });
});
