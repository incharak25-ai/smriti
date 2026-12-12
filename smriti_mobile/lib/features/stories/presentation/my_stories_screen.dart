import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../authentication/presentation/state/auth_notifier.dart';
import '../../living_world/presentation/state/living_world_notifier.dart';
import '../domain/models/story_model.dart';
import '../domain/models/memory_photo_model.dart';
import 'state/stories_notifier.dart';
import 'widgets/story_card.dart';
import 'widgets/memory_timeline_view.dart';
import 'widgets/family_photo_gallery_view.dart';
import 'memory_studio_upload_sheet.dart';
import 'story_viewer_screen.dart';

class MyStoriesScreen extends ConsumerStatefulWidget {
  const MyStoriesScreen({super.key});

  @override
  ConsumerState<MyStoriesScreen> createState() => _MyStoriesScreenState();
}

class _MyStoriesScreenState extends ConsumerState<MyStoriesScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final patient = ref.read(authNotifierProvider).patient;
      final isDemo = patient?.isDemoSeed == true ||
          (patient?.id == 'pat-1') ||
          (patient?.name.toLowerCase().contains('ramesh') ?? false);
      ref.read(storiesNotifierProvider.notifier).loadStoriesAndPhotos(
            patientId: patient?.id ?? 'pat-1',
            isDemoPatient: isDemo,
          );
    });
  }

  void _openUploadSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      isDismissible: false,
      enableDrag: false,
      backgroundColor: Colors.transparent,
      builder: (_) => const MemoryStudioUploadSheet(),
    );
  }

  void _openStoryViewer(StoryModel story) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => StoryViewerScreen(story: story),
      ),
    );
  }

  void _confirmDeletePhoto(MemoryPhotoModel photo) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.ivoryLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text(
          'Delete Family Photo?',
          style: TextStyle(
            fontFamily: 'serif',
            fontWeight: FontWeight.bold,
            color: AppColors.espresso,
          ),
        ),
        content: const Text(
          'Are you sure you want to delete this photograph from your family memory bank? This action cannot be undone.',
          style: TextStyle(color: AppColors.brownMuted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel', style: TextStyle(color: AppColors.brownMuted)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFC62828),
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              Navigator.pop(ctx);
              final patient = ref.read(authNotifierProvider).patient;
              await ref.read(storiesNotifierProvider.notifier).deleteFamilyPhoto(
                    patientId: patient?.id ?? 'pat-1',
                    photoId: photo.id,
                  );
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    backgroundColor: AppColors.forestGreen,
                    content: Text('Family photo deleted successfully.'),
                  ),
                );
              }
            },
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  void _showPhotoDetailsModal(MemoryPhotoModel photo) {
    showDialog(
      context: context,
      builder: (_) => Dialog(
        backgroundColor: AppColors.ivoryLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        clipBehavior: Clip.antiAlias,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Photo Image Stage
              Stack(
                alignment: Alignment.topRight,
                children: [
                  AspectRatio(
                    aspectRatio: 4 / 3,
                    child: _buildPhotoThumbnail(photo.photoUrl),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8),
                    child: IconButton.filled(
                      style: IconButton.styleFrom(
                        backgroundColor: Colors.black.withValues(alpha: 0.6),
                      ),
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close_rounded, color: Colors.white, size: 20),
                    ),
                  ),
                ],
              ),

              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                          decoration: BoxDecoration(
                            color: AppColors.ivoryCard,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: AppColors.ivoryBorder),
                          ),
                          child: Text(
                            '${photo.year} • ${photo.location}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.brownMuted,
                            ),
                          ),
                        ),
                        if (photo.relation.isNotEmpty)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFDF6F0),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: const Color(0xFFB5502E).withValues(alpha: 0.3),
                              ),
                            ),
                            child: Text(
                              photo.relation,
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFFB5502E),
                              ),
                            ),
                          ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                          decoration: BoxDecoration(
                            color: photo.isDemonstration
                                ? const Color(0xFFFFF8E1)
                                : const Color(0xFFE8F5E9),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: photo.isDemonstration
                                  ? const Color(0xFFFFD54F)
                                  : const Color(0xFFA5D6A7),
                            ),
                          ),
                          child: Text(
                            photo.isDemonstration
                                ? 'Sample Demonstration Photo'
                                : 'Verified Family Archive',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: photo.isDemonstration
                                  ? const Color(0xFFE65100)
                                  : const Color(0xFF2E7D32),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    Text(
                      photo.title,
                      style: const TextStyle(
                        fontFamily: 'serif',
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: AppColors.espresso,
                      ),
                    ),
                    const SizedBox(height: 8),

                    Text(
                      photo.description.isNotEmpty
                          ? photo.description
                          : photo.audioPrompt,
                      style: const TextStyle(
                        fontSize: 13,
                        color: AppColors.brownMuted,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Listen Audio Button
                    ElevatedButton.icon(
                      onPressed: () {
                        final text = '${photo.title}. ${photo.description.isNotEmpty ? photo.description : photo.audioPrompt}';
                        ref.read(audioNarrationServiceProvider).speak(text);
                        Navigator.pop(context);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF2C5AA0),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      icon: const Icon(Icons.volume_up_rounded, size: 20),
                      label: const Text(
                        'Listen to Family Story',
                        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                      ),
                    ),

                    if (!photo.isDemonstration) ...[
                      const SizedBox(height: 12),
                      Center(
                        child: TextButton.icon(
                          onPressed: () {
                            Navigator.pop(context);
                            _confirmDeletePhoto(photo);
                          },
                          icon: const Icon(
                            Icons.delete_outline_rounded,
                            color: Color(0xFFC62828),
                            size: 18,
                          ),
                          label: const Text(
                            'Delete from Family Bank',
                            style: TextStyle(
                              color: Color(0xFFC62828),
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPhotoThumbnail(String path) {
    if (path.startsWith('assets/')) {
      return Image.asset(path, fit: BoxFit.cover);
    }
    if (path.startsWith('/family/')) {
      return Image.asset('assets/images$path', fit: BoxFit.cover);
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return Image.network(path, fit: BoxFit.cover);
    }
    return Container(
      color: AppColors.ivoryCard,
      child: const Icon(Icons.photo_album_rounded, color: AppColors.goldDark, size: 48),
    );
  }

  @override
  Widget build(BuildContext context) {
    final storiesState = ref.watch(storiesNotifierProvider);
    final storiesNotifier = ref.read(storiesNotifierProvider.notifier);

    return Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      appBar: AppBar(
        backgroundColor: AppColors.ivoryBackground,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.espresso),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'My Stories & Memory Studio',
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: 18,
            fontWeight: FontWeight.w800,
            color: AppColors.espresso,
          ),
        ),
        centerTitle: false,
        actions: [
          IconButton(
            onPressed: _openUploadSheet,
            icon: const Icon(Icons.add_photo_alternate_rounded, color: Color(0xFFC85A32)),
            tooltip: 'Add Family Story',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          final patient = ref.read(authNotifierProvider).patient;
          await storiesNotifier.loadStoriesAndPhotos(patientId: patient?.id ?? 'pat-1');
        },
        color: AppColors.goldPrimary,
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // ===============================================================
              // 1. HERO DOCUMENTARY BANNER
              // ===============================================================
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Color(0xFF221A15),
                      Color(0xFF2D1F17),
                      Color(0xFF3F2B20),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(28),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.18),
                      blurRadius: 20,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Sparkles Badge
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                      decoration: BoxDecoration(
                        color: AppColors.goldPrimary.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: AppColors.goldLight.withValues(alpha: 0.35),
                        ),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.auto_awesome_rounded, color: Color(0xFFDFB76C), size: 14),
                          SizedBox(width: 6),
                          Text(
                            'CINEMATIC MEMORY THEATER',
                            style: TextStyle(
                              color: Color(0xFFE9D7B5),
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.8,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Hero Title
                    const Text(
                      'Your Life, Your Memories, Your Family',
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: 8),

                    // Subtitle
                    Text(
                      'Step into cinematic memory films created from authentic family photographs, milestones, and personal voice recollections. Guided by natural narration and preserved with historical truth.',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.white.withValues(alpha: 0.85),
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Buttons
                    Row(
                      children: [
                        ElevatedButton.icon(
                          onPressed: _openUploadSheet,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFC85A32),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          ),
                          icon: const Icon(Icons.add, size: 18),
                          label: const Text(
                            'Contribute Memory',
                            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.4),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: const Color(0xFF66BB6A).withValues(alpha: 0.4),
                            ),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.shield_rounded, color: Color(0xFF66BB6A), size: 14),
                              SizedBox(width: 6),
                              Text(
                                'Archival Truth',
                                style: TextStyle(
                                  color: Color(0xFFD4EDDA),
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // ===============================================================
              // 2. VIEW MODE TOGGLE (Theater, Timeline, Vault Gallery)
              // ===============================================================
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: AppColors.ivoryCard,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppColors.ivoryBorder),
                ),
                child: Row(
                  children: [
                    _buildViewModeButton('theater', Icons.movie_filter_rounded, 'Memory Theater'),
                    _buildViewModeButton('timeline', Icons.timeline_rounded, 'Timeline'),
                    _buildViewModeButton('gallery', Icons.photo_library_rounded, 'Family Vault'),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // ===============================================================
              // 3. CATEGORY FILTER CHIPS (Only in Theater Mode)
              // ===============================================================
              if (storiesState.viewMode == 'theater') ...[
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _buildCategoryChip('all', '🎞️ All Stories'),
                      _buildCategoryChip('milestones', '🎉 Milestones'),
                      _buildCategoryChip('travel', '🌄 Trips & Journeys'),
                      _buildCategoryChip('festivals', '🪔 Cultural Festivals'),
                      _buildCategoryChip('recipes', '🍲 Heritage Recipes'),
                      _buildCategoryChip('songs', '🎵 Favorite Songs'),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // ===============================================================
              // 4. MAIN CONTENT BY VIEW MODE
              // ===============================================================
              if (storiesState.isLoading)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(48),
                    child: CircularProgressIndicator(color: AppColors.goldPrimary),
                  ),
                )
              else if (storiesState.viewMode == 'theater') ...[
                // Memory Theater Grid
                if (storiesState.filteredStories.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(32),
                    child: Center(
                      child: Text(
                        'No memories found in this category.',
                        style: TextStyle(color: AppColors.brownMuted, fontSize: 13),
                      ),
                    ),
                  )
                else
                  ListView.separated(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: storiesState.filteredStories.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 20),
                    itemBuilder: (context, index) {
                      final story = storiesState.filteredStories[index];
                      return StoryCard(
                        story: story,
                        onTapView: () => _openStoryViewer(story),
                        onImmerse3D: (envId) {
                          ref.read(livingWorldNotifierProvider.notifier).switchEnvironment(envId);
                          Navigator.pop(context); // Return to 3D home
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              backgroundColor: AppColors.brownDeep,
                              content: Text('Immersing into the living world: $envId...'),
                            ),
                          );
                        },
                      );
                    },
                  ),
              ] else if (storiesState.viewMode == 'timeline') ...[
                // Personal Memory Timeline
                MemoryTimelineView(
                  stories: storiesState.stories,
                  onSelectStory: _openStoryViewer,
                ),
              ] else if (storiesState.viewMode == 'gallery') ...[
                // Family Photo Gallery & Vault
                FamilyPhotoGalleryView(
                  photos: storiesState.familyPhotos,
                  onSelectPhoto: _showPhotoDetailsModal,
                  onListenPhoto: (photo) {
                    final text = '${photo.title}. ${photo.description.isNotEmpty ? photo.description : photo.audioPrompt}';
                    ref.read(audioNarrationServiceProvider).speak(text);
                  },
                ),
              ],

              const SizedBox(height: 36),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildViewModeButton(String mode, IconData icon, String label) {
    final storiesState = ref.watch(storiesNotifierProvider);
    final isSelected = storiesState.viewMode == mode;

    return Expanded(
      child: InkWell(
        onTap: () {
          ref.read(storiesNotifierProvider.notifier).setViewMode(mode);
        },
        borderRadius: BorderRadius.circular(16),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFFC85A32) : Colors.transparent,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: isSelected ? Colors.white : AppColors.brownDeep,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                  color: isSelected ? Colors.white : AppColors.brownDeep,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCategoryChip(String id, String label) {
    final storiesState = ref.watch(storiesNotifierProvider);
    final isSelected = storiesState.selectedFilter == id;

    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) {
          ref.read(storiesNotifierProvider.notifier).setFilter(id);
        },
        selectedColor: const Color(0xFFC85A32),
        backgroundColor: AppColors.ivoryCard,
        labelStyle: TextStyle(
          fontSize: 11,
          fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
          color: isSelected ? Colors.white : AppColors.brownText,
        ),
        side: BorderSide(
          color: isSelected ? const Color(0xFFC85A32) : AppColors.ivoryBorder,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        showCheckmark: false,
      ),
    );
  }
}
