/// Domain Model for Patient Reminders and Daily Journey Activities
class ReminderModel {
  final String id;
  final String patientId;
  final String type;
  final String title;
  final String? detail;
  final DateTime scheduledTime;
  final bool acknowledged;
  final bool dismissed;

  ReminderModel({
    required this.id,
    required this.patientId,
    required this.type,
    required this.title,
    this.detail,
    required this.scheduledTime,
    this.acknowledged = false,
    this.dismissed = false,
  });

  factory ReminderModel.fromJson(Map<String, dynamic> json) {
    DateTime parseTime(dynamic raw) {
      if (raw is DateTime) return raw;
      if (raw is String) {
        final parsed = DateTime.tryParse(raw);
        if (parsed != null) return parsed.toLocal();
      }
      return DateTime.now();
    }

    return ReminderModel(
      id: json['_id'] ?? json['id'] ?? '',
      patientId: json['patientId']?.toString() ?? '',
      type: json['type'] ?? 'activity',
      title: json['title'] ?? 'Daily Routine',
      detail: json['detail'],
      scheduledTime: parseTime(json['scheduledTime']),
      acknowledged: json['acknowledged'] == true,
      dismissed: json['dismissed'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'patientId': patientId,
      'type': type,
      'title': title,
      'detail': detail,
      'scheduledTime': scheduledTime.toIso8601String(),
      'acknowledged': acknowledged,
      'dismissed': dismissed,
    };
  }

  ReminderModel copyWith({
    String? id,
    String? patientId,
    String? type,
    String? title,
    String? detail,
    DateTime? scheduledTime,
    bool? acknowledged,
    bool? dismissed,
  }) {
    return ReminderModel(
      id: id ?? this.id,
      patientId: patientId ?? this.patientId,
      type: type ?? this.type,
      title: title ?? this.title,
      detail: detail ?? this.detail,
      scheduledTime: scheduledTime ?? this.scheduledTime,
      acknowledged: acknowledged ?? this.acknowledged,
      dismissed: dismissed ?? this.dismissed,
    );
  }
}
