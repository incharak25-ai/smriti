/// Caregiver Domain Model
class CaregiverModel {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? contact;
  final List<String> patientIds;
  final String? avatar;
  final bool hasPassword;

  CaregiverModel({
    required this.id,
    required this.name,
    required this.email,
    this.role = 'family',
    this.contact,
    this.patientIds = const [],
    this.avatar,
    this.hasPassword = true,
  });

  factory CaregiverModel.fromJson(Map<String, dynamic> json) {
    List<String> parsedPatientIds = [];
    if (json['patientIds'] is List) {
      parsedPatientIds = (json['patientIds'] as List)
          .map((e) => e is Map ? (e['_id']?.toString() ?? '') : e.toString())
          .where((id) => id.isNotEmpty)
          .toList();
    }

    return CaregiverModel(
      id: json['_id'] ?? json['id'] ?? '',
      name: json['name'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? 'family',
      contact: json['contact'],
      patientIds: parsedPatientIds,
      avatar: json['avatar'],
      hasPassword: json['hasPassword'] ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'email': email,
      'role': role,
      'contact': contact,
      'patientIds': patientIds,
      'avatar': avatar,
      'hasPassword': hasPassword,
    };
  }
}
