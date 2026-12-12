import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../../app_config.dart';
import '../storage/secure_storage_service.dart';

/// Configured Dio HTTP client with 20-second timeouts,
/// automatic Bearer token injection, and error interceptors.
class DioClient {
  late final Dio dio;
  final SecureStorageService _storage;

  DioClient({SecureStorageService? storage})
      : _storage = storage ?? SecureStorageService() {
    dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: AppConfig.defaultTimeout, // 20s timeout
        receiveTimeout: AppConfig.defaultTimeout, // 20s timeout
        sendTimeout: AppConfig.defaultTimeout,    // 20s timeout
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      ),
    );

    _setupInterceptors();
  }

  void _setupInterceptors() {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          // Dynamic baseUrl update in case user toggled environment
          options.baseUrl = AppConfig.apiBaseUrl;

          // Attach JWT token if available
          final token = await _storage.getAuthToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }

          if (kDebugMode) {
            debugPrint('🌐 [DIO] ${options.method} ${options.uri}');
          }

          return handler.next(options);
        },
        onResponse: (response, handler) {
          if (kDebugMode) {
            debugPrint('✅ [DIO] ${response.statusCode} from ${response.requestOptions.path}');
          }
          return handler.next(response);
        },
        onError: (DioException error, handler) async {
          if (kDebugMode) {
            debugPrint('❌ [DIO] Error on ${error.requestOptions.path}: ${error.message} (status: ${error.response?.statusCode})');
          }

          // Handle 401 Unauthorized
          if (error.response?.statusCode == 401) {
            debugPrint('🔒 [DIO] 401 Unauthorized encountered. Session may have expired.');
          }

          return handler.next(error);
        },
      ),
    );
  }
}
