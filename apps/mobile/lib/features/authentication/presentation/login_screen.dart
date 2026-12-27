import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sign In')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Welcome to HOMIES KONNEKT', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            const Text('Sign in with your verified email or trusted invite.'),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: () => context.go('/onboarding/consent'),
              child: const Text('Continue'),
            ),
          ],
        ),
      ),
    );
  }
}
