import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import 'state/games_notifier.dart';

class OddOneOutItem {
  final String id;
  final String name;
  final String emoji;
  final bool isOdd;

  const OddOneOutItem({
    required this.id,
    required this.name,
    required this.emoji,
    required this.isOdd,
  });
}

class OddOneOutRound {
  final String categoryTheme;
  final String question;
  final String explanation;
  final List<OddOneOutItem> items;

  const OddOneOutRound({
    required this.categoryTheme,
    required this.question,
    required this.explanation,
    required this.items,
  });
}

class OddOneOutScreen extends ConsumerStatefulWidget {
  const OddOneOutScreen({super.key});

  static final List<OddOneOutRound> roundsCatalog = [
    OddOneOutRound(
      categoryTheme: 'Garden Flowers vs Kitchen Vessel',
      question: 'Which item does not belong with the flowers?',
      explanation:
          'Correct! The Clay Tea Cup is a kitchen drinking cup, while the others are blooming garden flowers.',
      items: [
        OddOneOutItem(id: 'f1', name: 'Red Hibiscus', emoji: '🌺', isOdd: false),
        OddOneOutItem(id: 'f2', name: 'Pink Orchid', emoji: '🌸', isOdd: false),
        OddOneOutItem(id: 'odd1', name: 'Clay Tea Cup', emoji: '🍵', isOdd: true),
        OddOneOutItem(id: 'f3', name: 'Yellow Marigold', emoji: '🌼', isOdd: false),
      ],
    ),
    OddOneOutRound(
      categoryTheme: 'Fresh Produce vs Musical Instrument',
      question: 'Which item does not belong with the garden harvest?',
      explanation:
          'Spot on! The Pepa Horn is a musical instrument, while the others are fresh garden fruits and vegetables.',
      items: [
        OddOneOutItem(id: 'p1', name: 'King Chilli', emoji: '🌶️', isOdd: false),
        OddOneOutItem(id: 'odd2', name: 'Buffalo Horn (Pepa)', emoji: '🪈', isOdd: true),
        OddOneOutItem(id: 'p2', name: 'Assam Lemon', emoji: '🍋', isOdd: false),
        OddOneOutItem(id: 'p3', name: 'Juicy Pineapple', emoji: '🍍', isOdd: false),
      ],
    ),
    OddOneOutRound(
      categoryTheme: 'Folk Instruments vs Harvest Food',
      question: 'Which item is not a musical instrument?',
      explanation:
          'Great eye! The Bamboo Shoot is nutritious garden food, while the others are festival percussion instruments.',
      items: [
        OddOneOutItem(id: 'm1', name: 'Bihu Dhol', emoji: '🥁', isOdd: false),
        OddOneOutItem(id: 'm2', name: 'Brass Cymbals', emoji: '🔔', isOdd: false),
        OddOneOutItem(id: 'm3', name: 'Bamboo Clapper', emoji: '🥢', isOdd: false),
        OddOneOutItem(id: 'odd3', name: 'Bamboo Shoot (Food)', emoji: '🎍', isOdd: true),
      ],
    ),
    OddOneOutRound(
      categoryTheme: 'Wildlife vs Transport',
      question: 'Which item is not a living animal?',
      explanation:
          'Wonderful! The River Ferry is a boat for crossing the Brahmaputra, while the others are gentle wild animals.',
      items: [
        OddOneOutItem(id: 'w1', name: 'Kaziranga Rhino', emoji: '🦏', isOdd: false),
        OddOneOutItem(id: 'odd4', name: 'River Ferry Boat', emoji: '⛵', isOdd: true),
        OddOneOutItem(id: 'w2', name: 'Great Hornbill', emoji: '🦅', isOdd: false),
        OddOneOutItem(id: 'w3', name: 'Swamp Deer', emoji: '🦌', isOdd: false),
      ],
    ),
  ];

  @override
  ConsumerState<OddOneOutScreen> createState() => _OddOneOutScreenState();
}

class _OddOneOutScreenState extends ConsumerState<OddOneOutScreen> {

  int _currentRoundIdx = 0;
  int _score = 0;
  String? _selectedItemId;
  bool _answered = false;
  bool _isGameOver = false;

  @override
  void initState() {
    super.initState();
    _loadRound();
  }

  void _loadRound() {
    final round = OddOneOutScreen.roundsCatalog[_currentRoundIdx];
    setState(() {
      _selectedItemId = null;
      _answered = false;
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(gamesNotifierProvider.notifier).speakText(
            "Round ${_currentRoundIdx + 1}: ${round.question}",
          );
    });
  }

