import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../../core/utilities/localization_service.dart';
import '../../person_profiles/data/person_repository.dart';
import '../../person_profiles/domain/person_model.dart';
import '../../person_profiles/presentation/person_detail_screen.dart';
import '../../person_profiles/presentation/state/person_notifier.dart';
import '../../voice_recording/data/conversation_repository.dart';
import '../data/face_embedding_service.dart';

/// Automatic on-device face recognition & instant conversation-gist recall screen.
/// Uses live camera + ML Kit face detection + MobileFaceNet TFLite embeddings locally on device.
class FaceRecognitionScreen extends ConsumerStatefulWidget {
  final PersonModel? enrollTargetPerson;

  const FaceRecognitionScreen({super.key, this.enrollTargetPerson});

  @override
  ConsumerState<FaceRecognitionScreen> createState() => _FaceRecognitionScreenState();
}

class _FaceRecognitionScreenState extends ConsumerState<FaceRecognitionScreen> {
  final FaceEmbeddingService _embeddingService = FaceEmbeddingService();
  final ImagePicker _picker = ImagePicker();

  CameraController? _cameraController;
  List<CameraDescription> _cameras = const [];
  int _selectedCameraIndex = 0;
  bool _initializingCamera = true;
  String? _cameraError;

  bool _processing = false;
  String? _statusMessage;
  List<double>? _capturedEmbedding;
  FaceRecognitionResult? _recognitionResult;
  bool _treatAsNewPerson = false;

  // Enrollment / quick note controllers
  final _nameCtrl = TextEditingController();
  final _relationshipCtrl = TextEditingController();
  final _detailsCtrl = TextEditingController();
  final _followUpNoteCtrl = TextEditingController();
  bool _faceConsent = true;
  bool _savingProfile = false;
  String? _selectedExistingPersonId;

  @override
  void initState() {
    super.initState();
    _initCamera();
    Future.microtask(() => ref.read(personNotifierProvider.notifier).loadPersons());
  }

  Future<void> _initCamera() async {
    try {
      _cameras = await availableCameras();
      if (_cameras.isEmpty) {
        if (mounted) {
          setState(() {
            _initializingCamera = false;
            _cameraError = 'No camera detected. Use Choose Photo to scan a face.';
          });
        }
        return;
      }

      final backIdx = _cameras.indexWhere((c) => c.lensDirection == CameraLensDirection.back);
      _selectedCameraIndex = backIdx >= 0 ? backIdx : 0;
      await _startCameraAt(_selectedCameraIndex);
    } catch (e) {
      if (mounted) {
        setState(() {
          _initializingCamera = false;
          _cameraError = 'Camera unavailable ($e). Use Choose Photo instead.';
        });
      }
    }
  }

  Future<void> _startCameraAt(int index) async {
    setState(() {
      _initializingCamera = true;
      _cameraError = null;
    });
    final prev = _cameraController;
    _cameraController = null;
    await prev?.dispose();

    final controller = CameraController(
      _cameras[index],
      ResolutionPreset.medium,
      enableAudio: false,
    );

    try {
      await controller.initialize();
      if (!mounted) {
        await controller.dispose();
        return;
      }
      setState(() {
        _cameraController = controller;
        _initializingCamera = false;
      });
    } catch (e) {
      await controller.dispose();
      if (mounted) {
        setState(() {
          _initializingCamera = false;
          _cameraError = 'Could not start camera preview. Use Choose Photo instead.';
        });
      }
    }
  }

  Future<void> _flipCamera() async {
    if (_cameras.length < 2 || _initializingCamera || _processing) return;
    _selectedCameraIndex = (_selectedCameraIndex + 1) % _cameras.length;
    await _startCameraAt(_selectedCameraIndex);
  }

  @override
  void dispose() {
    _cameraController?.dispose();
    _embeddingService.dispose();
    _nameCtrl.dispose();
    _relationshipCtrl.dispose();
    _detailsCtrl.dispose();
    _followUpNoteCtrl.dispose();
    super.dispose();
  }

  Future<void> _scanFromCamera() async {
    final ctrl = _cameraController;
    if (ctrl == null || !ctrl.value.isInitialized || _processing) return;
    setState(() {
      _processing = true;
      _statusMessage = 'Scanning face on device...';
      _recognitionResult = null;
      _capturedEmbedding = null;
      _treatAsNewPerson = false;
    });
    try {
      final shot = await ctrl.takePicture();
      await _processFaceFile(shot.path);
    } catch (e) {
      if (mounted) {
        setState(() {
          _processing = false;
          _statusMessage = 'Capture failed: $e';
        });
      }
    }
  }

