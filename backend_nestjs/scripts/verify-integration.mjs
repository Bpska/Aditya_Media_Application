import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { randomUUID, randomInt } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { Client } from 'pg';
import bcrypt from 'bcrypt';

const databaseUrl = process.env.ADITYA_TEST_DATABASE_URL;
assert(databaseUrl, 'Set ADITYA_TEST_DATABASE_URL to an isolated local PostgreSQL maintenance database.');
const url = new URL(databaseUrl);
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use a loopback PostgreSQL instance.');
const name = 'aditya_integration_' + randomUUID().replaceAll('-', '');
const maintenance = new Client({ connectionString: databaseUrl });
const portProbe = createServer().listen(Number(process.env.ADITYA_TEST_API_PORT ?? 0), '127.0.0.1');
await once(portProbe, 'listening');
const port = portProbe.address().port;
await new Promise((resolve) => portProbe.close(resolve));
url.pathname = '/' + name;

const env = {
  ...process.env,
  PORT: String(port), API_PREFIX: 'api/v1', DATABASE_URL: url.href, NODE_ENV: 'test',
  JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(),
  REDIS_HOST: '127.0.0.1', REDIS_PORT: process.env.ADITYA_TEST_REDIS_PORT ?? '6379',
  REDIS_PASSWORD: process.env.ADITYA_TEST_REDIS_PASSWORD ?? '',
  SMS_PROVIDER: 'mock', DEV_DEFAULT_OTP: '123456',
  LOG_LEVEL: 'fatal', VIDEO_CDN_PROVIDER: 'none', FCM_PROJECT_ID: '', FCM_CLIENT_EMAIL: '', FCM_PRIVATE_KEY: '',
  STORAGE_PUBLIC_URL: '', SENTRY_DSN: '',
};
const base = 'http://127.0.0.1:' + port + '/api/v1';
let server;
let created = false;
let db;
let logs = '';

async function api(path, { method = 'GET', body, token, status = 200 } = {}) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  assert.equal(response.status, status, method + ' ' + path + ': ' + (result.error?.message ?? 'unexpected status'));
  return result.data;
}

const phone = () => '+9198' + randomInt(10_000_000, 100_000_000);
async function otpLogin() {
  const testPhone = phone();
  const challenge = await api('/auth/otp/request', { method: 'POST', body: { phone: testPhone } });
  return (await api('/auth/otp/verify', {
    method: 'POST', body: { phone: testPhone, code: challenge.devCode ?? '123456' },
  })).accessToken;
}

