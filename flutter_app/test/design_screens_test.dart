import 'package:aditya_media/features/insurance/kyc_form_sheet.dart';
import 'package:aditya_media/app.dart';
import 'package:aditya_media/widgets/design_widgets.dart';
import 'package:aditya_media/data/models/insurance_model.dart';
import 'package:aditya_media/core/network/dio_client.dart';
import 'package:aditya_media/core/storage/token_storage.dart';
import 'package:aditya_media/core/theme/app_theme.dart';
import 'package:aditya_media/data/models/article_model.dart';
import 'package:aditya_media/data/models/engagement_model.dart';
import 'package:aditya_media/data/models/rasi_model.dart';
import 'package:aditya_media/data/models/rewards_model.dart';
import 'package:aditya_media/data/models/short_model.dart';
import 'package:aditya_media/data/models/user_model.dart';
import 'package:aditya_media/features/article/article_detail_screen.dart';
import 'package:aditya_media/features/astrology/astrology_screen.dart';
import 'package:aditya_media/features/auth/login_screen.dart';
import 'package:aditya_media/features/auth/otp_screen.dart';
import 'package:aditya_media/features/discover/discover_screens.dart';
import 'package:aditya_media/features/events/event_calendar_screen.dart';
import 'package:aditya_media/features/greeting/greeting_card_screen.dart';
import 'package:aditya_media/features/home/home_screen.dart';
import 'package:aditya_media/features/insurance/insurance_screen.dart';
import 'package:aditya_media/features/polls/poll_screen.dart';
import 'package:aditya_media/features/profile/profile_screen.dart';
import 'package:aditya_media/features/quiz/quiz_screen.dart';
import 'package:aditya_media/features/services/services_screen.dart';
import 'package:aditya_media/features/shell/app_shell.dart';
import 'package:aditya_media/features/shorts/media_feed_screen.dart';
import 'package:aditya_media/features/splash/splash_screen.dart';
import 'package:aditya_media/providers/app_providers.dart';
import 'package:aditya_media/providers/auth_controller.dart';
import 'package:aditya_media/providers/engagement_provider.dart';
import 'package:aditya_media/providers/feed_provider.dart';
import 'package:aditya_media/providers/insurance_provider.dart';
import 'package:aditya_media/providers/recent_activity_provider.dart';
import 'package:aditya_media/providers/rewards_provider.dart';
import 'package:aditya_media/providers/shorts_provider.dart';
import 'package:dio/dio.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

final article = ArticleModel(
  id: 'article-1',
  slug: 'studio-expansion',
  title:
      'Aditya Media Expands Its Vision Across Regional Cinema & Digital Talent',
  summary: 'Aditya Media has announced a major expansion of its regional production hubs, opening new casting studios and digital creator workshops across Odisha.',
  categoryLabel: 'Studio Expansion',
  authorName: 'Aditya Editorial Desk',
  publishedAt: DateTime(2026, 11, 21),
);

class FixtureAuth extends AuthController {
  @override
  AuthState build() => AuthState(
    status: AuthStatus.authenticated,
    user: UserModel(
      id: 'user-1',
      phone: '+91 98610 42190',
      name: 'Subham Mohanty',
      district: 'Cuttack',
      myRasi: 'Simha',
    ),
  );
  @override
  Future<void> bootstrap() async {}
}

class FixtureLanguage extends LanguageNotifier {
  @override
  String build() => 'en';
}

class UnauthenticatedFixture extends AuthController {
  @override
  AuthState build() => const AuthState(status: AuthStatus.unauthenticated);
}

