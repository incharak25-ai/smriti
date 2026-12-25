import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app_config.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/utilities/localization_service.dart';
import '../../authentication/presentation/state/auth_notifier.dart';
import '../../authentication/presentation/widgets/environment_selector_dialog.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _speakerIdConsent = false;
  int? _retentionDays;
  bool _saving = false;

  Future<void> _savePreferences() async {
    final auth = ref.read(authNotifierProvider);
    if (!auth.isPatient) return;
    setState(() => _saving = true);
    try {
      await DioClient().dio.patch(
        ApiEndpoints.authPreferences,
        data: {
          'preferredLanguage': ref.read(localizationProvider).languageCode,
          'speakerIdConsent': _speakerIdConsent,
          'retentionDays': _retentionDays,
        },
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(backgroundColor: AppColors.forestGreen, content: Text('Privacy & retention preferences saved.')),
        );
      }
    } on DioException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Could not sync preferences: ${e.message}')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authNotifierProvider);
    final loc = ref.watch(localizationProvider);
    final name = auth.patient?.name ?? auth.caregiver?.name ?? 'User';

    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navSettings', 'Settings & Privacy'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppColors.goldPrimary,
                child: Icon(Icons.person_rounded, color: Colors.white),
              ),
              title: Text(name, style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(auth.isPatient ? 'Elderly User Account' : 'Caregiver Account'),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(loc.t('languageLabel'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                  const SizedBox(height: 10),
                  SegmentedButton<String>(
                    segments: const [
                      ButtonSegment(value: 'en', label: Text('English')),
                      ButtonSegment(value: 'kn', label: Text('ಕನ್ನಡ (Kannada)')),
                    ],
                    selected: {loc.languageCode},
                    onSelectionChanged: (s) async {
                      await ref.read(localizationProvider.notifier).setLanguage(s.first);
                      await _savePreferences();
                    },
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Column(
              children: [
                SwitchListTile.adaptive(
                  value: _speakerIdConsent,
                  title: Text(loc.t('speakerIdConsent')),
                  subtitle: const Text('Only applies when you explicitly enable voice identification on a Person Profile.'),
                  onChanged: (v) async {
                    setState(() => _speakerIdConsent = v);
                    await _savePreferences();
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  title: Text(loc.t('retentionLabel')),
                  subtitle: Text(_retentionDays == null ? loc.t('keepForever') : 'Retain for $_retentionDays days'),
                  trailing: DropdownButton<int?>(
                    value: _retentionDays,
                    items: [
                      DropdownMenuItem<int?>(value: null, child: Text('Long-term (Keep)')),
                      const DropdownMenuItem<int?>(value: 90, child: Text('90 Days')),
                      const DropdownMenuItem<int?>(value: 365, child: Text('1 Year')),
                    ],
                    onChanged: (val) async {
                      setState(() => _retentionDays = val);
                      await _savePreferences();
                    },
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.dns_rounded, color: AppColors.goldDark),
                  title: const Text('Backend Server'),
                  subtitle: Text(AppConfig.rawBackendUrl),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => showDialog(
                    context: context,
                    builder: (_) => const EnvironmentSelectorDialog(),
                  ).then((_) => setState(() {})),
                ),
              ],
            ),
          ),
          if (_saving)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: LinearProgressIndicator(color: AppColors.goldPrimary),
            ),
          const SizedBox(height: 20),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.error,
              side: const BorderSide(color: AppColors.error),
            ),
            onPressed: () async {
              await ref.read(authNotifierProvider.notifier).logout();
              if (context.mounted) Navigator.of(context).popUntil((r) => r.isFirst);
            },
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Sign Out'),
          ),
        ],
      ),
    );
  }
}
