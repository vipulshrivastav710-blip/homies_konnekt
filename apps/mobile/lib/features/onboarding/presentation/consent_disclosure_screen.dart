import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Prominent disclosure required before requesting OS background location permission.
class ConsentDisclosureScreen extends StatelessWidget {
  const ConsentDisclosureScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Location & Privacy Consent')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('You are always in control', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            const Text(
              'HOMIES KONNEKT collects location data only when you enable sharing for a specific circle. '
              'Background location is used to update your trusted circle and place arrival alerts even when the app is closed. '
              'You can pause sharing or revoke consent at any time.',
            ),
            const Spacer(),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => context.go('/map'),
                    child: const Text('Skip for Now'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: () => context.go('/map'),
                    child: const Text('I Understand'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
