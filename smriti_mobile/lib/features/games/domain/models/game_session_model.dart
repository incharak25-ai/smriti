/// Recorded Cognitive Game Session for Clinical Tracking & ML Calibration
class GameSessionModel {
  final String? id;
  final String patientId;
  final String gameType;
  final String title;
  final int score;
  final String difficultyLevel;
  final int mistakes;
  final double reactionTime;
  final int durationSeconds;
  final int currentLevel;
  final DateTime timestamp;
  final List<Map<String, dynamic>> roundDetails;

  const GameSessionModel({
    this.id,
    required this.patientId,
    required this.gameType,
    required this.title,
    required this.score,
    required this.difficultyLevel,
    this.mistakes = 0,
    this.reactionTime = 2.5,
    this.durationSeconds = 60,
    this.currentLevel = 1,
    required this.timestamp,
    this.roundDetails = const [],
  });

  Map<String, dynamic> toJson() => {
    if (id != null) 'id': id,
    'patientId': patientId,
    'gameType': gameType,
    'title': title,
    'score': score,
    'difficultyLevel': difficultyLevel,
    'mistakes': mistakes,
    'reactionTime': reactionTime,
    'duration': durationSeconds,
    'currentLevel': currentLevel,
    'timestamp': timestamp.toIso8601String(),
    'roundDetails': roundDetails,
  };

  factory GameSessionModel.fromJson(Map<String, dynamic> json) => GameSessionModel(
    id: json['_id']?.toString() ?? json['id']?.toString(),
    patientId: json['patientId']?.toString() ?? '',
    gameType: json['gameType']?.toString() ?? 'cognitive-game',
    title: json['title']?.toString() ?? 'Cognitive Exercise',
    score: (json['score'] as num?)?.toInt() ?? 0,
    difficultyLevel: json['difficultyLevel']?.toString() ?? 'adaptive',
    mistakes: (json['mistakes'] as num?)?.toInt() ?? 0,
    reactionTime: (json['reactionTime'] as num?)?.toDouble() ?? 2.5,
    durationSeconds: (json['duration'] as num?)?.toInt() ?? 60,
    currentLevel: (json['currentLevel'] as num?)?.toInt() ?? 1,
    timestamp: json['timestamp'] != null
        ? DateTime.tryParse(json['timestamp'].toString()) ?? DateTime.now()
        : DateTime.now(),
    roundDetails: (json['roundDetails'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e as Map))
            .toList() ??
        const [],
  );
}
