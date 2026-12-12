import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/services/app_audio_service.dart';

class SaathiCompanionDialog extends ConsumerStatefulWidget {
  final String patientName;

  const SaathiCompanionDialog({
    super.key,
    required this.patientName,
  });

  @override
  ConsumerState<SaathiCompanionDialog> createState() =>
      _SaathiCompanionDialogState();
}

class _SaathiCompanionDialogState extends ConsumerState<SaathiCompanionDialog>
    with SingleTickerProviderStateMixin {
  late AnimationController _pulseController;
  String _selectedLang = 'en';

  ({String greeting, String subtitle, String englishText, String hindiText, String assameseText}) _getGreetings() {
    final hour = DateTime.now().hour;
    final name = widget.patientName;

    if (hour >= 5 && hour < 12) {
      return (
        greeting: 'Good Morning, $name',
        subtitle: 'A peaceful morning in your sanctuary.',
        englishText:
            'Good morning $name. The golden sun is rising gently. Take a deep breath of fresh morning air. It is a calm, peaceful day in your sanctuary.',
        hindiText:
            'सुप्रभात $name जी। सुनहरी धूप खिल रही है। गहरी सांस लें और शांति का अनुभव करें। आज का दिन आपके लिए मंगलमय हो।',
        assameseText:
            'শুভ প্রভাত $name ডাঙৰীয়া। ৰাতিপুৱাৰ মৃদু বতাহ আৰু সোণালী ৰ’দজাকে আপোনাৰ দিনটো শান্তিময় কৰি তোলক।',
      );
    } else if (hour >= 12 && hour < 17) {
      return (
        greeting: 'Good Afternoon, $name',
        subtitle: 'A restful afternoon in your sanctuary.',
        englishText:
            'Good afternoon $name. It is time for a quiet rest. Enjoy a warm cup of tea and let your mind unwind.',
        hindiText:
            'शुभ दोपहर $name जी। यह थोड़ा विश्राम करने और एक कप गरम चाय का आनंद लेने का समय है।',
        assameseText:
            'শুভ অপৰাহ্ন $name ডাঙৰীয়া। একাপ গৰম চাহৰ সৈতে অলপ বিশ্ৰাম লওক। আপোনাৰ মনটো শান্ত হওক।',
      );
    } else if (hour >= 17 && hour < 21) {
      return (
        greeting: 'Good Evening, $name',
        subtitle: 'Gentle golden light in your sanctuary.',
        englishText:
            'Good evening $name. The twilight is gentle and serene. Look back on today with warmth in your heart.',
        hindiText:
            'शुभ संध्या $name जी। शाम की सुखद बेला में मन को शांत रखें। आपके सभी प्रियजन आपके साथ हैं।',
        assameseText:
            'শুভ গধূলি $name ডাঙৰীয়া। গধূলিৰ শান্ত পৰিৱেশত আনন্দৰে বিশ্ৰাম কৰক। আপোনাৰ পৰিয়াল আপোনাৰ কাষতেই আছে।',
      );
    } else {
      return (
        greeting: 'Peaceful Night, $name',
        subtitle: 'Restful calm in your sanctuary.',
        englishText:
            'Peaceful night $name. The sanctuary is quiet and safe. Sleep peacefully and have sweet dreams.',
        hindiText:
            'शुभ रात्रि $name जी। चारों ओर शांति है। निश्चिंत होकर विश्राम करें।',
        assameseText:
            'শুভ ৰাত্ৰি $name ডাঙৰীয়া। শান্ত মনেৰে টোপনি যাওক আৰু মিঠা সপোন দেখক।',
      );
    }
  }

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);

    // Speak initial greeting automatically
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _speakCurrent();
    });
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  void _speakCurrent() {
    final greetings = _getGreetings();
    String textToSpeak = greetings.englishText;
    if (_selectedLang == 'hi') {
      textToSpeak = greetings.hindiText;
    } else if (_selectedLang == 'as') {
      textToSpeak = greetings.assameseText;
    }

    ref.read(appAudioServiceProvider.notifier).speak(
          textToSpeak,
          language: _selectedLang,
        );
  }

  @override
  Widget build(BuildContext context) {
    final audioState = ref.watch(appAudioServiceProvider);
    final greetings = _getGreetings();

    String currentDisplay = greetings.englishText;
    if (_selectedLang == 'hi') currentDisplay = greetings.hindiText;
    if (_selectedLang == 'as') currentDisplay = greetings.assameseText;

    return BackdropFilter(
      filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
      child: Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Container(
          constraints: const BoxConstraints(maxWidth: 440),
          padding: const EdgeInsets.all(26),
          decoration: BoxDecoration(
            color: const Color(0xFFFBF8F2),
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: AppColors.goldPrimary, width: 1.5),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.28),
                blurRadius: 28,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Header with close button
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.champagne.withValues(alpha: 0.3),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.record_voice_over_rounded,
                            color: AppColors.goldPrimary, size: 22),
                      ),
                      const SizedBox(width: 10),
                      const Text(
                        'Saathi Companion',
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                          color: AppColors.brownDeep,
                        ),
                      ),
                    ],
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded,
                        color: AppColors.textSecondary),
                    onPressed: () {
                      ref.read(appAudioServiceProvider.notifier).stop();
                      Navigator.pop(context);
                    },
                  ),
                ],
              ),
              const SizedBox(height: 18),

              // Animated Soundwave Avatar
              AnimatedBuilder(
                animation: _pulseController,
                builder: (context, child) {
                  final scale = audioState.isPlaying
                      ? 1.0 + (_pulseController.value * 0.12)
                      : 1.0;
                  return Transform.scale(
                    scale: scale,
                    child: Container(
                      width: 84,
                      height: 84,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: const RadialGradient(
                          colors: [
                            Color(0xFFE8AF65),
                            Color(0xFFC98444),
                            Color(0xFF8B4513),
                          ],
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFFC98444).withValues(alpha: 0.45),
                            blurRadius: audioState.isPlaying ? 24 : 12,
                            spreadRadius: audioState.isPlaying ? 4 : 0,
                          ),
                        ],
                      ),
                      child: Center(
                        child: Icon(
                          audioState.isPlaying
                              ? Icons.graphic_eq_rounded
                              : Icons.spa_rounded,
                          size: 40,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  );
                },
              ),
              const SizedBox(height: 16),

              Text(
                greetings.greeting,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontFamily: 'serif',
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  color: AppColors.brownDeep,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                greetings.subtitle,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textSecondary,
                ),
              ),
              const SizedBox(height: 18),

              // Language Chips
              Wrap(
                spacing: 8,
                children: [
                  _buildLangChip('English', 'en'),
                  _buildLangChip('অসমীয়া (Assamese)', 'as'),
                  _buildLangChip('हिंदी (Hindi)', 'hi'),
                ],
              ),
              const SizedBox(height: 18),

              // Spoken Text Card
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: AppColors.goldPrimary.withValues(alpha: 0.25),
                  ),
                ),
                child: Text(
                  currentDisplay,
                  style: const TextStyle(
                    fontSize: 16,
                    height: 1.45,
                    fontWeight: FontWeight.w500,
                    color: AppColors.brownDeep,
                  ),
                  textAlign: TextAlign.center,
                ),
              ),
              const SizedBox(height: 20),

              // Audio Controls
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Replay Button
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppColors.brownDeep,
                      elevation: 1,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20),
                        side: const BorderSide(color: AppColors.goldPrimary),
                      ),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 16, vertical: 12),
                    ),
                    onPressed: _speakCurrent,
                    icon: const Icon(Icons.replay_rounded, size: 20),
                    label: const Text('Replay',
                        style: TextStyle(fontWeight: FontWeight.w600)),
                  ),
                  const SizedBox(width: 14),

                  // Play / Pause Button
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.goldPrimary,
                      foregroundColor: Colors.white,
                      elevation: 3,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20),
                      ),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 20, vertical: 12),
                    ),
                    onPressed: () {
                      if (audioState.isPlaying) {
                        ref.read(appAudioServiceProvider.notifier).stop();
                      } else {
                        _speakCurrent();
                      }
                    },
                    icon: Icon(
                      audioState.isPlaying
                          ? Icons.stop_rounded
                          : Icons.volume_up_rounded,
                      size: 22,
                    ),
                    label: Text(
                      audioState.isPlaying ? 'Stop' : 'Listen',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLangChip(String label, String code) {
    final isSelected = _selectedLang == code;
    return ChoiceChip(
      label: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          color: isSelected ? Colors.white : AppColors.brownDeep,
        ),
      ),
      selected: isSelected,
      selectedColor: AppColors.terracotta,
      backgroundColor: const Color(0xFFF0EBE1),
      onSelected: (selected) {
        if (selected) {
          setState(() => _selectedLang = code);
          _speakCurrent();
        }
      },
    );
  }
}
