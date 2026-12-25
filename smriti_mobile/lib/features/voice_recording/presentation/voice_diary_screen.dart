import 'dart:async';
import 'dart:io';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../../person_profiles/domain/person_model.dart';
import '../../person_profiles/presentation/state/person_notifier.dart';
import '../data/conversation_repository.dart';

class VoiceDiaryScreen extends ConsumerStatefulWidget {
  const VoiceDiaryScreen({super.key});

  @override
  ConsumerState<VoiceDiaryScreen> createState() => _VoiceDiaryScreenState();
}

class _VoiceDiaryScreenState extends ConsumerState<VoiceDiaryScreen> {
  final AudioRecorder _recorder = AudioRecorder();
  final AudioPlayer _player = AudioPlayer();
  final _titleCtrl = TextEditingController();
  final _transcriptCtrl = TextEditingController();

  bool _isRecording = false;
  bool _isPaused = false;
  bool _isPlaying = false;
  bool _uploading = false;
  bool _recordingConsent = true;
  bool _speakerIdConsent = false;
  bool _shareWithFamily = false;

  int _seconds = 0;
  Timer? _timer;
  String? _recordedPath;
  String? _selectedPersonId;
  List<Map<String, dynamic>> _conversations = const [];
  bool _loadingList = true;

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(personNotifierProvider.notifier).loadPersons();
      _loadConversations();
    });
    _player.onPlayerComplete.listen((_) {
      if (mounted) setState(() => _isPlaying = false);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _recorder.dispose();
    _player.dispose();
    _titleCtrl.dispose();
    _transcriptCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadConversations() async {
    setState(() => _loadingList = true);
    try {
      final list = await ref.read(conversationRepositoryProvider).listConversations();
      if (mounted) setState(() { _conversations = list; _loadingList = false; });
    } catch (_) {
      if (mounted) setState(() => _loadingList = false);
    }
  }

  Future<void> _start() async {
    if (!await _recorder.hasPermission()) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(backgroundColor: AppColors.error, content: Text('Microphone permission required.')),
        );
      }
      return;
    }
    final dir = await getTemporaryDirectory();
    final path = '${dir.path}/smriti_conv_${DateTime.now().millisecondsSinceEpoch}.m4a';
    await _recorder.start(const RecordConfig(encoder: AudioEncoder.aacLc), path: path);
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted && !_isPaused) setState(() => _seconds++);
    });
    setState(() {
      _isRecording = true;
      _isPaused = false;
      _seconds = 0;
      _recordedPath = null;
    });
  }

  Future<void> _togglePause() async {
    if (!_isRecording) return;
    if (_isPaused) {
      await _recorder.resume();
      setState(() => _isPaused = false);
    } else {
      await _recorder.pause();
      setState(() => _isPaused = true);
    }
  }

  Future<void> _stop() async {
    _timer?.cancel();
    final path = await _recorder.stop();
    setState(() {
      _isRecording = false;
      _isPaused = false;
      _recordedPath = path;
    });
  }

  Future<void> _togglePlayLocal() async {
    if (_recordedPath == null || !File(_recordedPath!).existsSync()) return;
    if (_isPlaying) {
      await _player.stop();
      setState(() => _isPlaying = false);
    } else {
      await _player.play(DeviceFileSource(_recordedPath!));
      setState(() => _isPlaying = true);
    }
  }

  Future<void> _saveConversation() async {
    if (_recordedPath == null && _transcriptCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please record voice or enter notes before saving.')),
      );
      return;
    }
    if (!_recordingConsent) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(backgroundColor: AppColors.error, content: Text('Consent is required to save recordings.')),
      );
      return;
    }

    setState(() => _uploading = true);
    try {
      final lang = ref.read(localizationProvider).languageCode;
      final res = await ref.read(conversationRepositoryProvider).uploadConversation(
            title: _titleCtrl.text.trim().isEmpty ? 'Voice Conversation' : _titleCtrl.text.trim(),
            mediaType: 'audio',
            filePath: _recordedPath,
            mediaMimeType: 'audio/m4a',
            durationSeconds: _seconds,
            transcript: _transcriptCtrl.text.trim(),
            language: lang,
            personId: _selectedPersonId,
            recordingConsentGiven: _recordingConsent,
            speakerIdConsentGiven: _speakerIdConsent,
            sharedWithFamily: _shareWithFamily,
          );

      if (!mounted) return;
      setState(() {
        _uploading = false;
        _recordedPath = null;
        _titleCtrl.clear();
        _transcriptCtrl.clear();
        _seconds = 0;
      });

      if (res.memoryReminder.isNotEmpty) {
        ref.read(appAudioServiceProvider.notifier).speak(res.memoryReminder, language: lang);
      }

      if (res.needsPersonConfirmation && res.pendingPersonConfirmation != null) {
        await _showConfirmIdentityDialog(res.conversationId, res.pendingPersonConfirmation!);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.forestGreen,
            content: Text('Saved conversation & extracted ${res.extractedMemoryCount} memories.'),
          ),
        );
      }
      await _loadConversations();
    } catch (e) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Save failed: $e')),
        );
      }
    }
  }

  Future<void> _showConfirmIdentityDialog(String convId, Map<String, dynamic> pending) async {
    final nameCtrl = TextEditingController(text: (pending['suggestedName'] ?? '').toString());
    final relCtrl = TextEditingController(text: (pending['relationship'] ?? '').toString());
    final locCtrl = TextEditingController(text: (pending['location'] ?? '').toString());
    final occCtrl = TextEditingController(text: (pending['occupation'] ?? '').toString());

    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.ivoryLight,
        title: const Text('Confirm Person Identity'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Smriti detected a person in your conversation. Please confirm before creating or linking a Person Profile:',
                style: TextStyle(fontSize: 13),
              ),
              const SizedBox(height: 10),
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Name')),
              const SizedBox(height: 8),
              TextField(controller: relCtrl, decoration: const InputDecoration(labelText: 'Relationship')),
              const SizedBox(height: 8),
              TextField(controller: locCtrl, decoration: const InputDecoration(labelText: 'Location')),
              const SizedBox(height: 8),
              TextField(controller: occCtrl, decoration: const InputDecoration(labelText: 'Occupation')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Keep Unlinked')),
          ElevatedButton(
            onPressed: () async {
              final res = await ref.read(conversationRepositoryProvider).confirmConversationPerson(
                    conversationId: convId,
                    name: nameCtrl.text.trim(),
                    relationship: relCtrl.text.trim(),
                    location: locCtrl.text.trim(),
                    occupation: occCtrl.text.trim(),
                  );
              if (ctx.mounted) Navigator.pop(ctx);
              final reminder = (res['memoryReminder'] ?? '').toString();
              if (reminder.isNotEmpty && mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(backgroundColor: AppColors.forestGreen, content: Text(reminder)),
                );
              }
              await ref.read(personNotifierProvider.notifier).loadPersons();
            },
            child: const Text('Confirm & Link'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final personsState = ref.watch(personNotifierProvider);
    final loc = ref.watch(localizationProvider);

    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navRecordVoice', 'Voice Conversation Diary'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    _isRecording
                        ? (_isPaused ? 'Paused ($_seconds s)' : 'Recording... $_seconds s')
                        : (_recordedPath != null ? 'Recorded $_seconds s — Ready to save' : 'Record Voice Conversation'),
                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      if (!_isRecording)
                        ElevatedButton.icon(
                          onPressed: _start,
                          icon: const Icon(Icons.mic_rounded),
                          label: const Text('Record'),
                        )
                      else ...[
                        ElevatedButton.icon(
                          onPressed: _togglePause,
                          icon: Icon(_isPaused ? Icons.play_arrow_rounded : Icons.pause_rounded),
                          label: Text(_isPaused ? 'Resume' : 'Pause'),
                        ),
                        const SizedBox(width: 10),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
                          onPressed: _stop,
                          icon: const Icon(Icons.stop_rounded),
                          label: const Text('Stop'),
                        ),
                      ],
                      if (!_isRecording && _recordedPath != null) ...[
                        const SizedBox(width: 10),
                        OutlinedButton.icon(
                          onPressed: _togglePlayLocal,
                          icon: Icon(_isPlaying ? Icons.stop_circle_outlined : Icons.play_circle_outline_rounded),
                          label: Text(_isPlaying ? 'Stop Audio' : 'Playback'),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _titleCtrl,
                    decoration: const InputDecoration(labelText: 'Title (optional)'),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String?>(
                    initialValue: _selectedPersonId,
                    decoration: const InputDecoration(labelText: 'Who is this conversation with? (Optional)'),
                    items: [
                      const DropdownMenuItem<String?>(value: null, child: Text('Ask / Confirm after transcript')),
                      ...personsState.persons.map(
                        (PersonModel p) => DropdownMenuItem<String?>(
                          value: p.id,
                          child: Text('${p.name} (${p.relationship})'),
                        ),
                      ),
                    ],
                    onChanged: (v) => setState(() => _selectedPersonId = v),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _transcriptCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'Spoken notes or transcript (auto-transcribed by Gemini when left blank)',
                      hintText: 'e.g. My daughter Ananya lives in Mysore...',
                    ),
                  ),
                  const SizedBox(height: 6),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: _recordingConsent,
                    onChanged: (v) => setState(() => _recordingConsent = v ?? false),
                    title: Text(loc.t('recordingConsent'), style: const TextStyle(fontSize: 13)),
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: _speakerIdConsent,
                    onChanged: (v) => setState(() => _speakerIdConsent = v ?? false),
                    title: Text(loc.t('speakerIdConsent'), style: const TextStyle(fontSize: 13)),
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: _shareWithFamily,
                    onChanged: (v) => setState(() => _shareWithFamily = v ?? false),
                    title: Text(loc.t('shareWithFamily'), style: const TextStyle(fontSize: 13)),
                  ),
                  const SizedBox(height: 8),
                  ElevatedButton(
                    onPressed: _uploading ? null : _saveConversation,
                    child: _uploading
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                          )
                        : const Text('Save, Transcribe & Extract Memories'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          const Text('Saved Conversations', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.brownDeep)),
          const SizedBox(height: 8),
          if (_loadingList)
            const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator(color: AppColors.goldPrimary)))
          else if (_conversations.isEmpty)
            const SmritiEmptyCard(
              icon: Icons.mic_none_rounded,
              title: 'No Recorded Conversations Yet',
              subtitle: 'Saved audio and video conversations persist in MongoDB across restarts.',
            )
          else
            ..._conversations.map((c) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: Icon(
                      c['mediaType'] == 'video' ? Icons.videocam_rounded : Icons.mic_rounded,
                      color: AppColors.goldDark,
                    ),
                    title: Text((c['title'] ?? 'Conversation').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                      [
                        if ((c['personName'] ?? '').toString().isNotEmpty) 'Person: ${c['personName']}',
                        (c['transcript'] ?? c['aiSummary'] ?? '').toString(),
                      ].where((s) => s.isNotEmpty).join('\n'),
                    ),
                  ),
                )),
        ],
      ),
    );
  }
}
