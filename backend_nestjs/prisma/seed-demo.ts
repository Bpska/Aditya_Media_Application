import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { indiaDate } from '../src/modules/astrology/horoscope-source';

// Additive, repeatable fixtures. Existing records, credentials and admin edits are preserved.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const id = (key: string) => {
  const h = createHash('sha256').update(`aditya-demo-v1:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
async function main() {
  if (process.env.NODE_ENV === 'production')
    throw new Error('Demo seeding is disabled in production');
  const today = new Date(indiaDate());
  const future = (days: number) => new Date(Date.now() + days * 86400000);
  const author = await prisma.user.findFirst({ where: { role: 'superadmin', deletedAt: null } });
  const categories = [
    ['studio', 'Studio', 'ଷ୍ଟୁଡିଓ', 'स्टूडियो'],
    ['jatra', 'Jatra', 'ଯାତ୍ରା', 'जात्रा'],
    ['artists', 'Artists', 'କଳାକାର', 'कलाकार'],
    ['news', 'News', 'ଖବର', 'समाचार'],
  ];
  const categoryIds: string[] = [];
  for (const [slug, nameEn, nameOd, nameHi] of categories) {
    const row = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { slug, nameEn, nameOd, nameHi },
    });
    categoryIds.push(row.id);
  }
  for (let i = 0; i < 8; i++) {
    const titles = [
      'Inside an Odia rehearsal studio',
      'A community stage comes alive',
      'Meet the next generation of artists',
      'Your weekly culture roundup',
    ];
    const kind = i < 4 ? 'blog' : 'post';
    await prisma.article.upsert({
      where: { slug: `demo-${kind}-${i}` },
      update: {},
      create: {
        id: id(`article-${i}`),
        slug: `demo-${kind}-${i}`,
        title: `[Demo] ${titles[i % 4]}`,
        summary:
          'Sample community content. Staff can edit, replace or archive this entry in the admin panel.',
        body:
          i < 4
            ? 'This is a demonstration story from the Aditya editorial desk. Explore rehearsals, local performances and creative workshops across Odisha. Open Articles in the admin panel to replace this text with a real published story.'
            : 'A new week, a fresh rehearsal and more stories to share. What would you like to see from our artist community? This is a demo post managed by the editorial team.',
        kind,
        categoryId: categoryIds[i % 4],
        authorId: author?.id,
        language: 'en',
        status: 'published',
        publishedAt: new Date(Date.now() - i * 3600000),
        isBreaking: i === 3,
      },
    });
  }
  const demoVideo = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4';
  await prisma.mediaAsset.upsert({
    where: { id: id('video') },
    update: {},
    create: {
      id: id('video'),
      type: 'video',
      status: 'ready',
      originalUrl: demoVideo,
      cdnUrl: demoVideo,
      hlsUrl: demoVideo,
      posterUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerFun.jpg',
    },
  });
  await prisma.jatraShort.upsert({
    where: { id: id('short') },
    update: {},
    create: {
      id: id('short'),
      caption: '[Demo] Video playback sample — replace this in Community videos',
      language: 'en',
      videoMediaId: id('video'),
      status: 'published',
    },
  });
  await prisma.poll.upsert({
    where: { id: id('poll') },
    update: {},
    create: {
      id: id('poll'),
      question: '[Demo] Which community event would you join?',
      isActive: true,
      options: {
        create: ['Acting workshop', 'Music evening', 'Jatra performance'].map((label, i) => ({
          id: id(`poll-option-${i}`),
          label,
        })),
      },
    },
  });
  for (const [i, question, options, answerIndex] of [
    [
      0,
      'Which district is home to the Konark Sun Temple?',
      ['Puri', 'Cuttack', 'Khordha', 'Ganjam'],
      0,
    ],
    [
      1,
      'Which classical dance originated in Odisha?',
      ['Kathak', 'Odissi', 'Bharatanatyam', 'Kathakali'],
      1,
    ],
  ] as const) {
    await prisma.quiz.upsert({
      where: { id: id(`quiz-${indiaDate()}-${i}`) },
      update: {},
      create: {
        id: id(`quiz-${indiaDate()}-${i}`),
        question: `[Demo] ${question}`,
        options: [...options],
        answerIndex,
        forDate: today,
        isPublished: true,
        sortOrder: i,
        points: 10,
      },
    });
  }
  for (let i = 0; i < 3; i++) {
    await prisma.event.upsert({
      where: { id: id(`event-${i}`) },
      update: {},
      create: {
        id: id(`event-${i}`),
        title: `[Demo] ${['Community stage evening', 'Artist meet-up', 'Weekend theatre workshop'][i]}`,
        district: ['Puri', 'Cuttack', 'Khordha'][i],
        venue: 'Demo venue — confirm with the organizer',
        startsAt: future(i + 3),
        endsAt: future(i + 3.1),
      },
    });
    await prisma.castingOpportunity.upsert({
      where: { id: id(`casting-${i}`) },
      update: {},
      create: {
        id: id(`casting-${i}`),
        title: `[Demo] ${['New artist audition', 'Stage production casting', 'Voice artist audition'][i]}`,
        description:
          'Demo listing for exploring applications and saved opportunities. This is not a real recruitment offer. Staff can replace or archive it in Opportunities.',
        eligibility: 'Adults aged 18+; sample eligibility only.',
        location: ['Bhubaneswar', 'Cuttack', 'Puri'][i],
        type: i === 1 ? 'casting' : 'audition',
        status: 'published',
        deadline: future(14 + i),
      },
    });
  }
  await prisma.reward.upsert({
    where: { id: id('reward') },
    update: {},
    create: {
      id: id('reward'),
      title: '[Demo] Community supporter badge',
      description: 'Sample reward for testing the points catalog; no cash or physical value.',
      costPoints: 25,
      stock: 100,
    },
  });
  await prisma.village.upsert({
    where: { id: id('village') },
    update: {},
    create: {
      id: id('village'),
      name: '[Demo] Raghurajpur',
      district: 'Puri',
      state: 'Odisha',
      pin: '752111',
      policeStation: 'Chandanpur',
    },
  });
  await prisma.greetingTemplate.upsert({
    where: { key: 'demo-community' },
    update: {},
    create: {
      key: 'demo-community',
      label: '[Demo] Community celebration',
      greeting: 'Celebrating our artists, stories and community!',
      isActive: true,
    },
  });
  // Add a clearly marked sample plan only if the catalog has no existing plans.
  if (!(await prisma.insurancePlan.count()))
    await prisma.insurancePlan.create({
      data: {
        id: 'demo-preview',
        nameEnglish: '[Demo] Coverage preview',
        nameOdia: '[Demo] Coverage preview',
        yearlyPremium: 0,
        coverAmount: 0,
        description: 'Demonstration only. This is not an insurance offer or active coverage.',
        isPublished: true,
      },
    });
  await prisma.appSetting.upsert({
    where: { key: 'home.heroHeight' },
    update: {},
    create: { key: 'home.heroHeight', value: 290 },
  });
  const redis = new Redis({
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
    connectTimeout: 3000,
    maxRetriesPerRequest: 1,
  });
  try {
    await redis.set('feed:version', `${Date.now()}`);
    await redis.del('home:settings');
  } finally {
    redis.disconnect();
  }
  console.log(
    'Demo content ready: articles/posts, categories, poll, daily quizzes, events, opportunities, reward, village and greeting. Existing entries preserved.',
  );
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
