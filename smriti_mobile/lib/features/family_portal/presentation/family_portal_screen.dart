import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../../memory_bank/data/memory_repository.dart';
import '../../memory_bank/domain/memory_model.dart';

class FamilyPortalScreen extends ConsumerStatefulWidget {
  const FamilyPortalScreen({super.key});

  @override
  ConsumerState<FamilyPortalScreen> createState() => _FamilyPortalScreenState();
}

class _FamilyPortalScreenState extends ConsumerState<FamilyPortalScreen> {
  List<MemoryModel> _shared = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final list = await ref.read(memoryRepositoryProvider).listMemories(familyScope: true);
      if (mounted) setState(() { _shared = list; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = ref.watch(localizationProvider);
    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navFamily', 'Family Shared Memories'))),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
          : _error != null
              ? Center(child: Text(_error!))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: _shared.isEmpty
                      ? ListView(
                          padding: const EdgeInsets.all(24),
                          children: const [
                            SmritiEmptyCard(
                              icon: Icons.family_restroom_rounded,
                              title: 'No Shared Memories Yet',
                              subtitle: 'Only memories you explicitly choose to share with family appear here. Private memories stay strictly private.',
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _shared.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (ctx, idx) {
                            final mem = _shared[idx];
                            return Card(
                              child: ListTile(
                                title: Text(mem.content),
                                subtitle: Text('${mem.category.label} • ${mem.dateLabel}'),
                                trailing: IconButton(
                                  icon: const Icon(Icons.lock_open_rounded, color: AppColors.forestGreen),
                                  tooltip: loc.t('revokeSharing'),
                                  onPressed: () async {
                                    await ref.read(memoryRepositoryProvider).toggleSharing(mem.id, false);
                                    await _load();
                                  },
                                ),
                              ),
                            );
                          },
                        ),
                ),
    );
  }
}
