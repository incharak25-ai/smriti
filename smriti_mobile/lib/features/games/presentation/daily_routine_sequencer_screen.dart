import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import 'state/games_notifier.dart';

class RoutineCardItem {
  final String id;
  final String title;
  final String localTitle;
  final String timeLabel;
  final int hour24;
  final String emoji;

  const RoutineCardItem({
    required this.id,
    required this.title,
    required this.localTitle,
    required this.timeLabel,
    required this.hour24,
    required this.emoji,
  });
}

class DailyRoutineSequencerScreen extends ConsumerStatefulWidget {
  const DailyRoutineSequencerScreen({super.key});

  static const List<RoutineCardItem> allRoutinesCatalog = [
    RoutineCardItem(
      id: 'tea',
      title: 'Morning Assam Tea',
      localTitle: 'ৰাতিপুৱাৰ চাহ (Morning Chai)',
      timeLabel: '7:00 AM',
      hour24: 7,
      emoji: '☕',
    ),
    RoutineCardItem(
      id: 'walk',
      title: 'Garden Walk',
      localTitle: 'বাগিচাত খোজ কঢ়া (Morning Walk)',
      timeLabel: '8:00 AM',
      hour24: 8,
      emoji: '🚶‍♂️',
    ),
    RoutineCardItem(
      id: 'medicine',
      title: 'Morning Medicine',
      localTitle: 'পুৱাৰ ঔষধ (Morning Medicine)',
      timeLabel: '9:00 AM',
      hour24: 9,
      emoji: '💊',
    ),
    RoutineCardItem(
      id: 'lunch',
      title: 'Nutritious Lunch',
      localTitle: 'দুপৰীয়াৰ আহাৰ (Fresh Lunch)',
      timeLabel: '1:00 PM',
      hour24: 13,
      emoji: '🍲',
    ),
    RoutineCardItem(
      id: 'rest',
      title: 'Afternoon Rest',
      localTitle: 'দুপৰীয়া বিশ্ৰাম (Afternoon Nap)',
      timeLabel: '3:00 PM',
      hour24: 15,
      emoji: '🛌',
    ),
    RoutineCardItem(
      id: 'evening_tea',
      title: 'Evening Chai with Family',
      localTitle: 'সন্ধিয়াৰ চাহ (Family Tea)',
      timeLabel: '5:30 PM',
      hour24: 17,
      emoji: '🫖',
    ),
    RoutineCardItem(
      id: 'dinner',
      title: 'Dinner with Loved Ones',
      localTitle: 'ৰাতিৰ আহাৰ (Warm Dinner)',
      timeLabel: '8:00 PM',
      hour24: 20,
      emoji: '🍽️',
    ),
    RoutineCardItem(
      id: 'sleep',
      title: 'Night Sleep',
      localTitle: 'ৰাতিৰ টোপনি (Peaceful Sleep)',
      timeLabel: '9:30 PM',
      hour24: 21,
      emoji: '🌙',
    ),
  ];

  @override
  ConsumerState<DailyRoutineSequencerScreen> createState() =>
      _DailyRoutineSequencerScreenState();
}

