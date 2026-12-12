import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';

/// Modal bottom sheet allowing the older adult to step into 6 authentic living worlds
class EnvironmentsBottomSheet extends StatelessWidget {
  final String activeEnvironment;
  final ValueChanged<String> onEnvironmentSelected;

  const EnvironmentsBottomSheet({
    super.key,
    required this.activeEnvironment,
    required this.onEnvironmentSelected,
  });

  @override
  Widget build(BuildContext context) {
    final environments = [
      (
        id: 'home',
        name: 'Familiar Home',
        nameAssam: 'চিনাকি ঘৰ',
        desc: 'Warm living room with tea table & family memories',
        icon: Icons.home_rounded,
        color: const Color(0xFFC9953C),
      ),
      (
        id: 'assamese_village',
        name: 'Assamese Village',
        nameAssam: 'অসমীয়া গাঁও',
        desc: 'Peaceful rural courtyard with bamboo groves & tea garden vista',
        icon: Icons.forest_rounded,
        color: const Color(0xFF526B55),
      ),
      (
        id: 'local_market',
        name: 'Local Market',
        nameAssam: 'স্থানীয় বজাৰ',
        desc: 'Bustling vegetable stalls, fresh produce & friendly chatter',
        icon: Icons.shopping_basket_rounded,
        color: const Color(0xFFB86638),
      ),
      (
        id: 'riverside',
        name: 'Riverside Vista',
        nameAssam: 'নদীৰ ঘাট',
        desc: 'Serene country boat & quiet sunset breeze by the river',
        icon: Icons.waves_rounded,
        color: const Color(0xFF3B82F6),
      ),
      (
        id: 'celebration',
        name: 'Family Celebration',
        nameAssam: 'উৎসৱৰ চোতাল',
        desc: 'Festive Bihu evening with marigold garlands & glowing diyas',
        icon: Icons.celebration_rounded,
        color: const Color(0xFFD97706),
      ),
      (
        id: 'garden',
        name: 'Lush Garden',
        nameAssam: 'ফুলনি বাৰী',
        desc: 'Fragrant flowering courtyard with soothing birdsong',
        icon: Icons.yard_rounded,
        color: const Color(0xFF16A34A),
      ),
    ];

    return Container(
      decoration: const BoxDecoration(
        color: AppColors.ivoryCard,
        borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 44,
                height: 5,
                decoration: BoxDecoration(
                  color: AppColors.ivoryBorder,
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
            const SizedBox(height: 16),

            Row(
              children: const [
                Icon(Icons.explore_rounded, color: AppColors.goldPrimary, size: 24),
                SizedBox(width: 10),
                Text(
                  'Explore Living Environments',
                  style: TextStyle(
                    fontFamily: 'serif',
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.brownDeep,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            const Text(
              'Immerse in culturally familiar environments with authentic soundscapes and interactive memories.',
              style: TextStyle(fontSize: 13, color: AppColors.brownMuted),
            ),
            const SizedBox(height: 18),

            // Grid of environments
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 380),
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: environments.length,
                separatorBuilder: (context, index) => const SizedBox(height: 10),
                itemBuilder: (context, index) {
                  final env = environments[index];
                  final isSelected = activeEnvironment == env.id;

                  return Material(
                    color: isSelected
                        ? AppColors.champagne.withValues(alpha: 0.35)
                        : Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(20),
                      side: BorderSide(
                        color: isSelected
                            ? AppColors.goldPrimary
                            : AppColors.ivoryBorder,
                        width: isSelected ? 2 : 1,
                      ),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(20),
                      onTap: () {
                        onEnvironmentSelected(env.id);
                        Navigator.pop(context);
                      },
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Row(
                          children: [
                            Container(
                              width: 46,
                              height: 46,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: env.color.withValues(alpha: 0.15),
                              ),
                              child: Icon(env.icon, color: env.color, size: 24),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        env.name,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 15,
                                          color: AppColors.brownDeep,
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Text(
                                        env.nameAssam,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: AppColors.brownMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    env.desc,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppColors.brownMuted,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                              ),
                            ),
                            if (isSelected)
                              const Icon(
                                Icons.check_circle_rounded,
                                color: AppColors.goldPrimary,
                                size: 22,
                              ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
