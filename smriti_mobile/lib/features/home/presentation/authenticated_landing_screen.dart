import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../app_config.dart';
import '../../authentication/presentation/state/auth_notifier.dart';
import '../../authentication/presentation/widgets/ginkgo_logo_header.dart';
import '../../caregiver_portal/presentation/caregiver_dashboard_screen.dart';
import '../../games/presentation/cognitive_games_screen.dart';

/// Screen displayed when user successfully authenticates against the live backend
class AuthenticatedLandingScreen extends ConsumerWidget {
  const AuthenticatedLandingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authNotifierProvider);

    if (!authState.isAuthenticated) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(color: AppColors.goldPrimary),
        ),
      );
    }

    final isPatient = authState.isPatient;
    final patient = authState.patient;
    final caregiver = authState.caregiver;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Smriti Sanctuary'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout_rounded, color: AppColors.error),
            tooltip: 'Logout',
            onPressed: () async {
              final confirm = await showDialog<bool>(
                context: context,
                builder: (context) => AlertDialog(
                  backgroundColor: AppColors.ivoryCard,
                  title: const Text('Sign Out'),
                  content: const Text(
                      'Are you sure you want to end your current session?'),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context, false),
                      child: const Text('Cancel'),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.error,
                      ),
                      onPressed: () => Navigator.pop(context, true),
                      child: const Text('Sign Out'),
                    ),
                  ],
                ),
              );

              if (confirm == true) {
                await ref.read(authNotifierProvider.notifier).logout();
              }
            },
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const GinkgoLogoHeader(compact: true),
                  const SizedBox(height: 20),

                  // Success Badge
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.forestGreen.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: AppColors.forestGreen.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.verified_user_rounded,
                          color: AppColors.forestGreen,
                          size: 24,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isPatient
                                    ? 'Patient Session Authenticated'
                                    : 'Caregiver Session Authenticated',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.forestGreen,
                                  fontSize: 14,
                                ),
                              ),
                              Text(
                                'Connected to: ${AppConfig.rawBackendUrl}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.brownMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 24),

                  // User Profile Card
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              CircleAvatar(
                                radius: 28,
                                backgroundColor: AppColors.goldPrimary,
                                child: Text(
                                  isPatient
                                      ? (patient?.name.isNotEmpty == true
                                          ? patient!.name[0]
                                          : 'P')
                                      : (caregiver?.name.isNotEmpty == true
                                          ? caregiver!.name[0]
                                          : 'C'),
                                  style: const TextStyle(
                                    fontSize: 24,
                                    fontWeight: FontWeight.bold,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      isPatient
                                          ? (patient?.name ?? 'Patient')
                                          : (caregiver?.name ?? 'Caregiver'),
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleLarge
                                          ?.copyWith(
                                            color: AppColors.brownDeep,
                                          ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      isPatient
                                          ? '${patient?.cognitiveStage ?? "Early Support"} • ${patient?.language ?? "Assamese"}'
                                          : '${caregiver?.role.toUpperCase() ?? "CLINICIAN"} • ${caregiver?.email ?? ""}',
                                      style: const TextStyle(
                                        color: AppColors.brownMuted,
                                        fontSize: 13,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),

                          const SizedBox(height: 20),
                          const Divider(color: AppColors.ivoryBorder),
                          const SizedBox(height: 12),

                          if (isPatient && patient != null) ...[
                            _buildInfoRow('Age', '${patient.age ?? 74} years'),
                            _buildInfoRow('Location', patient.location ?? 'Guwahati, Assam'),
                            _buildInfoRow('Caregiver', patient.primaryCaregiver ?? 'Dr. Ananya Sharma'),
                            _buildInfoRow('Emergency', patient.emergencyContact ?? '+91 98640 54321'),
                            _buildInfoRow('Tier', 'Tier ${patient.tier ?? 1} (Familiar NER Environment)'),
                            if (patient.notes != null)
                              _buildInfoRow('Personal Notes', patient.notes!),
                          ] else if (caregiver != null) ...[
                            _buildInfoRow('Email', caregiver.email),
                            _buildInfoRow('Role', caregiver.role),
                            _buildInfoRow('Assigned Patients', '${caregiver.patientIds.length} Active Patients'),
                            if (caregiver.contact != null)
                              _buildInfoRow('Phone', caregiver.contact!),
                          ],
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Session Security Information
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: const [
                              Icon(Icons.shield_rounded,
                                  size: 18, color: AppColors.goldPrimary),
                              SizedBox(width: 8),
                              Text(
                                'Hardware-Backed Keystore Session',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                  color: AppColors.brownDeep,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'JWT Token: ${authState.token?.substring(0, 24)}... (365-day persistent session saved in EncryptedSharedPreferences)',
                            style: const TextStyle(
                              fontSize: 11,
                              fontFamily: 'monospace',
                              color: AppColors.brownMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 28),

                  ElevatedButton.icon(
                    icon: const Icon(Icons.medical_services_rounded),
                    label: const Text('Open Caregiver Portal'),
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const CaregiverDashboardScreen()),
                      );
                    },
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.refresh_rounded, color: AppColors.goldPrimary),
                    label: const Text('Re-verify Backend Connection'),
                    onPressed: () {
                      ref.read(authNotifierProvider.notifier).checkAuthStatus();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          backgroundColor: AppColors.forestGreen,
                          content: Text('Session status re-verified with backend.'),
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.extension_rounded, color: AppColors.goldPrimary),
                    label: const Text('Open Cognitive Games Library', style: TextStyle(color: AppColors.espresso)),
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const CognitiveGamesScreen()),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: const TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 13,
                color: AppColors.brownMuted,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.espresso,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
