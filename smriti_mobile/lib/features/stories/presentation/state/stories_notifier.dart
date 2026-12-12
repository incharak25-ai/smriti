import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/models/story_model.dart';
import '../../domain/models/memory_photo_model.dart';
import '../../domain/stories_repository.dart';
import '../../data/stories_repository_impl.dart';
import 'audio_narration_service.dart';

final storiesRepositoryProvider = Provider<StoriesRepository>((ref) {
  return StoriesRepositoryImpl();
});

final audioNarrationServiceProvider = Provider<AudioNarrationService>((ref) {
  final service = AudioNarrationService();
  ref.onDispose(() => service.dispose());
  return service;
});

class StoriesState {
  final List<StoryModel> stories;
  final List<MemoryPhotoModel> familyPhotos;
  final bool isLoading;
  final String selectedFilter;
  final String viewMode; // 'theater' | 'timeline' | 'gallery'
  final String? errorMessage;

  const StoriesState({
    this.stories = const [],
    this.familyPhotos = const [],
    this.isLoading = false,
    this.selectedFilter = 'all',
    this.viewMode = 'theater',
    this.errorMessage,
  });

  List<StoryModel> get filteredStories {
    if (selectedFilter == 'all') return stories;
    return stories.where((s) => s.category == selectedFilter).toList();
  }

  StoriesState copyWith({
    List<StoryModel>? stories,
    List<MemoryPhotoModel>? familyPhotos,
    bool? isLoading,
    String? selectedFilter,
    String? viewMode,
    String? errorMessage,
  }) {
    return StoriesState(
      stories: stories ?? this.stories,
      familyPhotos: familyPhotos ?? this.familyPhotos,
      isLoading: isLoading ?? this.isLoading,
      selectedFilter: selectedFilter ?? this.selectedFilter,
      viewMode: viewMode ?? this.viewMode,
      errorMessage: errorMessage,
    );
  }
}

class StoriesNotifier extends StateNotifier<StoriesState> {
  final StoriesRepository _repository;

  StoriesNotifier(this._repository) : super(const StoriesState());

  Future<void> loadStoriesAndPhotos({
    String? patientId,
    bool isDemoPatient = true,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);

    try {
      final stories = await _repository.getStories(
        patientId: patientId,
        isDemoPatient: isDemoPatient,
      );
      final photos = await _repository.getFamilyPhotos(patientId: patientId);

      state = state.copyWith(
        stories: stories,
        familyPhotos: photos,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load stories: $e',
      );
    }
  }

  void setFilter(String filter) {
    state = state.copyWith(selectedFilter: filter);
  }

  void setViewMode(String mode) {
    state = state.copyWith(viewMode: mode);
  }

  Future<void> addCustomStory(StoryModel newStory, {String? patientId}) async {
    final updated = [newStory, ...state.stories];
    state = state.copyWith(stories: updated);
    await _repository.saveCustomStory(newStory, patientId: patientId);
    // Refresh photos if it had a photo
    if (newStory.photoUrl != null && newStory.photoUrl!.isNotEmpty) {
      final photos = await _repository.getFamilyPhotos(patientId: patientId);
      state = state.copyWith(familyPhotos: photos);
    }
  }

  Future<MemoryPhotoModel?> uploadFamilyPhoto({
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
      final photo = await _repository.addFamilyPhoto(
        patientId: patientId,
        photoUrl: photoUrl,
        title: title,
        taggedName: taggedName,
        relation: relation,
        year: year,
        location: location,
        description: description,
        audioPrompt: audioPrompt,
        dpdpConsentGiven: true,
      );

      final updatedPhotos = [photo, ...state.familyPhotos];
      state = state.copyWith(familyPhotos: updatedPhotos);

      // Also reload stories so the new photo is visible as a memory story
      await loadStoriesAndPhotos(patientId: patientId);
      return photo;
    } catch (e) {
      state = state.copyWith(errorMessage: 'Photo upload error: $e');
      return null;
    }
  }

  Future<void> deleteFamilyPhoto({
    required String patientId,
    required String photoId,
  }) async {
    try {
      await _repository.deleteFamilyPhoto(patientId: patientId, photoId: photoId);
      final updatedPhotos = state.familyPhotos.where((p) => p.id != photoId).toList();
      // Also remove any corresponding story
      final updatedStories = state.stories.where((s) => s.id != 'db-photo-$photoId' && s.id != photoId).toList();
      state = state.copyWith(familyPhotos: updatedPhotos, stories: updatedStories);
    } catch (e) {
      state = state.copyWith(errorMessage: 'Delete photo error: $e');
    }
  }

  Future<void> deleteStory(
    String storyId, {
    String? patientId,
    String? backendPhotoId,
  }) async {
    try {
      await _repository.deleteStory(
        storyId,
        patientId: patientId,
        backendPhotoId: backendPhotoId,
      );

      final photoId = backendPhotoId ??
          (storyId.startsWith('db-photo-')
              ? storyId.replaceFirst('db-photo-', '')
              : null);

      final updatedStories =
          state.stories.where((s) => s.id != storyId).toList();
      final updatedPhotos = photoId != null
          ? state.familyPhotos.where((p) => p.id != photoId).toList()
          : state.familyPhotos;

      state = state.copyWith(
        stories: updatedStories,
        familyPhotos: updatedPhotos,
      );
    } catch (e) {
      state = state.copyWith(errorMessage: 'Delete story error: $e');
    }
  }

  void clearState() {
    state = const StoriesState();
  }

  Future<void> recordSpokenMemory({
    required String storyId,
    required String text,
    required String promptRef,
  }) async {
    await _repository.saveSpokenMemory(
      storyId: storyId,
      text: text,
      promptRef: promptRef,
    );
  }
}

final storiesNotifierProvider =
    StateNotifierProvider<StoriesNotifier, StoriesState>((ref) {
  final repo = ref.watch(storiesRepositoryProvider);
  return StoriesNotifier(repo);
});
