import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../data/person_repository.dart';
import '../domain/person_model.dart';
import '../../face_recognition/presentation/face_recognition_screen.dart';
import 'state/person_notifier.dart';

class PersonDetailScreen extends ConsumerStatefulWidget {
  final String personId;

  const PersonDetailScreen({super.key, required this.personId});

  @override
  ConsumerState<PersonDetailScreen> createState() => _PersonDetailScreenState();
}

class _PersonDetailScreenState extends ConsumerState<PersonDetailScreen> {
  PersonDetailBundle? _bundle;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final b = await ref.read(personRepositoryProvider).getPersonDetails(widget.personId);
      if (mounted) setState(() { _bundle = b; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  void _showEditDialog(PersonModel person) {
    final nameCtrl = TextEditingController(text: person.name);
    final relCtrl = TextEditingController(text: person.relationship);
    final locCtrl = TextEditingController(text: person.location);
    final occCtrl = TextEditingController(text: person.occupation);
    final famCtrl = TextEditingController(text: person.familyDetails);

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.ivoryLight,
        title: const Text('Edit Person Profile'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Name')),
              const SizedBox(height: 8),
              TextField(controller: relCtrl, decoration: const InputDecoration(labelText: 'Relationship')),
              const SizedBox(height: 8),
              TextField(controller: locCtrl, decoration: const InputDecoration(labelText: 'Location')),
              const SizedBox(height: 8),
              TextField(controller: occCtrl, decoration: const InputDecoration(labelText: 'Occupation')),
              const SizedBox(height: 8),
              TextField(controller: famCtrl, decoration: const InputDecoration(labelText: 'Family Details')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              await ref.read(personNotifierProvider.notifier).updatePerson(person.id, {
                'name': nameCtrl.text.trim(),
                'relationship': relCtrl.text.trim(),
                'location': locCtrl.text.trim(),
                'occupation': occCtrl.text.trim(),
                'familyDetails': famCtrl.text.trim(),
              });
              if (ctx.mounted) Navigator.pop(ctx);
              await _load();
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bundle = _bundle;
    return Scaffold(
      appBar: AppBar(
        title: Text(bundle?.person.name ?? 'Person Profile'),
        actions: [
          if (bundle != null) ...[
            IconButton(
              icon: const Icon(Icons.edit_rounded),
              onPressed: () => _showEditDialog(bundle.person),
            ),
            IconButton(
              icon: const Icon(Icons.delete_outline_rounded, color: AppColors.error),
              onPressed: () async {
                final navigator = Navigator.of(context);
                final notifier = ref.read(personNotifierProvider.notifier);
                final ok = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    title: const Text('Delete Person Profile'),
                    content: Text('Remove ${bundle.person.name} from person profiles?'),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
                        onPressed: () => Navigator.pop(ctx, true),
                        child: const Text('Delete'),
                      ),
                    ],
                  ),
                );
                if (ok == true) {
                  await notifier.deletePerson(bundle.person.id);
                  if (mounted) navigator.pop();
                }
              },
            ),
          ],
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
          : _error != null || bundle == null
              ? Center(child: Text(_error ?? 'Person not found'))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Natural Memory Reminder Hero
                      if (bundle.memoryReminder.isNotEmpty)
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
                                  const Icon(Icons.auto_awesome_rounded, color: Colors.white),
                                  const SizedBox(width: 8),
                                  const Expanded(
                                    child: Text(
                                      'Memory Reminder',
                                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16),
                                    ),
                                  ),
                                  IconButton(
                                    icon: const Icon(Icons.volume_up_rounded, color: Colors.white),
                                    onPressed: () => ref.read(appAudioServiceProvider.notifier).speak(bundle.memoryReminder),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                bundle.memoryReminder,
                                style: const TextStyle(color: Colors.white, fontSize: 15, height: 1.45),
                              ),
                            ],
                          ),
                        ),
                      const SizedBox(height: 16),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Profile Details', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                              const SizedBox(height: 10),
                              _infoRow('Relationship', bundle.person.relationship),
                              _infoRow('Location', bundle.person.location),
                              _infoRow('Occupation', bundle.person.occupation),
                              _infoRow('Family', bundle.person.familyDetails),
                              _infoRow('First Mentioned', bundle.person.firstMentionedAt?.toLocal().toString().split(' ').first ?? '—'),
                              _infoRow('Last Interaction', bundle.person.lastInteractionAt?.toLocal().toString().split(' ').first ?? '—'),
                              _infoRow(
                                'Face Recognition',
                                bundle.person.faceRecognitionConsent && bundle.person.faceSampleCount > 0
                                    ? 'Enrolled (${bundle.person.faceSampleCount} sample${bundle.person.faceSampleCount == 1 ? '' : 's'})'
                                    : 'Not enrolled',
                              ),
                              const SizedBox(height: 12),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  OutlinedButton.icon(
                                    onPressed: () async {
                                      await Navigator.of(context).push(
                                        MaterialPageRoute(
                                          builder: (_) => FaceRecognitionScreen(enrollTargetPerson: bundle.person),
                                        ),
                                      );
                                      if (mounted) _load();
                                    },
                                    icon: const Icon(Icons.face_retouching_natural_rounded, size: 18),
                                    label: Text(
                                      bundle.person.faceSampleCount > 0 ? 'Add Face Sample' : 'Enroll / Scan Face',
                                    ),
                                  ),
                                  if (bundle.person.faceSampleCount > 0 || bundle.person.faceRecognitionConsent)
                                    TextButton.icon(
                                      onPressed: () async {
                                        await ref.read(personRepositoryProvider).revokeFaceData(bundle.person.id);
                                        if (!mounted) return;
                                        ref.read(personNotifierProvider.notifier).loadPersons();
                                        await _load();
                                      },
                                      icon: const Icon(Icons.no_accounts_outlined, size: 18, color: AppColors.error),
                                      label: const Text('Remove Face Data', style: TextStyle(color: AppColors.error)),
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'Associated Memories (${bundle.memories.length})',
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                      ),
                      const SizedBox(height: 10),
                      if (bundle.memories.isEmpty)
                        const SmritiEmptyCard(
                          icon: Icons.memory_rounded,
                          title: 'No Memories Linked Yet',
                          subtitle: 'Record or add a memory mentioning this person.',
                        )
                      else
                        ...bundle.memories.map((m) => Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        CategoryBadge(category: m.category),
                                        Text(m.dateLabel, style: const TextStyle(fontSize: 12, color: AppColors.brownMuted)),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Text(m.content, style: const TextStyle(fontSize: 15, color: AppColors.espresso)),
                                  ],
                                ),
                              ),
                            )),
                    ],
                  ),
                ),
    );
  }

  Widget _infoRow(String label, String value) {
    if (value.trim().isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 125,
            child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600, color: AppColors.brownMuted)),
          ),
          Expanded(child: Text(value, style: const TextStyle(color: AppColors.espresso))),
        ],
      ),
    );
  }
}
