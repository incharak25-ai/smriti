enum MemoryCategory {
  personalInformation('personal_information', 'A. Personal Info'),
  familyRelationships('family_relationships', 'B. Family'),
  friendsAndAcquaintances('friends_and_acquaintances', 'C. Friends'),
  importantLifeEvents('important_life_events', 'D. Life Events'),
  dailyActivities('daily_activities', 'E. Daily Activities'),
  medicalAppointmentsAndReminders('medical_appointments_and_reminders', 'F. Medical'),
  personalPreferences('personal_preferences', 'G. Preferences'),
  conversations('conversations', 'H. Conversations'),
  futurePlans('future_plans', 'I. Future Plans'),
  promisesAndCommitments('promises_and_commitments', 'J. Promises');

  final String apiValue;
  final String label;

  const MemoryCategory(this.apiValue, this.label);

  static MemoryCategory fromApi(String? value) {
    return MemoryCategory.values.firstWhere(
      (c) => c.apiValue == value,
      orElse: () => MemoryCategory.conversations,
    );
  }
}

class MemoryModel {
  final String id;
  final String memoryId;
  final String userId;
  final String? personId;
  final String personName;
  final String content;
  final MemoryCategory category;
  final String? sourceConversationId;
  final double confidenceScore;
  final String status; // confirmed | needs_confirmation
  final bool isUncertain;
  final List<String> tags;
  final List<String> locations;
  final String dateKey;
  final String dateLabel;
  final bool sharedWithFamily;
  final List<String> sharedWithNames;
  final int? retentionDays;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  const MemoryModel({
    required this.id,
    required this.memoryId,
    required this.userId,
    this.personId,
    this.personName = '',
    required this.content,
    required this.category,
    this.sourceConversationId,
    this.confidenceScore = 0.9,
    this.status = 'confirmed',
    this.isUncertain = false,
    this.tags = const [],
    this.locations = const [],
    required this.dateKey,
    this.dateLabel = '',
    this.sharedWithFamily = false,
    this.sharedWithNames = const [],
    this.retentionDays,
    this.createdAt,
    this.updatedAt,
  });

  bool get needsConfirmation => status == 'needs_confirmation' || isUncertain;

  factory MemoryModel.fromJson(Map<String, dynamic> json) {
    return MemoryModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      memoryId: (json['memoryId'] ?? json['_id'] ?? '').toString(),
      userId: (json['userId'] ?? '').toString(),
      personId: json['personId']?.toString(),
      personName: (json['personName'] ?? '').toString(),
      content: (json['content'] ?? '').toString(),
      category: MemoryCategory.fromApi(json['category']?.toString()),
      sourceConversationId: json['sourceConversationId']?.toString(),
      confidenceScore: (json['confidenceScore'] as num?)?.toDouble() ?? 0.85,
      status: (json['status'] ?? 'confirmed').toString(),
      isUncertain: json['isUncertain'] as bool? ?? false,
      tags: (json['tags'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      locations: (json['locations'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      dateKey: (json['dateKey'] ?? '').toString(),
      dateLabel: (json['dateLabel'] ?? json['dateKey'] ?? '').toString(),
      sharedWithFamily: json['sharedWithFamily'] as bool? ?? false,
      sharedWithNames: (json['sharedWithNames'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      retentionDays: (json['retentionDays'] as num?)?.toInt(),
      createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt'].toString()) : null,
      updatedAt: json['updatedAt'] != null ? DateTime.tryParse(json['updatedAt'].toString()) : null,
    );
  }
}
