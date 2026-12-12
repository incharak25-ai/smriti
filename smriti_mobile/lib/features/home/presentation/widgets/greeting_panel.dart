import 'dart:ui';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';

/// Left Floating Greeting Panel with authentic time context & Saathi audio companion
class GreetingPanel extends StatelessWidget {
  final String patientName;
  final VoidCallback? onListenSaathi;
  final VoidCallback? onOpenStories;
  final bool isSpeaking;

  const GreetingPanel({
    super.key,
    required this.patientName,
    this.onListenSaathi,
    this.onOpenStories,
    this.isSpeaking = false,
  });

  ({String greeting, String subtitle, IconData icon}) _getTimeContext() {
    final hour = DateTime.now().hour;
    if (hour >= 5 && hour < 12) {
      return (
        greeting: 'Good Morning,',
        subtitle: 'A peaceful morning in your sanctuary.',
        icon: Icons.wb_sunny_outlined,
      );
    } else if (hour >= 12 && hour < 17) {
      return (
        greeting: 'Good Afternoon,',
        subtitle: 'A restful afternoon in your sanctuary.',
        icon: Icons.wb_sunny_rounded,
      );
    } else if (hour >= 17 && hour < 21) {
      return (
        greeting: 'Good Evening,',
        subtitle: 'Gentle golden light in your sanctuary.',
        icon: Icons.nights_stay_outlined,
      );
    } else {
      return (
        greeting: 'Peaceful Night,',
        subtitle: 'Restful calm in your sanctuary.',
        icon: Icons.bedtime_outlined,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final timeCtx = _getTimeContext();

    return ClipRRect(
      borderRadius: BorderRadius.circular(28),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 20),
          decoration: BoxDecoration(
            color: const Color(0xFF3F2B20).withValues(alpha: 0.45),
            borderRadius: BorderRadius.circular(28),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.18),
              width: 1.2,
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Icon
              Icon(
                timeCtx.icon,
                size: 26,
                color: AppColors.champagne,
              ),
              const SizedBox(height: 10),

              // Greeting & Real Patient Name
              Text(
                timeCtx.greeting,
                style: const TextStyle(
                  fontFamily: 'serif',
                  fontSize: 26,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                  letterSpacing: -0.3,
                  height: 1.15,
                ),
              ),
              Text(
                patientName,
                style: const TextStyle(
                  fontFamily: 'serif',
                  fontSize: 26,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                  letterSpacing: -0.3,
                  height: 1.15,
                ),
              ),

              const SizedBox(height: 8),

              // Subtitle
              Text(
                timeCtx.subtitle,
                style: TextStyle(
                  fontSize: 13,
                  color: Colors.white.withValues(alpha: 0.85),
                  fontWeight: FontWeight.w400,
                ),
              ),

              const SizedBox(height: 18),

              // Action Buttons Row: Saathi & My Stories
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  Material(
                    color: isSpeaking
                        ? AppColors.goldPrimary
                        : Colors.white.withValues(alpha: 0.22),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(24),
                      side: BorderSide(
                        color: isSpeaking
                            ? AppColors.goldLight
                            : Colors.white.withValues(alpha: 0.35),
                        width: 1,
                      ),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(24),
                      onTap: onListenSaathi,
                      child: Padding(
                        padding:
                            const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              isSpeaking ? Icons.pause_rounded : Icons.play_arrow_rounded,
                              size: 18,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              isSpeaking ? 'Listening...' : 'Listen to Saathi',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  if (onOpenStories != null)
                    Material(
                      color: const Color(0xFFC85A32).withValues(alpha: 0.85),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(24),
                        side: const BorderSide(
                          color: Color(0xFFDFB76C),
                          width: 1,
                        ),
                      ),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(24),
                        onTap: onOpenStories,
                        child: const Padding(
                          padding:
                              EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.auto_stories_rounded,
                                size: 16,
                                color: Colors.white,
                              ),
                              SizedBox(width: 6),
                              Text(
                                'My Stories',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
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
}
