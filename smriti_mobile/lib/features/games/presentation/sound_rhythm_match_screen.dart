import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import 'state/games_notifier.dart';

class InstrumentItem {
  final int id;
  final String name;
  final String localName;
  final String emoji;
  final String soundAsset;
  final Color baseColor;
  final Color activeColor;

  const InstrumentItem({
    required this.id,
    required this.name,
    required this.localName,
    required this.emoji,
    required this.soundAsset,
    required this.baseColor,
    required this.activeColor,
  });
}

class SoundRhythmMatchScreen extends ConsumerStatefulWidget {
  const SoundRhythmMatchScreen({super.key});

  static const List<InstrumentItem> instruments = [
    InstrumentItem(
      id: 0,
      name: 'Bihu Dhol',
      localName: 'ঢোল (Bass Drum)',
      emoji: '🥁',
      soundAsset: 'bihu_dhol',
      baseColor: Color(0xFF8B4513),
      activeColor: Color(0xFFFF9800),
    ),
    InstrumentItem(
      id: 1,
      name: 'Brass Taal',
      localName: 'তাল (Brass Cymbals)',
      emoji: '🔔',
      soundAsset: 'brass_taal',
      baseColor: Color(0xFFB8860B),
      activeColor: Color(0xFFFFD700),
    ),
    InstrumentItem(
      id: 2,
      name: 'Pepa Horn',
      localName: 'পেঁপা (Buffalo Horn)',
      emoji: '🪈',
      soundAsset: 'pepa_horn',
      baseColor: Color(0xFF2E7D32),
      activeColor: Color(0xFF4CAF50),
    ),
    InstrumentItem(
      id: 3,
      name: 'Bamboo Toka',
      localName: 'টকা (Bamboo Clapper)',
      emoji: '🥢',
      soundAsset: 'bamboo_toka',
      baseColor: Color(0xFF4A148C),
      activeColor: Color(0xFFBA68C8),
    ),
  ];

  @override
  ConsumerState<SoundRhythmMatchScreen> createState() =>
      _SoundRhythmMatchScreenState();
}

class _SoundRhythmMatchScreenState extends ConsumerState<SoundRhythmMatchScreen> {
  int _currentLevel = 1;
  static const int _totalLevels = 3;
  int _score = 0;
  List<int> _targetSequence = [];
  final List<int> _playerInput = [];
  int? _activeDemoId;
  bool _isPlayingDemo = false;
  String _statusMessage = 'Watch and listen to the rhythm pattern...';
  bool _isGameOver = false;

  @override
  void initState() {
    super.initState();
    _startLevel();
  }

  void _startLevel() {
    final length = _currentLevel == 1 ? 3 : (_currentLevel == 2 ? 4 : 5);
    final seq = <int>[];
    for (int i = 0; i < length; i++) {
      seq.add((i * 2 + 1 + seq.length) % SoundRhythmMatchScreen.instruments.length);
    }

    setState(() {
      _targetSequence = seq;
      _playerInput.clear();
      _activeDemoId = null;
      _isPlayingDemo = true;
      _statusMessage = 'Listen carefully to the authentic instruments...';
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(appAudioServiceProvider.notifier).speak(
            "Level $_currentLevel. Listen to the traditional rhythm pattern.",
          );
      Future.delayed(const Duration(milliseconds: 1400), _playDemoSequence);
    });
  }

  Future<void> _playDemoSequence() async {
    for (final instId in _targetSequence) {
      if (!mounted) return;
      setState(() {
        _activeDemoId = instId;
      });
      HapticFeedback.mediumImpact();

      final inst = SoundRhythmMatchScreen.instruments[instId];
      // Play authentic instrument audio recording
      await ref.read(appAudioServiceProvider.notifier).playInstrument(inst.soundAsset);
      await Future.delayed(const Duration(milliseconds: 750));

      if (!mounted) return;
      setState(() {
        _activeDemoId = null;
      });
      await Future.delayed(const Duration(milliseconds: 250));
    }

    if (!mounted) return;
    setState(() {
      _isPlayingDemo = false;
      _statusMessage = 'Now your turn! Tap the instruments in the same order.';
    });
    ref.read(appAudioServiceProvider.notifier).speak(
          "Now your turn! Tap the instruments in the same order.",
        );
  }

