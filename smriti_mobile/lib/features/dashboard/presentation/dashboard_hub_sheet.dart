import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utilities/localization_service.dart';
import '../../ask_saathi/presentation/ask_saathi_screen.dart';
import '../../daily_summary/presentation/daily_summary_screen.dart';
import '../../face_recognition/presentation/face_recognition_screen.dart';
import '../../family_portal/presentation/family_portal_screen.dart';
import '../../memory_bank/presentation/memory_bank_screen.dart';
import '../../memory_retrieval/presentation/memory_retrieval_screen.dart';
import '../../person_profiles/presentation/person_profiles_screen.dart';
import '../../settings/presentation/settings_screen.dart';
import '../../video_diary/presentation/video_diary_screen.dart';
import '../../voice_recording/presentation/voice_diary_screen.dart';

class DashboardHubSheet extends ConsumerWidget {
  const DashboardHubSheet({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final loc = ref.watch(localizationProvider);
    final items = [
      (icon: Icons.support_agent_rounded, label: loc.t('navAskSaathi'), screen: const AskSaathiScreen()),
      (icon: Icons.people_rounded, label: loc.t('navPeople'), screen: const PersonProfilesScreen()),
      (icon: Icons.auto_stories_rounded, label: loc.t('navMemories'), screen: const MemoryBankScreen()),
      (icon: Icons.today_rounded, label: loc.t('navDailySummary'), screen: const DailySummaryScreen()),
      (icon: Icons.mic_rounded, label: loc.t('navRecordVoice'), screen: const VoiceDiaryScreen()),
      (icon: Icons.videocam_rounded, label: loc.t('navVideoDiary'), screen: const VideoDiaryScreen()),
      (icon: Icons.search_rounded, label: 'Memory Search', screen: const MemoryRetrievalScreen()),
      (icon: Icons.family_restroom_rounded, label: loc.t('navFamily'), screen: const FamilyPortalScreen()),
      (icon: Icons.settings_rounded, label: loc.t('navSettings'), screen: const SettingsScreen()),
      (icon: Icons.face_retouching_natural_rounded, label: 'Face Recall', screen: const FaceRecognitionScreen()),
    ];

    return Container(
      constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.78),
      decoration: const BoxDecoration(
        color: AppColors.ivoryLight,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
          Container(
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.ivoryBorder,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'Smriti Memory Sanctuary',
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
          ),
          const SizedBox(height: 16),
          GridView.count(
            shrinkWrap: true,
            crossAxisCount: 3,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 1.05,
            physics: const NeverScrollableScrollPhysics(),
            children: items
                .map(
                  (item) => InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(context, MaterialPageRoute(builder: (_) => item.screen));
                    },
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppColors.ivoryCard,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: AppColors.ivoryBorder),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(item.icon, size: 28, color: AppColors.goldDark),
                          const SizedBox(height: 8),
                          Text(
                            item.label,
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: AppColors.brownDeep,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                )
                .toList(),
          ),
          ],
        ),
      ),
    );
  }
}
