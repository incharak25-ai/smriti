import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../domain/memory_model.dart';
import 'state/memory_notifier.dart';

class MemoryBankScreen extends ConsumerStatefulWidget {
  const MemoryBankScreen({super.key});

  @override
  ConsumerState<MemoryBankScreen> createState() => _MemoryBankScreenState();
}

class _MemoryBankScreenState extends ConsumerState<MemoryBankScreen> {
  final _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(memoryNotifierProvider.notifier).loadMemories());
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  void _showAddMemoryDialog() {
    final contentCtrl = TextEditingController();
    MemoryCategory selectedCategory = MemoryCategory.conversations;
    bool extractStructured = true;
    bool confirmExtractedPeople = true;
    bool shareWithFamily = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.ivoryLight,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        Future<void> saveMemoryAction() async {
          if (contentCtrl.text.trim().isEmpty) return;
          final lang = ref.read(localizationProvider).languageCode;
          await ref.read(memoryNotifierProvider.notifier).addMemory(
                content: contentCtrl.text.trim(),
                category: selectedCategory,
                extractFromText: extractStructured,
                confirmExtractedPeople: confirmExtractedPeople,
                sharedWithFamily: shareWithFamily,
                language: lang,
              );
          if (ctx.mounted) Navigator.pop(ctx);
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
                          'Save Personal Memory',
                          style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                        ),
                      ),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10)),
                        onPressed: saveMemoryAction,
                        child: const Text('Save Memory'),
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
                          TextField(
                            controller: contentCtrl,
                            maxLines: 4,
                            decoration: const InputDecoration(
                              labelText: 'Memory or Conversation Note',
                              hintText: 'e.g. My daughter Ananya lives in Mysore and plans to visit next Sunday.',
                            ),
                          ),
                          const SizedBox(height: 12),
                          DropdownButtonFormField<MemoryCategory>(
                            initialValue: selectedCategory,
                            decoration: const InputDecoration(labelText: 'Memory Category'),
                            items: MemoryCategory.values
                                .map((c) => DropdownMenuItem(value: c, child: Text(c.label)))
                                .toList(),
                            onChanged: (v) {
                              if (v != null) setModalState(() => selectedCategory = v);
                            },
                          ),
                          CheckboxListTile(
                            value: extractStructured,
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Extract people, locations & plans automatically', style: TextStyle(fontSize: 13)),
                            onChanged: (v) => setModalState(() => extractStructured = v ?? true),
                          ),
                          CheckboxListTile(
                            value: shareWithFamily,
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Share with Family Portal', style: TextStyle(fontSize: 13)),
                            onChanged: (v) => setModalState(() => shareWithFamily = v ?? false),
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

  void _showEditDialog(MemoryModel mem) {
    final ctrl = TextEditingController(text: mem.content);
    MemoryCategory cat = mem.category;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          backgroundColor: AppColors.ivoryLight,
          title: const Text('Correct / Edit Memory'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: ctrl, maxLines: 3),
              const SizedBox(height: 10),
              DropdownButtonFormField<MemoryCategory>(
                initialValue: cat,
                items: MemoryCategory.values
                    .map((c) => DropdownMenuItem(value: c, child: Text(c.label)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setDlg(() => cat = v);
                },
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                await ref.read(memoryNotifierProvider.notifier).editMemory(mem.id, ctrl.text.trim(), category: cat);
                if (ctx.mounted) Navigator.pop(ctx);
              },
              child: const Text('Update'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(memoryNotifierProvider);
    final loc = ref.watch(localizationProvider);

    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navMemories', 'Personal Memory Bank'))),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.goldPrimary,
        foregroundColor: Colors.white,
        onPressed: _showAddMemoryDialog,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Add Memory'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchCtrl,
              decoration: InputDecoration(
                hintText: loc.t('searchMemories'),
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: _searchCtrl.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _searchCtrl.clear();
                          ref.read(memoryNotifierProvider.notifier).loadMemories(query: '');
                        },
                      )
                    : null,
              ),
              onChanged: (q) => ref.read(memoryNotifierProvider.notifier).loadMemories(query: q),
            ),
          ),
          SizedBox(
            height: 44,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: const Text('All'),
                    selected: state.selectedCategory == null,
                    onSelected: (_) => ref.read(memoryNotifierProvider.notifier).loadMemories(clearCategory: true),
                  ),
                ),
                ...MemoryCategory.values.map(
                  (c) => Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(c.label),
                      selected: state.selectedCategory == c,
                      onSelected: (_) => ref.read(memoryNotifierProvider.notifier).loadMemories(category: c),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => ref.read(memoryNotifierProvider.notifier).loadMemories(),
              child: state.isLoading && state.memories.isEmpty
                  ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
                  : state.memories.isEmpty
                      ? ListView(
                          padding: const EdgeInsets.all(24),
                          children: [
                            if (state.error != null)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: Text(state.error!, style: const TextStyle(color: AppColors.error)),
                              ),
                            SmritiEmptyCard(
                              icon: Icons.auto_stories_rounded,
                              title: loc.t('noMemoriesFound'),
                              subtitle: 'Tap "Add Memory" or record a Voice/Video diary to build your persistent personal memory bank.',
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
                          itemCount: state.memories.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (context, idx) {
                            final mem = state.memories[idx];
                            return Card(
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        CategoryBadge(category: mem.category),
                                        const Spacer(),
                                        Text(mem.dateLabel, style: const TextStyle(fontSize: 12, color: AppColors.brownMuted)),
                                      ],
                                    ),
                                    if (mem.personName.isNotEmpty) ...[
                                      const SizedBox(height: 6),
                                      Row(
                                        children: [
                                          const Icon(Icons.person_outline_rounded, size: 15, color: AppColors.forestGreen),
                                          const SizedBox(width: 4),
                                          Text(
                                            mem.personName,
                                            style: const TextStyle(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w700,
                                              color: AppColors.forestGreen,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                    const SizedBox(height: 8),
                                    Text(
                                      mem.content,
                                      style: const TextStyle(fontSize: 15, color: AppColors.espresso, height: 1.4),
                                    ),
                                    if (mem.needsConfirmation) ...[
                                      const SizedBox(height: 8),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: Colors.amber.withValues(alpha: 0.16),
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(Icons.help_outline_rounded, size: 16, color: Colors.orange),
                                            const SizedBox(width: 6),
                                            const Expanded(
                                              child: Text(
                                                'Uncertain detail — needs your confirmation',
                                                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                                              ),
                                            ),
                                            TextButton(
                                              onPressed: () => ref.read(memoryNotifierProvider.notifier).confirmMemory(mem.id),
                                              child: Text(loc.t('confirmUncertain')),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                    const SizedBox(height: 6),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.end,
                                      children: [
                                        TextButton.icon(
                                          onPressed: () => ref.read(memoryNotifierProvider.notifier).toggleShare(mem.id, !mem.sharedWithFamily),
                                          icon: Icon(
                                            mem.sharedWithFamily ? Icons.family_restroom_rounded : Icons.lock_outline_rounded,
                                            size: 16,
                                          ),
                                          label: Text(
                                            mem.sharedWithFamily ? loc.t('shareWithFamily') : loc.t('revokeSharing'),
                                            style: const TextStyle(fontSize: 12),
                                          ),
                                        ),
                                        IconButton(
                                          icon: const Icon(Icons.edit_outlined, size: 18),
                                          onPressed: () => _showEditDialog(mem),
                                        ),
                                        IconButton(
                                          icon: const Icon(Icons.delete_outline_rounded, size: 18, color: AppColors.error),
                                          onPressed: () => ref.read(memoryNotifierProvider.notifier).deleteMemory(mem.id),
                                        ),
                                      ],
                                    ),
                                  ],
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
