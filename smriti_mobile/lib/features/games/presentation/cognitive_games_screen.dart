import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../domain/models/game_model.dart';
import 'daily_routine_sequencer_screen.dart';
import 'faces_family_recall_screen.dart';
import 'market_day_basket_screen.dart';
import 'odd_one_out_screen.dart';
import 'sound_rhythm_match_screen.dart';
import 'state/games_notifier.dart';

class CognitiveGamesScreen extends ConsumerStatefulWidget {
  const CognitiveGamesScreen({super.key});

  @override
  ConsumerState<CognitiveGamesScreen> createState() =>
      _CognitiveGamesScreenState();
}

class _CognitiveGamesScreenState extends ConsumerState<CognitiveGamesScreen> {
  String _selectedCategory = 'All';

  final List<String> _categories = [
    'All',
    'Pattern & Math',
    'Sequence & Routine',
    'Faces & Family',
    'Sound & Rhythm',
    'Visual Discrimination',
  ];

  void _navigateToGame(BuildContext context, CognitiveGameModel game) {
    Widget targetScreen;
    switch (game.id) {
      case 'market-day-basket':
        targetScreen = const MarketDayBasketScreen();
        break;
      case 'daily-routine-sequencer':
        targetScreen = const DailyRoutineSequencerScreen();
        break;
      case 'faces-family-recall':
        targetScreen = const FacesFamilyRecallScreen();
        break;
      case 'sound-rhythm-match':
        targetScreen = const SoundRhythmMatchScreen();
        break;
      case 'odd-one-out':
        targetScreen = const OddOneOutScreen();
        break;
      default:
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.brownDeep,
            content: Text('${game.title} is coming soon in the next clinical therapy update.'),
          ),
        );
        return;
    }

    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => targetScreen),
    );
  }

  @override
  Widget build(BuildContext context) {
    final gamesState = ref.watch(gamesNotifierProvider);

    final filteredGames = _selectedCategory == 'All'
        ? CognitiveGamesCatalog.allGames
        : CognitiveGamesCatalog.allGames
            .where((g) => g.category.toLowerCase().contains(_selectedCategory.toLowerCase()))
            .toList();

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
              'Cognitive Brain Library',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'दिमागी खेल अभ्यास • Evidence-Based CST',
              style: TextStyle(fontSize: 11, color: AppColors.terracotta),
            ),
          ],
        ),
        actions: [
          // Voice instructions button
          IconButton(
            icon: Icon(
              gamesState.isSpeaking ? Icons.volume_off_rounded : Icons.volume_up_rounded,
              color: AppColors.goldPrimary,
            ),
            onPressed: () {
              ref.read(gamesNotifierProvider.notifier).speakText(
                    "Welcome to your Brain Games Library. Select any exercise below to stimulate your memory and focus.",
                  );
            },
            tooltip: 'Listen Instructions',
          ),
          // Streak Badge
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: const Color(0xFFFDF6F0),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.terracotta.withValues(alpha: 0.3)),
            ),
            child: Row(
              children: [
                const Icon(Icons.local_fire_department_rounded, color: AppColors.terracotta, size: 16),
                const SizedBox(width: 4),
                Text(
                  '${gamesState.streakDays}d Streak',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppColors.terracotta,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Featured Daily Challenge Banner
          _buildGameOfDayBanner(context),
          const SizedBox(height: 20),

          // Category Filter Chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: _categories.map((cat) {
                final isSelected = _selectedCategory == cat;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    label: Text(cat),
                    selected: isSelected,
                    onSelected: (_) => setState(() => _selectedCategory = cat),
                    selectedColor: AppColors.goldPrimary,
                    backgroundColor: Colors.white,
                    labelStyle: TextStyle(
                      color: isSelected ? Colors.white : AppColors.espresso,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                      fontSize: 12,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(18),
                      side: BorderSide(
                        color: isSelected ? AppColors.goldPrimary : const Color(0xFFE5E0D8),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 18),

          // Section Title
          Text(
            'Exercises (${filteredGames.length})',
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: AppColors.espresso,
            ),
          ),
          const SizedBox(height: 12),

          // Games List
          ...filteredGames.map((game) => _buildGameCard(context, game)),
        ],
      ),
    );
  }

  Widget _buildGameOfDayBanner(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: const Color(0xFF3F2B20),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.terracotta.withValues(alpha: 0.25),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.champagne.withValues(alpha: 0.4)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.star_rounded, color: AppColors.champagne, size: 14),
                    SizedBox(width: 4),
                    Text(
                      'DAILY RECOMMENDED',
                      style: TextStyle(
                        color: AppColors.champagne,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ],
                ),
              ),
              const Text(
                '3 Mins • Adaptive',
                style: TextStyle(color: Colors.white70, fontSize: 11),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const Text(
            'Market Day Basket (দैनिक बाज़ार)',
            style: TextStyle(
              fontFamily: 'serif',
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Calibrated to stimulate executive pattern recognition, memory, and arithmetic recall through local fresh produce.',
            style: TextStyle(color: Colors.white70, fontSize: 12, height: 1.4),
          ),
          const SizedBox(height: 14),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.goldPrimary,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            icon: const Icon(Icons.play_arrow_rounded, size: 20),
            label: const Text('Play Daily Challenge', style: TextStyle(fontWeight: FontWeight.bold)),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const MarketDayBasketScreen()),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildGameCard(BuildContext context, CognitiveGameModel game) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: game.isComingSoon ? Colors.grey.shade300 : const Color(0xFFE5E0D8),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row
          Row(
            children: [
              Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  color: game.isComingSoon
                      ? Colors.grey.shade100
                      : const Color(0xFFFBF4EA),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: game.isComingSoon
                        ? Colors.grey.shade300
                        : AppColors.goldLight,
                  ),
                ),
                child: Icon(
                  game.icon,
                  color: game.isComingSoon ? Colors.grey : AppColors.goldPrimary,
                  size: 26,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      game.title,
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: game.isComingSoon ? Colors.grey.shade700 : AppColors.espresso,
                      ),
                    ),
                    Text(
                      game.hindiTitle,
                      style: const TextStyle(fontSize: 12, color: AppColors.terracotta),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: game.isComingSoon
                      ? const Color(0xFFFFFBEB)
                      : const Color(0xFFFAF7F2),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: game.isComingSoon ? const Color(0xFFFDE68A) : const Color(0xFFE5E0D8),
                  ),
                ),
                child: Text(
                  game.isComingSoon ? 'Coming Soon ⏳' : game.duration,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: game.isComingSoon ? const Color(0xFF92400E) : const Color(0xFF7E5B42),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Description
          Text(
            game.description,
            style: const TextStyle(fontSize: 13, color: Color(0xFF555555), height: 1.35),
          ),
          const SizedBox(height: 10),

          // Living World Badge & Clinical Benefit
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFFDF6F0),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'World: ${game.environmentName}',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.terracotta,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '• ${game.difficulty}',
                style: const TextStyle(fontSize: 11, color: Colors.grey),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Action Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: game.isComingSoon
                ? OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      side: BorderSide(color: Colors.grey.shade300),
                    ),
                    onPressed: () => _navigateToGame(context, game),
                    icon: const Icon(Icons.lock_clock_rounded, size: 18, color: Colors.grey),
                    label: const Text('Roadmap Therapy', style: TextStyle(color: Colors.grey)),
                  )
                : ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.goldPrimary,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    onPressed: () => _navigateToGame(context, game),
                    icon: const Icon(Icons.play_arrow_rounded, size: 20),
                    label: const Text('Play Game', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  ),
          ),
        ],
      ),
    );
  }
}
