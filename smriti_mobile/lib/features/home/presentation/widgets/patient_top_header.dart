import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../authentication/presentation/state/auth_notifier.dart';

/// Top Header matching Smriti design specification
class PatientTopHeader extends ConsumerWidget {
  final VoidCallback? onVoiceSoundTap;
  final VoidCallback? onProfileTap;

  const PatientTopHeader({
    super.key,
    this.onVoiceSoundTap,
    this.onProfileTap,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final patient = ref.watch(authNotifierProvider).patient;
    final edition = patient?.language == 'Assamese' ? 'Assam Edition' : 'India Edition';

    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Left: Golden Ginkgo Brand + Name
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Image.asset(
                  AppAssets.symbolTransparent,
                  height: 38,
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => const Icon(
                    Icons.eco_rounded,
                    color: AppColors.goldPrimary,
                    size: 32,
                  ),
                ),
                const SizedBox(width: 10),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    RichText(
                      text: const TextSpan(
                        children: [
                          TextSpan(
                            text: 'स्मृति ',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              color: AppColors.brownDeep,
                            ),
                          ),
                          TextSpan(
                            text: '• Smriti',
                            style: TextStyle(
                              fontSize: 18,
                              fontFamily: 'serif',
                              fontWeight: FontWeight.w700,
                              color: AppColors.brownDeep,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      edition,
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.brownMuted,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ),
              ],
            ),

            const Spacer(),

            // Right Controls
            // 1. Voice & Sound Pill Button
            Material(
              color: Colors.white.withValues(alpha: 0.85),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
                side: const BorderSide(color: AppColors.ivoryBorder, width: 1),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(24),
                onTap: onVoiceSoundTap,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      Icon(Icons.graphic_eq_rounded, size: 18, color: AppColors.brownDeep),
                      SizedBox(width: 6),
                      Text(
                        'Voice & Sound',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppColors.brownDeep,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            const SizedBox(width: 8),

            // 2. Profile Avatar Button
            Material(
              color: AppColors.ivoryCard.withValues(alpha: 0.9),
              shape: const CircleBorder(
                side: BorderSide(color: AppColors.ivoryBorder, width: 1.2),
              ),
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: onProfileTap,
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: CircleAvatar(
                    radius: 14,
                    backgroundColor: AppColors.goldPrimary,
                    child: Text(
                      patient?.name.isNotEmpty == true ? patient!.name[0] : 'R',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
