class PersonModel {
  final String id;
  final String userId;
  final String name;
  final List<String> aliases;
  final String relationship;
  final String location;
  final String occupation;
  final String familyDetails;
  final List<String> preferences;
  final List<String> importantFacts;
  final String contactPhone;
  final String notes;
  final bool confirmedByUser;
  final String identificationSource;
  final bool voicePrintConsent;
  final String speakerLabel;
  final bool faceRecognitionConsent;
  final int faceSampleCount;
  final DateTime? firstMentionedAt;
  final DateTime? lastInteractionAt;
  final int interactionCount;
  final int memoryCount;
  final String memoryReminder;

  const PersonModel({
    required this.id,
    required this.userId,
    required this.name,
    this.aliases = const [],
    this.relationship = '',
    this.location = '',
    this.occupation = '',
    this.familyDetails = '',
    this.preferences = const [],
    this.importantFacts = const [],
    this.contactPhone = '',
    this.notes = '',
    this.confirmedByUser = true,
    this.identificationSource = 'manual',
    this.voicePrintConsent = false,
    this.speakerLabel = '',
    this.faceRecognitionConsent = false,
    this.faceSampleCount = 0,
    this.firstMentionedAt,
    this.lastInteractionAt,
    this.interactionCount = 0,
    this.memoryCount = 0,
    this.memoryReminder = '',
  });

  factory PersonModel.fromJson(Map<String, dynamic> json) {
    return PersonModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      userId: (json['userId'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      aliases: (json['aliases'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      relationship: (json['relationship'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      occupation: (json['occupation'] ?? '').toString(),
      familyDetails: (json['familyDetails'] ?? '').toString(),
      preferences: (json['preferences'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      importantFacts: (json['importantFacts'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      contactPhone: (json['contactPhone'] ?? '').toString(),
      notes: (json['notes'] ?? '').toString(),
      confirmedByUser: json['confirmedByUser'] as bool? ?? true,
      identificationSource: (json['identificationSource'] ?? 'manual').toString(),
      voicePrintConsent: json['voicePrintConsent'] as bool? ?? false,
      speakerLabel: (json['speakerLabel'] ?? '').toString(),
      faceRecognitionConsent: json['faceRecognitionConsent'] as bool? ?? false,
      faceSampleCount: (json['faceSampleCount'] as num?)?.toInt() ?? 0,
      firstMentionedAt: json['firstMentionedAt'] != null
          ? DateTime.tryParse(json['firstMentionedAt'].toString())
          : null,
      lastInteractionAt: json['lastInteractionAt'] != null
          ? DateTime.tryParse(json['lastInteractionAt'].toString())
          : null,
      interactionCount: (json['interactionCount'] as num?)?.toInt() ?? 0,
      memoryCount: (json['memoryCount'] as num?)?.toInt() ?? 0,
      memoryReminder: (json['memoryReminder'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'aliases': aliases,
      'relationship': relationship,
      'location': location,
      'occupation': occupation,
      'familyDetails': familyDetails,
      'preferences': preferences,
      'importantFacts': importantFacts,
      'contactPhone': contactPhone,
      'notes': notes,
      'confirmedByUser': confirmedByUser,
      'identificationSource': identificationSource,
      'voicePrintConsent': voicePrintConsent,
      'speakerLabel': voicePrintConsent ? speakerLabel : '',
    };
  }
}