  void _handleInstrumentTap(InstrumentItem inst) {
    if (_isPlayingDemo || _isGameOver) return;

    HapticFeedback.lightImpact();
    // Play authentic instrument audio immediately on tap
    ref.read(appAudioServiceProvider.notifier).playInstrument(inst.soundAsset);

    final expectedIndex = _playerInput.length;
    final expectedId = _targetSequence[expectedIndex];

    setState(() {
      _activeDemoId = inst.id;
      _playerInput.add(inst.id);
    });

    Future.delayed(const Duration(milliseconds: 250), () {
      if (mounted) setState(() => _activeDemoId = null);
    });

    if (inst.id == expectedId) {
      // Correct beat in sequence
      if (_playerInput.length == _targetSequence.length) {
        // Level Complete!
        setState(() {
          _score += 35;
          _statusMessage = 'Perfect rhythm! Well done.';
        });
        ref.read(appAudioServiceProvider.notifier).speak(
              "Beautiful rhythm! You matched the beats perfectly.",
            );

        Future.delayed(const Duration(milliseconds: 1400), () {
          if (!mounted) return;
          if (_currentLevel < _totalLevels) {
            setState(() {
              _currentLevel++;
            });
            _startLevel();
          } else {
            _finishGame();
          }
        });
      }
    } else {
      // Mistake: gentle recovery
      setState(() {
        _score = (_score - 5).clamp(0, 999);
        _statusMessage = 'Almost! Listen to the rhythm once more.';
        _isPlayingDemo = true;
      });
      ref.read(appAudioServiceProvider.notifier).speak(
            "Good try! Let us listen to the rhythm pattern once more.",
          );

      Future.delayed(const Duration(milliseconds: 1400), () {
        if (!mounted) return;
        setState(() {
          _playerInput.clear();
        });
        _playDemoSequence();
      });
    }
  }

