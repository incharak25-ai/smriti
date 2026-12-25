import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../../core/utilities/localization_service.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../data/saathi_repository.dart';
import '../domain/saathi_models.dart';

class AskSaathiScreen extends ConsumerStatefulWidget {
  const AskSaathiScreen({super.key});

  @override
  ConsumerState<AskSaathiScreen> createState() => _AskSaathiScreenState();
}

class _AskSaathiScreenState extends ConsumerState<AskSaathiScreen> {
  final _inputCtrl = TextEditingController();
  final List<SaathiMessage> _messages = [];
  bool _sending = false;

  static const _starterQuestions = [
    'What did I do yesterday?',
    'Who wanted to visit me?',
    'What did my daughter tell me?',
    'What did I promise to do?',
    'When is my next family event?',
  ];

  @override
  void dispose() {
    _inputCtrl.dispose();
    super.dispose();
  }

  Future<void> _sendQuestion(String text) async {
    final q = text.trim();
    if (q.isEmpty || _sending) return;
    _inputCtrl.clear();

    setState(() {
      _messages.add(SaathiMessage(role: 'user', text: q, timestamp: DateTime.now()));
      _sending = true;
    });

    try {
      final lang = ref.read(localizationProvider).languageCode;
      final history = _messages
          .take(_messages.length - 1)
          .map((m) => {'role': m.role, 'text': m.text})
          .toList();
      final res = await ref.read(saathiRepositoryProvider).ask(
            question: q,
            history: history,
            language: lang,
          );
      if (mounted) {
        setState(() {
          _messages.add(SaathiMessage(
            role: 'model',
            text: res.reply,
            matchedMemories: res.matchedMemories,
            matchedPersons: res.matchedPersons,
            source: res.source,
            timestamp: DateTime.now(),
          ));
          _sending = false;
        });
        ref.read(appAudioServiceProvider.notifier).speak(res.reply, language: lang);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _messages.add(SaathiMessage(
            role: 'model',
            text: 'Unable to reach Smriti memory service right now: $e',
            timestamp: DateTime.now(),
          ));
          _sending = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = ref.watch(localizationProvider);

    return Scaffold(
      appBar: AppBar(title: Text(loc.t('navAskSaathi', 'Ask Saathi'))),
      body: Column(
        children: [
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              children: _starterQuestions
                  .map(
                    (q) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ActionChip(
                        label: Text(q, style: const TextStyle(fontSize: 12)),
                        onPressed: () => _sendQuestion(q),
                      ),
                    ),
                  )
                  .toList(),
            ),
          ),
          Expanded(
            child: _messages.isEmpty
                ? const Center(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: SmritiEmptyCard(
                        icon: Icons.support_agent_rounded,
                        title: 'Ask Saathi About Your Memories',
                        subtitle: 'Every answer is grounded strictly in your saved personal memories, conversations, and person profiles.',
                      ),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _messages.length,
                    itemBuilder: (context, index) {
                      final msg = _messages[index];
                      final isUser = msg.role == 'user';
                      return Align(
                        alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(14),
                          constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.85),
                          decoration: BoxDecoration(
                            color: isUser ? AppColors.goldPrimary : AppColors.ivoryCard,
                            borderRadius: BorderRadius.circular(18),
                            border: isUser ? null : Border.all(color: AppColors.ivoryBorder),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                msg.text,
                                style: TextStyle(
                                  fontSize: 15,
                                  color: isUser ? Colors.white : AppColors.espresso,
                                  height: 1.4,
                                ),
                              ),
                              if (!isUser && msg.matchedMemories.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                const Text(
                                  'Grounded in saved memories:',
                                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.forestGreen),
                                ),
                                const SizedBox(height: 4),
                                ...msg.matchedMemories.take(3).map((m) => Padding(
                                      padding: const EdgeInsets.only(top: 3),
                                      child: Text(
                                        '• [${m.dateLabel}] ${m.content}',
                                        style: const TextStyle(fontSize: 12, color: AppColors.brownMuted),
                                      ),
                                    )),
                              ],
                              if (!isUser)
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: IconButton(
                                    visualDensity: VisualDensity.compact,
                                    icon: const Icon(Icons.volume_up_rounded, size: 18, color: AppColors.goldDark),
                                    onPressed: () => ref.read(appAudioServiceProvider.notifier).speak(msg.text),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
          if (_sending) const LinearProgressIndicator(color: AppColors.goldPrimary),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 8, 14, 12),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _inputCtrl,
                      decoration: InputDecoration(
                        hintText: loc.t('askSaathiPlaceholder'),
                      ),
                      onSubmitted: _sendQuestion,
                    ),
                  ),
                  const SizedBox(width: 8),
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: AppColors.goldPrimary,
                    child: IconButton(
                      icon: const Icon(Icons.send_rounded, color: Colors.white),
                      onPressed: () => _sendQuestion(_inputCtrl.text),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
