import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';

/// Modal dialog presented when older adult taps an interactive object in the 3D scene
class InteractiveObjectModal extends StatelessWidget {
  final Map<String, dynamic> objectData;
  final VoidCallback onDismiss;

  const InteractiveObjectModal({
    super.key,
    required this.objectData,
    required this.onDismiss,
  });

  @override
  Widget build(BuildContext context) {
    final title = objectData['name'] ?? 'Familiar Cultural Memory';
    final hint = objectData['hint'] ?? 'A comforting moment from your sanctuary.';

    return Dialog(
      backgroundColor: AppColors.ivoryCard,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.goldPrimary.withValues(alpha: 0.15),
              ),
              child: const Icon(
                Icons.spa_rounded,
                size: 32,
                color: AppColors.goldPrimary,
              ),
            ),
            const SizedBox(height: 18),

            Text(
              title,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontFamily: 'serif',
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.brownDeep,
              ),
            ),
            const SizedBox(height: 8),

            Text(
              hint,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 14,
                color: AppColors.brownMuted,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 24),

            ElevatedButton(
              style: ElevatedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
              ),
              onPressed: onDismiss,
              child: const Text('Return to Living Room'),
            ),
          ],
        ),
      ),
    );
  }
}
