import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../app_config.dart';
import 'patient_login_screen.dart';
import 'caregiver_login_screen.dart';
import 'widgets/ginkgo_logo_header.dart';
import 'widgets/environment_selector_dialog.dart';

/// Role Selection Screen
/// Welcoming portal for older adults and family caregivers.
class RoleSelectionScreen extends StatelessWidget {
  const RoleSelectionScreen({super.key});

  void _openEnvironmentDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => const EnvironmentSelectorDialog(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Stack(
          children: [
            // Ambient soft background glow
            Positioned(
              top: -80,
              right: -80,
              child: Container(
                width: 250,
                height: 250,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.champagne.withValues(alpha: 0.35),
                ),
              ),
            ),

            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 440),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      // Ginkgo Brand Logo & Tagline
                      const GinkgoLogoHeader(
                        subtitle: 'Memories • Companionship • Continuity',
                      ),
                      const SizedBox(height: 36),

                      Text(
                        'Welcome to your Sanctuary',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              color: AppColors.brownDeep,
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Please choose how you wish to enter Smriti today.',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                      const SizedBox(height: 32),

                      // Option 1: Patient Entrance (Primary, tactile card)
                      _buildRoleCard(
                        context: context,
                        title: 'I am a Patient',
                        subtitle: 'Enter with your easy 4-digit PIN',
                        icon: Icons.person_rounded,
                        isPrimary: true,
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const PatientLoginScreen(),
                            ),
                          );
                        },
                      ),

                      const SizedBox(height: 18),

                      // Option 2: Caregiver Entrance
                      _buildRoleCard(
                        context: context,
                        title: 'I am a Caregiver / Doctor',
                        subtitle: 'Sign in with your email and password',
                        icon: Icons.medical_services_outlined,
                        isPrimary: false,
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const CaregiverLoginScreen(),
                            ),
                          );
                        },
                      ),

                      const SizedBox(height: 36),

                      // Environment Info Chip
                      InkWell(
                        borderRadius: BorderRadius.circular(20),
                        onTap: () => _openEnvironmentDialog(context),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.ivoryCard,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: AppColors.ivoryBorder),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.cloud_done_rounded,
                                size: 14,
                                color: AppColors.forestGreen,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                AppConfig.environmentName,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                  color: AppColors.brownMuted,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                Icons.tune_rounded,
                                size: 13,
                                color: AppColors.goldPrimary,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRoleCard({
    required BuildContext context,
    required String title,
    required String subtitle,
    required IconData icon,
    required bool isPrimary,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: isPrimary ? AppColors.ivoryLight : AppColors.ivoryCard,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(
              color: isPrimary ? AppColors.goldPrimary : AppColors.ivoryBorder,
              width: isPrimary ? 2 : 1.2,
            ),
            boxShadow: [
              BoxShadow(
                color: isPrimary
                    ? AppColors.goldPrimary.withValues(alpha: 0.12)
                    : Colors.black.withValues(alpha: 0.03),
                blurRadius: 16,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isPrimary
                      ? AppColors.goldPrimary
                      : AppColors.champagne.withValues(alpha: 0.5),
                ),
                child: Icon(
                  icon,
                  size: 28,
                  color: isPrimary ? Colors.white : AppColors.brownDeep,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontSize: 17,
                            color: AppColors.brownDeep,
                          ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontSize: 13,
                            color: AppColors.brownMuted,
                          ),
                    ),
                  ],
                ),
              ),
              Icon(
                Icons.arrow_forward_ios_rounded,
                size: 16,
                color: isPrimary ? AppColors.goldPrimary : AppColors.brownMuted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
