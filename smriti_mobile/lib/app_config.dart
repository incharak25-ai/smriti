import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

enum AppEnvironment { production, development, staging, custom }

/// Environment & Network Configuration for Smriti Mobile
/// Defaults to the deployed production backend on Render.
class AppConfig {
  static const String defaultProductionBackend = 'https://smriti-backend-nwrl.onrender.com';
  static const String defaultMlEngine = 'https://dementia-ai-engine.onrender.com';
  
  static const Duration defaultTimeout = Duration(seconds: 4);
  static const Duration aiTimeout = Duration(seconds: 25);

  static const String _prefCustomUrlKey = 'smriti_custom_backend_url';
  static const String _prefEnvKey = 'smriti_app_environment';

  static AppEnvironment _currentEnvironment = AppEnvironment.production;

  static String? _customUrl;

  static AppEnvironment get environment => _currentEnvironment;

  /// Loads saved environment preference if previously overridden
  static Future<void> initialize() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedEnv = prefs.getString(_prefEnvKey);
      if (savedEnv != null) {
        _currentEnvironment = AppEnvironment.values.firstWhere(
          (e) => e.name == savedEnv,
          orElse: () => AppEnvironment.production,
        );
      }
      _customUrl = prefs.getString(_prefCustomUrlKey);
    } catch (e) {
      debugPrint('⚠️ [AppConfig] Failed to load saved environment: $e');
    }
  }

  /// Sets environment and persists choice
  static Future<void> setEnvironment(AppEnvironment env, {String? customUrl}) async {
    _currentEnvironment = env;
    _customUrl = customUrl;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefEnvKey, env.name);
      if (customUrl != null) {
        await prefs.setString(_prefCustomUrlKey, customUrl);
      } else {
        await prefs.remove(_prefCustomUrlKey);
      }
    } catch (e) {
      debugPrint('⚠️ [AppConfig] Failed to save environment: $e');
    }
  }

  /// Base API URL (includes /api suffix)
  static String get apiBaseUrl {
    final base = rawBackendUrl;
    return base.endsWith('/api') ? base : '$base/api';
  }

  /// Raw backend server URL (without /api)
  static String get rawBackendUrl {
    switch (_currentEnvironment) {
      case AppEnvironment.production:
        return defaultProductionBackend;
      case AppEnvironment.staging:
        return 'https://smriti-staging.onrender.com';
      case AppEnvironment.development:
        if (kIsWeb) return 'http://localhost:5000';
        if (Platform.isAndroid) {
          // Android Emulator host loopback address
          return 'http://10.0.2.2:5000';
        }
        return 'http://localhost:5000';
      case AppEnvironment.custom:
        return _customUrl ?? defaultProductionBackend;
    }
  }

  static String get mlEngineUrl => defaultMlEngine;

  static String get environmentName {
    switch (_currentEnvironment) {
      case AppEnvironment.production:
        return 'Production (Render Cloud)';
      case AppEnvironment.staging:
        return 'Staging';
      case AppEnvironment.development:
        return 'Local Development';
      case AppEnvironment.custom:
        return 'Custom Server';
    }
  }
}
