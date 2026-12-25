import 'package:flutter/material.dart';
import '../features/ask_saathi/presentation/ask_saathi_screen.dart';
import '../features/caregiver_portal/presentation/caregiver_dashboard_screen.dart';
import '../features/daily_summary/presentation/daily_summary_screen.dart';
import '../features/face_recognition/presentation/face_recognition_screen.dart';
import '../features/family_portal/presentation/family_portal_screen.dart';
import '../features/games/presentation/cognitive_games_screen.dart';
import '../features/memory_bank/presentation/memory_bank_screen.dart';
import '../features/memory_retrieval/presentation/memory_retrieval_screen.dart';
import '../features/person_profiles/presentation/person_profiles_screen.dart';
import '../features/reminders/presentation/daily_care_screen.dart';
import '../features/settings/presentation/settings_screen.dart';
import '../features/video_diary/presentation/video_diary_screen.dart';
import '../features/voice_recording/presentation/voice_diary_screen.dart';

/// Shared route observer so background 3D WebGL rendering pauses when sub-screens cover home.
final RouteObserver<PageRoute<dynamic>> smritiRouteObserver =
    RouteObserver<PageRoute<dynamic>>();

class AppRoutes {
  AppRoutes._();

  static const String memoryBank = '/memory-bank';
  static const String personProfiles = '/person-profiles';
  static const String memoryRetrieval = '/memory-retrieval';
  static const String dailySummary = '/daily-summary';
  static const String askSaathi = '/ask-saathi';
  static const String voiceDiary = '/voice-diary';
  static const String videoDiary = '/video-diary';
  static const String reminders = '/reminders';
  static const String games = '/games';
  static const String familyPortal = '/family-portal';
  static const String faceRecognition = '/face-recognition';
  static const String caregiverPortal = '/caregiver-portal';
  static const String settings = '/settings';

  static Route<dynamic>? onGenerateRoute(RouteSettings routeSettings) {
    switch (routeSettings.name) {
      case memoryBank:
        return MaterialPageRoute(builder: (_) => const MemoryBankScreen());
      case personProfiles:
        return MaterialPageRoute(builder: (_) => const PersonProfilesScreen());
      case memoryRetrieval:
        return MaterialPageRoute(builder: (_) => const MemoryRetrievalScreen());
      case dailySummary:
        return MaterialPageRoute(builder: (_) => const DailySummaryScreen());
      case askSaathi:
        return MaterialPageRoute(builder: (_) => const AskSaathiScreen());
      case voiceDiary:
        return MaterialPageRoute(builder: (_) => const VoiceDiaryScreen());
      case videoDiary:
        return MaterialPageRoute(builder: (_) => const VideoDiaryScreen());
      case reminders:
        return MaterialPageRoute(builder: (_) => const DailyCareScreen());
      case games:
        return MaterialPageRoute(builder: (_) => const CognitiveGamesScreen());
      case familyPortal:
        return MaterialPageRoute(builder: (_) => const FamilyPortalScreen());
      case faceRecognition:
        return MaterialPageRoute(builder: (_) => const FaceRecognitionScreen());
      case caregiverPortal:
        return MaterialPageRoute(builder: (_) => const CaregiverDashboardScreen());
      case settings:
        return MaterialPageRoute(builder: (_) => const SettingsScreen());
      default:
        return null;
    }
  }
}
