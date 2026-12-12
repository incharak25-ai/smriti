import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/services/app_audio_service.dart';
import '../../../authentication/presentation/state/auth_notifier.dart';
import '../../data/games_repository.dart';
import '../../domain/models/game_session_model.dart';

class GamesState {
  final int streakDays;
  final bool isSpeaking;
  final bool isSubmitting;
  final List<GameSessionModel> recentSessions;
  final String? errorMessage;

  const GamesState({
    this.streakDays = 14,
    this.isSpeaking = false,
    this.isSubmitting = false,
    this.recentSessions = const [],
    this.errorMessage,
  });

  GamesState copyWith({
    int? streakDays,
    bool? isSpeaking,
    bool? isSubmitting,
    List<GameSessionModel>? recentSessions,
    String? errorMessage,
  }) {
    return GamesState(
      streakDays: streakDays ?? this.streakDays,
      isSpeaking: isSpeaking ?? this.isSpeaking,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      recentSessions: recentSessions ?? this.recentSessions,
      errorMessage: errorMessage,
    );
  }
}

final gamesNotifierProvider =
    StateNotifierProvider<GamesNotifier, GamesState>((ref) {
  final repo = ref.watch(gamesRepositoryProvider);
  final authState = ref.watch(authNotifierProvider);
  final audioService = ref.watch(appAudioServiceProvider.notifier);
  return GamesNotifier(repo, authState.patient?.id ?? 'pat-1', audioService);
});

class GamesNotifier extends StateNotifier<GamesState> {
  final GamesRepository _repo;
  final String _patientId;
  final AppAudioService _audioService;

  GamesNotifier(this._repo, this._patientId, this._audioService) : super(const GamesState()) {
    loadPatientData();
  }

  Future<void> loadPatientData() async {
    try {
      final streak = await _repo.getPatientStreak(_patientId);
      final sessions = await _repo.getPatientSessions(_patientId);
      if (mounted) {
        state = state.copyWith(streakDays: streak, recentSessions: sessions);
      }
    } catch (_) {}
  }

  Future<void> speakText(String text) async {
    try {
      if (state.isSpeaking) {
        await _audioService.stop();
        if (mounted) state = state.copyWith(isSpeaking: false);
        return;
      }
      if (mounted) state = state.copyWith(isSpeaking: true);
      await _audioService.speak(text);
      if (mounted) state = state.copyWith(isSpeaking: false);
    } catch (_) {
      if (mounted) state = state.copyWith(isSpeaking: false);
    }
  }

  Future<void> stopSpeaking() async {
    try {
      await _audioService.stop();
      if (mounted) state = state.copyWith(isSpeaking: false);
    } catch (_) {}
  }

  Future<bool> recordGameSession({
    required String gameType,
    required String title,
    required int score,
    required String difficultyLevel,
    int mistakes = 0,
    double reactionTime = 2.5,
    int durationSeconds = 60,
    int currentLevel = 1,
    List<Map<String, dynamic>> roundDetails = const [],
  }) async {
    state = state.copyWith(isSubmitting: true);

    final session = GameSessionModel(
      patientId: _patientId,
      gameType: gameType,
      title: title,
      score: score,
      difficultyLevel: difficultyLevel,
      mistakes: mistakes,
      reactionTime: reactionTime,
      durationSeconds: durationSeconds,
      currentLevel: currentLevel,
      timestamp: DateTime.now(),
      roundDetails: roundDetails,
    );

    final success = await _repo.submitGameSession(session);
    final newStreak = await _repo.getPatientStreak(_patientId);
    final sessions = await _repo.getPatientSessions(_patientId);

    if (mounted) {
      state = state.copyWith(
        isSubmitting: false,
        streakDays: newStreak,
        recentSessions: sessions,
      );
    }

    return success;
  }

  @override
  void dispose() {
    _audioService.stop();
    super.dispose();
  }
}
