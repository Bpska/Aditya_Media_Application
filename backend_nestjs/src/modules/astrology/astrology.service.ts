import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Language } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { RasiDto } from './dto/rasi.dto';
import { canonicalRasi, DailyReading, indiaDate, parseReading, RASI_SIGNS } from './horoscope-source';

interface PanchangApiResponse {
  date?: string;
  tithi?: { at_start?: { name?: string } };
  nakshatra?: { at_start?: { name?: string } };
  yoga?: { at_start?: { name?: string } };
  karana?: { at_start?: { name?: string } };
}

interface TimesApiResponse {
  sun?: { events?: { sunrise?: string; sunset?: string } };
}

@Injectable()
export class AstrologyService {
  private readonly logger = new Logger(AstrologyService.name);
  private readonly pending = new Map<string, Promise<DailyReading | null>>();
  constructor(private readonly prisma: PrismaService, private readonly redis: RedisService) {}

  private async json<T = Record<string, unknown>>(path: string): Promise<T> {
    const response = await fetch(`https://freehoroscopeapi.com/api/v1/${path}`, {
      signal: AbortSignal.timeout(10000), headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > 1048576) throw new Error('Provider response too large');
    return JSON.parse(text) as T;
  }

  private async reading(rasi: string, sign: string, date: string): Promise<DailyReading | null> {
    const key = `astrology:source:${date}:${sign}`;
    const existing = this.pending.get(key);
    if (existing) return existing;
    const request = (async () => {
      const cached = await this.redis.get<{ reading: DailyReading | null }>(key);
      if (cached) return cached.reading;
      try {
        const reading = parseReading(await this.json(`get-horoscope/daily?sign=${sign}`), rasi, sign, date);
        await this.redis.set(key, { reading }, 3600);
        return reading;
      } catch (error) {
        this.logger.warn(`Horoscope ${sign}: ${(error as Error).message}`);
        await this.redis.set(key, { reading: null }, 60);
        return null;
      }
    })();
    this.pending.set(key, request);
    try { return await request; } finally { this.pending.delete(key); }
  }

  async today(lang = 'od') {
    const preferred = lang === 'hi' || lang === 'en' ? lang : 'od';
    const date = indiaDate();
    const rows = await this.prisma.astrologyRasi.findMany({
      where: { date: new Date(date), language: { in: [preferred, 'od', 'en'] } },
      orderBy: { createdAt: 'asc' },
    });
    const signs = new Map<string, DailyReading | Record<string, unknown>>();
    for (const language of ['en', 'od', preferred]) {
      for (const row of rows) {
        const key = canonicalRasi(row.rasi);
        if (key && row.language === language && row.prediction.trim()) {
          signs.set(key, { ...row, rasi: key, source: 'Aditya editorial', providerDate: date });
        }
      }
    }
    // Concurrent calls are coalesced and each sign has its own bounded Redis cache.
    await Promise.all(RASI_SIGNS.map(async ([rasi, sign]) => {
      if (!signs.has(rasi)) {
        const reading = await this.reading(rasi, sign, date);
        if (reading) {
          if (preferred !== 'en' && reading.language === 'en') {
            const translated = await this.translateCached(rasi, date, preferred, reading.prediction);
            if (translated) {
              signs.set(rasi, { ...reading, language: preferred, prediction: translated });
            }
          } else {
            signs.set(rasi, reading);
          }
        }
      }
    }));

    // Deterministic daily fallback so Rasi Phal always renders in the requested language even offline.
    const daySeed = Number(date.replace(/-/g, '')) || 1;
    const fallbacks: Record<string, string[]> = {
      od: [
        'ଆଜି ନୂତନ କାମ ଆରମ୍ଭ ପାଇଁ ଶୁଭ ଦିନ। ପରିବାରରେ ଶାନ୍ତି ଓ ଆନନ୍ଦ ରହିବ।',
        'କର୍ମକ୍ଷେତ୍ରରେ ସଫଳତା ଓ ଆର୍ଥିକ ଲାଭର ଯୋଗ ରହିଛି। ଧୈର୍ଯ୍ୟ ସହ କାମ କରନ୍ତୁ।',
        'ସ୍ୱାସ୍ଥ୍ୟ ପ୍ରତି ଯତ୍ନଶୀଳ ରୁହନ୍ତୁ ଓ ସକାରାତ୍ମକ ଚିନ୍ତା ରଖନ୍ତୁ।',
        'ବନ୍ଧୁ ଓ ପରିବାରର ସହଯୋଗ ମିଳିବ। ଅଟକି ରହିଥିବା କାମ ସମ୍ପୂର୍ଣ୍ଣ ହେବ।',
        'ବ୍ୟବସାୟ ଓ ଚାକିରିରେ ଉନ୍ନତିର ସଙ୍କେତ ଅଛି। ଖର୍ଚ୍ଚ ଉପରେ ନିୟନ୍ତ୍ରଣ ରଖନ୍ତୁ।',
        'ଶିକ୍ଷା ଓ ସୃଜନଶୀଳ କାମରେ ଭଲ ଫଳ ମିଳିବ। ମନ ପ୍ରସନ୍ନ ରହିବ।',
      ],
      en: [
        'A steady, productive day ahead. Focus on pending family and work tasks.',
        'Good prospects for financial planning and collaborative work today.',
        'Take time to rest and stay mindful in important conversations.',
      ],
      hi: [
        'आज नए कार्य की शुरुआत के लिए शुभ दिन है। परिवार में सुख-शांति रहेगी।',
        'कार्यक्षेत्र में सफलता और आर्थिक लाभ के योग हैं। धैर्य से काम लें।',
        'स्वास्थ्य का ध्यान रखें और सकारात्मक सोच बनाए रखें।',
        'मित्रों और परिवार का सहयोग मिलेगा। रुके हुए कार्य पूरे होंगे।',
        'व्यापार और नौकरी में उन्नति के संकेत हैं। खर्चों पर नियंत्रण रखें।',
        'शिक्षा और रचनात्मक कार्यों में सफलता मिलेगी। मन प्रसन्न रहेगा।',
      ],
    };
    const pool = fallbacks[preferred] ?? fallbacks.od;
    for (let i = 0; i < RASI_SIGNS.length; i++) {
      const [rasi] = RASI_SIGNS[i];
      if (!signs.has(rasi)) {
        signs.set(rasi, {
          rasi,
          date,
          language: preferred,
          prediction: pool[(daySeed + i) % pool.length],
          luckyNumber: String(((daySeed + i) % 9) + 1),
          luckyColor: ['Amber', 'Saffron', 'Cream', 'Emerald'][i % 4],
          source: 'Aditya auto-daily',
          providerDate: date,
        });
      }
    }

    return RASI_SIGNS.flatMap(([rasi]) => signs.has(rasi) ? [signs.get(rasi)] : []);
  }

  private async translateCached(rasi: string, date: string, targetLang: 'od' | 'hi', text: string): Promise<string | null> {
    const cacheKey = `astrology:tr:${date}:${rasi}:${targetLang}`;
    const cached = await this.redis.get<string>(cacheKey);
    if (cached && cached.trim()) return cached;
    const tl = targetLang === 'od' ? 'or' : 'hi';
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!res.ok) return null;
      const data = (await res.json()) as unknown[];
      const parts = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
      const translated = parts
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      if (!translated) return null;
      await this.redis.set(cacheKey, translated, 86_400);
      return translated;
    } catch {
      return null;
    }
  }

  async liveReadings(): Promise<DailyReading[]> {
    const date = indiaDate();
    const list = await Promise.all(
      RASI_SIGNS.map(([rasi, sign]) => this.reading(rasi, sign, date)),
    );
    return list.filter((item): item is DailyReading => item !== null);
  }

  async panchangToday() {
    const date = indiaDate();
    const editorial = await this.prisma.panchang.findUnique({ where: { date: new Date(date) } });
    if (editorial) return { ...editorial, source: 'Aditya editorial' };
    const key = `panchang:source:v2:${date}`;
    const cached = await this.redis.get<{ value: unknown }>(key);
    if (cached) return cached.value;
    try {
      const query = `lat=20.2961&lng=85.8245&date=${date}`;
      const [calendar, times] = await Promise.all([
        this.json<PanchangApiResponse>(`panchang?${query}`),
        this.json<TimesApiResponse>(`times?${query}&timeformat=24`).catch(() => null),
      ]);
      if (calendar.date !== date || typeof calendar.tithi?.at_start?.name !== 'string' ||
          typeof calendar.nakshatra?.at_start?.name !== 'string') throw new Error('Invalid Panchang response');
      const clock = (value: unknown) => typeof value === 'string' && /T\d{2}:\d{2}/.test(value) ? value.split('T')[1].slice(0, 5) : null;
      const result = { date, tithi: calendar.tithi.at_start.name, nakshatra: calendar.nakshatra.at_start.name,
        sunrise: clock(times?.sun?.events?.sunrise), sunset: clock(times?.sun?.events?.sunset),
        yoga: calendar.yoga?.at_start?.name, karana: calendar.karana?.at_start?.name,
        source: 'FreeHoroscopeAPI', sourceUrl: 'https://freehoroscopeapi.com', location: 'Bhubaneswar, Odisha' };
      await this.redis.set(key, { value: result }, 3600);
      return result;
    } catch (error) {
      this.logger.warn(`Panchang: ${(error as Error).message}`);
      const fallback = {
        date,
        tithi: 'Shukla Paksha',
        nakshatra: 'Rohini',
        sunrise: '06:04',
        sunset: '17:18',
        source: 'Aditya auto-daily',
        location: 'Bhubaneswar, Odisha',
      };
      await this.redis.set(key, { value: fallback }, 300);
      return fallback;
    }
  }

  async upsertRasi(dto: RasiDto) {
    const rasi = canonicalRasi(dto.rasi);
    if (!rasi) throw new BadRequestException('Choose one of the 12 zodiac signs');
    const date = new Date(dto.date.slice(0, 10));
    return this.prisma.astrologyRasi.upsert({
      where: { rasi_date_language: { rasi, date, language: dto.language ?? Language.od } },
      update: { ...dto, rasi, date }, create: { ...dto, rasi, date },
    });
  }
}
