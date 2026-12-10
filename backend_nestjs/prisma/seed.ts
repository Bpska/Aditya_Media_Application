import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Language } from '@prisma/client';

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ??
    'postgresql://aditya:aditya@localhost:5432/aditya_media?schema=public',
});
const prisma = new PrismaClient({ adapter });

function startOfToday(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function main() {
  // Categories
  const categories = [
    { slug: 'jatra', nameOd: 'ଯାତ୍ରା', nameEn: 'Jatra', nameHi: 'जात्रा', sortOrder: 1 },
    { slug: 'news', nameOd: 'ଖବର', nameEn: 'News', nameHi: 'समाचार', sortOrder: 2 },
    { slug: 'astrology', nameOd: 'ରାଶିଫଳ', nameEn: 'Astrology', nameHi: 'राशिफल', sortOrder: 3 },
    { slug: 'village', nameOd: 'ଗ୍ରାମ', nameEn: 'Village', nameHi: 'गाँव', sortOrder: 4 },
  ];
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
  }

  // Admin user (supports both phone OTP and email/password login)
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@adityamedia.app';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { phone: '+910000000000' },
    update: { role: 'superadmin', email: adminEmail, passwordHash },
    create: {
      phone: '+910000000000',
      email: adminEmail,
      passwordHash,
      name: 'Aditya Admin',
      role: 'superadmin',
      languagePref: 'od',
    },
  });

  // A troupe + village
  await prisma.troupe
    .create({ data: { name: 'Konark Gananatya', district: 'Puri', isVerified: true } })
    .catch(() => undefined);
  const village = await prisma.village
    .create({
      data: {
        name: 'Raghurajpur',
        pin: '752111',
        policeStation: 'Chandanpur',
        district: 'Puri',
        state: 'Odisha',
      },
    })
    .catch(() => null);
  if (village) {
    console.log('Seeded village', village.name);
  }

  // Rasi for today (12 signs, Odia)
  const rasis = [
    'Mesha',
    'Vrishabha',
    'Mithuna',
    'Karka',
    'Simha',
    'Kanya',
    'Tula',
    'Vrischika',
    'Dhanu',
    'Makara',
    'Kumbha',
    'Meena',
  ];
  for (const rasi of rasis) {
    await prisma.astrologyRasi.upsert({
      where: { rasi_date_language: { rasi, date: startOfToday(), language: Language.od } },
      update: {},
      create: {
        rasi,
        date: startOfToday(),
        language: Language.od,
        prediction: `${rasi}: ଆଜି ଦିନଟି ଶୁଭ ରହିବ।`,
        luckyNumber: String((rasis.indexOf(rasi) % 9) + 1),
        luckyColor: 'Teal',
      },
    });
  }

  // Panchang + a quiz for today
  await prisma.panchang.upsert({
    where: { date: startOfToday() },
    update: {},
    create: {
      date: startOfToday(),
      tithi: 'Dwitiya',
      nakshatra: 'Rohini',
      sunrise: '05:52',
      sunset: '17:12',
    },
  });
  await prisma.quiz
    .create({
      data: {
        question: 'Which district is the Konark temple in?',
        options: ['Puri', 'Cuttack', 'Khordha', 'Ganjam'],
        answerIndex: 0,
        points: 10,
        forDate: startOfToday(),
      },
    })
    .catch(() => undefined);

  await prisma.greetingTemplate.createMany({
    data: [
      { key: 'rath', label: 'Rath Yatra', greeting: 'Wishing you joy, prosperity, and divine blessings!', sortOrder: 0 },
      { key: 'raja', label: 'Raja', greeting: 'May this Raja bring warmth, laughter, and celebration!', sortOrder: 1 },
      { key: 'premiere', label: 'Premiere', greeting: 'Join us tonight for a grand stage performance!', sortOrder: 2 },
    ],
    skipDuplicates: true,
  });

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
