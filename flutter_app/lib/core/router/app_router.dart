import '../../features/discover/discover_screens.dart';
import '../../features/discover/audition_apply_screen.dart';
import '../../features/rewards/rewards_screen.dart';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/auth_controller.dart';
import '../../features/splash/splash_screen.dart';
import '../../features/services/services_screen.dart';
import '../../features/services/medical_consultancy_screen.dart';
import '../../features/language/language_screen.dart';
import '../../features/auth/login_screen.dart';
import '../../features/auth/create_account_screen.dart';
import '../../features/auth/otp_screen.dart';
import '../../features/home/home_screen.dart';
import '../../features/astrology/astrology_screen.dart';
import '../../features/profile/profile_screen.dart';
import '../../features/profile/edit_profile_screen.dart';
import '../../features/profile/recent_activity_screen.dart';
import '../../data/models/user_model.dart';
import '../../features/shell/app_shell.dart';
import '../../features/article/article_detail_screen.dart';
import '../../data/models/article_model.dart';
import '../../features/checkin/checkin_screen.dart';
import '../../features/quiz/quiz_screen.dart';
import '../../features/events/event_calendar_screen.dart';
import '../../features/polls/poll_screen.dart';
import '../../features/villages/village_list_screen.dart';
import '../../features/villages/village_detail_screen.dart';
import '../../data/models/village_model.dart';
import '../../features/greeting/greeting_card_screen.dart';
import '../../features/insurance/insurance_screen.dart';
import '../../features/subscriptions/subscription_screen.dart';
import '../../features/legal/legal_screen.dart';
import '../../features/shorts/shorts_screen.dart';
import '../../features/shorts/media_feed_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier(0);
  ref.listen(authControllerProvider, (_, _) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    errorBuilder: (c, s) => const HomeScreen(),
    redirect: (context, state) {
      final status = ref.read(authControllerProvider).status;
      final loc = state.matchedLocation;
      const authRoutes = {'/language', '/login', '/register', '/otp'};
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
        path: '/register',
        builder: (c, s) => const CreateAccountScreen(),
      ),
      GoRoute(
        path: '/otp',
        builder: (c, s) {
          if (s.extra is Map<String, dynamic>) {
            final map = s.extra as Map<String, dynamic>;
            return OtpScreen(
              phone: map['phone'] as String? ?? '',
              otpLength: map['otpLength'] as int? ?? 6,
              initialUser: map['user'] as UserModel?,
            );
          }
          return OtpScreen(phone: (s.extra as String?) ?? '');
        },
      ),
      // Reachable before and after login (Play Store requires easy access).
      GoRoute(
        path: '/legal',
        builder: (c, s) =>
            LegalScreen(initialTab: s.uri.queryParameters['tab']),
      ),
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
          GoRoute(
            path: '/opportunities/:id/apply',
            builder: (c, s) {
              final extra = s.extra is Map<String, dynamic>
                  ? s.extra as Map<String, dynamic>
                  : const <String, dynamic>{};
              return AuditionApplyScreen(
                opportunityId: s.pathParameters['id']!,
                title: extra['title'] as String? ?? 'Acting Audition',
                location: extra['location'] as String?,
              );
            },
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
          GoRoute(path: '/profile', builder: (c, s) => const ProfileScreen()),
          GoRoute(
            path: '/profile/activity',
            builder: (c, s) => const RecentActivityScreen(),
          ),
          GoRoute(
            path: '/profile/edit',
            builder: (c, s) => const EditProfileScreen(),
          ),
          GoRoute(
            path: '/insurance',
            builder: (c, s) => const InsuranceScreen(),
          ),
          GoRoute(
            path: '/subscriptions',
            builder: (c, s) => const SubscriptionScreen(),
          ),
          GoRoute(path: '/services', builder: (c, s) => const ServicesScreen()),
          GoRoute(
            path: '/medical-consultancy',
            builder: (c, s) => const MedicalConsultancyScreen(),
          ),
          GoRoute(path: '/polls', builder: (c, s) => const PollScreen()),
          GoRoute(
            path: '/villages',
            builder: (c, s) => const VillageListScreen(),
          ),
          GoRoute(
            path: '/villages/:id',
            builder: (c, s) => VillageDetailScreen(
              villageId: s.pathParameters['id']!,
              seed: s.extra is VillageModel ? s.extra as VillageModel : null,
            ),
          ),
          GoRoute(path: '/check-in', builder: (c, s) => const CheckInScreen()),
          GoRoute(path: '/quiz', builder: (c, s) => const QuizScreen()),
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