class _DailyRoutineSequencerScreenState
    extends ConsumerState<DailyRoutineSequencerScreen> {

  int _currentRound = 1;
  static const int _totalRounds = 3;
  int _score = 0;
  List<RoutineCardItem> _targetSequence = [];
  List<RoutineCardItem> _availablePool = [];
  final List<RoutineCardItem> _placedCards = [];
  String? _shakingCardId;
  String? _feedbackText;
  bool _isGameOver = false;

  @override
  void initState() {
    super.initState();
    _startRound();
  }

  void _startRound() {
    final count = _currentRound == 1 ? 3 : (_currentRound == 2 ? 4 : 5);
    final sortedSub = List<RoutineCardItem>.from(DailyRoutineSequencerScreen.allRoutinesCatalog)
      ..shuffle();
    final chosen = sortedSub.take(count).toList();
    chosen.sort((a, b) => a.hour24.compareTo(b.hour24));

    setState(() {
      _targetSequence = chosen;
      _placedCards.clear();
      _availablePool = List<RoutineCardItem>.from(chosen)..shuffle();
      _shakingCardId = null;
      _feedbackText = null;
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(gamesNotifierProvider.notifier).speakText(
            "Round $_currentRound: Arrange these ${chosen.length} daily routines in order from morning to night.",
          );
    });
  }

  void _handleCardTap(RoutineCardItem card) {
    if (_placedCards.contains(card)) return;

    final nextExpected = _targetSequence[_placedCards.length];
    if (card.id == nextExpected.id) {
      // Correct!
      setState(() {
        _placedCards.add(card);
        _availablePool.remove(card);
        _score += 25;
        _shakingCardId = null;
        _feedbackText = "Correct! ${card.title} is next.";
      });

      ref.read(gamesNotifierProvider.notifier).speakText(
            "Correct! ${card.title} at ${card.timeLabel}.",
          );

      if (_placedCards.length == _targetSequence.length) {
        // Round completed!
        Future.delayed(const Duration(milliseconds: 1400), () {
          if (!mounted) return;
          if (_currentRound < _totalRounds) {
            setState(() {
              _currentRound++;
            });
            _startRound();
          } else {
            _finishGame();
          }
        });
      }
    } else {
      // Mistake!
      setState(() {
        _shakingCardId = card.id;
        _feedbackText =
            "Not quite! Think about what comes earliest: ${nextExpected.timeLabel} comes before ${card.timeLabel}.";
      });

      ref.read(gamesNotifierProvider.notifier).speakText(
            "Check the time: what activity comes earliest in the day?",
          );
    }
  }

  void _finishGame() {
    setState(() {
      _isGameOver = true;
    });

    ref.read(gamesNotifierProvider.notifier).recordGameSession(
          gameType: 'daily-routine-sequencer',
          title: 'Daily Routine Sequencer',
          score: _score,
          difficultyLevel: 'Adaptive (${_targetSequence.length} steps)',
          mistakes: 0,
          reactionTime: 2.3,
          durationSeconds: 75,
          currentLevel: _currentRound,
        );

    ref.read(gamesNotifierProvider.notifier).speakText(
          "Mastery complete! You arranged all daily routines in perfect chronological order.",
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      appBar: AppBar(
        backgroundColor: AppColors.ivoryCard,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.espresso),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Daily Routine Sequencer',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'दैनिक दिनचर्या क्रम • Familiar Home',
              style: TextStyle(fontSize: 11, color: AppColors.terracotta),
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.champagne.withValues(alpha: 0.35),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.goldPrimary, width: 1.2),
            ),
            child: Row(
              children: [
                const Icon(Icons.stars_rounded, color: AppColors.terracotta, size: 18),
                const SizedBox(width: 4),
                Text(
                  '$_score pts',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppColors.espresso,
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: _isGameOver ? _buildGameOverView() : _buildGamePlayView(),
    );
  }

  Widget _buildGamePlayView() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Round Banner
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.ivoryCard,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: AppColors.goldLight, width: 1.2),
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(
                    color: Color(0xFFE8F5E9),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(Icons.schedule_rounded, color: AppColors.forestGreen),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Level $_currentRound of $_totalRounds',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                          color: AppColors.terracotta,
                        ),
                      ),
                      Text(
                        'Tap the activities from morning to evening (${_placedCards.length}/${_targetSequence.length})',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: AppColors.espresso,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.volume_up_rounded, color: AppColors.goldPrimary),
                  onPressed: () {
                    ref.read(gamesNotifierProvider.notifier).speakText(
                          "Tap the activities in chronological order from morning to night.",
                        );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Feedback message
          if (_feedbackText != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                color: _shakingCardId != null
                    ? const Color(0xFFFDE8E8)
                    : const Color(0xFFEDF7F2),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: _shakingCardId != null ? AppColors.error : AppColors.forestGreen,
                ),
              ),
              child: Text(
                _feedbackText!,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: _shakingCardId != null ? AppColors.error : AppColors.forestGreen,
                ),
                textAlign: TextAlign.center,
              ),
            ),

          // Placed Timeline Slots
          const Text(
            'Your Chronological Timeline',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppColors.espresso,
            ),
          ),
          const SizedBox(height: 10),

          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFF3F2B20),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              children: List.generate(_targetSequence.length, (idx) {
                final isFilled = idx < _placedCards.length;
                final card = isFilled ? _placedCards[idx] : null;

                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: isFilled
                        ? const Color(0xFF5A3E2F)
                        : Colors.white.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: isFilled ? AppColors.goldPrimary : Colors.white24,
                    ),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 14,
                        backgroundColor: isFilled ? AppColors.goldPrimary : Colors.white24,
                        child: Text(
                          '${idx + 1}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      if (isFilled && card != null) ...[
                        Text(card.emoji, style: const TextStyle(fontSize: 20)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            card.title,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 13,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.champagne.withValues(alpha: 0.3),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            card.timeLabel,
                            style: const TextStyle(color: AppColors.champagne, fontSize: 11),
                          ),
                        ),
                      ] else ...[
                        const Text(
                          'Waiting for next step...',
                          style: TextStyle(color: Colors.white54, fontSize: 13),
                        ),
                      ],
                    ],
                  ),
                );
              }),
            ),
          ),
          const SizedBox(height: 20),

          // Available Cards Pool
          const Text(
            'Available Activities (Tap in Order)',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppColors.espresso,
            ),
          ),
          const SizedBox(height: 10),

          if (_availablePool.isEmpty)
            const Padding(
              padding: EdgeInsets.all(20),
              child: Center(
                child: Text(
                  'All activities placed for this round! Advancing...',
                  style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.forestGreen),
                ),
              ),
            )
          else
            ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _availablePool.length,
              itemBuilder: (context, idx) {
                final card = _availablePool[idx];
                final isShaking = _shakingCardId == card.id;

                return GestureDetector(
                  onTap: () => _handleCardTap(card),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: isShaking ? const Color(0xFFFDE8E8) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: isShaking ? AppColors.error : const Color(0xFFE5E0D8),
                        width: isShaking ? 2 : 1.2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Text(card.emoji, style: const TextStyle(fontSize: 28)),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                card.title,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.espresso,
                                ),
                              ),
                              Text(
                                card.localTitle,
                                style: const TextStyle(fontSize: 11, color: Color(0xFF7E5B42)),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFBF4EA),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppColors.goldLight),
                          ),
                          child: Text(
                            card.timeLabel,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: AppColors.terracotta,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Icon(Icons.touch_app_rounded, color: AppColors.goldPrimary, size: 20),
                      ],
                    ),
                  ),
                );
              },
            ),
        ],
      ),
    );
  }

  Widget _buildGameOverView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: AppColors.goldLight, width: 1.5),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.08),
                blurRadius: 20,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('🌅', style: TextStyle(fontSize: 56)),
              const SizedBox(height: 12),
              const Text(
                'Daily Routine Mastery Complete!',
                style: TextStyle(
                  fontFamily: 'serif',
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppColors.espresso,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              const Text(
                'You successfully arranged your morning, afternoon, and evening routines in perfect sequence.',
                style: TextStyle(fontSize: 13, color: Color(0xFF7E5B42)),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFBF4EA),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.goldPrimary, width: 1),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.military_tech_rounded, color: AppColors.terracotta, size: 28),
                    const SizedBox(width: 8),
                    Text(
                      'Score: $_score Points',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: AppColors.espresso,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      onPressed: () {
                        setState(() {
                          _currentRound = 1;
                          _score = 0;
                          _isGameOver = false;
                        });
                        _startRound();
                      },
                      child: const Text('Play Again'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.goldPrimary,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      onPressed: () => Navigator.pop(context),
                      child: const Text('All Games', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
