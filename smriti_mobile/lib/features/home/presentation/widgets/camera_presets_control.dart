import 'dart:ui';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';

/// Bottom-Left Camera Presets Bar
class CameraPresetsControl extends StatelessWidget {
  final String activePreset;
  final ValueChanged<String> onPresetSelected;
  final VoidCallback onOpenEnvironments;
  final String activeEnvironmentName;

  const CameraPresetsControl({
    super.key,
    required this.activePreset,
    required this.onPresetSelected,
    required this.onOpenEnvironments,
    required this.activeEnvironmentName,
  });

  @override
  Widget build(BuildContext context) {
    final presets = [
      (id: 'overview', label: 'Living Room'),
      (id: 'table', label: 'Chai Table'),
      (id: 'window', label: 'Garden Window'),
      (id: 'plants', label: 'Tulsi & Urli'),
    ];

    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          decoration: BoxDecoration(
            color: const Color(0xFF3F2B20).withValues(alpha: 0.65),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.18),
              width: 1,
            ),
          ),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
              // Worlds / Environment Switcher Button
              Material(
                color: AppColors.goldPrimary,
                borderRadius: BorderRadius.circular(18),
                child: InkWell(
                  borderRadius: BorderRadius.circular(18),
                  onTap: onOpenEnvironments,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.explore_rounded, size: 14, color: Colors.white),
                        const SizedBox(width: 4),
                        Text(
                          activeEnvironmentName,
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
              ),

              const SizedBox(width: 6),
              const SizedBox(
                height: 18,
                child: VerticalDivider(color: Colors.white24, width: 1),
              ),
              const SizedBox(width: 6),

              // Camera Presets
              ...presets.map((p) {
                final isSelected = activePreset == p.id;
                return Material(
                  color: isSelected
                      ? Colors.white.withValues(alpha: 0.28)
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => onPresetSelected(p.id),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 5,
                      ),
                      child: Text(
                        p.label,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight:
                              isSelected ? FontWeight.w700 : FontWeight.w500,
                          color: isSelected
                              ? Colors.white
                              : Colors.white.withValues(alpha: 0.75),
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
        ),
      ),
    );
  }
}
