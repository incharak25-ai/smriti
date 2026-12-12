import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/network/api_endpoints.dart';
import '../domain/stories_repository.dart';
import '../domain/models/story_model.dart';
import '../domain/models/memory_photo_model.dart';
import 'initial_stories_data.dart';

class StoriesRepositoryImpl implements StoriesRepository {
  final DioClient _dioClient;

  StoriesRepositoryImpl({DioClient? dioClient})
      : _dioClient = dioClient ?? DioClient();

  // Scoped storage keys to ensure strict patient data isolation
  String _customStoriesKey(String? patientId) =>
      'smriti_user_stories_${patientId ?? 'default'}';
  String _pendingUploadsKey(String? patientId) =>
      'pending_photo_uploads_${patientId ?? 'default'}';
  String _spokenMemoriesKey(String storyId, String? patientId) =>
      'smriti_spoken_${patientId ?? 'default'}_$storyId';

  // Legacy global key for migration
  static const String _kLegacyCustomStoriesKey = 'smriti_user_stories';
  static const String _kLegacySpokenPrefix = 'smriti_story_memories_';

  @override
  Future<List<StoryModel>> getStories({
    String? patientId,
    bool isDemoPatient = true,
  }) async {
    // 1. Initialize story list: only demo patients receive demonstration stories
    final List<StoryModel> stories = isDemoPatient
        ? List<StoryModel>.from(kInitialStories)
        : <StoryModel>[];

    // 2. Load locally persisted custom stories for this specific patient
    try {
      final prefs = await SharedPreferences.getInstance();
      String? customJson = prefs.getString(_customStoriesKey(patientId));

      // Migration: if patient-specific storage is empty, check legacy global key
      if ((customJson == null || customJson.isEmpty) &&
          (patientId == 'pat-1' || isDemoPatient)) {
        customJson = prefs.getString(_kLegacyCustomStoriesKey);
      }

      if (customJson != null && customJson.isNotEmpty) {
        final List<dynamic> decoded = jsonDecode(customJson);
        final customStories = decoded
            .map((item) =>
                StoryModel.fromJson(Map<String, dynamic>.from(item as Map)))
            .toList();

        final existingIds = stories.map((s) => s.id).toSet();
        for (final cs in customStories) {
          if (!existingIds.contains(cs.id)) {
            // User-contributed stories are placed at the top
            stories.insert(0, cs.copyWith(isDemonstration: false));
            existingIds.add(cs.id);
          }
        }
      }
    } catch (e) {
      debugPrint('⚠️ Error reading locally cached stories: $e');
    }

    // 3. Sync with MongoDB backend memory bank photos if patientId is provided
    if (patientId != null && patientId.isNotEmpty) {
      try {
        final dbPhotos = await getFamilyPhotos(patientId: patientId);
        final existingIds = stories.map((s) => s.id).toSet();

        for (final p in dbPhotos) {
          final photoStoryId = 'db-photo-${p.id}';
          if (!existingIds.contains(photoStoryId) &&
              !existingIds.contains(p.id)) {
            final converted = StoryModel(
              id: photoStoryId,
              title: p.title.isNotEmpty ? p.title : 'Family Memory',
              year: p.year.isNotEmpty ? p.year : 'Heritage',
              location: p.location.isNotEmpty ? p.location : 'Assam',
              era: p.year.length >= 4 ? '${p.year.substring(0, 3)}0s' : 'Family',
              category: 'milestones',
              contributor: p.taggedName.isNotEmpty
                  ? '${p.taggedName} (${p.relation.isNotEmpty ? p.relation : 'Family'})'
                  : 'Family Member',
              coverImage: p.photoUrl,
              photoUrl: p.photoUrl,
              isOriginalPhotograph: true,
              isDemonstration: p.isDemonstration,
              fallbackEmoji: '📸',
              familyQuote: p.description.isNotEmpty
                  ? '"${p.description.length > 75 ? '${p.description.substring(0, 75)}...' : p.description}"'
                  : null,
              narrative: p.description.isNotEmpty
                  ? p.description
                  : (p.audioPrompt.isNotEmpty
                      ? p.audioPrompt
                      : 'A cherished family photograph of ${p.taggedName.isNotEmpty ? p.taggedName : 'our loved ones'}.'),
              reflectionPrompts: [
                p.audioPrompt.isNotEmpty
                    ? p.audioPrompt
                    : 'What do you remember most about this moment?',
                'Who was with you on that special day?'
              ],
              verifiedFacts: {
                'Contributor':
                    p.taggedName.isNotEmpty ? p.taggedName : 'Family Member',
                'Relationship': p.relation.isNotEmpty ? p.relation : 'Family',
                'Year': p.year,
                'Archival Status': p.isDemonstration
                    ? 'Sample Demonstration Photo'
                    : 'Verified Family Photo Archive',
              },
              linkedEnvironment: 'home',
            );
            stories.insert(0, converted);
            existingIds.add(photoStoryId);
          }
        }
      } catch (e) {
        debugPrint('⚠️ Could not sync MongoDB photos into stories: $e');
      }

      // 4. Trigger background sync for any pending offline uploads
      syncPendingUploads(patientId).ignore();
    }

    return stories;
  }