try {
  await maintenance.connect();
  await maintenance.query('CREATE DATABASE ' + name);
  created = true;
  const prisma = process.cwd() + '/node_modules/prisma/build/index.js';
  db = new Client({ connectionString: url.href });
  await db.connect();
  let legacyUser;
  if (process.env.ADITYA_TEST_UPGRADE === '1') {
    for (const migration of ['20261127070858_init', '20261127072500_add_user_email_password']) {
      await db.query(await readFile('prisma/migrations/' + migration + '/migration.sql', 'utf8'));
      execFileSync(process.execPath, [prisma, 'migrate', 'resolve', '--applied', migration], { env, stdio: 'inherit' });
    }
    legacyUser = (await db.query('INSERT INTO users (phone, "updatedAt") VALUES ($1, CURRENT_TIMESTAMP) RETURNING id', [phone()])).rows[0].id;
  }
  execFileSync(process.execPath, [prisma, 'migrate', 'deploy'], { env, stdio: 'inherit' });
  execFileSync(process.execPath, [prisma, 'migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code'], { env, stdio: 'inherit' });
  if (legacyUser) assert.equal((await db.query('SELECT id FROM users WHERE id = $1', [legacyUser])).rowCount, 1);

  const passwords = { superadmin: randomUUID(), editor: randomUUID() };
  for (const [role, password] of Object.entries(passwords)) {
    await db.query('INSERT INTO users (phone, email, "passwordHash", role, "updatedAt") VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)',
      [phone(), role + '@example.invalid', await bcrypt.hash(password, 4), role]);
  }
  server = spawn(process.execPath, ['dist/main.js'], { env, windowsHide: true });
  for (const pipe of [server.stdout, server.stderr]) {
    pipe.on('data', (chunk) => { logs = (logs + chunk).slice(-12000); });
  }
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) break;
    try { ready = (await fetch(base + '/opportunities')).ok; } catch { /* during startup */ }
    if (ready) break;
    await delay(500);
  }
  assert(ready, 'NestJS API did not become ready. ' + logs);

  const [applicant, other] = await Promise.all([otpLogin(), otpLogin()]);
  const staff = {};
  for (const [role, password] of Object.entries(passwords)) {
    staff[role] = (await api('/auth/login', {
      method: 'POST', body: { email: role + '@example.invalid', password },
    })).accessToken;
  }

  const details = { title: 'Integration audition', description: 'Local fixture', location: 'Cuttack',
    eligibility: 'Adult applicants', type: 'audition', deadline: new Date(Date.now() + 3_600_000).toISOString(),
    status: 'draft' };
  const row = await api('/admin/opportunities', { method: 'POST', status: 201, token: staff.editor, body: details });
  await api('/opportunities/' + row.id, { status: 404 });
  await api('/admin/opportunities/' + row.id, { method: 'PATCH', token: staff.editor, body: { ...details, status: 'published' } });
  assert.equal((await api('/engagement/home')).openAuditions, 1);
  assert.equal((await api('/opportunities?type=audition')).total, 1);
  await api('/opportunities/' + row.id + '/save', { method: 'PUT', token: applicant });
  assert.equal((await api('/opportunities/mine', { token: applicant })).saved[0].opportunityId, row.id);
  const path = '/opportunities/' + row.id + '/applications';
  await api(path, { method: 'POST', status: 401, body: { statement: 'Guest' } });
  await api(path, { method: 'POST', status: 400, token: applicant, body: { statement: '  ' } });
  const [first, second] = await Promise.all(['A', 'A'].map((statement) =>
    api(path, { method: 'POST', status: 201, token: applicant, body: { statement } }),
  ));
  assert.equal(first.id, second.id);
  assert.deepEqual((await api('/opportunities/mine', { token: other })).applications, []);
  await api('/admin/opportunities/applications', { token: staff.editor, status: 403 });
  await api('/admin/opportunities/applications', { token: applicant, status: 403 });
  assert.equal((await api('/admin/opportunities/applications', { token: staff.superadmin })).total, 1);
  const review = '/admin/opportunities/applications/' + first.id;
  await api(review, { method: 'PATCH', token: staff.superadmin, body: { status: 'accepted', note: 'Fixture review' } });
  assert.equal((await api(review + '/history', { token: staff.superadmin })).length, 1);
  assert.equal((await api('/opportunities/mine', { token: applicant })).applications[0].status, 'accepted');
  await api(review, { method: 'PATCH', token: staff.superadmin, status: 409, body: { status: 'declined', note: 'Closed' } });
  await api('/admin/opportunities/' + row.id, { method: 'PATCH', token: staff.editor,
    body: { ...details, status: 'published', deadline: new Date().toISOString() } });
  await api(path, { method: 'POST', status: 409, token: other, body: { statement: 'Late' } });
  await api('/admin/opportunities/' + row.id, { method: 'PATCH', token: staff.editor, body: { ...details, status: 'archived' } });
  await api('/opportunities/' + row.id, { status: 404 });
  assert.equal((await api('/engagement/home')).openAuditions, 0);
  const heroUrl = 'https://example.invalid/local-test-art.jpg';
  await api('/admin/settings/home.heroImageUrl', { method: 'PUT', token: staff.superadmin, body: { value: heroUrl } });
  assert.equal((await api('/engagement/home'))['home.heroImageUrl'], heroUrl);
  await db.query(`
    CREATE FUNCTION fixture_reject_home_setting() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.key = 'home.heroImageUrl' THEN RAISE EXCEPTION 'Disposable fixture database failure'; END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER fixture_reject_home_setting BEFORE UPDATE ON app_settings
      FOR EACH ROW EXECUTE FUNCTION fixture_reject_home_setting();
  `);
  await api('/admin/settings/home.heroImageUrl', { method: 'PUT', token: staff.superadmin, status: 500,
    body: { value: 'https://example.invalid/failed-write.jpg' },
  });
  assert.equal((await api('/engagement/home'))['home.heroImageUrl'], heroUrl);
  await db.query('DROP TRIGGER fixture_reject_home_setting ON app_settings; DROP FUNCTION fixture_reject_home_setting();');
  const greeting = await api('/admin/greetings', {
    method: 'POST', token: staff.editor, status: 201, body: { key: 'fixture', label: 'Festival', greeting: 'Greetings, {name}!', isActive: true },
  });
  assert.equal((await api('/engagement/greetings')).find((item) => item.id === greeting.id).greeting, 'Greetings, {name}!');
  const category = await api('/categories', { method: 'POST', status: 201, token: staff.editor,
    body: { slug: 'festival', nameOd: 'Festival', nameEn: 'Festival', nameHi: 'Festival' } });
  const body = { title: 'Fixture story', slug: 'fixture-story', body: '<p>A festival story.</p>', categoryId: category.id, status: 'draft' };
  const article = await api('/articles', { method: 'POST', status: 201, token: staff.editor, body });
  await api('/articles/' + body.slug, { status: 404 });
  await api('/articles/' + article.id, { method: 'PATCH', token: staff.editor, body: { status: 'published' } });
  assert.equal((await api('/articles/' + body.slug)).id, article.id);
  assert.equal((await api('/articles/' + article.id)).slug, body.slug);
  const bookmark = '/articles/' + article.id + '/bookmark';
  await api(bookmark, { method: 'PUT', token: applicant });
  await api(bookmark, { method: 'PUT', token: applicant });
  assert.equal((await api(bookmark, { token: applicant })).bookmarked, true);
  assert.equal((await api(bookmark, { token: other })).bookmarked, false);
  await api(bookmark, { method: 'DELETE', token: applicant });
  await api('/articles/' + article.id, { method: 'PATCH', token: staff.editor, body: { status: 'draft' } });
  await api('/articles/' + body.slug, { status: 404 });
  console.log('HTTP publishing checks passed: Home artwork URL, greeting, article, slug and UUID links, and bookmark ownership.');

  const token = staff.editor;
  const pollA = await api('/admin/polls', { method: 'POST', token, status: 201, body: { question: 'Fixture A?', options: ['A', 'B'] } });
  const pollB = await api('/admin/polls', { method: 'POST', token, status: 201, body: { question: 'Fixture B?', options: ['A', 'B'] } });
  const activePolls = await api('/engagement/polls/active');
  pollA.options = activePolls.find((poll) => poll.id === pollA.id).options;
  pollB.options = activePolls.find((poll) => poll.id === pollB.id).options;
  const vote = '/engagement/polls/' + pollA.id + '/vote/';
  await api(vote + pollB.options[0].id, { method: 'POST', token: applicant, status: 400 });
  const votes = await Promise.all([1, 2].map(() => api(vote + pollA.options[0].id, { method: 'POST', token: applicant, status: 201 })));
  assert.equal(votes[0].id, votes[1].id);
  await api('/admin/polls/' + pollA.id, { method: 'PATCH', token, body: { isActive: false } });
  await api(vote + pollA.options[0].id, { method: 'POST', token: other, status: 409 });
  const results = await api('/engagement/polls/results');
  assert.equal(results.find((poll) => poll.id === pollA.id).options.find((option) => option.id === pollA.options[0].id)._count.votes, 1);

  const forDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const quizBody = { forDate, question: 'Quiz fixture?', options: ['Yes', 'No'], answerIndex: 0, points: 12 };
  const one = await api('/admin/quizzes', { method: 'POST', status: 201, token, body: { ...quizBody, sortOrder: 2, isPublished: false } });
  const two = await api('/admin/quizzes', { method: 'POST', status: 201, token, body: { ...quizBody, sortOrder: 1 } });
  assert.equal((await api('/engagement/quiz/today')).id, two.id);
  const answer = '/engagement/quiz/' + one.id + '/answer';
  await api(answer, { method: 'POST', token: applicant, status: 404, body: { chosen: 0 } });
  await api('/admin/quizzes/' + one.id, { method: 'PATCH', token, body: { ...quizBody, sortOrder: 2, isPublished: true } });
  const questions = await api('/engagement/quiz/today/questions');
  assert.deepEqual(questions.map((question) => question.id), [two.id, one.id]);
  assert(questions.every((question) => !('answerIndex' in question)));
  const start = await api('/engagement/streak', { token: applicant });
  const replies = await Promise.all([0, 0].map((chosen) => api(answer, { method: 'POST', token: applicant, status: 201, body: { chosen } })));
  assert.deepEqual(replies[0], replies[1]);
  const retry = await api(answer, { method: 'POST', token: applicant, status: 201, body: { chosen: 1 } });
  assert.equal(retry.chosen, 0);
  assert.equal((await api('/engagement/streak', { token: applicant })).points - start.points, 12);
  console.log('HTTP quiz and poll checks passed: ordering, publication, private answers, one points award, option ownership, stored totals and closed voting.');

  console.log('HTTP casting checks passed: OTP and staff login, publication, saves, ownership, concurrent retry, review, deadline, archive.');
  const imageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1u8AAAAASUVORK5CYII=';
  const imageBody = { filename: 'integration-cover.png', data: imageBase64 };
  await api('/media/images', { method: 'POST', token: applicant, body: imageBody, status: 403 });
  await api('/media/images', { method: 'POST', token, body: { ...imageBody, data: Buffer.alloc(40).toString('base64') }, status: 400 });
  const image = await api('/media/images', { method: 'POST', token, body: imageBody, status: 201 });
  assert.equal((await api('/media/images', { token })).items[0].id, image.id);
  const bytes = await fetch(base + image.cdnUrl);
  assert.match(bytes.headers.get('content-type'), /^image\/png/);
  assert.deepEqual(Buffer.from(await bytes.arrayBuffer()), Buffer.from(imageBase64, 'base64'));
  await api('/admin/settings/home.heroImageUrl', { method: 'PUT', token: staff.superadmin, body: { value: image.cdnUrl } });
  assert.equal((await api('/engagement/home'))['home.heroImageUrl'], image.cdnUrl);
  const story = await api('/articles', { method: 'POST', token, status: 201,
    body: { ...body, coverMediaId: image.id, kind: 'blog', status: 'published', slug: 'covered-fixture-blog' },
  });
  assert.equal((await api('/articles/covered-fixture-blog')).coverMedia.cdnUrl, image.cdnUrl);
  assert.equal((await api('/admin/articles?kind=blog', { token })).items.some((item) => item.id === story.id), true);
  await api('/articles/' + story.id, { method: 'PATCH', token, body: { coverMediaId: null } });
  assert.equal((await api('/articles/covered-fixture-blog')).coverMedia, null);
  console.log('HTTP image checks passed: role restrictions, image validation, exact bytes, mobile Home selection, blog covers and format filtering.');

  const coverage = (await api('/insurance/plans'))[0];
  const application = {
    planId: coverage.id, planName: 'Client price override', yearlyPremium: 1,
    fullName: 'Synthetic applicant', aadhaarNumber: '0000', nomineeName: 'Synthetic nominee',
    nomineeRelation: 'Sibling', dpdpConsent: true,
  };
  await api('/insurance/kyc', { method: 'POST', token: applicant, status: 400, body: { ...application, dpdpConsent: false } });
  const policy = await api('/insurance/kyc', { method: 'POST', token: applicant, status: 201, body: application });
  assert.equal(policy.yearlyPremium, coverage.yearlyPremium);
  assert.equal(policy.coverAmount, coverage.coverAmount);
  assert.equal(policy.status, 'pending');
  assert.equal((await api('/insurance/me', { token: other })).latest, null);
  const { id: planId, ...fields } = coverage;
  await api('/admin/insurance/plans/' + planId, {
    method: 'PUT', token: staff.superadmin, body: { ...fields, yearlyPremium: fields.yearlyPremium + 10, isPublished: false },
  });
  await api('/insurance/kyc', { method: 'POST', token: other, status: 404, body: application });
  await api('/admin/insurance/' + policy.id + '/status', { method: 'PATCH', token: staff.superadmin, body: { status: 'active' } });
  await api('/admin/insurance/' + policy.id + '/status', { method: 'PATCH', token: staff.superadmin, status: 409, body: { status: 'rejected' } });
  const current = (await api('/insurance/me', { token: applicant })).latest;
  assert.equal(current.status, 'active');
  assert.equal(current.yearlyPremium, coverage.yearlyPremium);
  console.log('HTTP insurance checks passed: server pricing, immutable snapshot, consent, visibility and review transitions.');

  const broadcast = (await db.query("INSERT INTO notifications (type, title) VALUES ('system', 'Disposable broadcast') RETURNING id")).rows[0];
  const unread = (token) => api('/notifications/unread-count', { token });
  assert.equal((await unread(applicant)).count, 1);
  assert.equal((await unread(other)).count, 1);
  await api('/notifications/' + broadcast.id + '/read', { method: 'PATCH', token: applicant });
  assert.equal((await unread(applicant)).count, 0);
  assert.equal((await unread(other)).count, 1);
  await api('/notifications/read-all', { method: 'PATCH', token: other });
  assert.equal((await unread(other)).count, 0);
  assert.equal((await api('/notifications', { token: other })).items[0].isRead, true);
  assert.equal((await api('/notifications/read-all', { method: 'PATCH', token: other })).count, 0);
  console.log('HTTP notification checks passed: independent read receipts, inbox state and retry-safe mark-all.');

  const prefs = { name: 'Profile fixture', languagePref: 'hi', darkThemeEnabled: true, nightModeEnabled: true, notificationsEnabled: false, myRasi: 'Simha' };
  const profile = await api('/users/me', { method: 'PATCH', token: applicant, body: prefs });
  assert.equal(profile.darkThemeEnabled, true);
  assert.equal(profile.notificationsEnabled, false);
  assert.equal(profile.languagePref, 'hi');
  assert.equal('passwordHash' in profile, false);
  const adminUsers = await api('/admin/users?search=Profile%20fixture', { token: staff.superadmin });
  assert.equal(adminUsers.items[0].nightModeEnabled, true);
  assert.deepEqual(await api('/users/me/followed-troupes', { token: applicant }), []);
  await api('/users/me', { method: 'PATCH', token: applicant, status: 400, body: { languagePref: 'unsupported' } });
  await api('/admin/settings/support.email', { method: 'PUT', token: staff.superadmin, body: { value: ' support@example.invalid ' } });
  assert.equal((await api('/engagement/support'))['support.email'], 'support@example.invalid');

  await api('/astrology/today?lang=hi');
  await api('/admin/astrology', { method: 'PUT', token, body: {
    date: forDate, language: 'od', rows: [{ rasi: 'Simha', prediction: 'Fixture horoscope' }],
  } });
  assert.equal((await api('/astrology/today?lang=hi'))[0].prediction, 'Fixture horoscope');
  const post = await api('/articles', { method: 'POST', status: 201, token,
    body: { ...body, kind: 'post', status: 'published', slug: 'fixture-post' } });
  const published = (await api('/articles')).items.find((item) => item.id === post.id);
  assert.equal(published.kind, 'post');
  const videoId = (await db.query("INSERT INTO media_assets (type, status, \"cdnUrl\") VALUES ('video', 'ready', 'https://example.invalid/test.mp4') RETURNING id")).rows[0].id;
  await api('/shorts', { method: 'POST', status: 201, token, body: { videoMediaId: videoId, caption: 'Fixture video' } });
  assert.equal((await api('/shorts/feed')).items[0].videoMedia.cdnUrl, 'https://example.invalid/test.mp4');
  console.log('HTTP feed and profile checks passed: admin preferences, public support, live Rasi fallback, posts and ready videos.');

  const claims = await Promise.all([1, 2].map(() =>
    api('/engagement/check-in', { method: 'POST', token: applicant, status: 201 }),
  ));
  assert.equal(claims.reduce((points, claim) => points + (claim.earned ?? 0), 0), 5);
  assert.equal(claims.filter((claim) => claim.alreadyCheckedIn).length, 1);
  const reward = await api('/admin/rewards/catalog', {
    method: 'POST', token: staff.superadmin, status: 201,
    body: { title: 'Fixture reward', description: 'Disposable inventory', stock: 1, costPoints: 1, isActive: true },
  });
  const redeem = '/engagement/rewards/' + reward.id + '/redeem';
  const attempts = await Promise.all([1, 2].map(() => fetch(base + redeem, {
    method: 'POST', headers: { Authorization: 'Bearer ' + applicant },
  })));
  assert.deepEqual(attempts.map((attempt) => attempt.status).sort(), [201, 400]);
  for (const attempt of attempts) await attempt.text();
  assert.equal((await api('/engagement/rewards/me', { token: applicant })).length, 1);
  assert.equal((await api('/engagement/streak', { token: applicant })).points, start.points + 12 + 5 - 1);
  assert.equal((await api('/engagement/rewards')).length, 0);
  console.log('HTTP rewards checks passed: one daily check-in award, stock guard, one debit and durable redemption.');

  if (process.env.ADITYA_TEST_CHROME) {
    const { verifyAdminBrowser } = await import('./verify-admin-browser.mjs');
    await verifyAdminBrowser({ apiBase: base, email: 'superadmin@example.invalid', password: passwords.superadmin });
  }
  if (process.env.ADITYA_TEST_ANDROID_SERIAL) {
    const { verifyAndroidApp } = await import('./verify-android.mjs');
    await verifyAndroidApp({ changeHero: (value) =>
      api('/admin/settings/home.heroTitle', { method: 'PUT', token: staff.superadmin, body: { value } }),
    });
  }
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit');
    server.kill();
    await stopped;
  }
  if (db) await db.end();
  if (created) await maintenance.query('DROP DATABASE ' + name + ' WITH (FORCE)');
  await maintenance.end();
}
