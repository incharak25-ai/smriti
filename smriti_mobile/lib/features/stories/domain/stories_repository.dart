import 'models/story_model.dart';
import 'models/memory_photo_model.dart';

abstract class StoriesRepository {
  Future<List<StoryModel>> getStories({String? patientId, bool isDemoPatient = true});
  Future<List<MemoryPhotoModel>> getFamilyPhotos({String? patientId});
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
  });
  Future<void> deleteFamilyPhoto({
    required String patientId,
    required String photoId,
  });
  Future<void> saveCustomStory(StoryModel story, {String? patientId});
  Future<void> deleteStory(String storyId, {String? patientId, String? backendPhotoId});
  Future<int> syncPendingUploads(String? patientId);
  Future<List<Map<String, dynamic>>> getSpokenMemories(String storyId, {String? patientId});
  Future<void> saveSpokenMemory({
    required String storyId,
    required String text,
    required String promptRef,
    String? patientId,
  });
}
