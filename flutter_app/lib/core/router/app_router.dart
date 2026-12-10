import '../../features/discover/discover_screens.dart';
import '../../features/rewards/rewards_screen.dart';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/auth_controller.dart';
import '../../features/splash/splash_screen.dart';
import '../../features/services/services_screen.dart';
import '../../features/language/language_screen.dart';
import '../../features/auth/login_screen.dart';
import '../../features/auth/otp_screen.dart';
import '../../features/home/home_screen.dart';
import '../../features/astrology/astrology_screen.dart';
import '../../features/profile/profile_screen.dart';
import '../../features/shell/app_shell.dart';
import '../../features/article/article_detail_screen.dart';
import '../../data/models/article_model.dart';
import '../../features/checkin/checkin_screen.dart';
import '../../features/quiz/quiz_screen.dart';
import '../../features/polls/poll_screen.dart';
import '../../features/events/event_calendar_screen.dart';
import '../../features/greeting/greeting_card_screen.dart';
import '../../features/insurance/insurance_screen.dart';
import '../../features/subscriptions/subscription_screen.dart';
import '../../features/legal/legal_screen.dart';
import '../../features/shorts/shorts_screen.dart';
import '../../features/shorts/media_feed_screen.dart';
import '../../features/villages/village_list_screen.dart';
import '../../features/villages/village_detail_screen.dart';
import '../../data/models/village_model.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier(0);
  ref.listen(authControllerProvider, (_, _) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: (context, state) {
      final status = ref.read(authControllerProvider).status;
      final loc = state.matchedLocation;
      const authRoutes = {'/language', '/login', '/otp'};
      // Reachable both before and after login — never force-redirected away.
      if (loc == '/legal') return null;
      if (status == AuthStatus.guest && authRoutes.contains(loc)) return null;

      if (status == AuthStatus.unknown) {
        return loc == '/splash' ? null : '/splash';
      }
      if (status == AuthStatus.unauthenticated) {
        return authRoutes.contains(loc) ? null : '/login';
      }
      // authenticated OR guest (limited, read-only access — see AuthState.isGuest)
      if (loc == '/splash' || authRoutes.contains(loc)) return '/home';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (c, s) => const SplashScreen()),
      GoRoute(path: '/language', builder: (c, s) => const LanguageScreen()),
      GoRoute(path: '/login', builder: (c, s) => const LoginScreen()),
      GoRoute(
        path: '/otp',
        builder: (c, s) => OtpScreen(phone: (s.extra as String?) ?? ''),
      ),
      // Reachable before and after login (Play Store requires easy access).
      GoRoute(path: '/legal', builder: (c, s) => const LegalScreen()),
      ShellRoute(
        builder: (c, s, child) => AppShell(child: child),
        routes: [
      GoRoute(
        path: '/article/:id',
        builder: (c, s) => ArticleDetailScreen(
          article: s.extra is ArticleModel
              ? s.extra as ArticleModel
              : ArticleModel(
                  id: s.pathParameters['id']!,
                  slug: s.pathParameters['id']!,
                  title: 'Article',
                ),
        ),
      ),
          GoRoute(path: '/search', builder: (c, s) => const SearchScreen()),
          GoRoute(
            path: '/notifications',
            builder: (c, s) => const NotificationsScreen(),
          ),
          GoRoute(
            path: '/opportunities',
            builder: (c, s) => const OpportunitiesScreen(),
          ),
          GoRoute(path: '/blogs', builder: (c, s) => const BlogsScreen()),
          GoRoute(path: '/rewards', builder: (c, s) => const RewardsScreen()),
          GoRoute(path: '/home', builder: (c, s) => const HomeScreen()),
          GoRoute(
            path: '/astrology',
            builder: (c, s) => const AstrologyScreen(),
          ),
          GoRoute(path: '/shorts', builder: (c, s) => const MediaFeedScreen()),
          GoRoute(
            path: '/shorts/video/:id',
            builder: (c, s) => ShortsScreen(initialId: s.pathParameters['id']),
          ),
          GoRoute(
            path: '/villages',
            builder: (c, s) => const VillageListScreen(),
          ),
          GoRoute(
            path: '/villages/:id',
            builder: (c, s) => VillageDetailScreen(
              villageId: s.pathParameters['id']!,
              seed: s.extra as VillageModel?,
            ),
          ),
          GoRoute(path: '/profile', builder: (c, s) => const ProfileScreen()),
          GoRoute(
            path: '/insurance',
            builder: (c, s) => const InsuranceScreen(),
          ),
          GoRoute(
            path: '/subscriptions',
            builder: (c, s) => const SubscriptionScreen(),
          ),
          GoRoute(path: '/services', builder: (c, s) => const ServicesScreen()),
          GoRoute(path: '/check-in', builder: (c, s) => const CheckInScreen()),
          GoRoute(path: '/quiz', builder: (c, s) => const QuizScreen()),
          GoRoute(path: '/polls', builder: (c, s) => const PollScreen()),
          GoRoute(
            path: '/events',
            builder: (c, s) => const EventCalendarScreen(),
          ),
          GoRoute(
            path: '/greeting-card',
            builder: (c, s) => const GreetingCardScreen(),
          ),
        ],
      ),
    ],
  );
});