class FixtureFeed extends FeedController {
  @override
  FeedState build() => FeedState(
    items: [
      ArticleModel(
        id: article.id,
        slug: article.slug,
        title: 'Aditya Media Expands Its Vision Across Regional Cinema',
        summary: article.summary,
        categoryLabel: 'Studio Expansion',
        publishedAt: article.publishedAt,
      ),
      ArticleModel(
        id: 'a2',
        slug: 'script-workshop',
        kind: 'post',
        title: 'Inside the Cuttack Script Workshop',
        categoryLabel: 'Jatra',
        publishedAt: DateTime(2026, 11, 18),
      ),
      ArticleModel(
        id: 'a3',
        slug: 'coverage-guide',
        title: 'Kalyan Bima Coverage Guide',
        categoryLabel: 'Artists',
        publishedAt: DateTime(2026, 11, 14),
      ),
    ],
    isLoading: false,
    hasMore: false,
  );
}

class FixtureShorts extends ShortsFeedController {
  @override
  ShortsState build() => ShortsState(
    items: [
      ShortModel(
        id: 'short-1',
        publishedAt: DateTime(2026, 11, 25),
        caption: 'Aakhira Luha — Stage Climax',
        likeCount: 12400,
        commentCount: 386,
        troupe: TroupeModel(
          id: 'troupe-1',
          name: 'Kalinga Gananatya',
          isVerified: true,
        ),
      ),
    ],
    isLoading: false,
    hasMore: false,
  );
}

class FixtureInsurance extends InsuranceNotifier {
  @override
  InsuranceState build() => const InsuranceState(
    policy: DigitalPolicyCard(
      policyNumber: 'AM-JKB-2026-0418',
      planId: 'gold',
      validUntil: 'Dec 31, 2027',
      isActive: false,
      emergencyHelpline: '',
    ),
  );
}

class RejectedKycFixture extends InsuranceNotifier {
  @override
  InsuranceState build() => InsuranceState(
    kyc: KycFormData(
      fullName: 'Test Artist',
      aadhaarNumber: '1234',
      team: kMockTeams.first,
      role: ArtistRole.actor,
      nomineeName: 'Test Nominee',
      nomineeRelation: 'Family',
      dpdpConsent: true,
    ),
  );
  @override
  void resetKyc() {}
  @override
  Future<void> submitKyc(InsurancePlan plan) async {
    state = state.copyWith(error: 'Application could not be submitted');
  }
}

