import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:homies_konnekt/features/location/domain/location_engine.dart';

class LiveMapScreen extends ConsumerWidget {
  const LiveMapScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final engine = ref.watch(locationEngineProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('HOMIES KONNEKT'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_none),
            onPressed: () => context.push('/notifications'),
          ),
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => context.push('/settings'),
          ),
        ],
      ),
      body: Column(
        children: [
          if (engine.permission == LocationPermissionStatus.denied ||
              engine.permission == LocationPermissionStatus.restricted)
            MaterialBanner(
              content: const Text(
                'Location permission is off. Your circle cannot see live updates, but Check-Ins and SOS remain available.',
              ),
              actions: [
                TextButton(
                  onPressed: () => context.push('/onboarding/consent'),
                  child: const Text('Review Consent'),
                ),
              ],
            ),
          Expanded(
            child: Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      engine.isPaused ? Icons.pause_circle_outline : Icons.map_outlined,
                      size: 64,
                      color: Theme.of(context).colorScheme.primary,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      engine.isPaused ? 'Location Sharing Paused' : 'Map-First Circle View',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Adaptive interval: ${engine.adaptiveInterval.inSeconds}s',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 20),
                    FilledButton.icon(
                      onPressed: () =>
                          ref.read(locationEngineProvider.notifier).togglePause(),
                      icon: Icon(engine.isPaused ? Icons.play_arrow : Icons.pause),
                      label: Text(engine.isPaused ? 'Resume Sharing' : 'Pause Sharing'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: 0,
        onDestinationSelected: (idx) {
          switch (idx) {
            case 0:
              context.go('/map');
            case 1:
              context.go('/circles');
            case 2:
              context.go('/sos');
            case 3:
              context.go('/chat');
            case 4:
              context.go('/profile');
          }
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.map_outlined), label: 'Map'),
          NavigationDestination(icon: Icon(Icons.group_outlined), label: 'Circles'),
          NavigationDestination(icon: Icon(Icons.sos), label: 'SOS'),
          NavigationDestination(icon: Icon(Icons.chat_bubble_outline), label: 'Chat'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Profile'),
        ],
      ),
    );
  }
}
