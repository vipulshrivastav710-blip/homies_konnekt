import 'package:flutter/material.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Privacy & Settings')),
      body: ListView(
        children: const [
          ListTile(
            title: Text('Per-Circle Location Controls'),
            subtitle: Text('Choose which circles can see your live location'),
          ),
          ListTile(
            title: Text('Export My Data'),
            subtitle: Text('Download a JSON copy of your profile, consents, and history'),
          ),
          ListTile(
            title: Text('Delete Account'),
            subtitle: Text('Permanently delete your account and associated data'),
          ),
        ],
      ),
    );
  }
}