  Future<void> _scanFromGallery() async {
    if (_processing) return;
    try {
      final picked = await _picker.pickImage(source: ImageSource.gallery, maxWidth: 1280);
      if (picked == null) return;
      setState(() {
        _processing = true;
        _statusMessage = 'Scanning selected photo on device...';
        _recognitionResult = null;
        _capturedEmbedding = null;
        _treatAsNewPerson = false;
      });
      await _processFaceFile(picked.path);
    } catch (e) {
      if (mounted) {
        setState(() {
          _processing = false;
          _statusMessage = 'Photo scan failed: $e';
        });
      }
    }
  }

  Future<void> _processFaceFile(String path) async {
    try {
      final outcome = await _embeddingService.extractFromFile(path);
      if (!outcome.faceFound || outcome.embedding.isEmpty) {
        if (mounted) {
          setState(() {
            _processing = false;
            _statusMessage = outcome.message ?? 'No face found in frame.';
          });
        }
        return;
      }

      final embedding = outcome.embedding;
      if (widget.enrollTargetPerson != null) {
        final target = widget.enrollTargetPerson!;
        final bundle = await ref.read(personRepositoryProvider).enrollFace(
              target.id,
              embedding,
              consent: true,
            );
        await ref.read(personNotifierProvider.notifier).loadPersons();
        if (!mounted) return;
        setState(() {
          _processing = false;
          _capturedEmbedding = embedding;
          _recognitionResult = FaceRecognitionResult(
            matchStatus: 'matched',
            confidence: 1.0,
            person: bundle.person,
            memoryReminder: bundle.memoryReminder,
            recentMemories: bundle.memories,
            recentConversations: bundle.conversations,
          );
          _statusMessage = 'Face enrolled for ${bundle.person.name}!';
        });
        return;
      }

      final res = await ref.read(personRepositoryProvider).recognizeFace(embedding);
      if (!mounted) return;
      setState(() {
        _processing = false;
        _capturedEmbedding = embedding;
        _recognitionResult = res;
        _statusMessage = res.isMatched
            ? 'Recognized ${res.person!.name}'
            : res.isUncertain
                ? 'Possible match: ${res.person!.name} — please confirm'
                : 'New face detected — tell Smriti who this is';
      });

      if (res.isMatched && res.memoryReminder.isNotEmpty) {
        final lang = ref.read(localizationProvider).languageCode;
        ref.read(appAudioServiceProvider.notifier).speak(res.memoryReminder, language: lang);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _processing = false;
          _statusMessage = 'Recognition failed: $e';
        });
      }
    }
  }

  Future<void> _saveNewEnrolledPerson() async {
    final name = _nameCtrl.text.trim();
    final rel = _relationshipCtrl.text.trim();
    final details = _detailsCtrl.text.trim();
    final embedding = _capturedEmbedding;
    if (name.isEmpty || embedding == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(backgroundColor: AppColors.error, content: Text('Please enter the person’s name first.')),
      );
      return;
    }
    if (!_faceConsent) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(backgroundColor: AppColors.error, content: Text('Consent is required to save facial recognition data.')),
      );
      return;
    }

    setState(() => _savingProfile = true);
    try {
      final created = await ref.read(personRepositoryProvider).createPerson(
            name: name,
            relationship: rel,
            notes: details,
            faceEmbedding: embedding,
            faceRecognitionConsent: true,
          );

      String reminder = created.memoryReminder;
      List<Map<String, dynamic>> convs = const [];
      if (details.isNotEmpty) {
        final lang = ref.read(localizationProvider).languageCode;
        final convRes = await ref.read(conversationRepositoryProvider).uploadConversation(
              title: 'Met $name',
              mediaType: 'text',
              transcript: details,
              language: lang,
              personId: created.id,
              recordingConsentGiven: true,
            );
        if (convRes.memoryReminder.isNotEmpty) {
          reminder = convRes.memoryReminder;
        }
      }

      final full = await ref.read(personRepositoryProvider).getPersonDetails(created.id);
      await ref.read(personNotifierProvider.notifier).loadPersons();

      if (!mounted) return;
      _nameCtrl.clear();
      _relationshipCtrl.clear();
      _detailsCtrl.clear();
      setState(() {
        _savingProfile = false;
        _treatAsNewPerson = false;
        _recognitionResult = FaceRecognitionResult(
          matchStatus: 'matched',
          confidence: 1.0,
          person: full.person,
          memoryReminder: full.memoryReminder.isNotEmpty ? full.memoryReminder : reminder,
          recentMemories: full.memories,
          recentConversations: full.conversations.isNotEmpty ? full.conversations : convs,
        );
        _statusMessage = 'Saved ${full.person.name}! Next time you show their face, Smriti will remember.';
      });
    } catch (e) {
      if (mounted) {
        setState(() => _savingProfile = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Could not save profile: $e')),
        );
      }
    }
  }

  Future<void> _linkFaceToExistingPerson(String personId) async {
    final embedding = _capturedEmbedding;
    if (embedding == null || !_faceConsent) return;
    setState(() => _savingProfile = true);
    try {
      final bundle = await ref.read(personRepositoryProvider).enrollFace(
            personId,
            embedding,
            consent: true,
          );
      await ref.read(personNotifierProvider.notifier).loadPersons();
      if (!mounted) return;
      setState(() {
        _savingProfile = false;
        _recognitionResult = FaceRecognitionResult(
          matchStatus: 'matched',
          confidence: 1.0,
          person: bundle.person,
          memoryReminder: bundle.memoryReminder,
          recentMemories: bundle.memories,
          recentConversations: bundle.conversations,
        );
        _statusMessage = 'Face linked to ${bundle.person.name}!';
      });
      if (bundle.memoryReminder.isNotEmpty) {
        ref.read(appAudioServiceProvider.notifier).speak(
              bundle.memoryReminder,
              language: ref.read(localizationProvider).languageCode,
            );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _savingProfile = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Failed linking face: $e')),
        );
      }
    }
  }

  Future<void> _saveFollowUpAboutRecognizedPerson(PersonModel person) async {
    final note = _followUpNoteCtrl.text.trim();
    if (note.isEmpty) return;
    setState(() => _savingProfile = true);
    try {
      final lang = ref.read(localizationProvider).languageCode;
      await ref.read(conversationRepositoryProvider).uploadConversation(
            title: 'Conversation with ${person.name}',
            mediaType: 'text',
            transcript: note,
            language: lang,
            personId: person.id,
            recordingConsentGiven: true,
          );
      final updatedBundle = await ref.read(personRepositoryProvider).getPersonDetails(person.id);
      if (!mounted) return;
      _followUpNoteCtrl.clear();
      setState(() {
        _savingProfile = false;
        _recognitionResult = FaceRecognitionResult(
          matchStatus: 'matched',
          confidence: _recognitionResult?.confidence ?? 1.0,
          person: updatedBundle.person,
          memoryReminder: updatedBundle.memoryReminder,
          recentMemories: updatedBundle.memories,
          recentConversations: updatedBundle.conversations,
        );
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(backgroundColor: AppColors.forestGreen, content: Text('Saved new note for ${person.name}.')),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _savingProfile = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(backgroundColor: AppColors.error, content: Text('Could not save note: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final persons = ref.watch(personNotifierProvider).persons;
    final title = widget.enrollTargetPerson != null
        ? 'Enroll Face: ${widget.enrollTargetPerson!.name}'
        : 'Face Recall';

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          if (_cameras.length >= 2)
            IconButton(
              icon: const Icon(Icons.cameraswitch_rounded),
              tooltip: 'Switch Camera',
              onPressed: _flipCamera,
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Camera Preview Box
          ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Container(
              height: 290,
              color: const Color(0xFF2B2118),
              child: _initializingCamera
                  ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
                  : (_cameraController != null && _cameraController!.value.isInitialized)
                      ? Stack(
                          fit: StackFit.expand,
                          children: [
                            FittedBox(
                              fit: BoxFit.cover,
                              child: SizedBox(
                                width: _cameraController!.value.previewSize?.height ?? 300,
                                height: _cameraController!.value.previewSize?.width ?? 400,
                                child: CameraPreview(_cameraController!),
                              ),
                            ),
                            Center(
                              child: Container(
                                width: 170,
                                height: 210,
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(90),
                                  border: Border.all(
                                    color: AppColors.goldLight.withValues(alpha: 0.85),
                                    width: 2.5,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        )
                      : Center(
                          child: Padding(
                            padding: const EdgeInsets.all(20),
                            child: Text(
                              _cameraError ?? 'Camera ready via photo picker.',
                              textAlign: TextAlign.center,
                              style: const TextStyle(color: Colors.white70, fontSize: 14),
                            ),
                          ),
                        ),
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                flex: 3,
                child: ElevatedButton.icon(
                  onPressed: (_processing || _cameraController == null || !_cameraController!.value.isInitialized)
                      ? null
                      : _scanFromCamera,
                  icon: _processing
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(Icons.face_retouching_natural_rounded),
                  label: Text(
                    _processing
                        ? 'Scanning...'
                        : widget.enrollTargetPerson != null
                            ? 'Capture & Save Face'
                            : 'Scan Face',
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 2,
                child: OutlinedButton.icon(
                  onPressed: _processing ? null : _scanFromGallery,
                  icon: const Icon(Icons.photo_library_rounded),
                  label: const Text('Photo'),
                ),
              ),
            ],
          ),
          if (_statusMessage != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: AppColors.ivoryCard,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.ivoryBorder),
              ),
              child: Text(
                _statusMessage!,
                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.brownDeep),
              ),
            ),
          ],
          const SizedBox(height: 16),
          if (_recognitionResult != null && !_treatAsNewPerson)
            _buildResultSection(_recognitionResult!, persons),
          if ((_recognitionResult != null &&
                  !_recognitionResult!.isMatched &&
                  !_recognitionResult!.isUncertain) ||
              _treatAsNewPerson)
            _buildEnrollNewPersonCard(persons),
        ],
      ),
    );
  }

  Widget _buildResultSection(FaceRecognitionResult res, List<PersonModel> persons) {
    if (res.isUncertain && res.person != null) {
      final candidate = res.person!;
      final pct = (res.confidence * 100).round();
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Is this ${candidate.name}? ($pct% match)',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
              ),
              if (candidate.relationship.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(candidate.relationship, style: const TextStyle(color: AppColors.brownMuted)),
                ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _savingProfile ? null : () => _linkFaceToExistingPerson(candidate.id),
                      child: Text('Yes, ${candidate.name}'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => setState(() => _treatAsNewPerson = true),
                      child: const Text('Someone New'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    }

    if (res.isMatched && res.person != null) {
      final p = res.person!;
      final pct = (res.confidence * 100).round();
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: AppColors.goldGradient,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.verified_user_rounded, color: Colors.white),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        p.relationship.isNotEmpty ? '${p.name} • ${p.relationship}' : p.name,
                        style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w700),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.22),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        '$pct%',
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.volume_up_rounded, color: Colors.white),
                      onPressed: () {
                        if (res.memoryReminder.isNotEmpty) {
                          ref.read(appAudioServiceProvider.notifier).speak(
                                res.memoryReminder,
                                language: ref.read(localizationProvider).languageCode,
                              );
                        }
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  res.memoryReminder.isNotEmpty
                      ? res.memoryReminder
                      : '${p.name} is saved in your contacts. Add a note or conversation below to build memories together.',
                  style: const TextStyle(color: Colors.white, fontSize: 15, height: 1.45),
                ),
              ],
            ),
          ),
          if (res.recentMemories.isNotEmpty) ...[
            const SizedBox(height: 14),
            const Text(
              'Previous Gist & Memories',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
            ),
            const SizedBox(height: 8),
            ...res.recentMemories.take(4).map((m) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Text(m.content, style: const TextStyle(fontSize: 14, color: AppColors.espresso)),
                  ),
                )),
          ],
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Add New Conversation Note About ${p.name}',
                    style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _followUpNoteCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(
                      hintText: 'What did you talk about today?',
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton(
                          onPressed: _savingProfile ? null : () => _saveFollowUpAboutRecognizedPerson(p),
                          child: const Text('Save Note'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => PersonDetailScreen(personId: p.id)),
                          ),
                          child: const Text('Full Profile'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    }

    return const SizedBox.shrink();
  }

  Widget _buildEnrollNewPersonCard(List<PersonModel> existingPeople) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Save This Person & Conversation',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
            ),
            const SizedBox(height: 6),
            const Text(
              'Next time you show this face, Smriti will recognize them and remind you of what you saved.',
              style: TextStyle(fontSize: 13, color: AppColors.brownMuted),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Full Name *'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _relationshipCtrl,
              decoration: const InputDecoration(labelText: 'Relationship (e.g. Daughter, Neighbor, Friend)'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _detailsCtrl,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Conversation / Details to remember',
                hintText: 'e.g. He is my nephew Karthik, lives in Mysore and came for tea.',
              ),
            ),
            const SizedBox(height: 8),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              activeColor: AppColors.goldPrimary,
              value: _faceConsent,
              onChanged: (v) => setState(() => _faceConsent = v ?? false),
              title: const Text(
                'Consent to save facial embedding & memories for future recognition',
                style: TextStyle(fontSize: 13),
              ),
            ),
            const SizedBox(height: 8),
            ElevatedButton.icon(
              onPressed: _savingProfile ? null : _saveNewEnrolledPerson,
              icon: _savingProfile
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : const Icon(Icons.save_rounded),
              label: Text(_savingProfile ? 'Saving...' : 'Save Person & Gist'),
            ),
            if (existingPeople.isNotEmpty) ...[
              const Divider(height: 28),
              const Text(
                'Or link this face to an existing profile:',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.brownMuted),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String?>(
                      initialValue: _selectedExistingPersonId,
                      hint: const Text('Select Person'),
                      items: existingPeople
                          .map((p) => DropdownMenuItem<String?>(
                                value: p.id,
                                child: Text('${p.name}${p.relationship.isNotEmpty ? ' (${p.relationship})' : ''}'),
                              ))
                          .toList(),
                      onChanged: (v) => setState(() => _selectedExistingPersonId = v),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    onPressed: (_savingProfile || _selectedExistingPersonId == null)
                        ? null
                        : () => _linkFaceToExistingPerson(_selectedExistingPersonId!),
                    child: const Text('Link'),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
