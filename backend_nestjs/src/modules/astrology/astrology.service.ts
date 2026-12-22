import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Language } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { RasiDto } from './dto/rasi.dto';
import {
  canonicalRasi,
  DailyReading,
  indiaDate,
  parseReading,
  RASI_SIGNS,
} from './horoscope-source';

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private async json<T = Record<string, unknown>>(path: string): Promise<T> {
    const response = await fetch(`https://freehoroscopeapi.com/api/v1/${path}`, {
      signal: AbortSignal.timeout(10000),
      headers: { Accept: 'application/json' },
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
        const reading = parseReading(
          await this.json(`get-horoscope/daily?sign=${sign}`),
          rasi,
          sign,
          date,
        );
        await this.redis.set(key, { reading }, 3600);
        return reading;
      } catch (error) {
        this.logger.warn(`Horoscope ${sign}: ${(error as Error).message}`);
        await this.redis.set(key, { reading: null }, 60);
        return null;
      }
    })();
    this.pending.set(key, request);
    try {
      return await request;
    } finally {
      this.pending.delete(key);
    }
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
    await Promise.all(
      RASI_SIGNS.map(async ([rasi, sign]) => {
        if (!signs.has(rasi)) {
          const reading = await this.reading(rasi, sign, date);
          if (reading) {
            if (preferred !== 'en' && reading.language === 'en') {
              const translated = await this.translateCached(
                rasi,
                date,
                preferred,
                reading.prediction,
              );
              if (translated) {
                signs.set(rasi, { ...reading, language: preferred, prediction: translated });
              }
            } else {
              signs.set(rasi, reading);
            }
          }
        }
      }),
    );

    // Deterministic rich daily fallback so Rasi Phal always renders full details in the requested language even offline.
    const daySeed = Number(date.replace(/-/g, '')) || 1;
    const fallbacks: Record<string, string[]> = {
      od: [
        'ଆଜି ଆପଣଙ୍କ ପାଇଁ ନୂତନ ସୁଯୋଗ ଓ ସକାରାତ୍ମକ ଶକ୍ତିର ଦିନ। କର୍ମକ୍ଷେତ୍ରରେ ଆପଣଙ୍କ ପରିଶ୍ରମ ଓ ନିଷ୍ଠାର ପ୍ରଶଂସା ମିଳିବ ଏବଂ ଅଟକି ରହିଥିବା ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାମ ସମ୍ପୂର୍ଣ୍ଣ ହେବ। ପରିବାରରେ ଶାନ୍ତି, ସହଯୋଗ ଓ ଆନନ୍ଦର ବାତାବରଣ ରହିବ। ଆର୍ଥିକ କ୍ଷେତ୍ରରେ ଚିନ୍ତାକରି ନିଷ୍ପତ୍ତି ନେଲେ ଭବିଷ୍ୟତରେ ଭଲ ଲାଭ ମିଳିବ। ସ୍ୱାସ୍ଥ୍ୟ ପ୍ରତି ଯତ୍ନଶୀଳ ରୁହନ୍ତୁ ଓ ମନକୁ ଶାନ୍ତ ରଖନ୍ତୁ।',
        'ଆଜି କର୍ମକ୍ଷେତ୍ରରେ ସଫଳତା ଓ ଆର୍ଥିକ ଉନ୍ନତିର ଉତ୍ତମ ଯୋଗ ରହିଛି। ବରିଷ୍ଠ ଅଧିକାରୀ ଓ ସହକର୍ମୀଙ୍କ ପୂର୍ଣ୍ଣ ସହଯୋଗ ମିଳିବ, ଯାହା ଆପଣଙ୍କ ଆତ୍ମବିଶ୍ୱାସ ବଢ଼ାଇବ। ବ୍ୟବସାୟରେ ନୂତନ ଯୋଜନା ପ୍ରସ୍ତୁତ କରିବା ପାଇଁ ଏହା ଏକ ଶୁଭ ସମୟ। ପରିବାର ଓ ବନ୍ଧୁମାନଙ୍କ ସହ ସୁଖଦ ସମୟ ବିତିବ। ଅନାବଶ୍ୟକ ଖର୍ଚ୍ଚରୁ ଦୂରେଇ ରୁହନ୍ତୁ ଓ ଧୈର୍ଯ୍ୟ ସହ ଆଗକୁ ବଢ଼ନ୍ତୁ।',
        'ଆଜି ଆପଣଙ୍କ ସୃଜନଶୀଳତା ଓ ବୁଦ୍ଧିମତ୍ତା ଆପଣଙ୍କୁ ଭିନ୍ନ ପରିଚୟ ଦେବ। ଶିକ୍ଷା, କଳା ଓ ସାମାଜିକ କାମରେ ଭଲ ଫଳ ମିଳିବାର ସମ୍ଭାବନା ଅଛି। ପୁରୁଣା ବନ୍ଧୁଙ୍କ ସହ ସାକ୍ଷାତ ହେବାରୁ ମନ ପ୍ରସନ୍ନ ରହିବ। ଘରୋଇ ସମସ୍ୟାର ସମାଧାନ ପାଇଁ ପରିବାରର ବୟୋଜ୍ୟେଷ୍ଠଙ୍କ ପରାମର୍ଶ ଲାଭଦାୟକ ହେବ। ନିୟମିତ ବିଶ୍ରାମ ଓ ସନ୍ତୁଳିତ ଆହାର ଉପରେ ଧ୍ୟାନ ଦିଅନ୍ତୁ।',
        'ଆଜି ସ୍ଥିରତା ଓ ଦୂରଦର୍ଶିତା ସହ କାମ କରିବାର ଦିନ। ଦୀର୍ଘଦିନ ଧରି ଚାଲିଥିବା କୌଣସି ଯୋଜନାରେ ଆଜି ସ୍ପଷ୍ଟ ପ୍ରଗତି ଦେଖାଯିବ। ଆର୍ଥିକ କାରବାରରେ ସତର୍କତା ଅବଲମ୍ବନ କରନ୍ତୁ ଏବଂ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାଗଜପତ୍ର ଭଲଭାବେ ଯାଞ୍ଚ କରନ୍ତୁ। ଦାମ୍ପତ୍ୟ ଓ ପାରିବାରିକ ଜୀବନରେ ମଧୁରତା ବଜାୟ ରହିବ। ସକାରାତ୍ମକ ଚିନ୍ତାଧାରା ଆପଣଙ୍କୁ ସଫଳତା ଆଡ଼କୁ ନେବ।',
        'ଆଜି ଆପଣଙ୍କ ଉତ୍ସାହ ଓ ନେତୃତ୍ୱ କ୍ଷମତା ଅନ୍ୟମାନଙ୍କୁ ପ୍ରେରଣା ଦେବ। ନୂତନ ଦାୟିତ୍ୱ ମିଳିପାରେ, ଯାହାକୁ ଆପଣ ସହଜରେ ସମ୍ପାଦନ କରିପାରିବେ। ବନ୍ଧୁ ଓ ଶୁଭେଚ୍ଛୁଙ୍କ ସହଯୋଗରେ କୌଣସି ବଡ଼ କାମ ସଫଳ ହେବ। ଯାତ୍ରା କିମ୍ବା ନୂତନ ସମ୍ପର୍କରୁ ଲାଭ ମିଳିବାର ଯୋଗ ଅଛି। ସନ୍ଧ୍ୟା ସମୟରେ ପରିବାର ସହ ଆନନ୍ଦମୟ ସମୟ ବିତିବ।',
        'ଆଜି ଆତ୍ମବିଶ୍ୱାସ ଓ ଶାନ୍ତ ମନ ସହ ଆଗକୁ ବଢ଼ିବାର ଦିନ। କର୍ମକ୍ଷେତ୍ରରେ ଛୋଟ ଛୋଟ ବିବରଣୀ ଉପରେ ଧ୍ୟାନ ଦେଲେ ଉତ୍ତମ ପରିଣାମ ମିଳିବ। ଆର୍ଥିକ ସ୍ଥିତି ସୁଦୃଢ଼ ରହିବ ଏବଂ ସଞ୍ଚୟ ପାଇଁ ଭଲ ସୁଯୋଗ ମିଳିବ। ପ୍ରିୟଜନଙ୍କ ସହ ଖୋଲାଖୋଲି ଆଲୋଚନା କଲେ ସମ୍ପର୍କ ଆହୁରି ମଜବୁତ ହେବ। ନିଜ ସ୍ୱାସ୍ଥ୍ୟ ଓ ମାନସିକ ଶାନ୍ତିକୁ ପ୍ରାଥମିକତା ଦିଅନ୍ତୁ।',
      ],
      en: [
        'A steady, productive day ahead with fresh energy and clarity. Focus on completing pending work and organizing your priorities, as your thoroughness will make a strong impression. Family conversations bring warmth and helpful perspective. Stay mindful with financial decisions and take a little time to rest and recharge in the evening.',
        'Good prospects for financial planning, teamwork, and creative progress today. Support from colleagues and loved ones helps you move an important plan forward smoothly. Avoid rushing major commitments and review the details carefully. A calm, practical mindset will help you make the most of today’s opportunities.',
        'Take time to balance your ambitions with personal wellbeing today. Meaningful discussions with family or close friends can clear up recent doubts and strengthen trust. Your patience and steady effort at work are paying off behind the scenes. End the day with quiet reflection and healthy routines.',
      ],
      hi: [
        'आज आपके लिए नए अवसर और सकारात्मक ऊर्जा का दिन है। कार्यक्षेत्र में आपकी मेहनत और लगन की सराहना होगी और रुके हुए महत्वपूर्ण कार्य पूरे होंगे। परिवार में सुख-शांति और सहयोग का वातावरण रहेगा। आर्थिक मामलों में सोच-समझकर निर्णय लेने से भविष्य में अच्छा लाभ मिलेगा। स्वास्थ्य का ध्यान रखें और मन को शांत रखें।',
        'आज कार्यक्षेत्र में सफलता और आर्थिक उन्नति के अच्छे योग बन रहे हैं। वरिष्ठ अधिकारियों और सहकर्मियों का पूरा सहयोग मिलेगा, जिससे आपका आत्मविश्वास बढ़ेगा। व्यापार में नई योजना बनाने के लिए यह अनुकूल समय है। परिवार और मित्रों के साथ सुखद समय बीतेगा। अनावश्यक खर्चों से बचें और धैर्य के साथ आगे बढ़ें।',
        'आज आपकी रचनात्मकता और सूझबूझ आपको विशेष पहचान दिलाएगी। शिक्षा, कला और सामाजिक कार्यों में अच्छे परिणाम मिलने की संभावना है। पुराने मित्रों से मुलाकात मन को प्रसन्न करेगी। घरेलू मामलों में बड़ों की सलाह लाभदायक सिद्ध होगी। नियमित विश्राम और संतुलित खान-पान पर ध्यान दें।',
        'आज स्थिरता और दूरदर्शिता के साथ काम करने का दिन है। लंबे समय से चल रही किसी योजना में आज स्पष्ट प्रगति दिखाई देगी। आर्थिक लेन-देन में सावधानी बरतें और महत्वपूर्ण दस्तावेजों की अच्छी तरह जांच करें। पारिवारिक जीवन में मधुरता बनी रहेगी। सकारात्मक सोच आपको सफलता की ओर ले जाएगी।',
        'आज आपका उत्साह और नेतृत्व क्षमता दूसरों को प्रेरित करेगी। कोई नई जिम्मेदारी मिल सकती है, जिसे आप कुशलता से निभाएंगे। मित्रों और शुभचिंतकों के सहयोग से बड़ा कार्य सफल होगा। यात्रा या नए संपर्कों से लाभ के योग हैं। शाम का समय परिवार के साथ आनंदपूर्वक बीतेगा।',
        'आज आत्मविश्वास और शांत मन से आगे बढ़ने का दिन है। कार्यक्षेत्र में बारीकियों पर ध्यान देने से बेहतर परिणाम मिलेंगे। आर्थिक स्थिति मजबूत रहेगी और बचत के अच्छे अवसर मिलेंगे। प्रियजनों से खुलकर बात करने से रिश्ते और मजबूत होंगे। अपने स्वास्थ्य और मानसिक शांति को प्राथमिकता दें।',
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

    return RASI_SIGNS.flatMap(([rasi]) => (signs.has(rasi) ? [signs.get(rasi)] : []));
  }

  private async translateCached(
    rasi: string,
    date: string,
    targetLang: 'od' | 'hi',
    text: string,
  ): Promise<string | null> {
    const cacheKey = `astrology:tr:${date}:${rasi}:${targetLang}`;
    const cached = await this.redis.get<string>(cacheKey);
    if (cached && cached.trim()) return cached;
    const tl = targetLang === 'od' ? 'or' : 'hi';
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) continue;
        const data = (await res.json()) as unknown[];
        const parts = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
        const translated = parts
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (!translated) continue;
        await this.redis.set(cacheKey, translated, 86_400);
        return translated;
      } catch {
        // Retry once on transient timeout.
      }
    }
    return null;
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
      if (
        calendar.date !== date ||
        typeof calendar.tithi?.at_start?.name !== 'string' ||
        typeof calendar.nakshatra?.at_start?.name !== 'string'
      )
        throw new Error('Invalid Panchang response');
      const clock = (value: unknown) =>
        typeof value === 'string' && /T\d{2}:\d{2}/.test(value)
          ? value.split('T')[1].slice(0, 5)
          : null;
      const result = {
        date,
        tithi: calendar.tithi.at_start.name,
        nakshatra: calendar.nakshatra.at_start.name,
        sunrise: clock(times?.sun?.events?.sunrise),
        sunset: clock(times?.sun?.events?.sunset),
        yoga: calendar.yoga?.at_start?.name,
        karana: calendar.karana?.at_start?.name,
        source: 'FreeHoroscopeAPI',
        sourceUrl: 'https://freehoroscopeapi.com',
        location: 'Bhubaneswar, Odisha',
      };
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
      update: { ...dto, rasi, date },
      create: { ...dto, rasi, date },
    });
  }
}
