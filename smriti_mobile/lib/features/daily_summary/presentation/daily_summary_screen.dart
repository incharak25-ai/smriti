import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../data/daily_summary_repository.dart';
import '../domain/daily_summary_model.dart';

class DailySummaryScreen extends ConsumerStatefulWidget {
  const DailySummaryScreen({super.key});

  @override
  ConsumerState<DailySummaryScreen> createState() => _DailySummaryScreenState();
}

class _DailySummaryScreenState extends ConsumerState<DailySummaryScreen> {
  DailyOverviewBundle? _bundle;
  bool _loading = true;
  String? _error;
  final _filterCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _filterCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final lang = ref.read(localizationProvider).languageCode;
      final bundle = await ref.read(dailySummaryRepositoryProvider).fetchOverview(language: lang);
      if (mounted) setState(() { _bundle = bundle; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = ref.watch(localizationProvider);
    final bundle = _bundle;
    final needle = _filterCtrl.text.trim().toLowerCase();
    final filteredSummaries = (bundle?.summaries ?? []).where((s) {
      if (needle.isEmpty) return true;
      final hay = '${s.summaryText} ${s.dateKey} ${s.peopleMentioned.join(' ')} ${s.highlights.join(' ')}'.toLowerCase();
      return hay.contains(needle);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(loc.t('navDailySummary', 'Daily Memory Gist')),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _load,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
          : _error != null || bundle == null
              ? Center(child: Text(_error ?? 'Unable to load daily summary.'))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      _summaryHeroCard(
                        title: loc.t('todayMemory', "Today's Memory"),
                        dateKey: bundle.todayKey,
                        summary: bundle.todaySummary,
                        emptyText: 'No conversations or memories recorded yet today.',
                      ),
                      const SizedBox(height: 14),
                      _summaryHeroCard(
                        title: loc.t('yesterdayMemory', "Yesterday's Memory"),
                        dateKey: bundle.yesterdayKey,
                        summary: bundle.yesterdaySummary,
                        emptyText: 'No recorded events from yesterday.',
                      ),
                      const SizedBox(height: 16),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                loc.t('weeklyOverview', 'Weekly Overview'),
                                style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 12,
                                runSpacing: 8,
                                children: [
                                  _metricPill('${bundle.weeklyOverview.memoryCount} Memories'),
                                  _metricPill('${bundle.weeklyOverview.conversationCount} Conversations'),
                                  _metricPill('${bundle.weeklyOverview.peopleEncountered.length} People'),
                                ],
                              ),
                              if (bundle.weeklyOverview.peopleEncountered.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                Text(
                                  'People this week: ${bundle.weeklyOverview.peopleEncountered.join(', ')}',
                                  style: const TextStyle(fontSize: 13, color: AppColors.espresso),
                                ),
                              ],
                              if (bundle.weeklyOverview.upcomingPlans.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text(
                                  'Upcoming plans: ${bundle.weeklyOverview.upcomingPlans.join(' • ')}',
                                  style: const TextStyle(fontSize: 13, color: AppColors.forestGreen, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      const Text(
                        'Searchable Memory Timeline',
                        style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _filterCtrl,
                        decoration: const InputDecoration(
                          hintText: 'Filter timeline by person, date or keyword...',
                          prefixIcon: Icon(Icons.search_rounded),
                        ),
                        onChanged: (_) => setState(() {}),
                      ),
                      const SizedBox(height: 12),
                      if (filteredSummaries.isEmpty)
                        const SmritiEmptyCard(
                          icon: Icons.event_note_rounded,
                          title: 'No Daily Summaries Yet',
                          subtitle: 'Saved conversations and memories automatically build your daily memory gist.',
                        )
                      else
                        ...filteredSummaries.map((s) => Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              child: ListTile(
                                title: Text('${s.dateLabel} (${s.dateKey})', style: const TextStyle(fontWeight: FontWeight.w700)),
                                subtitle: Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: Text(s.summaryText),
                                ),
                                trailing: IconButton(
                                  icon: const Icon(Icons.volume_up_rounded, color: AppColors.goldDark),
                                  onPressed: () => ref.read(appAudioServiceProvider.notifier).speak(s.summaryText),
                                ),
                              ),
                            )),
                    ],
                  ),
                ),
    );
  }

  Widget _metricPill(String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: AppColors.goldPrimary.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(text, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.brownDeep)),
    );
  }

  Widget _summaryHeroCard({
    required String title,
    required String dateKey,
    required DailySummaryModel? summary,
    required String emptyText,
  }) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '$title ($dateKey)',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.brownDeep),
                  ),
                ),
                if (summary != null)
                  IconButton(
                    icon: const Icon(Icons.volume_up_rounded, color: AppColors.goldDark),
                    onPressed: () => ref.read(appAudioServiceProvider.notifier).speak(summary.summaryText),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              summary?.summaryText ?? emptyText,
              style: const TextStyle(fontSize: 14, color: AppColors.espresso, height: 1.4),
            ),
            if (summary != null && summary.peopleMentioned.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                'People: ${summary.peopleMentioned.join(', ')}',
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.forestGreen),
              ),
            ],
            if (summary != null && summary.upcomingPlans.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                'Plans: ${summary.upcomingPlans.join(' • ')}',
                style: const TextStyle(fontSize: 12, color: AppColors.brownMuted),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