  void _handleItemTap(OddOneOutItem item) {
    if (_answered) return;

    final round = OddOneOutScreen.roundsCatalog[_currentRoundIdx];
    final isCorrect = item.isOdd;

    setState(() {
      _selectedItemId = item.id;
      _answered = true;
      if (isCorrect) {
        _score += 30;
      } else {
        _score += 10;
      }
    });

    ref.read(gamesNotifierProvider.notifier).speakText(
          isCorrect
              ? round.explanation
              : "Look closely at the category: ${round.explanation}",
        );
  }

  void _nextRound() {
    if (_currentRoundIdx < OddOneOutScreen.roundsCatalog.length - 1) {
      setState(() {
        _currentRoundIdx++;
      });
      _loadRound();
    } else {
      _finishGame();
    }
  }

  void _finishGame() {
    setState(() {
      _isGameOver = true;
    });

    ref.read(gamesNotifierProvider.notifier).recordGameSession(
          gameType: 'odd-one-out',
          title: 'Odd One Out Pattern Match',
          score: _score,
          difficultyLevel: 'Adaptive (4 tiles)',
          mistakes: 0,
          reactionTime: 2.1,
          durationSeconds: 70,
          currentLevel: _currentRoundIdx + 1,
        );

    ref.read(gamesNotifierProvider.notifier).speakText(
          "Terrific focus! You identified all unique items and completed Odd One Out with $_score points.",
        );
  }

  @override
  Widget build(BuildContext context) {
    final current = OddOneOutScreen.roundsCatalog[_currentRoundIdx];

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
              'Odd One Out',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'अलग वस्तु पहचानें • Nature Garden',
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
      body: _isGameOver ? _buildGameOverView() : _buildGamePlayView(current),
    );
  }

  Widget _buildGamePlayView(OddOneOutRound current) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Banner & Question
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
                    color: Color(0xFFFFF3E0),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(Icons.remove_red_eye_rounded, color: AppColors.terracotta),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Round ${_currentRoundIdx + 1} of ${OddOneOutScreen.roundsCatalog.length}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                          color: AppColors.terracotta,
                        ),
                      ),
                      Text(
                        current.question,
                        style: const TextStyle(
                          fontSize: 14,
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
                          current.question,
                        );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 2x2 Big Accessible Tile Grid
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 14,
              mainAxisSpacing: 14,
              childAspectRatio: 1.05,
            ),
            itemCount: current.items.length,
            itemBuilder: (context, idx) {
              final item = current.items[idx];
              final isSelected = _selectedItemId == item.id;
              final isOdd = item.isOdd;

              Color cardBg = Colors.white;
              Color borderColor = const Color(0xFFE5E0D8);

              if (_answered) {
                if (isOdd) {
                  cardBg = const Color(0xFFEDF7F2);
                  borderColor = AppColors.forestGreen;
                } else if (isSelected) {
                  cardBg = const Color(0xFFFDE8E8);
                  borderColor = AppColors.error;
                }
              }

              return GestureDetector(
                onTap: _answered ? null : () => _handleItemTap(item),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: cardBg,
                    borderRadius: BorderRadius.circular(22),
                    border: Border.all(
                      color: borderColor,
                      width: isSelected || (_answered && isOdd) ? 2.5 : 1.2,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.04),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(item.emoji, style: const TextStyle(fontSize: 48)),
                      const SizedBox(height: 8),
                      Text(
                        item.name,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: AppColors.espresso,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      if (_answered && isOdd)
                        const Padding(
                          padding: EdgeInsets.only(top: 4),
                          child: Text(
                            '★ Odd One Out!',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: AppColors.forestGreen,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 16),

          // Explanation Box & Next Button
          if (_answered) ...[
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFBF4EA),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.goldPrimary, width: 1.2),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.lightbulb_rounded, color: AppColors.goldPrimary, size: 20),
                      SizedBox(width: 8),
                      Text(
                        'Clinical Explanation',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: AppColors.terracotta,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    current.explanation,
                    style: const TextStyle(fontSize: 13, color: AppColors.espresso, height: 1.4),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.goldPrimary,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
              ),
              onPressed: _nextRound,
              child: Text(
                _currentRoundIdx < OddOneOutScreen.roundsCatalog.length - 1 ? 'Next Round →' : 'See Results →',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
              ),
            ),
          ],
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
              const Text('🌸', style: TextStyle(fontSize: 56)),
              const SizedBox(height: 12),
              const Text(
                'Pattern Discrimination Complete!',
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
                'You demonstrated sharp visual focus and category discrimination across all cultural rounds.',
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
                          _currentRoundIdx = 0;
                          _score = 0;
                          _isGameOver = false;
                        });
                        _loadRound();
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
