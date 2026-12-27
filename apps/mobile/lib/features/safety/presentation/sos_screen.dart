import 'package:flutter/material.dart';

class SosScreen extends StatefulWidget {
  const SosScreen({super.key});

  @override
  State<SosScreen> createState() => _SosScreenState();
}

class _SosScreenState extends State<SosScreen> {
  bool _isActive = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Trusted Circle SOS')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'Notice: SOS notifies your trusted circle contacts only. '
                  'It does NOT contact police, ambulance, or emergency services (112/911).',
                ),
              ),
            ),
            const SizedBox(height: 32),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: _isActive ? Colors.grey.shade700 : Colors.red.shade700,
                padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 20),
              ),
              onPressed: () => setState(() => _isActive = !_isActive),
              child: Text(_isActive ? 'Cancel SOS Alert' : 'Hold / Tap to Confirm SOS'),
            ),
          ],
        ),
      ),
    );
  }
}
