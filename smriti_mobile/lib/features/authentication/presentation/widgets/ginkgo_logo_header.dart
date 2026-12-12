import 'package:flutter/material.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../core/constants/app_colors.dart';

/// Smriti Golden Ginkgo Brand Header
/// Displays the official ginkgo leaf and crescent logo with serif branding.
class GinkgoLogoHeader extends StatelessWidget {
  final String? subtitle;
  final bool compact;

  const GinkgoLogoHeader({
    super.key,
    this.subtitle,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final logoHeight = compact ? 80.0 : (size.height < 700 ? 95.0 : 120.0);

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Golden Ginkgo Brand Logo Asset
        Hero(
          tag: 'smriti_ginkgo_logo',
          child: Image.asset(
            AppAssets.fullLogoCroppedTransparent,
            height: logoHeight,
            fit: BoxFit.contain,
            errorBuilder: (context, error, stackTrace) {
              // Graceful fallback to symbol or icon if cropped logo not ready
              return Image.asset(
                AppAssets.symbolTransparent,
                height: logoHeight,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) => const Icon(
                  Icons.eco_rounded,
                  size: 64,
                  color: AppColors.goldPrimary,
                ),
              );
            },
          ),
        ),
        if (subtitle != null) ...[
          const SizedBox(height: 12),
          Text(
            subtitle!,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.brownMuted,
                  letterSpacing: 0.5,
                  fontSize: 14,
                ),
          ),
        ],
      ],
    );
  }
}
