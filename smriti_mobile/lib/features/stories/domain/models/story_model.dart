import 'memory_voice_note.dart';

/// Represents a rich family memory story film for Smriti
class StoryModel {
  final String id;
  final String title;
  final String? hindiTitle;
  final String? assameseTitle;
  final String year;
  final String location;
  final String era;
  final String category; // milestones, travel, festivals, recipes, songs
  final String contributor;
  final String? coverImage;
  final String? photoUrl;
  final bool isOriginalPhotograph;
  final String fallbackEmoji;
  final String? familyQuote;
  final MemoryVoiceNote? voiceNote;
  final String narrative;
  final String? hindiNarrative;
  final String? assameseNarrative;
  final List<String> reflectionPrompts;
  final Map<String, dynamic> verifiedFacts;
  final String linkedEnvironment; // For 3D immersion
  final bool isDemonstration;

  const StoryModel({
    required this.id,
    required this.title,
    this.hindiTitle,
    this.assameseTitle,
    required this.year,
    required this.location,
    required this.era,
    required this.category,
    required this.contributor,
    this.coverImage,
    this.photoUrl,
    this.isOriginalPhotograph = true,
    this.fallbackEmoji = '📸',
    this.familyQuote,
    this.voiceNote,
    required this.narrative,
    this.hindiNarrative,
    this.assameseNarrative,
    this.reflectionPrompts = const [],
    this.verifiedFacts = const {},
    this.linkedEnvironment = 'home',
    this.isDemonstration = false,
  });

  /// Returns the image URL or local asset path
  String? get displayImage => coverImage ?? photoUrl;

  StoryModel copyWith({
    String? id,
    String? title,
    String? hindiTitle,
    String? assameseTitle,
    String? year,
    String? location,
    String? era,
    String? category,
    String? contributor,
    String? coverImage,
    String? photoUrl,
    bool? isOriginalPhotograph,
    String? fallbackEmoji,
    String? familyQuote,
    MemoryVoiceNote? voiceNote,
    String? narrative,
    String? hindiNarrative,
    String? assameseNarrative,
    List<String>? reflectionPrompts,
    Map<String, dynamic>? verifiedFacts,
    String? linkedEnvironment,
    bool? isDemonstration,
  }) {
    return StoryModel(
      id: id ?? this.id,
      title: title ?? this.title,
      hindiTitle: hindiTitle ?? this.hindiTitle,
      assameseTitle: assameseTitle ?? this.assameseTitle,
      year: year ?? this.year,
      location: location ?? this.location,
      era: era ?? this.era,
      category: category ?? this.category,
      contributor: contributor ?? this.contributor,
      coverImage: coverImage ?? this.coverImage,
      photoUrl: photoUrl ?? this.photoUrl,
      isOriginalPhotograph: isOriginalPhotograph ?? this.isOriginalPhotograph,
      fallbackEmoji: fallbackEmoji ?? this.fallbackEmoji,
      familyQuote: familyQuote ?? this.familyQuote,
      voiceNote: voiceNote ?? this.voiceNote,
      narrative: narrative ?? this.narrative,
      hindiNarrative: hindiNarrative ?? this.hindiNarrative,
      assameseNarrative: assameseNarrative ?? this.assameseNarrative,
      reflectionPrompts: reflectionPrompts ?? this.reflectionPrompts,
      verifiedFacts: verifiedFacts ?? this.verifiedFacts,
      linkedEnvironment: linkedEnvironment ?? this.linkedEnvironment,
      isDemonstration: isDemonstration ?? this.isDemonstration,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'hindiTitle': hindiTitle,
    'assameseTitle': assameseTitle,
    'year': year,
    'location': location,
    'era': era,
    'category': category,
    'contributor': contributor,
    'coverImage': coverImage,
    'photoUrl': photoUrl,
    'isOriginalPhotograph': isOriginalPhotograph,
    'fallbackEmoji': fallbackEmoji,
    'familyQuote': familyQuote,
    'voiceNote': voiceNote?.toJson(),
    'narrative': narrative,
    'hindiNarrative': hindiNarrative,
    'assameseNarrative': assameseNarrative,
    'reflectionPrompts': reflectionPrompts,
    'verifiedFacts': verifiedFacts,
    'linkedEnvironment': linkedEnvironment,
    'isDemonstration': isDemonstration,
  };

  factory StoryModel.fromJson(Map<String, dynamic> json) => StoryModel(
    id: (json['id'] ?? '').toString(),
    title: (json['title'] ?? 'Family Memory').toString(),
    hindiTitle: json['hindiTitle'] as String?,
    assameseTitle: json['assameseTitle'] as String?,
    year: (json['year'] ?? 'Precious Memory').toString(),
    location: (json['location'] ?? 'Home').toString(),
    era: (json['era'] ?? 'Family Heritage').toString(),
    category: (json['category'] ?? 'milestones').toString(),
    contributor: (json['contributor'] ?? 'Family Member').toString(),
    coverImage: json['coverImage'] as String?,
    photoUrl: json['photoUrl'] as String?,
    isOriginalPhotograph: json['isOriginalPhotograph'] != false,
    fallbackEmoji: (json['fallbackEmoji'] ?? '📸').toString(),
    familyQuote: json['familyQuote'] as String?,
    voiceNote: json['voiceNote'] != null
        ? MemoryVoiceNote.fromJson(Map<String, dynamic>.from(json['voiceNote'] as Map))
        : null,
    narrative: (json['narrative'] ?? '').toString(),
    hindiNarrative: json['hindiNarrative'] as String?,
    assameseNarrative: json['assameseNarrative'] as String?,
    reflectionPrompts: json['reflectionPrompts'] != null
        ? List<String>.from(json['reflectionPrompts'] as List)
        : [],
    verifiedFacts: json['verifiedFacts'] != null
        ? Map<String, dynamic>.from(json['verifiedFacts'] as Map)
        : {},
    linkedEnvironment: (json['linkedEnvironment'] ?? 'home').toString(),
    isDemonstration: json['isDemonstration'] == true,
  );
}
