import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Stores sensitive session identifiers in OS Keychain / EncryptedSharedPreferences.
class SecureTokenStore {
  static const _storage = FlutterSecureStorage();
  static const _deviceIdKey = 'hk_device_id';

  Future<String?> readDeviceId() => _storage.read(key: _deviceIdKey);
  Future<void> writeDeviceId(String id) => _storage.write(key: _deviceIdKey, value: id);
  Future<void> clearAll() => _storage.deleteAll();
}
