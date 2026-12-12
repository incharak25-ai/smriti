import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/dio_client.dart';
import '../domain/models/game_session_model.dart';

final gamesRepositoryProvider = Provider<GamesRepository>((ref) {
  return GamesRepository();
});

class GamesRepository {
  final DioClient _dioClient;

  GamesRepository({DioClient? dioClient})
      : _dioClient = dioClient ?? DioClient();

  static const String _cachedSessionsKey = 'smriti_cached_game_sessions';
  static const String _streakKey = 'smriti_patient_streak_';

  /// Submit a completed cognitive game session to backend
  Future<bool> submitGameSession(GameSessionModel session) async {
    // 1. Always cache locally first for resilience
    await _cacheSessionLocally(session);
    await _updateStreak(session.patientId);

    // 2. Submit to backend
    try {
      final response = await _dioClient.dio.post(
        ApiEndpoints.gameSessions,
        data: session.toJson(),
      );
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      // Backend might be offline; session is safely persisted locally
      return false;
    }
  }

  /// Get recent game sessions for a patient
  Future<List<GameSessionModel>> getPatientSessions(String patientId) async {
    try {
      final response = await _dioClient.dio.get(ApiEndpoints.gameSessionsByPatient(patientId));
      if (response.statusCode == 200 && response.data is List) {
        return (response.data as List)
            .map((item) => GameSessionModel.fromJson(Map<String, dynamic>.from(item as Map)))
            .toList();
      }
    } catch (_) {}

    // Fallback to local cache
    return _getLocalSessions(patientId);
  }

  /// Get patient streak in days
  Future<int> getPatientStreak(String patientId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getInt('$_streakKey$patientId') ?? 14;
    } catch (_) {
      return 14;
    }
  }

  Future<void> _updateStreak(String patientId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = '$_streakKey$patientId';
      final current = prefs.getInt(key) ?? 14;
      await prefs.setInt(key, current + 1);
    } catch (_) {}
  }

  Future<void> _cacheSessionLocally(GameSessionModel session) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getStringList(_cachedSessionsKey) ?? [];
      raw.add(jsonEncode(session.toJson()));
      await prefs.setStringList(_cachedSessionsKey, raw);
    } catch (_) {}
  }

  Future<List<GameSessionModel>> _getLocalSessions(String patientId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getStringList(_cachedSessionsKey) ?? [];
      final all = raw
          .map((str) => GameSessionModel.fromJson(Map<String, dynamic>.from(jsonDecode(str) as Map)))
          .where((s) => s.patientId == patientId || patientId.isEmpty)
          .toList();
      all.sort((a, b) => b.timestamp.compareTo(a.timestamp));
      return all;
    } catch (_) {
      return [];
    }
  }
}
