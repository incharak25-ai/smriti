import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../../person_profiles/domain/person_model.dart';
import '../../person_profiles/presentation/state/person_notifier.dart';
import '../../voice_recording/data/conversation_repository.dart';

class VideoDiaryScreen extends ConsumerStatefulWidget {
  const VideoDiaryScreen({super.key});

  @override
  ConsumerState<VideoDiaryScreen> createState() => _VideoDiaryScreenState();
}

class _VideoDiaryScreenState extends ConsumerState<VideoDiaryScreen> {
  final ImagePicker _picker = ImagePicker();
  final _titleCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();

  String? _videoPath;
  String? _selectedPersonId;
  bool _consentGiven = true;
  bool _shareWithFamily = false;
  bool _uploading = false;
  List<Map<String, dynamic>> _videoLogs = const [];

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(personNotifierProvider.notifier).loadPersons();
      _loadVideos();
    });
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadVideos() async {
    try {
      final list = await ref.read(conversationRepositoryProvider).listConversations();
      if (mounted) {
        setState(() {
          _videoLogs = list.where((c) => c['mediaType'] == 'video').toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _pickVideo(ImageSource source) async {
    try {
      final file = await _picker.pickVideo(source: source, maxDuration: const Duration(minutes: 3));
      if (file != null && mounted) {
        setState(() => _videoPath = file.path);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Video capture failed: $e')),
        );
      }
    }
  }

  Future<void> _uploadVideo() async {
    if (_videoPath == null && _notesCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Record or choose a video or enter summary notes first.')),
      );
      return;
    }
    if (!_consentGiven) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(backgroundColor: AppColors.error, content: Text('Recording consent is required.')),
      );
      return;
    }

    setState(() => _uploading = true);
    try {
      final lang = ref.read(localizationProvider).languageCode;
      final res = await ref.read(conversationRepositoryProvider).uploadConversation(
            title: _titleCtrl.text.trim().isEmpty ? 'Video Diary' : _titleCtrl.text.trim(),
            mediaType: 'video',
            filePath: _videoPath,
            mediaMimeType: 'video/mp4',
            transcript: _notesCtrl.text.trim(),
            language: lang,
            personId: _selectedPersonId,
            recordingConsentGiven: _consentGiven,
            sharedWithFamily: _shareWithFamily,
          );
      if (mounted) {
        setState(() {
          _uploading = false;
          _videoPath = null;
          _titleCtrl.clear();
          _notesCtrl.clear();
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.forestGreen,
            content: Text('Video diary uploaded & extracted ${res.extractedMemoryCount} structured memories.'),
          ),
        );
        await _loadVideos();
      }
    } catch (e) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Upload failed: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final personsState = ref.watch(personNotifierProvider);
    final loc = ref.watch(localizationProvider);

    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navVideoDiary', 'Video Diary'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => _pickVideo(ImageSource.camera),
                          icon: const Icon(Icons.videocam_rounded),
                          label: const Text('Record Video'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => _pickVideo(ImageSource.gallery),
                          icon: const Icon(Icons.video_library_rounded),
                          label: const Text('From Gallery'),
                        ),
                      ),
                    ],
                  ),
                  if (_videoPath != null) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.forestGreen.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        'Selected video: ${_videoPath!.split('/').last}',
                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.forestGreen),
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  TextField(
                    controller: _titleCtrl,
                    decoration: const InputDecoration(labelText: 'Title'),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String?>(
                    initialValue: _selectedPersonId,
                    decoration: const InputDecoration(labelText: 'Associated Person (Optional)'),
                    items: [
                      const DropdownMenuItem<String?>(value: null, child: Text('Unlinked / Auto-detect & Confirm')),
                      ...personsState.persons.map(
                        (PersonModel p) => DropdownMenuItem<String?>(value: p.id, child: Text(p.name)),
                      ),
                    ],
                    onChanged: (v) => setState(() => _selectedPersonId = v),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _notesCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(labelText: 'Transcript / Memory Notes (optional)'),
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: _consentGiven,
                    onChanged: (v) => setState(() => _consentGiven = v ?? false),
                    title: Text(loc.t('recordingConsent'), style: const TextStyle(fontSize: 13)),
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: _shareWithFamily,
                    onChanged: (v) => setState(() => _shareWithFamily = v ?? false),
                    title: Text(loc.t('shareWithFamily'), style: const TextStyle(fontSize: 13)),
                  ),
                  ElevatedButton(
                    onPressed: _uploading ? null : _uploadVideo,
                    child: _uploading
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                        : const Text('Upload Video Diary'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          const Text('Saved Video Diaries', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          if (_videoLogs.isEmpty)
            const SmritiEmptyCard(
              icon: Icons.video_camera_back_rounded,
              title: 'No Video Diaries Yet',
              subtitle: 'Video recordings are saved securely and linked to structured memory extraction.',
            )
          else
            ..._videoLogs.map((v) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const Icon(Icons.play_circle_fill_rounded, color: AppColors.goldDark, size: 32),
                    title: Text((v['title'] ?? 'Video Diary').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text((v['aiSummary'] ?? v['transcript'] ?? v['dateKey'] ?? '').toString()),
                  ),
                )),
        ],
      ),
    );
  }
}
