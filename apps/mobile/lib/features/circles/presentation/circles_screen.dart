import 'package:flutter/material.dart';

class CirclesScreen extends StatelessWidget {
  const CirclesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Trusted Circles')),
      body: const Center(
        child: Text('Create, join, and manage per-circle location permissions.'),
      ),
    );
  }
}
