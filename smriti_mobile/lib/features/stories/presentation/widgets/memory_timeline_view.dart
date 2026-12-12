import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../domain/models/story_model.dart';

class MemoryTimelineView extends StatelessWidget {
  final List<StoryModel> stories;
  final ValueChanged<StoryModel> onSelectStory;

  const MemoryTimelineView({
    super.key,
    required this.stories,
    required this.onSelectStory,
  });

  Widget _buildThumbnail(String? path) {
    if (path == null || path.isEmpty) {
      return Container(
        color: AppColors.ivoryCard,
        child: const Icon(Icons.photo_album_rounded, color: AppColors.goldDark, size: 28),
      );
    }
    if (path.startsWith('assets/')) {
      return Image.asset(path, fit: BoxFit.cover);
    }
    if (path.startsWith('/family/')) {
      return Image.asset('assets/images$path', fit: BoxFit.cover);
    }
    if (path.startsWith('data:image')) {
      try {
        final commaIdx = path.indexOf(',');
        final base64Str = commaIdx != -1 ? path.substring(commaIdx + 1) : path;
        return Image.memory(base64Decode(base64Str), fit: BoxFit.cover);
      } catch (_) {}
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return Image.network(path, fit: BoxFit.cover);
    }
    if (File(path).existsSync()) {
      return Image.file(File(path), fit: BoxFit.cover);
    }
    return Container(
      color: AppColors.ivoryCard,
      child: const Icon(Icons.photo_album_rounded, color: AppColors.goldDark, size: 28),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (stories.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: Text(
            'No memories recorded yet.',
            style: TextStyle(color: AppColors.brownMuted, fontSize: 14),
          ),
        ),
      );
    }

    // Sort stories chronologically
    final sorted = List<StoryModel>.from(stories);
    sorted.sort((a, b) {
      final yearA = _extractYear(a.year);
      final yearB = _extractYear(b.year);
      return yearA.compareTo(yearB);
    });

    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: sorted.length,
      itemBuilder: (context, index) {
        final story = sorted[index];
        final isLast = index == sorted.length - 1;

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Timeline Column (Node + Vertical Golden Rail)
              SizedBox(
                width: 48,
                child: Column(
                  children: [
                    // Node Marker
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        gradient: AppColors.goldGradient,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.goldPrimary.withValues(alpha: 0.4),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(
                          Icons.lens,
                          size: 10,
                          color: Colors.white,
                        ),
                      ),
                    ),
                    // Rail
                    if (!isLast)
                      Expanded(
                        child: Container(
                          width: 2.5,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                              colors: [
                                AppColors.goldPrimary,
                                AppColors.goldPrimary.withValues(alpha: 0.3),
                              ],
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),

              // Memory Milestone Card
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 24),
                  child: InkWell(
                    onTap: () => onSelectStory(story),
                    borderRadius: BorderRadius.circular(20),
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppColors.ivoryCard,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppColors.ivoryBorder, width: 1.2),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.espresso.withValues(alpha: 0.05),
                            blurRadius: 12,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Photo Thumbnail
                          ClipRRect(
                            borderRadius: BorderRadius.circular(14),
                            child: SizedBox(
                              width: 72,
                              height: 72,
                              child: _buildThumbnail(story.displayImage),
                            ),
                          ),
                          const SizedBox(width: 14),

                          // Milestone Info
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: AppColors.goldPrimary.withValues(alpha: 0.15),
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Text(
                                        story.year,
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w800,
                                          color: AppColors.goldDark,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        story.location,
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                          color: AppColors.brownMuted,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    if (story.isDemonstration)
                                      Container(
                                        margin: const EdgeInsets.only(left: 6),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 6,
                                          vertical: 2,
                                        ),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFFFF8E1),
                                          borderRadius: BorderRadius.circular(6),
                                          border: Border.all(
                                            color: const Color(0xFFFFD54F),
                                            width: 0.8,
                                          ),
                                        ),
                                        child: const Text(
                                          'Sample',
                                          style: TextStyle(
                                            fontSize: 9,
                                            fontWeight: FontWeight.w700,
                                            color: Color(0xFFE65100),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  story.title,
                                  style: const TextStyle(
                                    fontFamily: 'serif',
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: AppColors.espresso,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.favorite_rounded,
                                      size: 12,
                                      color: Color(0xFFD32F2F),
                                    ),
                                    const SizedBox(width: 4),
                                    Expanded(
                                      child: Text(
                                        story.contributor,
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                          color: AppColors.brownDeep,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.chevron_right_rounded,
                            color: AppColors.goldDark,
                            size: 22,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  int _extractYear(String yearStr) {
    final match = RegExp(r'\b(19\d\d|20\d\d)\b').firstMatch(yearStr);
    if (match != null) {
      return int.tryParse(match.group(0)!) ?? 2000;
    }
    return 2025; // Heritage/Traditions placed at end
  }
}
