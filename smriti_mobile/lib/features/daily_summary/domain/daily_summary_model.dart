class DailySummaryModel {
  final String id;
  final String dateKey;
  final String dateLabel;
  final String summaryText;
  final List<String> highlights;
  final List<String> peopleMentioned;
  final List<String> placesMentioned;
  final List<String> importantEvents;
  final List<String> upcomingPlans;
  final List<String> importantReminders;
  final String emotionalContext;
  final int entryCount;
  final int conversationCount;
  final int voiceCount;
  final int videoCount;
  final String language;

  const DailySummaryModel({
    required this.id,
    required this.dateKey,
    required this.dateLabel,
    required this.summaryText,
    this.highlights = const [],
    this.peopleMentioned = const [],
    this.placesMentioned = const [],
    this.importantEvents = const [],
    this.upcomingPlans = const [],
    this.importantReminders = const [],
    this.emotionalContext = '',
    this.entryCount = 0,
    this.conversationCount = 0,
    this.voiceCount = 0,
    this.videoCount = 0,
    this.language = 'en',
  });

  factory DailySummaryModel.fromJson(Map<String, dynamic> json) {
    return DailySummaryModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      dateKey: (json['dateKey'] ?? '').toString(),
      dateLabel: (json['dateLabel'] ?? json['dateKey'] ?? '').toString(),
      summaryText: (json['summaryText'] ?? '').toString(),
      highlights: (json['highlights'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      peopleMentioned: (json['peopleMentioned'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      placesMentioned: (json['placesMentioned'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      importantEvents: (json['importantEvents'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      upcomingPlans: (json['upcomingPlans'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      importantReminders: (json['importantReminders'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      emotionalContext: (json['emotionalContext'] ?? json['mood'] ?? '').toString(),
      entryCount: (json['entryCount'] as num?)?.toInt() ?? 0,
      conversationCount: (json['conversationCount'] as num?)?.toInt() ?? 0,
      voiceCount: (json['voiceCount'] as num?)?.toInt() ?? 0,
      videoCount: (json['videoCount'] as num?)?.toInt() ?? 0,
      language: (json['language'] ?? 'en').toString(),
    );
  }
}

class WeeklyOverviewModel {
  final String startDateKey;
  final String endDateKey;
  final int memoryCount;
  final int conversationCount;
  final List<String> peopleEncountered;
  final List<String> upcomingPlans;

  const WeeklyOverviewModel({
    required this.startDateKey,
    required this.endDateKey,
    this.memoryCount = 0,
    this.conversationCount = 0,
    this.peopleEncountered = const [],
    this.upcomingPlans = const [],
  });

  factory WeeklyOverviewModel.fromJson(Map<String, dynamic> json) {
    return WeeklyOverviewModel(
      startDateKey: (json['startDateKey'] ?? '').toString(),
      endDateKey: (json['endDateKey'] ?? '').toString(),
      memoryCount: (json['memoryCount'] as num?)?.toInt() ?? 0,
      conversationCount: (json['conversationCount'] as num?)?.toInt() ?? 0,
      peopleEncountered: (json['peopleEncountered'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      upcomingPlans: (json['upcomingPlans'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
    );
  }
}

class DailyOverviewBundle {
  final String todayKey;
  final String yesterdayKey;
  final DailySummaryModel? todaySummary;
  final DailySummaryModel? yesterdaySummary;
  final WeeklyOverviewModel weeklyOverview;
  final List<DailySummaryModel> summaries;

  const DailyOverviewBundle({
    required this.todayKey,
    required this.yesterdayKey,
    this.todaySummary,
    this.yesterdaySummary,
    required this.weeklyOverview,
    this.summaries = const [],
  });

  factory DailyOverviewBundle.fromJson(Map<String, dynamic> json) {
    return DailyOverviewBundle(
      todayKey: (json['todayKey'] ?? '').toString(),
      yesterdayKey: (json['yesterdayKey'] ?? '').toString(),
      todaySummary: json['todaySummary'] is Map<String, dynamic>
          ? DailySummaryModel.fromJson(json['todaySummary'] as Map<String, dynamic>)
          : null,
      yesterdaySummary: json['yesterdaySummary'] is Map<String, dynamic>
          ? DailySummaryModel.fromJson(json['yesterdaySummary'] as Map<String, dynamic>)
          : null,
      weeklyOverview: json['weeklyOverview'] is Map<String, dynamic>
          ? WeeklyOverviewModel.fromJson(json['weeklyOverview'] as Map<String, dynamic>)
          : const WeeklyOverviewModel(startDateKey: '', endDateKey: ''),
      summaries: (json['summaries'] as List<dynamic>?)
              ?.map((e) => DailySummaryModel.fromJson(e as Map<String, dynamic>))
              .toList() ??
          const [],
    );
  }
}
