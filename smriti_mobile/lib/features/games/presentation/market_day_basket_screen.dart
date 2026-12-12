import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import 'state/games_notifier.dart';

class MarketProduceItem {
  final String id;
  final String name;
  final String localName;
  final String emoji;
  final String? assetImage;
  final int unitPrice;
  final String category; // 'vegetable', 'fruit', 'spice', 'greens', 'tea'

  const MarketProduceItem({
    required this.id,
    required this.name,
    required this.localName,
    required this.emoji,
    this.assetImage,
    required this.unitPrice,
    required this.category,
  });
}

class MarketDayBasketScreen extends ConsumerStatefulWidget {
  const MarketDayBasketScreen({super.key});

  static const List<MarketProduceItem> produceCatalog = [
    MarketProduceItem(
      id: 'kaji_nemu',
      name: 'Assam Lemon',
      localName: 'কাজী নেমু (Kaji Nemu)',
      emoji: '🍋',
      assetImage: 'assets/images/market/kaji_nemu.png',
      unitPrice: 5,
      category: 'fruit',
    ),
    MarketProduceItem(
      id: 'bhut_jolokia',
      name: 'King Chilli',
      localName: 'ভূত জলকীয়া (Bhut Jolokia)',
      emoji: '🌶️',
      assetImage: 'assets/images/market/bhut_jolokia.png',
      unitPrice: 10,
      category: 'spice',
    ),
    MarketProduceItem(
      id: 'khorisa',
      name: 'Bamboo Shoot',
      localName: 'বাঁহ গাজ (Khorisa)',
      emoji: '🎍',
      assetImage: 'assets/images/market/khorisa_bamboo_shoot.png',
      unitPrice: 15,
      category: 'vegetable',
    ),
    MarketProduceItem(
      id: 'lai_xaak',
      name: 'Mustard Greens',
      localName: 'লাই শাক (Lai Xaak)',
      emoji: '🥬',
      assetImage: 'assets/images/market/lai_xaak.jpg',
      unitPrice: 8,
      category: 'greens',
    ),
    MarketProduceItem(
      id: 'pineapple',
      name: 'Assam Pineapple',
      localName: 'আনাৰস (Pineapple)',
      emoji: '🍍',
      assetImage: 'assets/images/market/pineapple.png',
      unitPrice: 20,
      category: 'fruit',
    ),
    MarketProduceItem(
      id: 'tea_leaves',
      name: 'Assam Tea Leaves',
      localName: 'অসমীয়া চাহ (Tea Leaves)',
      emoji: '🍵',
      assetImage: null,
      unitPrice: 12,
      category: 'tea',
    ),
  ];

  @override
  ConsumerState<MarketDayBasketScreen> createState() =>
      _MarketDayBasketScreenState();
}

class _MarketDayBasketScreenState extends ConsumerState<MarketDayBasketScreen> {

  int _currentRound = 1;
  static const int _totalRounds = 3;
  int _score = 0;
  final List<MarketProduceItem> _basket = [];
  int _targetCount = 3;
  int? _selectedMathAnswer;
  bool _mathAnswered = false;
  bool _isRoundComplete = false;
  bool _isGameOver = false;

  @override
  void initState() {
    super.initState();
    _startRound();
  }

  void _startRound() {
    setState(() {
      _basket.clear();
      _selectedMathAnswer = null;
      _mathAnswered = false;
      _isRoundComplete = false;
      _targetCount = _currentRound == 1 ? 3 : (_currentRound == 2 ? 4 : 5);
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(gamesNotifierProvider.notifier).speakText(
            "Round $_currentRound: Pick $_targetCount fresh produce items from the market stalls into your woven basket.",
          );
    });
  }

  void _toggleItem(MarketProduceItem item) {
    if (_isRoundComplete) return;

    setState(() {
      if (_basket.contains(item)) {
        _basket.remove(item);
      } else {
        if (_basket.length < _targetCount) {
          _basket.add(item);
        }
      }

      if (_basket.length == _targetCount) {
        _isRoundComplete = true;
      }
    });

    if (_basket.length == _targetCount) {
      ref.read(gamesNotifierProvider.notifier).speakText(
            "Basket full! Now calculate your market purchase total.",
          );
    }
  }

  int get _basketTotal => _basket.fold(0, (sum, item) => sum + item.unitPrice);

  void _checkMathAnswer(int answer, int correctAnswer) {
    if (_mathAnswered) return;

    setState(() {
      _selectedMathAnswer = answer;
      _mathAnswered = true;
      if (answer == correctAnswer) {
        _score += 35;
      } else {
        _score += 15;
      }
    });

    final isCorrect = answer == correctAnswer;
    ref.read(gamesNotifierProvider.notifier).speakText(
          isCorrect
              ? "Wonderful calculation! That is exactly correct."
              : "Good try! The total amount was ₹$correctAnswer.",
        );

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

  void _finishGame() {
    setState(() {
      _isGameOver = true;
    });

    ref.read(gamesNotifierProvider.notifier).recordGameSession(
          gameType: 'market-day-basket',
          title: 'Market Day Basket',
          score: _score,
          difficultyLevel: 'Adaptive ($_targetCount items)',
          mistakes: 0,
          reactionTime: 2.1,
          durationSeconds: 90,
          currentLevel: _currentRound,
        );

    ref.read(gamesNotifierProvider.notifier).speakText(
          "Congratulations! You completed Market Day Basket with a score of $_score points!",
        );
  }

  @override
  Widget build(BuildContext context) {
    final correctMath = _basketTotal;
    final wrong1 = correctMath + 5;
    final wrong2 = (correctMath - 5 > 0) ? correctMath - 5 : correctMath + 10;
    final mathOptions = [correctMath, wrong1, wrong2]..sort();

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
              'Market Day Basket',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'দैनिक बाज़ार टोकरी • Local Market',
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
      body: _isGameOver ? _buildGameOverView() : _buildGamePlayView(mathOptions, correctMath),
    );
  }

