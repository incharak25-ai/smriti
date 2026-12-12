/// Represents a family voice note or elder recollection
class MemoryVoiceNote {
  final String? id;
  final String author;
  final String relation;
  final String message;
  final String? audioFilePath;
  final String duration;
  final String recordedDate;

  const MemoryVoiceNote({
    this.id,
    required this.author,
    required this.relation,
    required this.message,
    this.audioFilePath,
    this.duration = '0:25',
    this.recordedDate = 'Recent',
  });

  Map<String, dynamic> toJson() => {
    'id': id,
    'author': author,
    'relation': relation,
    'message': message,
    'audioFilePath': audioFilePath,
    'duration': duration,
    'recordedDate': recordedDate,
  };

  factory MemoryVoiceNote.fromJson(Map<String, dynamic> json) => MemoryVoiceNote(
    id: json['id'] as String?,
    author: (json['author'] as String?) ?? 'Family Member',
    relation: (json['relation'] as String?) ?? 'Family',
    message: (json['message'] as String?) ?? '',
    audioFilePath: json['audioFilePath'] as String?,
    duration: (json['duration'] as String?) ?? '0:25',
    recordedDate: (json['recordedDate'] as String?) ?? 'Recent',
  );
}
