import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../domain/models/story_model.dart';
import 'state/stories_notifier.dart';
import 'widgets/saathi_memory_dialog.dart';
import '../../living_world/presentation/state/living_world_notifier.dart';
import '../../authentication/presentation/state/auth_notifier.dart';

class StoryViewerScreen extends ConsumerStatefulWidget {
  final StoryModel story;

  const StoryViewerScreen({super.key, required this.story});

  @override
  ConsumerState<StoryViewerScreen> createState() => _StoryViewerScreenState();
}

class _StoryViewerScreenState extends ConsumerState<StoryViewerScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _kenBurnsController;
  double _zoomLevel = 1.0;
  bool _isPlayingNarration = false;
  bool _isPlayingVoiceNote = false;

  @override
  void initState() {
    super.initState();
    _kenBurnsController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 24),
    )..repeat(reverse: true);

    // Auto-play narration on start
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _startNarration();
    });
  }

  @override
  void dispose() {
    _kenBurnsController.dispose();
    ref.read(audioNarrationServiceProvider).stop();
    super.dispose();
  }

  Future<void> _startNarration() async {
    final audio = ref.read(audioNarrationServiceProvider);
    setState(() {
      _isPlayingNarration = true;
      _isPlayingVoiceNote = false;
    });

    final text = '${widget.story.title}. ${widget.story.narrative}';
    await audio.speak(text);

    if (mounted) {
      setState(() => _isPlayingNarration = false);
    }
  }

  Future<void> _toggleNarration() async {
    final audio = ref.read(audioNarrationServiceProvider);
    if (_isPlayingNarration) {
      await audio.stop();
      setState(() => _isPlayingNarration = false);
    } else {
      await _startNarration();
    }
  }

  Future<void> _playVoiceNote() async {
    final vn = widget.story.voiceNote;
    if (vn == null) return;

    final audio = ref.read(audioNarrationServiceProvider);
    setState(() {
      _isPlayingVoiceNote = true;
      _isPlayingNarration = false;
    });

    if (vn.audioFilePath != null && vn.audioFilePath!.isNotEmpty) {
      await audio.playVoiceNote(vn.audioFilePath!);
    } else {
      // Speak the transcribed family voice note
      await audio.speak('${vn.author} says: "${vn.message}"');
    }

    if (mounted) {
      setState(() => _isPlayingVoiceNote = false);
    }
  }

  void _showFactSheet() {
    final isDemo = widget.story.isDemonstration;
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => Container(
        decoration: const BoxDecoration(
          color: AppColors.ivoryLight,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  isDemo ? Icons.auto_awesome_rounded : Icons.verified_rounded,
                  color: isDemo ? AppColors.goldDark : AppColors.forestGreen,
                  size: 24,
                ),
                const SizedBox(width: 10),
                Text(
                  isDemo
                      ? 'Sample Demonstration Record'
                      : 'Authentic Family Archive Record',
                  style: const TextStyle(
                    fontFamily: 'serif',
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: AppColors.espresso,
                  ),
                ),
                const Spacer(),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close_rounded, color: AppColors.brownMuted),
                ),
              ],
            ),
            const Divider(color: AppColors.ivoryBorder, height: 24),
            ...widget.story.verifiedFacts.entries.map((entry) {
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 120,
                      child: Text(
                        entry.key,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: AppColors.goldDark,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Text(
                        entry.value.toString(),
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.espresso,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isDemo ? const Color(0xFFFFF8E1) : const Color(0xFFE8F5E9),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isDemo ? const Color(0xFFFFD54F) : const Color(0xFFA5D6A7),
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    isDemo ? Icons.info_outline_rounded : Icons.shield_rounded,
                    color: isDemo ? const Color(0xFFF57F17) : const Color(0xFF2E7D32),
                    size: 18,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      isDemo
                          ? 'Demonstration sample content pre-seeded for Ramesh Sharma persona. No patient facts are fabricated.'
                          : '100% Anchored in Authentic Family Archives. DPDP 2023 Explicit Consent Verified.',
                      style: TextStyle(
                        fontSize: 11,
                        color: isDemo ? const Color(0xFFE65100) : const Color(0xFF1B5E20),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _confirmDeleteStory() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.ivoryLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text(
          'Delete Family Memory?',
          style: TextStyle(
            fontFamily: 'serif',
            fontWeight: FontWeight.bold,
            color: AppColors.espresso,
          ),
        ),
        content: const Text(
          'Are you sure you want to permanently delete this memory story? This action cannot be undone and will remove it from your archive.',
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
              Navigator.pop(ctx); // Close dialog
              final patient = ref.read(authNotifierProvider).patient;
              await ref.read(storiesNotifierProvider.notifier).deleteStory(
                    widget.story.id,
                    patientId: patient?.id ?? 'pat-1',
                  );
              if (mounted) {
                Navigator.pop(context); // Close viewer
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    backgroundColor: AppColors.forestGreen,
                    content: Text('Family memory deleted successfully.'),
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

  Widget _buildImage(String? imagePath) {
    if (imagePath == null || imagePath.isEmpty) {
      return Container(
        color: const Color(0xFF1A1412),
        alignment: Alignment.center,
        child: Text(
          widget.story.fallbackEmoji,
          style: const TextStyle(fontSize: 84),
        ),
      );
    }
    if (imagePath.startsWith('assets/')) {
      return Image.asset(imagePath, fit: BoxFit.cover);
    }
    if (imagePath.startsWith('/family/')) {
      return Image.asset('assets/images$imagePath', fit: BoxFit.cover);
    }
    if (imagePath.startsWith('data:image')) {
      try {
        final commaIdx = imagePath.indexOf(',');
        final base64Str = commaIdx != -1 ? imagePath.substring(commaIdx + 1) : imagePath;
        return Image.memory(base64Decode(base64Str), fit: BoxFit.cover);
      } catch (_) {}
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return Image.network(imagePath, fit: BoxFit.cover);
    }
    if (File(imagePath).existsSync()) {
      return Image.file(File(imagePath), fit: BoxFit.cover);
    }
    return Container(
      color: const Color(0xFF1A1412),
      alignment: Alignment.center,
      child: Text(
        widget.story.fallbackEmoji,
        style: const TextStyle(fontSize: 84),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final story = widget.story;

    return Scaffold(
      backgroundColor: const Color(0xFF140F0D),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
          onPressed: () => Navigator.pop(context),
        ),
        title: Column(
          children: [
            Text(
              '${story.era} • ${story.location}',
              style: const TextStyle(
                fontSize: 10,
                color: Color(0xFFE9D7B5),
                letterSpacing: 1.2,
                fontWeight: FontWeight.w700,
              ),
            ),
            Text(
              story.title,
              style: const TextStyle(
                fontFamily: 'serif',
                fontSize: 15,
                color: Colors.white,
                fontWeight: FontWeight.w800,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
        centerTitle: true,
        actions: [
          IconButton(
            onPressed: _showFactSheet,
            icon: Icon(
              story.isDemonstration ? Icons.info_outline_rounded : Icons.verified_user_rounded,
              color: const Color(0xFFDFB76C),
            ),
            tooltip: story.isDemonstration ? 'Demonstration Notice' : 'Family Source Record',
          ),
          if (!story.isDemonstration)
            IconButton(
              onPressed: _confirmDeleteStory,
              icon: const Icon(Icons.delete_outline_rounded, color: Colors.white70),
              tooltip: 'Delete Memory Story',
            ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // =================================================================
            // 1. CINEMATIC PHOTOGRAPH STAGE (KEN BURNS EFFECT)
            // =================================================================
            AspectRatio(
              aspectRatio: 16 / 11,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  AnimatedBuilder(
                    animation: _kenBurnsController,
                    builder: (context, child) {
                      final val = _kenBurnsController.value;
                      final panX = math.sin(val * math.pi * 2) * 12;
                      final panY = math.cos(val * math.pi * 2) * 8;
                      final scale = _zoomLevel * (1.0 + (val * 0.06));

                      return Transform.translate(
                        offset: Offset(panX, panY),
                        child: Transform.scale(
                          scale: scale,
                          child: _buildImage(story.displayImage),
                        ),
                      );
                    },
                  ),

                  // Vignette & Letterbox Shadow
                  Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.black.withValues(alpha: 0.4),
                            Colors.transparent,
                            const Color(0xFF140F0D).withValues(alpha: 0.95),
                          ],
                        ),
                      ),
                    ),
                  ),

                  // Zoom Controls (Top Right)
                  Positioned(
                    top: 12,
                    right: 12,
                    child: Container(
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.7),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                      ),
                      child: Row(
                        children: [
                          IconButton(
                            visualDensity: VisualDensity.compact,
                            onPressed: () {
                              setState(() {
                                _zoomLevel = math.max(1.0, _zoomLevel - 0.25);
                              });
                            },
                            icon: const Icon(Icons.zoom_out, color: Colors.white, size: 18),
                          ),
                          Text(
                            '${(_zoomLevel * 100).toInt()}%',
                            style: const TextStyle(
                              color: Color(0xFFE9D7B5),
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          IconButton(
                            visualDensity: VisualDensity.compact,
                            onPressed: () {
                              setState(() {
                                _zoomLevel = math.min(2.0, _zoomLevel + 0.25);
                              });
                            },
                            icon: const Icon(Icons.zoom_in, color: Colors.white, size: 18),
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Archival Status Pill (Bottom Left)
                  Positioned(
                    bottom: 12,
                    left: 16,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.8),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: story.isOriginalPhotograph
                              ? const Color(0xFF66BB6A)
                              : AppColors.goldPrimary,
                          width: 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            story.isOriginalPhotograph
                                ? Icons.verified_rounded
                                : Icons.auto_awesome_rounded,
                            size: 14,
                            color: story.isOriginalPhotograph
                                ? const Color(0xFF66BB6A)
                                : AppColors.goldLight,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            story.isOriginalPhotograph
                                ? 'Verified Family Photograph'
                                : 'Artistic Memory Reconstruction',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // =================================================================
            // 2. AUDIO NARRATION & VOICE NOTE CONTROLS
            // =================================================================
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFF221A15),
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: const Color(0xFF3F2B20)),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        // Play/Pause Narration Button
                        ElevatedButton.icon(
                          onPressed: _toggleNarration,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFC85A32),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                          ),
                          icon: Icon(
                            _isPlayingNarration ? Icons.pause_rounded : Icons.play_arrow_rounded,
                            size: 20,
                          ),
                          label: Text(
                            _isPlayingNarration ? 'Pause Narration' : 'Listen to Story',
                            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                          ),
                        ),
                        const SizedBox(width: 12),

                        // Voice Note Button (if present)
                        if (story.voiceNote != null)
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: _playVoiceNote,
                              style: OutlinedButton.styleFrom(
                                foregroundColor: const Color(0xFFDFB76C),
                                side: const BorderSide(color: Color(0xFFDFB76C)),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                padding: const EdgeInsets.symmetric(vertical: 12),
                              ),
                              icon: Icon(
                                _isPlayingVoiceNote ? Icons.stop_rounded : Icons.mic_rounded,
                                size: 18,
                              ),
                              label: Text(
                                _isPlayingVoiceNote
                                    ? 'Stop Voice Note'
                                    : 'Family Note (${story.voiceNote!.duration})',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 11,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ),
                      ],
                    ),

                    if (_isPlayingNarration) ...[
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          const SizedBox(
                            width: 12,
                            height: 12,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Color(0xFFDFB76C),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'Narrator is reading this memory with gentle guidance...',
                            style: TextStyle(
                              fontSize: 11,
                              color: AppColors.goldLight.withValues(alpha: 0.9),
                              fontStyle: FontStyle.italic,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),

            // =================================================================
            // 3. EDITORIAL STORY NARRATIVE
            // =================================================================
            Padding(
              padding: const EdgeInsets.all(20),
              child: Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  color: AppColors.ivoryLight,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: AppColors.ivoryBorder, width: 1.2),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Contributor & Date
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.favorite_rounded,
                              size: 14,
                              color: Color(0xFFD32F2F),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              story.contributor,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 12,
                                color: AppColors.brownDeep,
                              ),
                            ),
                          ],
                        ),
                        Text(
                          story.year,
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 11,
                            color: AppColors.goldDark,
                          ),
                        ),
                      ],
                    ),
                    const Divider(color: AppColors.ivoryBorder, height: 24),

                    // Title
                    Text(
                      story.title,
                      style: const TextStyle(
                        fontFamily: 'serif',
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: AppColors.espresso,
                        height: 1.3,
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Narrative Body
                    Text(
                      story.narrative,
                      style: const TextStyle(
                        fontSize: 15,
                        color: AppColors.espresso,
                        height: 1.65,
                        fontWeight: FontWeight.w500,
                      ),
                    ),

                    if (story.familyQuote != null && story.familyQuote!.isNotEmpty) ...[
                      const SizedBox(height: 18),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.ivoryCard,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: AppColors.goldPrimary.withValues(alpha: 0.3),
                          ),
                        ),
                        child: Text(
                          story.familyQuote!,
                          style: const TextStyle(
                            fontStyle: FontStyle.italic,
                            fontSize: 13,
                            color: AppColors.brownDeep,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],

                    const SizedBox(height: 24),

                    // 3D Living Sanctuary Immersion Button
                    OutlinedButton.icon(
                      onPressed: () {
                        ref
                            .read(livingWorldNotifierProvider.notifier)
                            .switchEnvironment(story.linkedEnvironment);
                        Navigator.pop(context);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: AppColors.brownDeep,
                            content: Text(
                              'Immersing into the living world: ${story.linkedEnvironment}...',
                            ),
                          ),
                        );
                      },
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.brownDeep,
                        side: const BorderSide(color: AppColors.goldDark, width: 1.2),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      icon: const Icon(Icons.view_in_ar_rounded, size: 20, color: AppColors.goldDark),
                      label: const Text(
                        'Step into this Memory in Living Sanctuary (3D)',
                        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // =================================================================
            // 4. REFLECTION PROMPTS & SAATHI CONVERSATION
            // =================================================================
            if (story.reflectionPrompts.isNotEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.psychology_rounded, color: Color(0xFFDFB76C), size: 20),
                        SizedBox(width: 8),
                        Text(
                          'Memory Recollection Prompts',
                          style: TextStyle(
                            fontFamily: 'serif',
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    ...story.reflectionPrompts.map((prompt) {
                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: const Color(0xFF221A15),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFF3F2B20)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              prompt,
                              style: const TextStyle(
                                fontFamily: 'serif',
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFFFBF4E6),
                                height: 1.35,
                              ),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                OutlinedButton.icon(
                                  onPressed: () {
                                    ref.read(audioNarrationServiceProvider).speak(prompt);
                                  },
                                  style: OutlinedButton.styleFrom(
                                    foregroundColor: const Color(0xFFDFB76C),
                                    side: const BorderSide(color: Color(0xFF3F2B20)),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                  ),
                                  icon: const Icon(Icons.volume_up_rounded, size: 16),
                                  label: const Text('Listen', style: TextStyle(fontSize: 11)),
                                ),
                                const SizedBox(width: 8),
                                ElevatedButton.icon(
                                  onPressed: () {
                                    showDialog(
                                      context: context,
                                      builder: (_) => SaathiMemoryDialog(
                                        story: story,
                                        prompt: prompt,
                                      ),
                                    );
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFFC85A32),
                                    foregroundColor: Colors.white,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                                  ),
                                  icon: const Icon(Icons.chat_bubble_outline_rounded, size: 16),
                                  label: const Text(
                                    'Discuss with Saathi',
                                    style: TextStyle(fontWeight: FontWeight.w700, fontSize: 11),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }
}
