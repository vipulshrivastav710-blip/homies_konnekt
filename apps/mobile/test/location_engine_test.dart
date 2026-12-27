import 'package:flutter_test/flutter_test.dart';
import 'package:homies_konnekt/features/location/domain/location_engine.dart';

void main() {
  test('LocationEngineController toggles pause and adapts interval for low power mode', () {
    final controller = LocationEngineController();
    expect(controller.state.isPaused, false);
    expect(controller.state.adaptiveInterval, const Duration(seconds: 60));

    controller.togglePause();
    expect(controller.state.isPaused, true);

    controller.setLowPowerMode(true);
    expect(controller.state.adaptiveInterval, const Duration(minutes: 5));
  });
}