  @override
  Future<List<MemoryPhotoModel>> getFamilyPhotos({String? patientId}) async {
    if (patientId == null || patientId.isEmpty) {
      return _getDefaultFallbackPhotos();
    }

    try {
      final endpoint = ApiEndpoints.patientPhotos(patientId);
      final response = await _dioClient.dio.get(
        endpoint,
        options: Options(
          connectTimeout: const Duration(seconds: 3),
          receiveTimeout: const Duration(seconds: 3),
        ),
      );

      if (response.statusCode == 200 && response.data is List) {
        final list = (response.data as List)
            .map((item) => MemoryPhotoModel.fromJson(
                Map<String, dynamic>.from(item as Map)))
            .toList();

        if (list.isNotEmpty) {
          return list;
        }
      }
    } catch (e) {
      debugPrint('⚠️ Error fetching family photos from backend: $e');
    }

    // Fallback demonstration photos only for the seed persona
    if (patientId == 'pat-1' || patientId.toLowerCase().contains('ramesh')) {
      return _getDefaultFallbackPhotos();
    }

    return [];
  }

  @override
  Future<MemoryPhotoModel> addFamilyPhoto({
    required String patientId,
    required String photoUrl,
    required String title,
    String? taggedName,
    String? relation,
    String? year,
    String? location,
    String? description,
    String? audioPrompt,
    bool dpdpConsentGiven = true,
  }) async {
    final body = {
      'photoUrl': photoUrl,
      'title': title,
      'taggedName': taggedName ?? '',
      'relation': relation ?? '',
      'year': year ?? DateTime.now().year.toString(),
      'location': location ?? 'Assam',
      'description': description ?? '',
      'audioPrompt': audioPrompt ?? '',
      'dpdpConsentGiven': dpdpConsentGiven,
      'dpdpConsentText':
          'I confirm I have consent to upload this photo and understand it will be used within Smriti to support cognitive care, per the Privacy Policy.',
    };

    final endpoint = ApiEndpoints.patientPhotos(patientId);
    final response = await _dioClient.dio.post(
      endpoint,
      data: body,
      options: Options(
        connectTimeout: const Duration(seconds: 15),
        sendTimeout: const Duration(seconds: 30),
      ),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      return MemoryPhotoModel.fromJson(
          Map<String, dynamic>.from(response.data as Map));
    } else {
      throw Exception('Failed to upload memory photo: ${response.statusCode}');
    }
  }

  @override
  Future<void> deleteFamilyPhoto({
    required String patientId,
    required String photoId,
  }) async {
    final endpoint = '${ApiEndpoints.patientPhotos(patientId)}/$photoId';
    try {
      await _dioClient.dio.delete(
        endpoint,
        options: Options(connectTimeout: const Duration(seconds: 3)),
      );
    } catch (e) {
      debugPrint('⚠️ Remote photo deletion warning: $e');
    }
  }

  @override
  Future<void> saveCustomStory(StoryModel story, {String? patientId}) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = _customStoriesKey(patientId);
      final customJson = prefs.getString(key);
      List<dynamic> list = [];
      if (customJson != null && customJson.isNotEmpty) {
        list = jsonDecode(customJson) as List<dynamic>;
      }

      // Check if already exists to avoid duplicates
      list.removeWhere((item) => (item['id'] ?? '').toString() == story.id);
      list.insert(0, story.toJson());
      await prefs.setString(key, jsonEncode(list));

