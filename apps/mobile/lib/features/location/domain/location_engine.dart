import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum LocationPermissionStatus { unknown, grantedAlways, grantedWhileInUse, denied, restricted }

class LocationEngineState {
  final bool isPaused;
  final bool isLowPowerMode;
  final LocationPermissionStatus permission;
  final DateTime? lastSyncedAt;

  const LocationEngineState({
    this.isPaused = false,
    this.isLowPowerMode = false,
    this.permission = LocationPermissionStatus.unknown,
    this.lastSyncedAt,
  });

  /// Battery-aware sampling interval: slower when in low-power mode.
  Duration get adaptiveInterval =>
      isLowPowerMode ? const Duration(minutes: 5) : const Duration(seconds: 60);

  LocationEngineState copyWith({
    bool? isPaused,
    bool? isLowPowerMode,
    LocationPermissionStatus? permission,
    DateTime? lastSyncedAt,
  }) {
    return LocationEngineState(
      isPaused: isPaused ?? this.isPaused,
      isLowPowerMode: isLowPowerMode ?? this.isLowPowerMode,
      permission: permission ?? this.permission,
      lastSyncedAt: lastSyncedAt ?? this.lastSyncedAt,
    );
  }
}

class LocationEngineController extends StateNotifier<LocationEngineState>
    with WidgetsBindingObserver {
  LocationEngineController() : super(const LocationEngineState());

  void togglePause() => state = state.copyWith(isPaused: !state.isPaused);
  void setLowPowerMode(bool enabled) => state = state.copyWith(isLowPowerMode: enabled);
  void updatePermission(LocationPermissionStatus status) =>
      state = state.copyWith(permission: status);

  @override
  void didChangeAppLifecycleState(AppLifecycleState appState) {
    // Lifecycle hook for foreground/background transition & permission re-checks.
    if (appState == AppLifecycleState.resumed) {
      // Re-verify OS permission state when returning from system settings.
    }
  }
}

final locationEngineProvider =
    StateNotifierProvider<LocationEngineController, LocationEngineState>(
  (ref) => LocationEngineController(),
);
