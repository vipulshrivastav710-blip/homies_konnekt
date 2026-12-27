import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:homies_konnekt/core/router/app_router.dart';
import 'package:homies_konnekt/core/theme/homies_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: HomiesKonnektApp()));
}

class HomiesKonnektApp extends ConsumerWidget {
  const HomiesKonnektApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    return MaterialApp.router(
      title: 'HOMIES KONNEKT',
      debugShowCheckedModeBanner: false,
      theme: HomiesTheme.light(),
      darkTheme: HomiesTheme.dark(),
      themeMode: ThemeMode.system,
      routerConfig: router,
    );
  }
}
