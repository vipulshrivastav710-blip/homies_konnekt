import 'package:drift/drift.dart';

/// Defines local non-secret caching tables for offline location queue & circle metadata.
class PendingLocationSamples extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get idempotencyKey => text()();
  RealColumn get latitude => real()();
  RealColumn get longitude => real()();
  RealColumn get accuracyMeters => real()();
  DateTimeColumn get recordedAt => dateTime()();
}