  void _finishGame() {
    setState(() {
      _isGameOver = true;
    });

    ref.read(gamesNotifierProvider.notifier).recordGameSession(
          gameType: 'sound-rhythm-match',
          title: 'Sound & Rhythm Match',
          score: _score,
          difficultyLevel: 'Adaptive (${_targetSequence.length} beats)',
          mistakes: 0,
          reactionTime: 2.2,
          durationSeconds: 80,
          currentLevel: _currentLevel,
        );

    ref.read(appAudioServiceProvider.notifier).speak(
          "Outstanding musical recall! You completed Sound and Rhythm Match with $_score points.",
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
          onPressed: () {
            ref.read(appAudioServiceProvider.notifier).stop();
            Navigator.pop(context);
          },
        ),
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Sound & Rhythm Match',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.espresso,
              ),
            ),
            Text(
              'সুৰ আৰু তাল • Assamese Folk Instruments',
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
                  style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.espresso, fontSize: 13),
                ),
              ],
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: _isGameOver ? _buildGameOverView() : _buildGameContent(),
      ),
    );
  }

  Widget _buildGameContent() {
    return SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Level & Progress Row
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: AppColors.terracotta.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  'Round $_currentLevel of $_totalLevels',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppColors.terracotta,
                    fontSize: 13,
                  ),
                ),
              ),
              Text(
                'Pattern Length: ${_targetSequence.length} beats',
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                  fontSize: 13,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Status & Guidance Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: _isPlayingDemo ? AppColors.goldPrimary : const Color(0xFFE2D6C5),
                width: 1.5,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: _isPlayingDemo
                        ? AppColors.terracotta.withValues(alpha: 0.15)
                        : AppColors.forestGreen.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Icon(
                      _isPlayingDemo ? Icons.volume_up_rounded : Icons.touch_app_rounded,
                      color: _isPlayingDemo ? AppColors.terracotta : AppColors.forestGreen,
                      size: 24,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _isPlayingDemo ? 'Listening Phase' : 'Your Turn',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: _isPlayingDemo ? AppColors.terracotta : AppColors.forestGreen,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _statusMessage,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.brownDeep,
                        ),
                      ),
                    ],
                  ),
                ),
                if (!_isPlayingDemo && !_isGameOver)
                  IconButton(
                    icon: const Icon(Icons.replay_circle_filled_rounded,
                        color: AppColors.terracotta, size: 30),
                    onPressed: () {
                      setState(() {
                        _playerInput.clear();
                        _isPlayingDemo = true;
                        _statusMessage = 'Listening again to the rhythm...';
                      });
                      _playDemoSequence();
                    },
                    tooltip: 'Listen Pattern Again',
                  ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Beat Progress Bar
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: const Color(0xFF3F2B20),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Rhythm Sequence',
                  style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                ),
                Row(
                  children: List.generate(_targetSequence.length, (idx) {
                    final isFilled = idx < _playerInput.length;
                    return Container(
                      margin: const EdgeInsets.only(left: 6),
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        color: isFilled ? AppColors.goldPrimary : Colors.white24,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: isFilled ? Colors.white : Colors.white30,
                          width: 1.5,
                        ),
                      ),
                      child: Center(
                        child: isFilled
                            ? const Icon(Icons.check, size: 14, color: Colors.white)
                            : Text('${idx + 1}',
                                style: const TextStyle(fontSize: 10, color: Colors.white70)),
                      ),
                    );
                  }),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // 2x2 Big Accessible Instrument Pad
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 14,
              mainAxisSpacing: 14,
              childAspectRatio: 1.05,
            ),
            itemCount: SoundRhythmMatchScreen.instruments.length,
            itemBuilder: (context, idx) {
              final inst = SoundRhythmMatchScreen.instruments[idx];
              final isActive = _activeDemoId == inst.id;

              return GestureDetector(
                onTap: () => _handleInstrumentTap(inst),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  decoration: BoxDecoration(
                    color: isActive ? inst.activeColor.withValues(alpha: 0.25) : Colors.white,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: isActive ? inst.activeColor : const Color(0xFFE5E0D8),
                      width: isActive ? 3.5 : 1.5,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: isActive
                            ? inst.activeColor.withValues(alpha: 0.35)
                            : Colors.black.withValues(alpha: 0.05),
                        blurRadius: isActive ? 16 : 8,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(inst.emoji, style: const TextStyle(fontSize: 44)),
                      const SizedBox(height: 8),
                      Text(
                        inst.name,
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: isActive ? inst.activeColor : AppColors.espresso,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        inst.localName,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 20),

          // Listen Again Button for older adults
          if (!_isPlayingDemo && !_isGameOver)
            Center(
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.terracotta,
                  side: const BorderSide(color: AppColors.terracotta, width: 1.2),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                ),
                onPressed: () {
                  setState(() {
                    _playerInput.clear();
                    _isPlayingDemo = true;
                    _statusMessage = 'Listening again to the rhythm...';
                  });
                  _playDemoSequence();
                },
                icon: const Icon(Icons.replay_rounded, size: 20),
                label: const Text(
                  'Listen Pattern Again',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                ),
              ),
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
              const Text('🪈', style: TextStyle(fontSize: 56)),
              const SizedBox(height: 12),
              const Text(
                'Rhythm Mastery Complete!',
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
                'You beautifully remembered and tapped along to the traditional Bihu festival rhythms.',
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
                          _currentLevel = 1;
                          _score = 0;
                          _isGameOver = false;
                        });
                        _startLevel();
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
                      child: const Text('All Games',
                          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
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
