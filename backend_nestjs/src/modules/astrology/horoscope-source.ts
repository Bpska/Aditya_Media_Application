export const RASI_SIGNS = [
  ['Mesha', 'aries'],
  ['Vrishabha', 'taurus'],
  ['Mithuna', 'gemini'],
  ['Karkata', 'cancer'],
  ['Simha', 'leo'],
  ['Kanya', 'virgo'],
  ['Tula', 'libra'],
  ['Vrischika', 'scorpio'],
  ['Dhanu', 'sagittarius'],
  ['Makara', 'capricorn'],
  ['Kumbha', 'aquarius'],
  ['Meena', 'pisces'],
] as const;

export function canonicalRasi(value: string): string | undefined {
  const key = value.trim().toLowerCase();
  const aliases: Record<string, string> = {
    brusha: 'vrishabha',
    vrushabha: 'vrishabha',
    karka: 'karkata',
    bicha: 'vrischika',
    vrishchika: 'vrischika',
    vrushchika: 'vrischika',
    mina: 'meena',
  };
  return RASI_SIGNS.find(
    ([rasi, english]) => rasi.toLowerCase() === (aliases[key] ?? key) || english === key,
  )?.[0];
}

export function indiaDate(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export interface DailyReading {
  rasi: string;
  prediction: string;
  date: string;
  language: string;
  source: string;
  sourceUrl: string;
  providerDate: string;
}

export function parseReading(
  value: unknown,
  rasi: string,
  sign: string,
  date: string,
): DailyReading {
  const data = (
    value as { data?: { sign?: string; period?: string; date?: string; horoscope?: string } }
  )?.data;
  if (
    !data ||
    data.sign?.toLowerCase() !== sign ||
    data.period !== 'daily' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date ?? '') ||
    !data.horoscope?.trim() ||
    data.horoscope.length > 20000
  ) {
    throw new Error('Invalid horoscope response');
  }
  const age = new Date(date).getTime() - new Date(data.date!).getTime();
  // Some providers publish on UTC time. Keep the actual reading date visible.
  if (!Number.isFinite(age) || age < 0 || age > 86400000) throw new Error('Reading is out of date');
  return {
    rasi,
    prediction: data.horoscope.trim(),
    date,
    language: 'en',
    source: 'FreeHoroscopeAPI · Western zodiac reading',
    sourceUrl: 'https://freehoroscopeapi.com',
    providerDate: data.date!,
  };
}
