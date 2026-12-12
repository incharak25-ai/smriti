import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../domain/models/story_model.dart';

class StoryCard extends StatelessWidget {
  final StoryModel story;
  final VoidCallback onTapView;
  final ValueChanged<String>? onImmerse3D;

  const StoryCard({
    super.key,
    required this.story,
    required this.onTapView,
    this.onImmerse3D,
  });

  Widget _buildImage(String? imagePath) {
    if (imagePath == null || imagePath.isEmpty) {
      return Container(
        color: const Color(0xFF221A15),
        alignment: Alignment.center,
        child: Text(
          story.fallbackEmoji,
          style: const TextStyle(fontSize: 56),
        ),
      );
    }

    if (imagePath.startsWith('assets/')) {
      return Image.asset(
        imagePath,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => _buildFallbackEmoji(),
      );
    }

    if (imagePath.startsWith('/family/')) {
      final localAsset = 'assets/images$imagePath';
      return Image.asset(
        localAsset,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => _buildFallbackEmoji(),
      );
    }

    if (imagePath.startsWith('data:image')) {
      try {
        final commaIdx = imagePath.indexOf(',');
        final base64Str = commaIdx != -1 ? imagePath.substring(commaIdx + 1) : imagePath;
        final bytes = base64Decode(base64Str);
        return Image.memory(
          bytes,
          fit: BoxFit.cover,
          errorBuilder: (_, _, _) => _buildFallbackEmoji(),
        );
      } catch (_) {
        return _buildFallbackEmoji();
      }
    }

    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return Image.network(
        imagePath,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => _buildFallbackEmoji(),
      );
    }

    if (File(imagePath).existsSync()) {
      return Image.file(
        File(imagePath),
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => _buildFallbackEmoji(),
      );
    }

    return _buildFallbackEmoji();
  }

  Widget _buildFallbackEmoji() {
    return Container(
      color: const Color(0xFF221A15),
      alignment: Alignment.center,
      child: Text(
        story.fallbackEmoji,
        style: const TextStyle(fontSize: 56),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.ivoryCard,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: AppColors.ivoryBorder,
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.espresso.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 1. Film Letterbox Framing
          AspectRatio(
            aspectRatio: 16 / 10,
            child: Stack(
              fit: StackFit.expand,
              children: [
                _buildImage(story.displayImage),

                // Cinematic Gradient Overlay
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.black.withValues(alpha: 0.2),
                          Colors.transparent,
                          Colors.black.withValues(alpha: 0.8),
                        ],
                      ),
                    ),
                  ),
                ),

                // Year Badge (Top Left)
                Positioned(
                  top: 12,
                  left: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.75),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.2),
                        width: 1,
                      ),
                    ),
                    child: Text(
                      story.year,
                      style: const TextStyle(
                        color: Color(0xFFE9D7B5),
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),

                // Archival Status / Demonstration Pill (Top Right)
                Positioned(
                  top: 12,
                  right: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.85),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: story.isDemonstration
                            ? const Color(0xFFC9953C).withValues(alpha: 0.8)
                            : (story.isOriginalPhotograph
                                ? AppColors.forestGreen.withValues(alpha: 0.8)
                                : AppColors.goldPrimary.withValues(alpha: 0.6)),
                        width: 1,
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          story.isDemonstration
                              ? Icons.auto_awesome_outlined
                              : (story.isOriginalPhotograph
                                  ? Icons.verified_rounded
                                  : Icons.auto_awesome_rounded),
                          size: 13,
                          color: story.isDemonstration
                              ? const Color(0xFFFFD54F)
                              : (story.isOriginalPhotograph
                                  ? const Color(0xFF66BB6A)
                                  : AppColors.goldLight),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          story.isDemonstration
                              ? 'Sample Demonstration Story'
                              : (story.isOriginalPhotograph
                                  ? 'Verified Family Archive'
                                  : 'Artistic Memory'),
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: story.isDemonstration
                                ? const Color(0xFFFFE082)
                                : (story.isOriginalPhotograph
                                    ? const Color(0xFFD4EDDA)
                                    : const Color(0xFFFBF4E6)),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // Location & Era (Bottom Bar)
                Positioned(
                  bottom: 10,
                  left: 12,
                  right: 12,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.location_on_rounded,
                            size: 14,
                            color: AppColors.goldLight,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            story.location,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        story.era,
                        style: TextStyle(
                          color: AppColors.goldMuted.withValues(alpha: 0.9),
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // 2. Card Content & Editorial Typography
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Contributor
                Row(
                  children: [
                    const Icon(
                      Icons.favorite_rounded,
                      size: 14,
                      color: Color(0xFFD32F2F),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        story.contributor,
                        style: const TextStyle(
                          color: AppColors.brownDeep,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: const Color(0xFFE8F5E9),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: const Color(0xFFA5D6A7),
                          width: 0.8,
                        ),
                      ),
                      child: const Text(
                        'Archival Record',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF2E7D32),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                // Title
                Text(
                  story.title,
                  style: const TextStyle(
                    fontFamily: 'serif',
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: AppColors.espresso,
                    height: 1.25,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 8),

                // Family Quote or Narrative Snip
                if (story.familyQuote != null && story.familyQuote!.isNotEmpty)
                  Text(
                    story.familyQuote!,
                    style: TextStyle(
                      fontStyle: FontStyle.italic,
                      fontSize: 12,
                      color: AppColors.brownMuted,
                      height: 1.4,
                    ),
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  )
                else
                  Text(
                    story.narrative,
                    style: TextStyle(
                      fontSize: 12,
                      color: AppColors.brownMuted,
                      height: 1.4,
                    ),
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                const SizedBox(height: 14),

                // Action Buttons
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: onTapView,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFC85A32),
                          foregroundColor: Colors.white,
                          elevation: 2,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                        ),
                        icon: const Icon(Icons.play_arrow_rounded, size: 18),
                        label: const Text(
                          'View Memory Film',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                    if (onImmerse3D != null) ...[
                      const SizedBox(width: 8),
                      IconButton.filledTonal(
                        onPressed: () => onImmerse3D!(story.linkedEnvironment),
                        style: IconButton.styleFrom(
                          backgroundColor: AppColors.ivoryLight,
                          foregroundColor: AppColors.brownDeep,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                            side: const BorderSide(color: AppColors.ivoryBorder),
                          ),
                        ),
                        tooltip: 'Immerse in Living World',
                        icon: const Icon(Icons.view_in_ar_rounded, size: 20),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
