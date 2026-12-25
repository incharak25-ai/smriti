import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/dio_client.dart';
import '../domain/memory_model.dart';

final memoryRepositoryProvider = Provider<MemoryRepository>((ref) {
  return MemoryRepository();
});

class MemoryRepository {
  final DioClient _dioClient;

  MemoryRepository({DioClient? dioClient}) : _dioClient = dioClient ?? DioClient();

  String _todayClientDate() {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<List<MemoryModel>> listMemories({
    String? category,
    String? personId,
    String? query,
    String? status,
    String? patientId,
    bool familyScope = false,
  }) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.memories,
        queryParameters: {
          if (category != null && category.isNotEmpty) 'category': category,
          if (personId != null && personId.isNotEmpty) 'personId': personId,
          if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
          if (status != null && status.isNotEmpty) 'status': status,
          if (patientId != null && patientId.isNotEmpty) 'patientId': patientId,
          if (familyScope) 'scope': 'family',
        },
      );
      final data = res.data as Map<String, dynamic>;
      final list = data['memories'] as List<dynamic>? ?? [];
      return list.map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map))).toList();
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<Map<String, dynamic>> searchHybrid({
    required String query,
    String? category,
    String? personId,
  }) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.memoriesSearch,
        queryParameters: {
          'q': query,
          'clientDate': _todayClientDate(),
          if (category != null && category.isNotEmpty) 'category': category,
          if (personId != null && personId.isNotEmpty) 'personId': personId,
        },
      );
      return Map<String, dynamic>.from(res.data as Map);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<void> createMemory({
    required String content,
    MemoryCategory category = MemoryCategory.conversations,
    String? personId,
    bool extractFromText = false,
    bool confirmExtractedPeople = false,
    bool isUncertain = false,
    bool sharedWithFamily = false,
    String language = 'en',
  }) async {
    try {
      await _dioClient.dio.post(
        ApiEndpoints.memories,
        data: {
          'content': content,
          'category': category.apiValue,
          if (personId != null && personId.isNotEmpty) 'personId': personId,
          'extractFromText': extractFromText,
          'confirmExtractedPeople': confirmExtractedPeople,
          'isUncertain': isUncertain,
          'sharedWithFamily': sharedWithFamily,
          'language': language,
          'clientDate': _todayClientDate(),
        },
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<MemoryModel> updateMemory(
    String id, {
    String? content,
    MemoryCategory? category,
    String? personId,
  }) async {
    try {
      final res = await _dioClient.dio.patch(
        ApiEndpoints.memoryById(id),
        data: {
          'content': ?content,
          if (category != null) 'category': category.apiValue,
          'personId': ?personId,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return MemoryModel.fromJson(Map<String, dynamic>.from(data['memory'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<MemoryModel> confirmMemory(String id, {String? correctedContent}) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.memoryConfirm(id),
        data: {
          'correctedContent': ?correctedContent,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return MemoryModel.fromJson(Map<String, dynamic>.from(data['memory'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<MemoryModel> toggleSharing(String id, bool sharedWithFamily) async {
    try {
      final res = await _dioClient.dio.patch(
        ApiEndpoints.memoryShare(id),
        data: {'sharedWithFamily': sharedWithFamily},
      );
      final data = res.data as Map<String, dynamic>;
      return MemoryModel.fromJson(Map<String, dynamic>.from(data['memory'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<void> deleteMemory(String id) async {
    try {
      await _dioClient.dio.delete(ApiEndpoints.memoryById(id));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }
}