      // Attempt to sync photo to MongoDB backend
      if (patientId != null &&
          patientId.isNotEmpty &&
          story.photoUrl != null &&
          story.photoUrl!.isNotEmpty) {
        try {
          await addFamilyPhoto(
            patientId: patientId,
            photoUrl: story.photoUrl!,
            title: story.title,
            taggedName: story.contributor,
            relation: 'Family',
            year: story.year,
            location: story.location,
            description: story.narrative,
            audioPrompt: story.reflectionPrompts.isNotEmpty
                ? story.reflectionPrompts.first
                : story.title,
            dpdpConsentGiven: true,
          );
        } catch (apiErr) {
          debugPrint(
              '⚠️ Enqueuing photo upload for offline sync: $apiErr');
          // Enqueue for offline sync
          await _enqueueOfflineUpload(
            patientId: patientId,
            photoUrl: story.photoUrl!,
            title: story.title,
            taggedName: story.contributor,
            relation: 'Family',
            year: story.year,
            location: story.location,
            description: story.narrative,
            audioPrompt: story.reflectionPrompts.isNotEmpty
                ? story.reflectionPrompts.first
                : story.title,
          );
        }
      }
    } catch (e) {
      debugPrint('⚠️ Error saving custom story: $e');
    }
  }

  Future<void> _enqueueOfflineUpload({
    required String patientId,
    required String photoUrl,
    required String title,
    String? taggedName,
    String? relation,
    String? year,
    String? location,
    String? description,
    String? audioPrompt,
  }) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = _pendingUploadsKey(patientId);
      final raw = prefs.getString(key);
      List<dynamic> queue = [];
      if (raw != null && raw.isNotEmpty) {
        queue = jsonDecode(raw) as List<dynamic>;
      }

      queue.add({
        'photoUrl': photoUrl,
        'title': title,
        'taggedName': taggedName ?? '',
        'relation': relation ?? 'Family',
        'year': year ?? DateTime.now().year.toString(),
        'location': location ?? 'Assam',
        'description': description ?? '',
        'audioPrompt': audioPrompt ?? '',
        'timestamp': DateTime.now().toIso8601String(),
      });

      await prefs.setString(key, jsonEncode(queue));
      debugPrint('💾 Queued offline photo upload for patient $patientId (queue size: ${queue.length})');
    } catch (e) {
      debugPrint('⚠️ Failed to enqueue offline upload: $e');
    }
  }

  @override
  Future<int> syncPendingUploads(String? patientId) async {
    if (patientId == null || patientId.isEmpty) return 0;

    try {
      final prefs = await SharedPreferences.getInstance();
      final key = _pendingUploadsKey(patientId);
      final raw = prefs.getString(key);
      if (raw == null || raw.isEmpty) return 0;

      final List<dynamic> queue = jsonDecode(raw) as List<dynamic>;
      if (queue.isEmpty) return 0;

      final List<dynamic> remaining = [];
      int syncedCount = 0;

      for (final item in queue) {
        final map = Map<String, dynamic>.from(item as Map);
        try {
          await addFamilyPhoto(
            patientId: patientId,
            photoUrl: map['photoUrl'] ?? '',
            title: map['title'] ?? 'Family Memory',
            taggedName: map['taggedName'],
            relation: map['relation'],
            year: map['year'],
            location: map['location'],
            description: map['description'],
            audioPrompt: map['audioPrompt'],
            dpdpConsentGiven: true,
          );
          syncedCount++;
        } catch (_) {
          remaining.add(item);
        }
      }

      await prefs.setString(key, jsonEncode(remaining));
      if (syncedCount > 0) {
        debugPrint('✅ Synced $syncedCount pending photo uploads to backend. Remaining: ${remaining.length}');
      }
      return syncedCount;
    } catch (e) {
      debugPrint('⚠️ Error during syncPendingUploads: $e');
      return 0;
    }
  }

  @override
  Future<void> deleteStory(
    String storyId, {
    String? patientId,
    String? backendPhotoId,
  }) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = _customStoriesKey(patientId);
      final customJson = prefs.getString(key);
      if (customJson != null && customJson.isNotEmpty) {
        List<dynamic> list = jsonDecode(customJson) as List<dynamic>;
        list.removeWhere((item) => (item['id'] ?? '').toString() == storyId);
        await prefs.setString(key, jsonEncode(list));
      }

      // Also clean up from pending upload queue if queued
      final queueKey = _pendingUploadsKey(patientId);
      final queueRaw = prefs.getString(queueKey);
      if (queueRaw != null && queueRaw.isNotEmpty) {
        List<dynamic> queue = jsonDecode(queueRaw) as List<dynamic>;
        queue.removeWhere((item) => (item['id'] ?? '').toString() == storyId);
        await prefs.setString(queueKey, jsonEncode(queue));
      }

      // If this story is backed by a MongoDB photo, delete from backend
      final photoIdToDelete = backendPhotoId ??
          (storyId.startsWith('db-photo-')
              ? storyId.replaceFirst('db-photo-', '')
              : null);

      if (photoIdToDelete != null &&
          patientId != null &&
          patientId.isNotEmpty) {
        await deleteFamilyPhoto(
          patientId: patientId,
          photoId: photoIdToDelete,
        );
      }
    } catch (e) {
      debugPrint('⚠️ Error deleting story: $e');
    }
  }

  @override
  Future<List<Map<String, dynamic>>> getSpokenMemories(
    String storyId, {
    String? patientId,
  }) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = _spokenMemoriesKey(storyId, patientId);
      String? raw = prefs.getString(key);
      if (raw == null || raw.isEmpty) {
        raw = prefs.getString('$_kLegacySpokenPrefix$storyId');
      }
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw) as List;
        return decoded
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
      }
    } catch (e) {
      debugPrint('⚠️ Error reading spoken memories: $e');
    }
    return [];
  }

  @override
  Future<void> saveSpokenMemory({
    required String storyId,
    required String text,
    required String promptRef,
    String? patientId,
  }) async {
    try {
      final existing =
          await getSpokenMemories(storyId, patientId: patientId);
      final entry = {
        'id': DateTime.now().millisecondsSinceEpoch.toString(),
        'text': text,
        'timestamp': DateTime.now().toLocal().toString().split(' ')[0],
        'promptRef': promptRef,
      };

      existing.insert(0, entry);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(
        _spokenMemoriesKey(storyId, patientId),
        jsonEncode(existing),
      );
    } catch (e) {
      debugPrint('⚠️ Error saving spoken memory: $e');
    }
  }

  List<MemoryPhotoModel> _getDefaultFallbackPhotos() {
    return [
      MemoryPhotoModel(
        id: 'fam-1',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/daughter_priya.jpg',
        title: 'Your daughter Priya',
        taggedName: 'Priya Sharma',
        relation: 'Daughter',
        year: '2023',
        location: 'Jorhat Tea Estate, Assam',
        description:
            'Priya wearing traditional Assamese Muga silk Mekhela Sador on the tea garden porch.',
        audioPrompt:
            'This is your daughter Priya smiling warmly on the tea garden porch in Jorhat.',
        isDemonstration: true,
        createdAt: DateTime(2023, 4, 15),
      ),
      MemoryPhotoModel(
        id: 'fam-2',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/grandson_arjun.png',
        title: 'Your grandson Arjun',
        taggedName: 'Arjun Sharma',
        relation: 'Grandson (Age 8)',
        year: '2023',
        location: 'Umiam Lake Picnic, Shillong',
        description:
            'Arjun smiling warmly in his warm winter shawl beside his grandparents during the Shillong trip.',
        audioPrompt:
            'This is your beloved 8-year-old grandson Arjun smiling warmly beside you at Umiam Lake.',
        isDemonstration: true,
        createdAt: DateTime(2023, 6, 20),
      ),
      MemoryPhotoModel(
        id: 'fam-3',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/wife_sunita.png',
        title: 'Wife Sunita tending Garden',
        taggedName: 'Sunita Sharma',
        relation: 'Wife',
        year: '2021',
        location: 'Courtyard Garden, Guwahati',
        description:
            'Sunita caring for blooming marigolds and orchids in traditional Mekhela Sador.',
        audioPrompt:
            'This is your beloved wife Sunita tending fresh flowers in your home courtyard.',
        isDemonstration: true,
        createdAt: DateTime(2021, 11, 10),
      ),
      MemoryPhotoModel(
        id: 'fam-4',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/ramesh_bihu.png',
        title: 'Magh Bihu Celebration',
        taggedName: 'Ramesh Sharma',
        relation: 'Family Gathering',
        year: '2022',
        location: 'Rural Assam Village',
        description:
            'Ramesh standing proudly before the traditional Bhelaghar harvest celebration.',
        audioPrompt:
            'This is the festive Magh Bihu morning beside the harvest Bhelaghar.',
        isDemonstration: true,
        createdAt: DateTime(2022, 1, 14),
      ),
      MemoryPhotoModel(
        id: 'fam-5',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/family_umiam_lake.png',
        title: 'Shillong Family Trip at Umiam Lake',
        taggedName: 'Family Holiday',
        relation: 'Family Holiday',
        year: '2022',
        location: 'Umiam Lake Viewpoint, Shillong',
        description:
            'The entire family together enjoying the autumn breeze overlooking Umiam Lake.',
        audioPrompt:
            'Here is the whole family gathered at the Umiam Lake viewpoint in Shillong.',
        isDemonstration: true,
        createdAt: DateTime(2022, 10, 5),
      ),
    ];
  }
}
