import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/constants/app_colors.dart';
import '../../domain/models/story_model.dart';
import '../state/stories_notifier.dart';

class SaathiMemoryDialog extends ConsumerStatefulWidget {
  final StoryModel story;
  final String prompt;

  const SaathiMemoryDialog({
    super.key,
    required this.story,
    required this.prompt,
  });

  @override
  ConsumerState<SaathiMemoryDialog> createState() => _SaathiMemoryDialogState();
}

class _SaathiMemoryDialogState extends ConsumerState<SaathiMemoryDialog> {
  final _inputController = TextEditingController();
  bool _isSpeaking = false;
  bool _hasSaved = false;

  @override
  void initState() {
    super.initState();
    // Speak Saathi's opening warm prompt
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _speakSaathiPrompt();
    });
  }

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  Future<void> _speakSaathiPrompt() async {
    final tts = ref.read(audioNarrationServiceProvider);
    setState(() => _isSpeaking = true);
    final text = 'Namaste. ${widget.prompt} Take your time to recall.';
    await tts.speak(text);
    if (mounted) {
      setState(() => _isSpeaking = false);
    }
  }

  Future<void> _handleSave() async {
    final text = _inputController.text.trim();
    if (text.isEmpty) return;

    await ref.read(storiesNotifierProvider.notifier).recordSpokenMemory(
          storyId: widget.story.id,
          text: text,
          promptRef: widget.prompt,
        );

    setState(() {
      _hasSaved = true;
    });

    final tts = ref.read(audioNarrationServiceProvider);
    await tts.speak('What a heartwarming recollection. I have preserved it in your family album.');
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColors.ivoryLight,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Saathi Avatar & Title
            Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    gradient: AppColors.goldGradient,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.goldPrimary.withValues(alpha: 0.35),
                        blurRadius: 12,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: const Center(
                    child: Icon(
                      Icons.spa_rounded,
                      color: Colors.white,
                      size: 24,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Saathi AI Companion',
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: AppColors.espresso,
                        ),
                      ),
                      Text(
                        'Memory Reflection & Conversation',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppColors.brownMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close_rounded, color: AppColors.brownMuted),
                ),
              ],
            ),
            const Divider(color: AppColors.ivoryBorder, height: 24),

            // Prompt Speech Bubble
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.ivoryCard,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.ivoryBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.psychology_alt_rounded, color: AppColors.goldDark, size: 18),
                      const SizedBox(width: 6),
                      Text(
                        'Reflection Question',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: AppColors.goldDark,
                        ),
                      ),
                      const Spacer(),
                      IconButton(
                        onPressed: _speakSaathiPrompt,
                        icon: Icon(
                          _isSpeaking ? Icons.volume_up_rounded : Icons.volume_down_rounded,
                          color: AppColors.goldDark,
                          size: 20,
                        ),
                        tooltip: 'Listen to Saathi',
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    widget.prompt,
                    style: const TextStyle(
                      fontFamily: 'serif',
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: AppColors.espresso,
                      height: 1.35,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            if (_hasSaved) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFE8F5E9),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFA5D6A7)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.check_circle_rounded, color: Color(0xFF2E7D32)),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Your recollection has been warmly preserved in your family memory album!',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1B5E20),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => Navigator.pop(context),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.brownDeep,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                child: const Text('Done', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ] else ...[
              // Input
              TextField(
                controller: _inputController,
                maxLines: 3,
                style: const TextStyle(color: AppColors.espresso, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'Share what you remember about this day, the feelings, the people...',
                  hintStyle: const TextStyle(color: AppColors.brownMuted, fontSize: 12),
                  filled: true,
                  fillColor: AppColors.ivoryCard,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: const BorderSide(color: AppColors.ivoryBorder),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: const BorderSide(color: AppColors.ivoryBorder),
                  ),
                ),
              ),
              const SizedBox(height: 16),

              ElevatedButton.icon(
                onPressed: _handleSave,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFC85A32),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                icon: const Icon(Icons.save_rounded, size: 18),
                label: const Text(
                  'Save My Recollection',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
