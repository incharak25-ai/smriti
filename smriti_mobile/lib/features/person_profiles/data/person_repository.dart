import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/dio_client.dart';
import '../../memory_bank/domain/memory_model.dart';
import '../domain/person_model.dart';

final personRepositoryProvider = Provider<PersonRepository>((ref) {
  return PersonRepository();
});

class PersonDetailBundle {
  final PersonModel person;
  final List<MemoryModel> memories;
  final List<Map<String, dynamic>> conversations;
  final String memoryReminder;

  const PersonDetailBundle({
    required this.person,
    this.memories = const [],
    this.conversations = const [],
    this.memoryReminder = '',
  });
}

class FaceMatchCandidate {
  final PersonModel person;
  final double confidence;

  const FaceMatchCandidate({
    required this.person,
    required this.confidence,
  });
}

class FaceRecognitionResult {
  final String matchStatus; // 'matched' | 'uncertain' | 'unrecognized'
  final double confidence;
  final PersonModel? person;
  final String memoryReminder;
  final List<MemoryModel> recentMemories;
  final List<Map<String, dynamic>> recentConversations;
  final List<FaceMatchCandidate> candidates;

  const FaceRecognitionResult({
    required this.matchStatus,
    this.confidence = 0.0,
    this.person,
    this.memoryReminder = '',
    this.recentMemories = const [],
    this.recentConversations = const [],
    this.candidates = const [],
  });

  bool get isMatched => matchStatus == 'matched' && person != null;
  bool get isUncertain => matchStatus == 'uncertain' && person != null;
}

class PersonRepository {
  final DioClient _dioClient;

  PersonRepository({DioClient? dioClient}) : _dioClient = dioClient ?? DioClient();

  Future<List<PersonModel>> listPersons({String query = '', String? patientId}) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.persons,
        queryParameters: {
          if (query.trim().isNotEmpty) 'q': query.trim(),
          if (patientId != null && patientId.isNotEmpty) 'patientId': patientId,
        },
      );
      final data = res.data as Map<String, dynamic>;
      final list = (data['persons'] as List<dynamic>? ?? []);
      return list.map((e) => PersonModel.fromJson(Map<String, dynamic>.from(e as Map))).toList();
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonModel> createPerson({
    required String name,
    String relationship = '',
    String location = '',
    String occupation = '',
    String familyDetails = '',
    String contactPhone = '',
    String notes = '',
    bool voicePrintConsent = false,
    String speakerLabel = '',
    List<double>? faceEmbedding,
    bool faceRecognitionConsent = false,
  }) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.persons,
        data: {
          'name': name,
          'relationship': relationship,
          'location': location,
          'occupation': occupation,
          'familyDetails': familyDetails,
          'contactPhone': contactPhone,
          'notes': notes,
          'voicePrintConsent': voicePrintConsent,
          'speakerLabel': voicePrintConsent ? speakerLabel : '',
          if (faceRecognitionConsent && faceEmbedding != null && faceEmbedding.isNotEmpty) ...{
            'faceRecognitionConsent': true,
            'faceEmbedding': faceEmbedding,
            'identificationSource': 'face_recognized',
          },
        },
      );
      final data = res.data as Map<String, dynamic>;
      return PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonModel> updatePerson(String personId, Map<String, dynamic> updates) async {
    try {
      final res = await _dioClient.dio.patch(
        ApiEndpoints.personById(personId),
        data: updates,
      );
      final data = res.data as Map<String, dynamic>;
      return PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonDetailBundle> getPersonDetails(String personId, {String? patientId}) async {
    try {
      final res = await _dioClient.dio.get(
        ApiEndpoints.personById(personId),
        queryParameters: {
          if (patientId != null && patientId.isNotEmpty) 'patientId': patientId,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return PersonDetailBundle(
        person: PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map)),
        memories: (data['memories'] as List<dynamic>? ?? [])
            .map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        conversations: (data['conversations'] as List<dynamic>? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList(),
        memoryReminder: (data['memoryReminder'] ?? '').toString(),
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<void> deletePerson(String personId) async {
    try {
      await _dioClient.dio.delete(ApiEndpoints.personById(personId));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonDetailBundle> mergePersons(String primaryId, String duplicateId) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.personsMerge,
        data: {
          'primaryPersonId': primaryId,
          'duplicatePersonId': duplicateId,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return PersonDetailBundle(
        person: PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map)),
        memories: (data['memories'] as List<dynamic>? ?? [])
            .map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        conversations: (data['conversations'] as List<dynamic>? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList(),
        memoryReminder: (data['memoryReminder'] ?? '').toString(),
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<FaceRecognitionResult> recognizeFace(List<double> embedding) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.personsRecognizeFace,
        data: {'embedding': embedding},
      );
      final data = res.data as Map<String, dynamic>;
      final rawPerson = data['person'];
      final rawCandidates = data['candidates'] as List<dynamic>? ?? const [];

      return FaceRecognitionResult(
        matchStatus: (data['matchStatus'] ?? 'unrecognized').toString(),
        confidence: (data['confidence'] as num?)?.toDouble() ?? 0.0,
        person: rawPerson is Map
            ? PersonModel.fromJson(Map<String, dynamic>.from(rawPerson))
            : null,
        memoryReminder: (data['memoryReminder'] ?? '').toString(),
        recentMemories: (data['recentMemories'] as List<dynamic>? ?? [])
            .map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        recentConversations: (data['recentConversations'] as List<dynamic>? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList(),
        candidates: rawCandidates
            .whereType<Map>()
            .map((c) => FaceMatchCandidate(
                  person: PersonModel.fromJson(Map<String, dynamic>.from(c['person'] as Map)),
                  confidence: (c['confidence'] as num?)?.toDouble() ?? 0.0,
                ))
            .toList(),
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonDetailBundle> enrollFace(
    String personId,
    List<double> embedding, {
    bool consent = true,
  }) async {
    try {
      final res = await _dioClient.dio.post(
        ApiEndpoints.personEnrollFace(personId),
        data: {
          'embedding': embedding,
          'faceRecognitionConsent': consent,
        },
      );
      final data = res.data as Map<String, dynamic>;
      return PersonDetailBundle(
        person: PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map)),
        memories: (data['memories'] as List<dynamic>? ?? [])
            .map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        conversations: (data['conversations'] as List<dynamic>? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList(),
        memoryReminder: (data['memoryReminder'] ?? '').toString(),
      );
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<PersonModel> revokeFaceData(String personId) async {
    try {
      final res = await _dioClient.dio.delete(ApiEndpoints.personFace(personId));
      final data = res.data as Map<String, dynamic>;
      return PersonModel.fromJson(Map<String, dynamic>.from(data['person'] as Map));
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }
}
