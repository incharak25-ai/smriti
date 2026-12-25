import 'dart:convert';
import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app_config.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/dio_client.dart';

final conversationRepositoryProvider = Provider<ConversationRepository>((ref) {
  return ConversationRepository();
});

class ConversationUploadResult {
  final String conversationId;
  final String transcript;
  final String aiSummary;
  final String? mediaUrl;
  final int extractedMemoryCount;
  final bool needsPersonConfirmation;
  final Map<String, dynamic>? pendingPersonConfirmation;
  final String memoryReminder;

  const ConversationUploadResult({
    required this.conversationId,
    required this.transcript,
    required this.aiSummary,
    this.mediaUrl,
    this.extractedMemoryCount = 0,
    this.needsPersonConfirmation = false,
    this.pendingPersonConfirmation,
    this.memoryReminder = '',
  });
}

class ConversationRepository {
  final DioClient _dioClient;

  ConversationRepository({DioClient? dioClient}) : _dioClient = dioClient ?? DioClient();

  String _todayClientDate() {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<List<Map<String, dynamic>>> listConversations({String? personId}) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.conversations,
        queryParameters: {
          if (personId != null && personId.isNotEmpty) 'personId': personId,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return (data['conversations'] as List<dynamic>? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<ConversationUploadResult> uploadConversation({
    required String title,
    required String mediaType, // 'audio' | 'video' | 'text'
    String? filePath,
    String? mediaMimeType,
    String transcript = '',
    int durationSeconds = 0,
    String language = 'en',
    String? personId,
    bool recordingConsentGiven = true,
    bool speakerIdConsentGiven = false,
    bool sharedWithFamily = false,
  }) async {
    try {
      String? mediaData;
      if (filePath != null && filePath.isNotEmpty && File(filePath).existsSync()) {
        final bytes = await File(filePath).readAsBytes();
        final mime = mediaMimeType ?? (mediaType == 'video' ? 'video/mp4' : 'audio/m4a');
        mediaData = 'data:$mime;base64,${base64Encode(bytes)}';
      }

      final res = await _dioClient.dio.post(
        ApiEndpoints.conversations,
        options: Options(receiveTimeout: AppConfig.aiTimeout, sendTimeout: AppConfig.aiTimeout),
        data: {
          'title': title,
          'mediaType': mediaType,
          'mediaData': ?mediaData,
          'mediaMimeType': ?mediaMimeType,
          'durationSeconds': durationSeconds,
          'transcript': transcript,
          'language': language,
          if (personId != null && personId.isNotEmpty) 'personId': personId,
          'recordingConsentGiven': recordingConsentGiven,
          'speakerIdConsentGiven': speakerIdConsentGiven,
          'sharedWithFamily': sharedWithFamily,
          'clientDate': _todayClientDate(),
        },
      );

      final data = res.data as Map<String, dynamic>;
      final conv = Map<String, dynamic>.from(data['conversation'] as Map);
      final memories = data['extractedMemories'] as List<dynamic>? ?? [];
      return ConversationUploadResult(
        conversationId: (conv['_id'] ?? '').toString(),
        transcript: (conv['transcript'] ?? '').toString(),
        aiSummary: (conv['aiSummary'] ?? '').toString(),
        mediaUrl: conv['mediaUrl']?.toString(),
        extractedMemoryCount: memories.length,
        needsPersonConfirmation: data['needsPersonConfirmation'] == true,
        pendingPersonConfirmation: data['pendingPersonConfirmation'] is Map
            ? Map<String, dynamic>.from(data['pendingPersonConfirmation'] as Map)
            : null,
        memoryReminder: (data['memoryReminder'] ?? '').toString(),
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<Map<String, dynamic>> confirmConversationPerson({
    required String conversationId,
    String? personId,
    String? name,
    String? relationship,
    String? location,
    String? occupation,
    String? familyDetails,
  }) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.conversationConfirmPerson(conversationId),
        data: {
          if (personId != null && personId.isNotEmpty) 'personId': personId,
          'name': ?name,
          'relationship': ?relationship,
          'location': ?location,
          'occupation': ?occupation,
          'familyDetails': ?familyDetails,
        },
      );
      return Map<String, dynamic>.from(res.data as Map);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }
}
