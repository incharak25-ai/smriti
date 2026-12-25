import '../../memory_bank/domain/memory_model.dart';
import '../../person_profiles/domain/person_model.dart';

class SaathiMessage {
  final String role; // 'user' | 'model'
  final String text;
  final List<MemoryModel> matchedMemories;
  final List<PersonModel> matchedPersons;
  final DateTime timestamp;
  final String source;

  const SaathiMessage({
    required this.role,
    required this.text,
    this.matchedMemories = const [],
    this.matchedPersons = const [],
    required this.timestamp,
    this.source = 'retrieval_grounded',
  });
}

class SaathiAskResponse {
  final String reply;
  final List<MemoryModel> matchedMemories;
  final List<PersonModel> matchedPersons;
  final int retrievalCount;
  final String source;

  const SaathiAskResponse({
    required this.reply,
    this.matchedMemories = const [],
    this.matchedPersons = const [],
    this.retrievalCount = 0,
    this.source = 'retrieval_grounded',
  });

  factory SaathiAskResponse.fromJson(Map<String, dynamic> json) {
    return SaathiAskResponse(
      reply: (json['reply'] ?? '').toString(),
      matchedMemories: (json['matchedMemories'] as List<dynamic>?)
              ?.map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map)))
              .toList() ??
          const [],
      matchedPersons: (json['matchedPersons'] as List<dynamic>?)
              ?.map((e) => PersonModel.fromJson(Map<String, dynamic>.from(e as Map)))
              .toList() ??
          const [],
      retrievalCount: (json['retrievalCount'] as num?)?.toInt() ?? 0,
      source: (json['source'] ?? 'retrieval_grounded').toString(),
    );
  }
}
