import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../domain/person_model.dart';
import 'person_detail_screen.dart';
import '../../face_recognition/presentation/face_recognition_screen.dart';
import 'state/person_notifier.dart';

class PersonProfilesScreen extends ConsumerStatefulWidget {
  const PersonProfilesScreen({super.key});

  @override
  ConsumerState<PersonProfilesScreen> createState() => _PersonProfilesScreenState();
}

class _PersonProfilesScreenState extends ConsumerState<PersonProfilesScreen> {
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(personNotifierProvider.notifier).loadPersons());
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _showAddPersonSheet() {
    final nameCtrl = TextEditingController();
    final relCtrl = TextEditingController();
    final locCtrl = TextEditingController();
    final occCtrl = TextEditingController();
    final familyCtrl = TextEditingController();
    final notesCtrl = TextEditingController();
    bool voiceConsent = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.ivoryLight,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        Future<void> savePersonAction() async {
          if (nameCtrl.text.trim().isEmpty) return;
          try {
            await ref.read(personNotifierProvider.notifier).addPerson(
                  name: nameCtrl.text.trim(),
                  relationship: relCtrl.text.trim(),
                  location: locCtrl.text.trim(),
                  occupation: occCtrl.text.trim(),
                  familyDetails: familyCtrl.text.trim(),
                  notes: notesCtrl.text.trim(),
                  voicePrintConsent: voiceConsent,
                );
            if (ctx.mounted) Navigator.pop(ctx);
          } catch (e) {
            if (ctx.mounted) {
              ScaffoldMessenger.of(ctx).showSnackBar(
                SnackBar(backgroundColor: AppColors.error, content: Text('Failed: $e')),
              );
            }
          }
        }

        return StatefulBuilder(
          builder: (ctx, setModalState) => Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 18,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
            ),
            child: ConstrainedBox(
              constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.78),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text(
                          'Add Person Profile',
                          style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                        ),
                      ),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10)),
                        onPressed: savePersonAction,
                        child: const Text('Save Person'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Flexible(
                    child: SingleChildScrollView(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name *')),
                          const SizedBox(height: 10),
                          TextField(controller: relCtrl, decoration: const InputDecoration(labelText: 'Relationship (e.g. Daughter, Friend)')),
                          const SizedBox(height: 10),
                          TextField(controller: locCtrl, decoration: const InputDecoration(labelText: 'Location (e.g. Mysore)')),
                          const SizedBox(height: 10),
                          TextField(controller: occCtrl, decoration: const InputDecoration(labelText: 'Occupation (e.g. Teacher)')),
                          const SizedBox(height: 10),
                          TextField(controller: familyCtrl, decoration: const InputDecoration(labelText: 'Family Details (e.g. Two children)')),
                          const SizedBox(height: 10),
                          TextField(controller: notesCtrl, decoration: const InputDecoration(labelText: 'Notes'), maxLines: 2),
                          const SizedBox(height: 8),
                          SwitchListTile.adaptive(
                            contentPadding: EdgeInsets.zero,
                            value: voiceConsent,
                            onChanged: (v) => setModalState(() => voiceConsent = v),
                            title: const Text('Optional Speaker Recognition Consent', style: TextStyle(fontSize: 13)),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  void _showMergeDialog(List<PersonModel> persons) {
    if (persons.length < 2) return;
    PersonModel primary = persons.first;
    PersonModel duplicate = persons[1];

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          backgroundColor: AppColors.ivoryLight,
          title: const Text('Merge Duplicate Profiles'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<PersonModel>(
                initialValue: primary,
                decoration: const InputDecoration(labelText: 'Keep Primary Profile'),
                items: persons
                    .map((p) => DropdownMenuItem(value: p, child: Text('${p.name} (${p.relationship})')))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setDlgState(() => primary = v);
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<PersonModel>(
                initialValue: duplicate,
                decoration: const InputDecoration(labelText: 'Merge & Remove Duplicate'),
                items: persons
                    .map((p) => DropdownMenuItem(value: p, child: Text('${p.name} (${p.relationship})')))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setDlgState(() => duplicate = v);
                },
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                if (primary.id == duplicate.id) return;
                await ref.read(personNotifierProvider.notifier).mergePersons(primary.id, duplicate.id);
                if (ctx.mounted) Navigator.pop(ctx);
              },
              child: const Text('Merge'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(personNotifierProvider);
    final loc = ref.watch(localizationProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(loc.t('navPeople', 'People & Relationships')),
        actions: [
          IconButton(
            icon: const Icon(Icons.face_retouching_natural_rounded),
            tooltip: 'Face Recall',
            onPressed: () async {
              await Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const FaceRecognitionScreen()),
              );
              if (mounted) {
                ref.read(personNotifierProvider.notifier).loadPersons();
              }
            },
          ),
          if (state.persons.length >= 2)
            IconButton(
              icon: const Icon(Icons.merge_type_rounded),
              tooltip: loc.t('mergeProfiles'),
              onPressed: () => _showMergeDialog(state.persons),
            ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.goldPrimary,
        foregroundColor: Colors.white,
        onPressed: _showAddPersonSheet,
        icon: const Icon(Icons.person_add_alt_1_rounded),
        label: Text(loc.t('addPerson')),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search people by name, relationship or city...',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _searchController.clear();
                          ref.read(personNotifierProvider.notifier).loadPersons(query: '');
                        },
                      )
                    : null,
              ),
              onChanged: (q) => ref.read(personNotifierProvider.notifier).loadPersons(query: q),
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => ref.read(personNotifierProvider.notifier).loadPersons(query: _searchController.text),
              child: state.isLoading && state.persons.isEmpty
                  ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
                  : state.persons.isEmpty
                      ? ListView(
                          padding: const EdgeInsets.all(24),
                          children: [
                            if (state.error != null)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: Text(state.error!, style: const TextStyle(color: AppColors.error)),
                              ),
                            const SmritiEmptyCard(
                              icon: Icons.people_outline_rounded,
                              title: 'No Person Profiles Yet',
                              subtitle: 'Add family or friends so Smriti remembers relationships, details and past conversations.',
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
                          itemCount: state.persons.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 12),
                          itemBuilder: (context, index) {
                            final person = state.persons[index];
                            return Card(
                              child: InkWell(
                                borderRadius: BorderRadius.circular(20),
                                onTap: () => Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => PersonDetailScreen(personId: person.id),
                                  ),
                                ).then((_) => ref.read(personNotifierProvider.notifier).loadPersons(query: _searchController.text)),
                                child: Padding(
                                  padding: const EdgeInsets.all(16),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          CircleAvatar(
                                            radius: 24,
                                            backgroundColor: AppColors.goldPrimary.withValues(alpha: 0.18),
                                            child: Text(
                                              person.name.isNotEmpty ? person.name[0].toUpperCase() : '?',
                                              style: const TextStyle(
                                                fontSize: 20,
                                                fontWeight: FontWeight.w700,
                                                color: AppColors.brownDeep,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 14),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  person.name,
                                                  style: const TextStyle(
                                                    fontSize: 17,
                                                    fontWeight: FontWeight.w700,
                                                    color: AppColors.brownDeep,
                                                  ),
                                                ),
                                                if (person.relationship.isNotEmpty || person.location.isNotEmpty)
                                                  Text(
                                                    [person.relationship, person.location].where((s) => s.isNotEmpty).join(' • '),
                                                    style: const TextStyle(fontSize: 13, color: AppColors.brownMuted),
                                                  ),
                                              ],
                                            ),
                                          ),
                                          Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                            decoration: BoxDecoration(
                                              color: AppColors.forestGreen.withValues(alpha: 0.12),
                                              borderRadius: BorderRadius.circular(12),
                                            ),
                                            child: Text(
                                              '${person.memoryCount} memories',
                                              style: const TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w700,
                                                color: AppColors.forestGreen,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                      if (person.memoryReminder.isNotEmpty) ...[
                                        const SizedBox(height: 12),
                                        Container(
                                          padding: const EdgeInsets.all(12),
                                          decoration: BoxDecoration(
                                            color: AppColors.ivoryLight,
                                            borderRadius: BorderRadius.circular(12),
                                          ),
                                          child: Text(
                                            person.memoryReminder,
                                            style: const TextStyle(fontSize: 13, color: AppColors.espresso, height: 1.4),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
            ),
          ),
        ],
      ),
    );
  }
}