  Widget _buildGamePlayView(List<int> mathOptions, int correctMath) {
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
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppColors.champagne.withValues(alpha: 0.5),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Text('🧺', style: TextStyle(fontSize: 24)),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Round $_currentRound of $_totalRounds',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                          color: AppColors.terracotta,
                        ),
                      ),
                      Text(
                        'Collect $_targetCount fresh produce items (${_basket.length}/$_targetCount)',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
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
                          "Collect $_targetCount items into your basket.",
                        );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Produce Stalls Grid
          const Text(
            'Village Market Stalls',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppColors.espresso,
            ),
          ),
          const SizedBox(height: 10),

          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 0.95,
            ),
            itemCount: MarketDayBasketScreen.produceCatalog.length,
            itemBuilder: (context, index) {
              final item = MarketDayBasketScreen.produceCatalog[index];
              final isSelected = _basket.contains(item);

              return GestureDetector(
                onTap: () => _toggleItem(item),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: isSelected
                        ? const Color(0xFFFBF4EA)
                        : Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isSelected ? AppColors.goldPrimary : const Color(0xFFE5E0D8),
                      width: isSelected ? 2.2 : 1.2,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: isSelected
                            ? AppColors.goldPrimary.withValues(alpha: 0.15)
                            : Colors.black.withValues(alpha: 0.03),
                        blurRadius: isSelected ? 8 : 4,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      // Photo or Emoji
                      SizedBox(
                        height: 64,
                        width: 64,
                        child: item.assetImage != null
                            ? ClipRRect(
                                borderRadius: BorderRadius.circular(12),
                                child: Image.asset(
                                  item.assetImage!,
                                  fit: BoxFit.cover,
                                  errorBuilder: (context, error, stackTrace) => Center(
                                    child: Text(item.emoji, style: const TextStyle(fontSize: 36)),
                                  ),
                                ),
                              )
                            : Center(
                                child: Text(item.emoji, style: const TextStyle(fontSize: 36)),
                              ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        item.name,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: AppColors.espresso,
                        ),
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        item.localName,
                        style: const TextStyle(fontSize: 11, color: Color(0xFF7E5B42)),
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            '₹${item.unitPrice}',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: AppColors.forestGreen,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Icon(
                            isSelected ? Icons.check_circle_rounded : Icons.add_circle_outline_rounded,
                            size: 18,
                            color: isSelected ? AppColors.goldPrimary : Colors.grey,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 16),

          // Basket Section
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF3F2B20),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Woven Bamboo Basket',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    Text(
                      '${_basket.length}/$_targetCount items',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.champagne,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (_basket.isEmpty)
                  const Text(
                    'Your basket is empty. Tap items above to add them.',
                    style: TextStyle(color: Colors.white70, fontSize: 12),
                  )
                else
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _basket.map((item) {
                      return Chip(
                        backgroundColor: const Color(0xFF5A3E2F),
                        avatar: Text(item.emoji, style: const TextStyle(fontSize: 16)),
                        label: Text(
                          '${item.name} (₹${item.unitPrice})',
                          style: const TextStyle(color: Colors.white, fontSize: 11),
                        ),
                        onDeleted: () => _toggleItem(item),
                        deleteIconColor: AppColors.champagne,
                      );
                    }).toList(),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Shopping Math Challenge (Appears when basket is full)
          if (_isRoundComplete) ...[
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFEDF7F2),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.forestGreen, width: 1.2),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.calculate_rounded, color: AppColors.forestGreen, size: 20),
                      SizedBox(width: 8),
                      Text(
                        'Market Calculation',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: AppColors.forestGreen,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'What is the total cost of all ${_basket.length} items in your basket?',
                    style: const TextStyle(fontSize: 13, color: AppColors.espresso),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: mathOptions.map((opt) {
                      final isSelected = _selectedMathAnswer == opt;
                      final isCorrect = opt == correctMath;

                      Color btnColor = AppColors.forestGreen;
                      if (_mathAnswered) {
                        if (isCorrect) {
                          btnColor = Colors.green;
                        } else if (isSelected) {
                          btnColor = AppColors.error;
                        } else {
                          btnColor = Colors.grey;
                        }
                      }

                      return ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: btnColor,
                          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        ),
                        onPressed: _mathAnswered ? null : () => _checkMathAnswer(opt, correctMath),
                        child: Text(
                          '₹$opt',
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                      );
                    }).toList(),
                  ),
                ],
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
              const Text('🎉', style: TextStyle(fontSize: 56)),
              const SizedBox(height: 12),
              const Text(
                'Market Day Complete!',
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
                'You successfully selected local North-East produce and solved your bazaar shopping challenge.',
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
