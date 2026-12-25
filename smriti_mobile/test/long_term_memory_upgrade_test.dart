import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smriti_mobile/app/router.dart';
import 'package:smriti_mobile/core/network/api_endpoints.dart';
import 'package:smriti_mobile/core/utilities/localization_service.dart';
import 'package:smriti_mobile/features/ask_saathi/domain/saathi_models.dart';
import 'package:smriti_mobile/features/ask_saathi/presentation/ask_saathi_screen.dart';
import 'package:smriti_mobile/features/daily_summary/domain/daily_summary_model.dart';
import 'package:smriti_mobile/features/daily_summary/presentation/daily_summary_screen.dart';
import 'package:smriti_mobile/features/memory_bank/domain/memory_model.dart';
import 'package:smriti_mobile/features/memory_bank/presentation/memory_bank_screen.dart';
import 'package:smriti_mobile/features/person_profiles/domain/person_model.dart';
import 'package:smriti_mobile/features/person_profiles/presentation/person_profiles_screen.dart';
import 'package:smriti_mobile/features/settings/presentation/settings_screen.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('Smriti Long-Term Memory, Person Profiles & Security Tests', () {
    test('All 10 Memory Categories (A-J) & MemoryModel serialization work cleanly', () {
      expect(MemoryCategory.values.length, 10);

      final mem = MemoryModel.fromJson({
        '_id': 'm1',
        'memoryId': 'mem_uuid_1',
        'userId': 'u1',
        'personId': 'p1',
        'personName': 'Ananya',
        'content': 'My daughter Ananya lives in Mysore and teaches at a school.',
        'category': 'family_relationships',
        'confidenceScore': 0.92,
        'status': 'needs_confirmation',
        'isUncertain': true,
        'tags': ['ananya', 'mysore'],
        'locations': ['Mysore'],
        'dateKey': '2026-12-20',
        'sharedWithFamily': true,
      });

      expect(mem.category, MemoryCategory.familyRelationships);
      expect(mem.personName, 'Ananya');
      expect(mem.needsConfirmation, isTrue);
      expect(mem.sharedWithFamily, isTrue);
      expect(mem.locations, contains('Mysore'));
    });

    test('PersonModel enforces speaker-ID consent privacy on serialization', () {
      const personNoConsent = PersonModel(
        id: 'p1',
        userId: 'u1',
        name: 'Ananya',
        relationship: 'Daughter',
        location: 'Mysore',
        occupation: 'Teacher',
        familyDetails: 'Has two children',
        voicePrintConsent: false,
        speakerLabel: 'voice_sig_123',
      );
      final json = personNoConsent.toJson();
      expect(json['voicePrintConsent'], isFalse);
      expect(json['speakerLabel'], '');
    });

    test('DailyOverviewBundle & SaathiAskResponse deserialize grounded data', () {
      final bundle = DailyOverviewBundle.fromJson({
        'todayKey': '2026-12-24',
        'yesterdayKey': '2026-12-23',
        'todaySummary': {
          '_id': 's1',
          'dateKey': '2026-12-24',
          'summaryText': 'You spoke about Ananya and her visit.',
          'peopleMentioned': ['Ananya'],
          'upcomingPlans': ['Visit next Sunday'],
        },
        'weeklyOverview': {
          'startDateKey': '2026-12-18',
          'endDateKey': '2026-12-24',
          'memoryCount': 4,
          'conversationCount': 2,
          'peopleEncountered': ['Ananya'],
        },
        'summaries': [],
      });

      expect(bundle.todaySummary?.peopleMentioned, contains('Ananya'));
      expect(bundle.weeklyOverview.memoryCount, 4);

      final saathi = SaathiAskResponse.fromJson({
        'reply': 'Ananya lives in Mysore.',
        'matchedMemories': [
          {
            '_id': 'm1',
            'userId': 'u1',
            'content': 'Ananya lives in Mysore.',
            'category': 'family_relationships',
            'dateKey': '2026-12-20',
          }
        ],
        'matchedPersons': [],
        'retrievalCount': 1,
        'source': 'retrieval_grounded',
      });

      expect(saathi.retrievalCount, 1);
      expect(saathi.matchedMemories.first.content, contains('Mysore'));
    });

    test('ApiEndpoints match verified Express backend paths', () {
      expect(ApiEndpoints.caregiverRegister, '/caregivers/signup');
      expect(ApiEndpoints.gameSessions, '/game-sessions');
      expect(ApiEndpoints.gameSessionsByPatient('p1'), '/game-sessions/p1');
      expect(ApiEndpoints.persons, '/persons');
      expect(ApiEndpoints.memories, '/memories');
      expect(ApiEndpoints.memoriesSearch, '/memories/search');
      expect(ApiEndpoints.conversations, '/conversations');
      expect(ApiEndpoints.summaries, '/summaries');
      expect(ApiEndpoints.saathiAsk, '/saathi/ask');
    });

    test('LocalizationNotifier switches between English and Kannada (kn)', () async {
      final notifier = LocalizationNotifier();
      expect(notifier.state.languageCode, 'en');
      expect(notifier.state.t('appName'), 'Smriti');

      await notifier.setLanguage('kn');
      expect(notifier.state.languageCode, 'kn');
      expect(notifier.state.t('appName'), 'ಸ್ಮೃತಿ');
    });

    test('Security check: No Gemini API keys exist in Flutter source code', () {
      final libDir = Directory('lib');
      expect(libDir.existsSync(), isTrue);
      for (final file in libDir.listSync(recursive: true).whereType<File>()) {
        if (!file.path.endsWith('.dart')) continue;
        final text = file.readAsStringSync();
        expect(text.contains('AIza'), isFalse, reason: 'Found potential API key in ${file.path}');
        expect(RegExp('GEMINI_API_KEY', caseSensitive: false).hasMatch(text), isFalse);
      }
    });

    testWidgets('Primary upgraded Flutter screens mount without WebView HTML wrappers', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            onGenerateRoute: AppRoutes.onGenerateRoute,
            home: const AskSaathiScreen(),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('Ask Saathi'), findsOneWidget);

      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: SettingsScreen())));
      await tester.pump();
      expect(find.text('Settings'), findsOneWidget);
      expect(find.text('ಕನ್ನಡ (Kannada)'), findsOneWidget);

      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: PersonProfilesScreen())));
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('People'), findsOneWidget);

      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: MemoryBankScreen())));
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('Memory Bank'), findsOneWidget);

      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: DailySummaryScreen())));
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('Daily Gist'), findsOneWidget);
    });
  });
}
