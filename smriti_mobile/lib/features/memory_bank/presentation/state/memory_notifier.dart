import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/memory_repository.dart';
import '../../domain/memory_model.dart';

class MemoryBankState {
  final bool isLoading;
  final String? error;
  final List<MemoryModel> memories;
  final MemoryCategory? selectedCategory;
  final String searchQuery;

  const MemoryBankState({
    this.isLoading = false,
    this.error,
    this.memories = const [],
    this.selectedCategory,
    this.searchQuery = '',
  });

  MemoryBankState copyWith({
    bool? isLoading,
    String? error,
    List<MemoryModel>? memories,
    MemoryCategory? selectedCategory,
    bool clearCategory = false,
    String? searchQuery,
  }) {
    return MemoryBankState(
      isLoading: isLoading ?? this.isLoading,
      error: error,
      memories: memories ?? this.memories,
      selectedCategory: clearCategory ? null : (selectedCategory ?? this.selectedCategory),
      searchQuery: searchQuery ?? this.searchQuery,
    );
  }
}

final memoryNotifierProvider = StateNotifierProvider<MemoryNotifier, MemoryBankState>((ref) {
  return MemoryNotifier(ref.watch(memoryRepositoryProvider));
});

class MemoryNotifier extends StateNotifier<MemoryBankState> {
  final MemoryRepository _repo;

  MemoryNotifier(this._repo) : super(const MemoryBankState());

  Future<void> loadMemories({MemoryCategory? category, bool clearCategory = false, String? query}) async {
    final activeCategory = clearCategory ? null : (category ?? state.selectedCategory);
    final activeQuery = query ?? state.searchQuery;
    state = state.copyWith(
      isLoading: true,
      error: null,
      selectedCategory: activeCategory,
      clearCategory: clearCategory,
      searchQuery: activeQuery,
    );
    try {
      final list = await _repo.listMemories(
        category: activeCategory?.apiValue,
        query: activeQuery,
      );
      if (mounted) state = state.copyWith(isLoading: false, memories: list);
    } catch (e) {
      if (mounted) state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> addMemory({
    required String content,
    MemoryCategory category = MemoryCategory.conversations,
    String? personId,
    bool extractFromText = false,
    bool confirmExtractedPeople = false,
    bool isUncertain = false,
    bool sharedWithFamily = false,
    String language = 'en',
  }) async {
    await _repo.createMemory(
      content: content,
      category: category,
      personId: personId,
      extractFromText: extractFromText,
      confirmExtractedPeople: confirmExtractedPeople,
      isUncertain: isUncertain,
      sharedWithFamily: sharedWithFamily,
      language: language,
    );
    await loadMemories();
  }

  Future<void> editMemory(String id, String newContent, {MemoryCategory? category}) async {
    await _repo.updateMemory(id, content: newContent, category: category);
    await loadMemories();
  }

  Future<void> confirmMemory(String id) async {
    await _repo.confirmMemory(id);
    await loadMemories();
  }

  Future<void> toggleShare(String id, bool nextShared) async {
    await _repo.toggleSharing(id, nextShared);
    await loadMemories();
  }

  Future<void> deleteMemory(String id) async {
    await _repo.deleteMemory(id);
    await loadMemories();
  }
}
