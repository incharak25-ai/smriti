/// Represents a verified Family Memory Bank Photo from MongoDB
class MemoryPhotoModel {
  final String id;
  final String patientId;
  final String photoUrl;
  final String title;
  final String taggedName;
  final String relation;
  final String year;
  final String location;
  final String description;
  final String audioPrompt;
  final bool dpdpConsentGiven;
  final bool isDemonstration;
  final DateTime createdAt;

  const MemoryPhotoModel({
    required this.id,
    required this.patientId,
    required this.photoUrl,
    required this.title,
    this.taggedName = '',
    this.relation = '',
    this.year = '2024',
    this.location = 'Assam',
    this.description = '',
    this.audioPrompt = '',
    this.dpdpConsentGiven = true,
    this.isDemonstration = false,
    required this.createdAt,
  });

  factory MemoryPhotoModel.fromJson(Map<String, dynamic> json) {
    final photoUrl = (json['photoUrl'] ?? json['imageUrl'] ?? '').toString();
    return MemoryPhotoModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      patientId: (json['patientId'] ?? '').toString(),
      photoUrl: photoUrl,
      title: (json['title'] ?? 'Family Memory').toString(),
      taggedName: (json['taggedName'] ?? '').toString(),
      relation: (json['relation'] ?? '').toString(),
      year: (json['year'] ?? '2024').toString(),
      location: (json['location'] ?? 'Assam').toString(),
      description: (json['description'] ?? '').toString(),
      audioPrompt: (json['audioPrompt'] ?? json['audioNote'] ?? '').toString(),
      dpdpConsentGiven: json['dpdpConsentGiven'] != false,
      isDemonstration: json['isDemonstration'] == true || photoUrl.startsWith('assets/'),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'patientId': patientId,
    'photoUrl': photoUrl,
    'title': title,
    'taggedName': taggedName,
    'relation': relation,
    'year': year,
    'location': location,
    'description': description,
    'audioPrompt': audioPrompt,
    'dpdpConsentGiven': dpdpConsentGiven,
    'isDemonstration': isDemonstration,
    'createdAt': createdAt.toIso8601String(),
  };
}
