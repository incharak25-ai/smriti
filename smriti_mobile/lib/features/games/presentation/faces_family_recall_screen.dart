import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../stories/domain/models/family_member_model.dart';
import 'state/games_notifier.dart';

class FacesFamilyRecallScreen extends ConsumerStatefulWidget {
  const FacesFamilyRecallScreen({super.key});

  static final List<FamilyMemberModel> familyCatalog =
      FamilyMemberModel.verifiedFamilyCatalog;

  @override
  ConsumerState<FacesFamilyRecallScreen> createState() =>
      _FacesFamilyRecallScreenState();
}

class _FacesFamilyRecallScreenState
    extends ConsumerState<FacesFamilyRecallScreen> {
  final ScrollController _scrollController = ScrollController();
  int _currentIndex = 0;
  int _score = 0;
  String? _selectedAnswer;
  bool _answered = false;
  bool _isGameOver = false;
  late List<String> _shuffledChoices;

  @override
  void initState() {
    super.initState();
    _loadQuestion();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _loadQuestion() {
    final current = FacesFamilyRecallScreen.familyCatalog[_currentIndex];
    final allChoices = [current.displayName, ...current.wrongOptions]..shuffle();

    setState(() {
      _selectedAnswer = null;
      _answered = false;
      _shuffledChoices = allChoices;
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(appAudioServiceProvider.notifier).speak(
            "Cherished memories: Who is in this photograph?",
          );
    });
  }

  void _handleChoice(String choice) {
    if (_answered) return;

    final current = FacesFamilyRecallScreen.familyCatalog[_currentIndex];
    final isCorrect = choice == current.displayName;

    setState(() {
      _selectedAnswer = choice;
      _answered = true;
      if (isCorrect) {
        _score += 30;
      } else {
        _score += 10;
      }
    });

    ref.read(appAudioServiceProvider.notifier).speak(
          isCorrect
              ? "Wonderful memory! That is ${current.displayName}, your ${current.relationship}. ${current.memoryStory}"
              : "That was ${current.displayName}, your ${current.relationship}. ${current.memoryStory}",
        );
  }

  void _nextQuestion() {
    if (_currentIndex < FacesFamilyRecallScreen.familyCatalog.length - 1) {
      setState(() {
        _currentIndex++;
      });
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          0,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
      _loadQuestion();
    } else {
      _finishGame();
    }
  }

  void _finishGame() {
    setState(() {
      _isGameOver = true;
    });

    ref.read(gamesNotifierProvider.notifier).recordGameSession(
          gameType: 'faces-family-recall',
          title: 'Faces & Family Recall',
          score: _score,
          difficultyLevel: 'Caregiver-Verified Family Photos',
          mistakes: 0,
          reactionTime: 2.4,
          durationSeconds: 90,
          currentLevel: _currentIndex + 1,
        );

    ref.read(appAudioServiceProvider.notifier).speak(
          "Heartwarming recall! You recognized your cherished family members and treasured memories.",
        );
  }

  @override
  Widget build(BuildContext context) {
    final current = FacesFamilyRecallScreen.familyCatalog[_currentIndex];

    return Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      appBar: AppBar(
        backgroundColor: AppColors.ivoryCard,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.espresso),
          onPressed: () {
            ref.read(appAudioServiceProvider.notifier).stop();
            Navigator.pop(context);
          },
        ),
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Faces & Family Recall',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'পৰিয়ালৰ স্মৃতি • Verified Family Memories',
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

  Widget _buildGamePlayView(FamilyMemberModel current) {
    return SingleChildScrollView(
      controller: _scrollController,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header Indicator
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Memory ${_currentIndex + 1} of ${FacesFamilyRecallScreen.familyCatalog.length}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: AppColors.terracotta,
                ),
              ),
              IconButton(
                icon: const Icon(Icons.volume_up_rounded, color: AppColors.goldPrimary),
                onPressed: () {
                  ref.read(appAudioServiceProvider.notifier).speak(
                        "Who is in this cherished photograph?",
                      );
                },
              ),
            ],
          ),
          const SizedBox(height: 8),

          // Photo Frame
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: AppColors.goldLight, width: 2),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.08),
                  blurRadius: 16,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: Image.asset(
                    current.imagePath,
                    height: 240,
                    width: double.infinity,
                    fit: BoxFit.cover,
                    alignment: Alignment.topCenter,
                    errorBuilder: (context, error, stackTrace) => Container(
                      height: 240,
                      color: AppColors.champagne.withValues(alpha: 0.3),
                      child: const Center(
                        child: Icon(Icons.family_restroom_rounded,
                            size: 64, color: AppColors.terracotta),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),

                // Caregiver Verification / Demo Badge
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: current.verifiedByCaregiver
                            ? AppColors.forestGreen.withValues(alpha: 0.12)
                            : Colors.amber.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: current.verifiedByCaregiver
                              ? AppColors.forestGreen
                              : Colors.amber.shade800,
                          width: 1,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            current.verifiedByCaregiver
                                ? Icons.verified_rounded
                                : Icons.info_outline_rounded,
                            size: 14,
                            color: current.verifiedByCaregiver
                                ? AppColors.forestGreen
                                : Colors.brown,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            current.verifiedByCaregiver
                                ? 'Caregiver-Verified Family Memory'
                                : 'Sample Demonstration Photo',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: current.verifiedByCaregiver
                                  ? AppColors.forestGreen
                                  : Colors.brown,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),

                const Text(
                  'Who is in this cherished photograph?',
                  style: TextStyle(
                    fontFamily: 'serif',
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: AppColors.espresso,
                  ),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // Options Grid
          ..._shuffledChoices.map((choice) {
            final isChosen = _selectedAnswer == choice;
            final isCorrect = choice == current.displayName;

            Color btnColor = Colors.white;
            Color borderColor = const Color(0xFFE5E0D8);
            Color textColor = AppColors.espresso;

            if (_answered) {
              if (isCorrect) {
                btnColor = const Color(0xFFEDF7F2);
                borderColor = AppColors.forestGreen;
                textColor = AppColors.forestGreen;
              } else if (isChosen) {
                btnColor = const Color(0xFFFDE8E8);
                borderColor = AppColors.error;
                textColor = AppColors.error;
              }
            }

            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Material(
                color: btnColor,
                borderRadius: BorderRadius.circular(18),
                elevation: isChosen ? 2 : 0,
                child: InkWell(
                  borderRadius: BorderRadius.circular(18),
                  onTap: _answered ? null : () => _handleChoice(choice),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                          color: borderColor,
                          width: isChosen || isCorrect ? 2 : 1.2),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(color: borderColor, width: 1.5),
                            color: isChosen || (_answered && isCorrect)
                                ? borderColor
                                : Colors.transparent,
                          ),
                          child: Center(
                            child: Icon(
                              _answered && isCorrect
                                  ? Icons.check
                                  : (isChosen ? Icons.close : Icons.circle),
                              size: 14,
                              color: isChosen || (_answered && isCorrect)
                                  ? Colors.white
                                  : Colors.transparent,
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            choice,
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: isChosen || (_answered && isCorrect)
                                  ? FontWeight.bold
                                  : FontWeight.w500,
                              color: textColor,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),

          // Feedback Card & Next Button
          if (_answered) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFBF4EA),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.goldPrimary, width: 1.2),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.favorite_rounded,
                              color: AppColors.terracotta, size: 20),
                          const SizedBox(width: 6),
                          Text(
                            current.displayName,
                            style: const TextStyle(
                              fontFamily: 'serif',
                              fontSize: 17,
                              fontWeight: FontWeight.bold,
                              color: AppColors.espresso,
                            ),
                          ),
                        ],
                      ),
                      IconButton(
                        icon: const Icon(Icons.volume_up_rounded,
                            color: AppColors.terracotta),
                        onPressed: () {
                          ref.read(appAudioServiceProvider.notifier).speak(
                                "${current.displayName}, ${current.relationship}. ${current.memoryStory}",
                              );
                        },
                      ),
                    ],
                  ),
                  Text(
                    '${current.relationship} • ${current.localRelationship}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.terracotta,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    current.memoryStory,
                    style: const TextStyle(
                      fontSize: 14,
                      color: AppColors.brownDeep,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.goldPrimary,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      onPressed: _nextQuestion,
                      icon: const Icon(Icons.arrow_forward_rounded, color: Colors.white),
                      label: Text(
                        _currentIndex <
                                FacesFamilyRecallScreen.familyCatalog.length - 1
                            ? 'Next Memory'
                            : 'View Results',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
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
              const Text('❤️', style: TextStyle(fontSize: 56)),
              const SizedBox(height: 12),
              const Text(
                'Treasured Memories Recalled!',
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
                'You recognized your loved ones and remembered the precious moments shared with them.',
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
                    const Icon(Icons.military_tech_rounded,
                        color: AppColors.terracotta, size: 28),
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
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      onPressed: () {
                        setState(() {
                          _currentIndex = 0;
                          _score = 0;
                          _isGameOver = false;
                        });
                        _loadQuestion();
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
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      onPressed: () => Navigator.pop(context),
                      child: const Text('All Games',
                          style: TextStyle(
                              color: Colors.white, fontWeight: FontWeight.bold)),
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
