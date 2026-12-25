import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../features/memory_bank/domain/memory_model.dart';

class CategoryBadge extends StatelessWidget {
  final MemoryCategory category;

  const CategoryBadge({super.key, required this.category});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.goldPrimary.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.goldPrimary.withValues(alpha: 0.35)),
      ),
      child: Text(
        category.label,
        style: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: AppColors.brownDeep,
        ),
      ),
    );
  }
}

class SmritiEmptyCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const SmritiEmptyCard({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: AppColors.ivoryCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.ivoryBorder),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 42, color: AppColors.goldDark),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppColors.brownDeep,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 13, color: AppColors.brownMuted),
          ),
        ],
      ),
    );
  }
}
