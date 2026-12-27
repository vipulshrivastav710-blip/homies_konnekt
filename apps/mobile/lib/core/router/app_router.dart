import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:homies_konnekt/features/authentication/presentation/login_screen.dart';
import 'package:homies_konnekt/features/circles/presentation/circles_screen.dart';
import 'package:homies_konnekt/features/live_map/presentation/live_map_screen.dart';
import 'package:homies_konnekt/features/onboarding/presentation/consent_disclosure_screen.dart';
import 'package:homies_konnekt/features/safety/presentation/sos_screen.dart';
import 'package:homies_konnekt/features/settings/presentation/settings_screen.dart';
import 'package:homies_konnekt/features/notifications/presentation/notifications_screen.dart';
import 'package:homies_konnekt/features/chat/presentation/chat_screen.dart';
import 'package:homies_konnekt/features/profile/presentation/profile_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/map',
    routes: [
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/onboarding/consent', builder: (_, __) => const ConsentDisclosureScreen()),
      GoRoute(path: '/map', builder: (_, __) => const LiveMapScreen()),
      GoRoute(path: '/circles', builder: (_, __) => const CirclesScreen()),
      GoRoute(path: '/sos', builder: (_, __) => const SosScreen()),
      GoRoute(path: '/notifications', builder: (_, __) => const NotificationsScreen()),
      GoRoute(path: '/chat', builder: (_, __) => const ChatScreen()),
      GoRoute(path: '/profile', builder: (_, __) => const ProfileScreen()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
    ],
  );
});
