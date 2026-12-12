import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Secure Storage Service for Smriti Mobile
/// Stores JWT tokens and user credentials with hardware-backed encryption
/// using Android Keystore / EncryptedSharedPreferences.
class SecureStorageService {
  static const _tokenKey = 'smriti_auth_token';
  static const _userTypeKey = 'smriti_user_type';
  static const _userDataKey = 'smriti_user_data';
  static const _lastPatientNameKey = 'smriti_last_patient_name';

  final FlutterSecureStorage _storage;

  SecureStorageService({FlutterSecureStorage? storage})
      : _storage = storage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(
                encryptedSharedPreferences: true,
              ),
              iOptions: IOSOptions(
                accessibility: KeychainAccessibility.first_unlock,
              ),
            );

  Future<void> saveAuthToken(String token) async {
    await _storage.write(key: _tokenKey, value: token);
  }

  Future<String?> getAuthToken() async {
    return await _storage.read(key: _tokenKey);
  }

  Future<void> saveUserType(String userType) async {
    await _storage.write(key: _userTypeKey, value: userType);
  }

  Future<String?> getUserType() async {
    return await _storage.read(key: _userTypeKey);
  }

  Future<void> saveUserData(Map<String, dynamic> data) async {
    await _storage.write(key: _userDataKey, value: jsonEncode(data));
  }

  Future<Map<String, dynamic>?> getUserData() async {
    final raw = await _storage.read(key: _userDataKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return jsonDecode(raw) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  Future<void> saveLastPatientName(String name) async {
    await _storage.write(key: _lastPatientNameKey, value: name);
  }

  Future<String?> getLastPatientName() async {
    return await _storage.read(key: _lastPatientNameKey);
  }

  Future<void> clearSession() async {
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _userTypeKey);
    await _storage.delete(key: _userDataKey);
    // Note: We retain _lastPatientNameKey for convenient quick-login
  }

  Future<void> clearAll() async {
    await _storage.deleteAll();
  }
}
