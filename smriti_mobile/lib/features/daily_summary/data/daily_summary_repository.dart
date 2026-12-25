import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/dio_client.dart';
import '../domain/daily_summary_model.dart';

final dailySummaryRepositoryProvider = Provider<DailySummaryRepository>((ref) {
  return DailySummaryRepository();
});

class DailySummaryRepository {
  final DioClient _dioClient;

  DailySummaryRepository({DioClient? dioClient}) : _dioClient = dioClient ?? DioClient();

  String _todayClientDate() {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<DailyOverviewBundle> fetchOverview({String language = 'en', String? patientId, bool familyScope = false}) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.summaries,
        queryParameters: {
          'clientDate': _todayClientDate(),
          'lang': language,
          if (patientId != null && patientId.isNotEmpty) 'patientId': patientId,
          if (familyScope) 'scope': 'family',
        },
      );
      return DailyOverviewBundle.fromJson(Map<String, dynamic>.from(res.data as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<DailySummaryModel?> generateForDate(String dateKey, {String language = 'en'}) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.summariesGenerate,
        data: {
          'dateKey': dateKey,
          'clientDate': _todayClientDate(),
          'language': language,
        },
      );
      final data = res.data as Map<String, dynamic>;
      if (data['summary'] is Map<String, dynamic>) {
        return DailySummaryModel.fromJson(data['summary'] as Map<String, dynamic>);
      }
      return null;
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) return null;
      throw ApiException.fromDioException(e);
    }
  }
}
