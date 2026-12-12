/// Patient Domain Model
class PatientModel {
  final String id;
  final String name;
  final int? age;
  final String? gender;
  final String? phoneNumber;
  final String? pin;
  final int? tier;
  final String language;
  final String? location;
  final String? cognitiveStage;
  final String? primaryCaregiver;
  final String? emergencyContact;
  final String? notes;
  final String? medicalNotes;
  final String? avatar;
  final String? caregiverId;
  final bool isDemoSeed;

  PatientModel({
    required this.id,
    required this.name,
    this.age,
    this.gender,
    this.phoneNumber,
    this.pin,
    this.tier,
    this.language = 'English',
    this.location,
    this.cognitiveStage,
    this.primaryCaregiver,
    this.emergencyContact,
    this.notes,
    this.medicalNotes,
    this.avatar,
    this.caregiverId,
    this.isDemoSeed = false,
  });

  factory PatientModel.fromJson(Map<String, dynamic> json) {
    return PatientModel(
      id: json['_id'] ?? json['id'] ?? '',
      name: json['name'] ?? '',
      age: json['age'] is int ? json['age'] : int.tryParse(json['age']?.toString() ?? ''),
      gender: json['gender'],
      phoneNumber: json['phoneNumber'],
      pin: json['pin'],
      tier: json['tier'] is int ? json['tier'] : int.tryParse(json['tier']?.toString() ?? '1'),
      language: json['language'] ?? 'English',
      location: json['location'],
      cognitiveStage: json['cognitiveStage'],
      primaryCaregiver: json['primaryCaregiver'],
      emergencyContact: json['emergencyContact'],
      notes: json['notes'],
      medicalNotes: json['medicalNotes'],
      avatar: json['avatar'],
      caregiverId: json['caregiverId']?.toString(),
      isDemoSeed: json['isDemoSeed'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'name': name,
      'age': age,
      'gender': gender,
      'phoneNumber': phoneNumber,
      'pin': pin,
      'tier': tier,
      'language': language,
      'location': location,
      'cognitiveStage': cognitiveStage,
      'primaryCaregiver': primaryCaregiver,
      'emergencyContact': emergencyContact,
      'notes': notes,
      'medicalNotes': medicalNotes,
      'avatar': avatar,
      'caregiverId': caregiverId,
      'isDemoSeed': isDemoSeed,
    };
  }

  PatientModel copyWith({
    String? id,
    String? name,
    int? age,
    String? gender,
    String? phoneNumber,
    String? pin,
    int? tier,
    String? language,
    String? location,
    String? cognitiveStage,
    String? primaryCaregiver,
    String? emergencyContact,
    String? notes,
    String? medicalNotes,
    String? avatar,
    String? caregiverId,
    bool? isDemoSeed,
  }) {
    return PatientModel(
      id: id ?? this.id,
      name: name ?? this.name,
      age: age ?? this.age,
      gender: gender ?? this.gender,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      pin: pin ?? this.pin,
      tier: tier ?? this.tier,
      language: language ?? this.language,
      location: location ?? this.location,
      cognitiveStage: cognitiveStage ?? this.cognitiveStage,
      primaryCaregiver: primaryCaregiver ?? this.primaryCaregiver,
      emergencyContact: emergencyContact ?? this.emergencyContact,
      notes: notes ?? this.notes,
      medicalNotes: medicalNotes ?? this.medicalNotes,
      avatar: avatar ?? this.avatar,
      caregiverId: caregiverId ?? this.caregiverId,
      isDemoSeed: isDemoSeed ?? this.isDemoSeed,
    );
  }
}
