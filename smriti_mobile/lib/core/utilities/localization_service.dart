import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AppLocalizationState {
  final String languageCode; // 'en' or 'kn'
  final Map<String, String> strings;

  const AppLocalizationState({
    this.languageCode = 'en',
    required this.strings,
  });

  String t(String key, [String? fallback]) {
    return strings[key] ?? fallback ?? key;
  }

  AppLocalizationState copyWith({
    String? languageCode,
    Map<String, String>? strings,
  }) {
    return AppLocalizationState(
      languageCode: languageCode ?? this.languageCode,
      strings: strings ?? this.strings,
    );
  }
}

const Map<String, String> _defaultEn = {
  'appName': 'Smriti',
  'tagline': 'Memories • Companionship • Continuity',
  'navHome': 'Home',
  'navMemories': 'Memory Bank',
  'navPeople': 'People',
  'navDailySummary': 'Daily Gist',
  'navAskSaathi': 'Ask Saathi',
  'navRecordVoice': 'Voice Diary',
  'navVideoDiary': 'Video Diary',
  'navFamily': 'Family',
  'navSettings': 'Settings',
  'todayMemory': "Today's Memory",
  'yesterdayMemory': "Yesterday's Memory",
  'weeklyOverview': 'Weekly Overview',
  'searchMemories': 'Search memories, people, events...',
  'addPerson': 'Add Person',
  'editPerson': 'Edit Person',
  'mergeProfiles': 'Merge Duplicate',
  'confirmIdentity': 'Confirm Person Identity',
  'confirmUncertain': 'Confirm Memory',
  'recordingConsent': 'I confirm consent to record this conversation.',
  'speakerIdConsent': 'Allow optional speaker identification for known contacts',
  'shareWithFamily': 'Share with Family',
  'revokeSharing': 'Private Only',
  'askSaathiPlaceholder': 'Ask Saathi about people, promises, events or past days...',
  'noMemoriesFound': 'No recorded memories match your query yet.',
  'languageLabel': 'Language',
  'retentionLabel': 'Memory Retention',
  'keepForever': 'Keep long-term (No auto-delete)',
};

const Map<String, String> _defaultKn = {
  'appName': 'ಸ್ಮೃತಿ',
  'tagline': 'ನೆನಪುಗಳು • ಒಡನಾಟ • ನಿರಂತರತೆ',
  'navHome': 'ಮನೆ',
  'navMemories': 'ನೆನಪಿನ ಬ್ಯಾಂಕ್',
  'navPeople': 'ವ್ಯಕ್ತಿಗಳು',
  'navDailySummary': 'ದೈನಂದಿನ ಸಾರಾಂಶ',
  'navAskSaathi': 'ಸಾಥಿಯನ್ನು ಕೇಳಿ',
  'navRecordVoice': 'ಧ್ವನಿ ದಿನಚರಿ',
  'navVideoDiary': 'ವೀಡಿಯೊ ದಿನಚರಿ',
  'navFamily': 'ಕುಟುಂಬ',
  'navSettings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  'todayMemory': 'ಇಂದಿನ ನೆನಪು',
  'yesterdayMemory': 'ನಿನ್ನೆಯ ನೆನಪು',
  'weeklyOverview': 'ವಾರದ ಅವಲೋಕನ',
  'searchMemories': 'ನೆನಪುಗಳು, ವ್ಯಕ್ತಿಗಳು, ಘಟನೆಗಳನ್ನು ಹುಡುಕಿ...',
  'addPerson': 'ವ್ಯಕ್ತಿಯನ್ನು ಸೇರಿಸಿ',
  'editPerson': 'ವ್ಯಕ್ತಿಯನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ',
  'mergeProfiles': 'ನಕಲಿ ಪ್ರೊಫೈಲ್ ವಿಲೀನಗೊಳಿಸಿ',
  'confirmIdentity': 'ವ್ಯಕ್ತಿಯ ಗುರುತನ್ನು ದೃಢೀಕರಿಸಿ',
  'confirmUncertain': 'ನೆನಪನ್ನು ದೃಢೀಕರಿಸಿ',
  'recordingConsent': 'ಈ ಸಂಭಾಷಣೆಯನ್ನು ರೆಕಾರ್ಡ್ ಮಾಡಲು ನನ್ನ ಸಮ್ಮತಿ ಇದೆ.',
  'speakerIdConsent': 'ಪರಿಚಿತ ಸಂಪರ್ಕಗಳಿಗೆ ಐಚ್ಛಿಕ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಗೆ ಅನುಮತಿ ನೀಡಿ',
  'shareWithFamily': 'ಕುಟುಂಬದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ',
  'revokeSharing': 'ಖಾಸಗಿ ಮಾತ್ರ',
  'askSaathiPlaceholder': 'ವ್ಯಕ್ತಿಗಳು, ಭರವಸೆಗಳು ಅಥವಾ ಹಳೆಯ ದಿನಗಳ ಬಗ್ಗೆ ಸಾಥಿಯನ್ನು ಕೇಳಿ...',
  'noMemoriesFound': 'ಇನ್ನೂ ಆ ನೆನಪು ದಾಖಲಾಗಿಲ್ಲ.',
  'languageLabel': 'ಭಾಷೆ',
  'retentionLabel': 'ನೆನಪು ಸಂಗ್ರಹಣೆ',
  'keepForever': 'ದೀರ್ಘಕಾಲ ಇರಿಸಿ (ಸ್ವಯಂ ಅಳಿಸುವಿಕೆ ಇಲ್ಲ)',
};

final localizationProvider =
    StateNotifierProvider<LocalizationNotifier, AppLocalizationState>((ref) {
  return LocalizationNotifier();
});

class LocalizationNotifier extends StateNotifier<AppLocalizationState> {
  static const _langPrefKey = 'smriti_app_language_code';
  bool _hasExplicitLanguage = false;

  LocalizationNotifier()
      : super(const AppLocalizationState(languageCode: 'en', strings: _defaultEn)) {
    _loadSavedLanguage();
  }

  Future<void> _loadSavedLanguage() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString(_langPrefKey) ?? 'en';
      if (!_hasExplicitLanguage) {
        await _applyLanguage(saved, persist: false);
      }
    } catch (_) {}
  }

  Future<void> setLanguage(String code) async {
    _hasExplicitLanguage = true;
    await _applyLanguage(code, persist: true);
  }

  Future<void> _applyLanguage(String code, {required bool persist}) async {
    final norm = code == 'kn' ? 'kn' : 'en';
    Map<String, String> loaded = norm == 'kn' ? Map.from(_defaultKn) : Map.from(_defaultEn);
    try {
      final raw = await rootBundle.loadString('lib/localization/$norm.json');
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      loaded = decoded.map((k, v) => MapEntry(k, v.toString()));
    } catch (_) {}

    if (mounted) {
      state = AppLocalizationState(languageCode: norm, strings: loaded);
    }
    if (persist) {
      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString(_langPrefKey, norm);
      } catch (_) {}
    }
  }
}
