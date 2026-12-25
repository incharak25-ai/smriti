import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app_config.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/dio_client.dart';
import '../domain/saathi_models.dart';

final saathiRepositoryProvider = Provider<SaathiRepository>((ref) {
  return SaathiRepository();
});

class SaathiRepository {
  final DioClient _dioClient;

  SaathiRepository({DioClient? dioClient}) : _dioClient = dioClient ?? DioClient();

  String _todayClientDate() {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<SaathiAskResponse> ask({
    required String question,
    List<Map<String, String>> history = const [],
    String language = 'en',
  }) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.saathiAsk,
        options: Options(receiveTimeout: AppConfig.aiTimeout, sendTimeout: AppConfig.aiTimeout),
        data: {
          'question': question,
          'history': history,
          'language': language,
          'clientDate': _todayClientDate(),
        },
      );
      return SaathiAskResponse.fromJson(Map<String, dynamic>.from(res.data as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }
}
