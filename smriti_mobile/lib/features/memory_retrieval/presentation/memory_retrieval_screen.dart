import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../../memory_bank/data/memory_repository.dart';
import '../../memory_bank/domain/memory_model.dart';
import '../../person_profiles/domain/person_model.dart';
import '../../person_profiles/presentation/person_detail_screen.dart';

class MemoryRetrievalScreen extends ConsumerStatefulWidget {
  const MemoryRetrievalScreen({super.key});

  @override
  ConsumerState<MemoryRetrievalScreen> createState() => _MemoryRetrievalScreenState();
}

class _MemoryRetrievalScreenState extends ConsumerState<MemoryRetrievalScreen> {
  final _queryCtrl = TextEditingController();
  bool _searching = false;
  String? _error;
  List<PersonModel> _persons = const [];
  List<MemoryModel> _memories = const [];

  Future<void> _runSearch() async {
    final q = _queryCtrl.text.trim();
    if (q.isEmpty) return;
    setState(() {
      _searching = true;
      _error = null;
    });
    try {
      final res = await ref.read(memoryRepositoryProvider).searchHybrid(query: q);
      final rawPersons = res['matchedPersons'] as List<dynamic>? ?? [];
      final rawMemories = res['matchedMemories'] as List<dynamic>? ?? [];
      if (mounted) {
        setState(() {
          _persons = rawPersons.map((e) => PersonModel.fromJson(Map<String, dynamic>.from(e as Map))).toList();
          _memories = rawMemories.map((e) => MemoryModel.fromJson(Map<String, dynamic>.from(e as Map))).toList();
          _searching = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _searching = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Intelligent Memory Search')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _queryCtrl,
                    decoration: const InputDecoration(
                      hintText: 'e.g. Who wanted to visit me? or Ananya Mysore',
                      prefixIcon: Icon(Icons.psychology_alt_rounded),
                    ),
                    onSubmitted: (_) => _runSearch(),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _searching ? null : _runSearch,
                  child: const Text('Search'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (_searching) const LinearProgressIndicator(color: AppColors.goldPrimary),
            if (_error != null) Text(_error!, style: const TextStyle(color: AppColors.error)),
            Expanded(
              child: (_persons.isEmpty && _memories.isEmpty)
                  ? const Center(
                      child: SmritiEmptyCard(
                        icon: Icons.manage_search_rounded,
                        title: 'Search Across All Memories',
                        subtitle: 'Supports person names, relationships, dates ("yesterday", "last week"), promises, plans, and semantic similarity.',
                      ),
                    )
                  : ListView(
                      children: [
                        if (_persons.isNotEmpty) ...[
                          const Text('Matched People', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 8),
                          ..._persons.map((p) => Card(
                                child: ListTile(
                                  leading: const Icon(Icons.person_rounded, color: AppColors.goldDark),
                                  title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                                  subtitle: Text(p.memoryReminder.isNotEmpty ? p.memoryReminder : p.relationship),
                                  onTap: () => Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (_) => PersonDetailScreen(personId: p.id)),
                                  ),
                                ),
                              )),
                          const SizedBox(height: 16),
                        ],
                        if (_memories.isNotEmpty) ...[
                          const Text('Relevant Memories', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 8),
                          ..._memories.map((m) => Card(
                                child: ListTile(
                                  title: Text(m.content),
                                  subtitle: Text('${m.category.label} • ${m.dateLabel}'),
                                ),
                              )),
                        ],
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
