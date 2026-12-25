import 'package:flutter/material.dart';
import '../../../../app_config.dart';
import '../../../../core/constants/app_colors.dart';

/// Dialog to view or switch backend environment (Production Render vs Staging vs Local)
class EnvironmentSelectorDialog extends StatefulWidget {
  const EnvironmentSelectorDialog({super.key});

  @override
  State<EnvironmentSelectorDialog> createState() =>
      _EnvironmentSelectorDialogState();
}

class _EnvironmentSelectorDialogState extends State<EnvironmentSelectorDialog> {
  late AppEnvironment _selectedEnv;
  late TextEditingController _customController;

  @override
  void initState() {
    super.initState();
    _selectedEnv = AppConfig.environment;
    _customController = TextEditingController(text: AppConfig.rawBackendUrl);
  }

  @override
  void dispose() {
    _customController.dispose();
    super.dispose();
  }

  Widget _buildEnvOption({
    required String title,
    required String subtitle,
    required AppEnvironment env,
  }) {
    final isSelected = _selectedEnv == env;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => setState(() => _selectedEnv = env),
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: isSelected
              ? AppColors.goldPrimary.withValues(alpha: 0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: isSelected ? AppColors.goldPrimary : Colors.transparent,
            width: 1.5,
          ),
        ),
        child: Row(
          children: [
            Icon(
              isSelected
                  ? Icons.radio_button_checked_rounded
                  : Icons.radio_button_unchecked_rounded,
              color: isSelected ? AppColors.goldPrimary : AppColors.brownMuted,
              size: 20,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                      color: AppColors.espresso,
                      fontSize: 14,
                    ),
                  ),
                  if (subtitle.isNotEmpty)
                    Text(
                      subtitle,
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
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: AppColors.ivoryCard,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Row(
        children: [
          const Icon(Icons.cloud_sync_rounded, color: AppColors.goldPrimary),
          const SizedBox(width: 10),
          Text(
            'Backend Environment',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.brownDeep,
                ),
          ),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Current Base URL:\n${AppConfig.apiBaseUrl}',
              style: const TextStyle(
                fontSize: 12,
                fontFamily: 'monospace',
                color: AppColors.brownMuted,
              ),
            ),
            const SizedBox(height: 16),
            const Divider(color: AppColors.ivoryBorder),
            _buildEnvOption(
              title: 'Production (Render Cloud)',
              subtitle: 'https://smriti-backend-nwrl.onrender.com',
              env: AppEnvironment.production,
            ),
            _buildEnvOption(
              title: 'Android Emulator (10.0.2.2:5000)',
              subtitle: 'Host machine loopback',
              env: AppEnvironment.development,
            ),
            _buildEnvOption(
              title: 'Custom Backend URL',
              subtitle: 'Specify a remote server or ngrok tunnel',
              env: AppEnvironment.custom,
            ),
            if (_selectedEnv == AppEnvironment.custom) ...[
              const SizedBox(height: 10),
              TextField(
                controller: _customController,
                decoration: const InputDecoration(
                  hintText: 'https://your-custom-backend.com',
                  isDense: true,
                ),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel', style: TextStyle(color: AppColors.brownMuted)),
        ),
        ElevatedButton(
          onPressed: () async {
            final custom = _selectedEnv == AppEnvironment.custom
                ? _customController.text.trim()
                : null;
            await AppConfig.setEnvironment(_selectedEnv, customUrl: custom);
            if (context.mounted) {
              Navigator.pop(context, true);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  backgroundColor: AppColors.forestGreen,
                  content: Text('Switched to ${AppConfig.environmentName}'),
                ),
              );
            }
          },
          child: const Text('Save & Apply'),
        ),
      ],
    );
  }
}