final pages = <String, Widget>{
  '/splash': const SplashScreen(),
  '/login': const LoginScreen(),
  '/otp': const OtpScreen(phone: '+91 98610 42190'),
  '/home': const HomeScreen(),
  '/opportunities': const OpportunitiesScreen(),
  '/astrology': const AstrologyScreen(),
  '/services': const ServicesScreen(),
  '/quiz': const QuizScreen(),
  '/polls': const PollScreen(),
  '/events': const EventCalendarScreen(),
  '/greeting-card': const GreetingCardScreen(),
  '/insurance': const InsuranceScreen(),
  '/profile': const ProfileScreen(),
  '/search': const SearchScreen(),
  '/notifications': const NotificationsScreen(),
  '/blogs': const BlogsScreen(),
  '/shorts': const MediaFeedScreen(),
  '/article': ArticleDetailScreen(article: article),
};
Future<void> mount(
  WidgetTester tester,
  String path, {
  double width = 390,
  double scale = 1,
}) async {
  tester.view.physicalSize = Size(width, 884);
  tester.view.devicePixelRatio = 1;
  final client = DioClient(TokenStorage(const FlutterSecureStorage()));
  client.dio.interceptors.clear();
  client.dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (o, h) => h.resolve(
        Response(
          requestOptions: o,
          statusCode: 200,
          data: {
            'data': o.path == '/categories'
                ? [
                    for (final label in ['Studio', 'Jatra', 'Artists'])
                      {
                        'id': label,
                        'slug': label.toLowerCase(),
                        'nameEn': label,
                        'nameOd': label,
                        'nameHi': label,
                      },
                  ]
                : o.path == '/users/me/article-interactions'
                ? {'saved': [], 'liked': [], 'counts': {}}
                : o.path == '/articles'
                ? {
                    'items': [
                      for (final a in FixtureFeed().build().items)
                        if ((o.queryParameters['kind'] == null ||
                                a.kind == o.queryParameters['kind']) &&
                            (o.queryParameters['categoryId'] == null ||
                                a.categoryLabel?.startsWith(
                                      o.queryParameters['categoryId'] as String,
                                    ) ==
                                    true))
                          {
                            'id': a.id,
                            'slug': a.slug,
                            'title': a.title,
                            'kind': a.kind,
                            'summary': a.summary,
                            'category': {'nameEn': a.categoryLabel},
                            'publishedAt': a.publishedAt?.toIso8601String(),
                          },
                    ],
                    'meta': {'page': 1, 'totalPages': 1},
                  }
                : o.path == '/insurance/plans'
                ? [
                    {
                      'id': 'silver',
                      'nameEnglish': 'Silver',
                      'nameOdia': 'Silver',
                      'yearlyPremium': 365,
                      'coverAmount': 425000,
                      'description': 'Stage cover',
                      'isPopular': false,
                    },
                  ]
                : o.path == '/opportunities/mine'
                ? {'saved': [], 'applications': []}
                : o.path == '/opportunities'
                ? {
                    'items': [
                      for (final row in [
                        ('audition-1', 'Lead Actor Audition 2026', 'audition'),
                        ('casting-1', 'Supporting Cast Call', 'casting'),
                        ('audition-2', 'Fresh Talent Hunt', 'audition'),
                      ])
                        if (o.queryParameters['type'] == null ||
                            o.queryParameters['type'] == row.$3)
                          {
                            'id': row.$1,
                            'title': row.$2,
                            'type': row.$3,
                            'location': 'Cuttack',
                            'deadline': '2099-12-15T00:00:00Z',
                          },
                    ],
                    'totalPages': 1,
                  }
                : o.path.contains('/comments')
                ? {'items': [], 'total': 0, 'page': 1, 'totalPages': 1}
                : {
                    'id': article.id,
                    'slug': article.slug,
                    'title': article.title,
                    "body":
                        '<p>${article.summary}</p><figure><img src="https://example.invalid/workshop.png"><figcaption>Actors and crew during a regional script workshop in Cuttack.</figcaption></figure><p>Applications for the 2026–27 talent roster are now open in the Opportunities tab.</p>',
                    'likeCount': 248,
                    'publishedAt': article.publishedAt!.toIso8601String(),
                    'category': {'nameEn': 'Studio Expansion'},
                    'author': {'name': 'Aditya Editorial Desk'},
                  },
          },
        ),
      ),
    ),
  );
  final router = GoRouter(
    initialLocation: path,
    routes: [
      for (final p in pages.entries.where(
        (p) => ['/splash', '/login', '/otp', '/article'].contains(p.key),
      ))
        GoRoute(path: p.key, builder: (c, s) => p.value),
      ShellRoute(
        builder: (c, s, child) => AppShell(child: child),
        routes: [
          for (final p in pages.entries.where(
            (p) => !['/splash', '/login', '/otp', '/article'].contains(p.key),
          ))
            GoRoute(path: p.key, builder: (c, s) => p.value),
        ],
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        articleSearchProvider.overrideWith((ref, q) async => []),
        authControllerProvider.overrideWith(FixtureAuth.new),
        feedProvider.overrideWith(FixtureFeed.new),
        shortsFeedProvider.overrideWith(FixtureShorts.new),
        insuranceProvider.overrideWith(FixtureInsurance.new),
        dioClientProvider.overrideWithValue(client),
        streakProvider.overrideWith(
          (r) async => StreakModel(
            streak: 5,
            checkedInToday: false,
            points: 240,
            rewardPerCheckIn: 10,
          ),
        ),
        articleInteractionsProvider.overrideWith((ref, ids) async => const {}),
        rasiTodayProvider.overrideWith(
          (r) async => [
            RasiModel(
              rasi: 'Simha',
              prediction: 'Career: New creative offers ahead\nFinance: Steady income growth\nLove: Warm family moments\nHealth: High energy all day',
              luckyNumber: '9',
              luckyColor: 'Gold',
              luckyStar: 'Magha',
              rating: 4.5,
            ),
          ],
        ),
        activePollsProvider.overrideWith(
          (r) async => [
            PollModel(
              id: 'poll-1',
              question: 'Which Jatra play genre do you enjoy watching most this season?',
              isActive: true,
              closesAt: null,
              options: [
                PollOptionModel(
                  id: 'a',
                  label: 'Social & Family Drama',
                  voteCount: 657,
                ),
                PollOptionModel(
                  id: 'b',
                  label: 'Mythological Classics',
                  voteCount: 443,
                ),
                PollOptionModel(
                  id: 'c',
                  label: 'Comedy & Satire',
                  voteCount: 328,
                ),
              ],
            ),
          ],
        ),
        quizQuestionsProvider.overrideWith(
          (r) async => [
            QuizModel(
              id: 'quiz-1',
              question: 'Which renowned Jatra troupe staged the classic play “Aakhira Luha”?',
              options: [
                'Kalinga Gananatya',
                'Konark Gananatya',
                'Tulsi Gananatya',
                'Dhauli Gananatya',
              ],
              points: 5,
            ),
          ],
        ),
        upcomingEventsProvider.overrideWith(
          (r) async => [
            for (int i = 0; i < 3; i++)
              JatraEventModel(
                id: 'event-$i',
                title: [
                  'Kalinga Gananatya',
                  'Konark Gananatya',
                  'Tulsi Gananatya',
                ][i],
                category: 'Jatra Event',
                district: ['Cuttack', 'Puri', 'Cuttack'][i],
                venue: [
                  'Bali Jatra Ground, Cuttack',
                  'Bada Danda Stage, Puri',
                  'Choudwar Field, Cuttack',
                ][i],
                startsAt: DateTime(2026, 12, [5, 8, 12][i], 21),
                endsAt: null,
              ),
          ],
        ),
        notificationsProvider.overrideWith(
          (r) async => [
            {
              'id': 'n1',
              'title': 'Lead Actor Audition Update',
              'body': 'Cuttack screening dates for Dec 15 are now confirmed.',
              'createdAt': DateTime.now().toIso8601String(),
              'isRead': false,
              'userId': 'user-1',
            },
            {
              'id': 'n2',
              'title': 'Simha Rasi Phal Ready',
              'body': 'Check your daily career and lucky number outlook.',
              'createdAt': DateTime.now()
                  .subtract(const Duration(days: 1))
                  .toIso8601String(),
              'isRead': true,
              'userId': 'user-1',
            },
          ],
        ),
      ],
      child: MaterialApp.router(
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        routerConfig: router,
        builder: (c, child) => MediaQuery(
          data: MediaQuery.of(c).copyWith(textScaler: TextScaler.linear(scale)),
          child: child!,
        ),
      ),
    ),
  );
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 500));
  await tester.runAsync(
    () => Future<void>.delayed(const Duration(milliseconds: 700)),
  );
  await tester.pump();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    for (final font in [
      ('MaterialIcons', 'fonts/MaterialIcons-Regular.otf'),
      ('Material Symbols Outlined', 'assets/fonts/MaterialSymbolsOutlined.ttf'),
      ('Sora', 'assets/fonts/Sora[wght].ttf'),
      ('Noto Sans', 'assets/fonts/NotoSans[wdth,wght].ttf'),
      ('Noto Sans Oriya', 'assets/fonts/NotoSansOriya[wdth,wght].ttf'),
    ]) {
      final loader = FontLoader(font.$1)..addFont(rootBundle.load(font.$2));
      await loader.load();
    }
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));
  for (final path in pages.keys) {
    testWidgets('${path.substring(1)} renders at 390px without layout errors', (
      tester,
    ) async {
      await mount(tester, path);
      expect(tester.takeException(), isNull);
      if (path == '/home') {
        expect(find.text('Explore Opportunities'), findsOneWidget);
        expect(find.text('Daily Quiz'), findsOneWidget);
      }
      if (path == '/services') {
        expect(find.text('COMMUNITY & ARTIST TOOLS'), findsOneWidget);
      }
      if (path == '/astrology') {
        expect(find.text('All 12 Signs'), findsOneWidget);
        expect(find.text('Daily forecast'), findsOneWidget);
      }
      if (path == '/otp') {
        expect(find.byType(TextField), findsOneWidget);
      }

      if (const bool.fromEnvironment('CAPTURE_DESIGNS')) {
        await expectLater(
          find.byType(MaterialApp),
          matchesGoldenFile('previews/${path.substring(1)}.png'),
        );
      }
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
  for (final path in [
    '/home',
    '/article',
    'services',
    '/astrology',
    '/quiz',
    '/profile',
    '/opportunities',
    '/otp',
    '/greeting-card',
  ]) {
    final route = path.startsWith('/') ? path : '/$path';
    testWidgets('$route fits a 320px phone with larger text', (tester) async {
      await mount(tester, route, width: 320, scale: 1.3);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
    });
  }
  testWidgets('Home opens insurance and shows the published coverage', (
    tester,
  ) async {
    await mount(tester, '/home');
    expect(find.textContaining('4,25,000'), findsOneWidget);
    await tester.tap(find.text('Kalyan Bima Insurance'));
    await tester.pumpAndSettle();
    expect(find.text('Insurance Benefit'), findsOneWidget);
  });

  testWidgets('Rasi shares the whole forecast and the Android app link', (
    tester,
  ) async {
    const channel = MethodChannel('dev.fluttercommunity.plus/share');
    final messenger = tester.binding.defaultBinaryMessenger;
    MethodCall? share;
    messenger.setMockMethodCallHandler(channel, (call) async {
      share = call;
      return 'test/share-target';
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

    await mount(tester, '/astrology');
    final button = find.widgetWithText(FilledButton, 'Share');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pumpAndSettle();

    expect(share?.method, 'share');
    final text = (share!.arguments as Map)['text'] as String;
    expect(text, contains('Simha (Leo)'));
    expect(text, contains('Career: New creative offers ahead'));
    expect(text, contains('Finance: Steady income growth'));
    expect(text, contains('Love: Warm family moments'));
    expect(text, contains('Health: High energy all day'));
    expect(text, contains('Lucky number: 9'));
    expect(text, contains('https://play.google.com/store/apps/details'));
  });

  testWidgets('Community dock navigates to Services and returns Home', (
    tester,
  ) async {
    await mount(tester, '/shorts');
    await tester.tap(find.byIcon(Icons.grid_view_outlined));
    await tester.pumpAndSettle();
    expect(find.text('COMMUNITY & ARTIST TOOLS'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.home_outlined));
    await tester.pumpAndSettle();
    expect(find.text('Explore Opportunities'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('Home exposes language choices and dark mode', (tester) async {
    await mount(tester, '/home');
    expect(find.byTooltip('Toggle dark mode'), findsOneWidget);
    await tester.tap(find.byTooltip('Language'));
    await tester.pumpAndSettle();
    expect(find.text('English'), findsOneWidget);
    expect(find.text('ଓଡ଼ିଆ'), findsOneWidget);
    expect(find.text('हिन्दी'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('News category filter uses published admin categories', (
    tester,
  ) async {
    await mount(tester, '/blogs');
    await tester.tap(find.text('Artists').first);
    await tester.pumpAndSettle();
    expect(find.text('Kalyan Bima Coverage Guide'), findsOneWidget);
    expect(
      find.text('Aditya Media Expands Its Vision Across Regional Cinema'),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('Search filters destinations and handles no results', (
    tester,
  ) async {
    await mount(tester, '/search');
    await tester.enterText(find.byType(TextField), 'zzzzzz');
    await tester.pumpAndSettle();
    expect(find.text('No matching results'), findsOneWidget);
    await tester.tap(find.text('Clear Search'));
    await tester.pump();
    expect(find.text('SUGGESTED FOR YOU'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('Community filters posts, videos and blogs in one feed', (
    tester,
  ) async {
    await mount(tester, '/shorts');
    await tester.tap(
      find.descendant(
        of: find.byType(DesignTabs),
        matching: find.text('Posts'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Inside the Cuttack Script Workshop'), findsOneWidget);
    expect(find.text('Kalyan Bima Coverage Guide'), findsNothing);
    await tester.tap(
      find.descendant(
        of: find.byType(DesignTabs),
        matching: find.text('Blogs'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Kalyan Bima Coverage Guide'), findsOneWidget);
    expect(find.text('Inside the Cuttack Script Workshop'), findsNothing);
    await tester.tap(
      find.descendant(
        of: find.byType(DesignTabs),
        matching: find.text('Videos'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('Stage Climax'), findsOneWidget);
  });

  testWidgets('Opportunities switch between categories and saved empty state', (
    tester,
  ) async {
    await mount(tester, '/opportunities');
    await tester.tap(find.text('Saved'));
    await tester.pumpAndSettle();
    expect(find.text('No saved auditions yet'), findsOneWidget);
    await tester.tap(find.text('Casting'));
    await tester.pumpAndSettle();
    expect(find.text('Supporting Cast Call'), findsOneWidget);
    expect(find.text('Lead Actor Audition 2026'), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('Greeting occasion updates live preview and reset restores it', (
    tester,
  ) async {
    await mount(tester, '/greeting-card');
    await tester.tap(find.text('Raja'));
    await tester.pump();
    expect(find.text('RAJA FESTIVAL'), findsOneWidget);
    await tester.tap(find.byTooltip('Reset card'));
    await tester.pump();
    expect(find.text('RATH YATRA WISHES'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('Article renders inline editorial image captions', (
    tester,
  ) async {
    await mount(tester, '/article');
    expect(
      find.text(
        'Actors and crew during a regional script workshop in Cuttack.',
      ),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('Startup opens welcome and Continue as Guest opens Home', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 884);
    tester.view.devicePixelRatio = 1;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authControllerProvider.overrideWith(UnauthenticatedFixture.new),
          languageProvider.overrideWith(FixtureLanguage.new),
          feedProvider.overrideWith(FixtureFeed.new),
        ],
        child: const AdityaMediaApp(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Welcome to'), findsOneWidget);
    expect(find.text('Select Language'), findsNothing);
    await tester.ensureVisible(find.text('Continue as Guest'));
    await tester.tap(find.text('Continue as Guest'));
    await tester.pumpAndSettle();
    expect(find.text('Explore Opportunities'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('Rejected KYC stays open and reports failure', (tester) async {
    tester.view.physicalSize = const Size(390, 884);
    tester.view.devicePixelRatio = 1;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [insuranceProvider.overrideWith(RejectedKycFixture.new)],
        child: MaterialApp(
          theme: AppTheme.light,
          home: Scaffold(
            body: Builder(
              builder: (context) => TextButton(
                onPressed: () => showKycFormSheet(context, kInsurancePlans[1]),
                child: const Text('Open application'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open application'));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView).last, const Offset(0, -260));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byType(FilledButton));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(FilledButton));
    await tester.pumpAndSettle();
    expect(find.text('Application could not be submitted'), findsOneWidget);
    expect(find.byType(DraggableScrollableSheet), findsOneWidget);
    expect(find.byType(SnackBar), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
}
