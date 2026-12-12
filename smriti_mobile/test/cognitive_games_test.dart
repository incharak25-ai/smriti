import 'package:flutter_test/flutter_test.dart';
import 'package:smriti_mobile/features/games/domain/models/game_model.dart';
import 'package:smriti_mobile/features/games/domain/models/game_session_model.dart';
import 'package:smriti_mobile/features/games/presentation/daily_routine_sequencer_screen.dart';
import 'package:smriti_mobile/features/games/presentation/faces_family_recall_screen.dart';
import 'package:smriti_mobile/features/games/presentation/market_day_basket_screen.dart';
import 'package:smriti_mobile/features/games/presentation/odd_one_out_screen.dart';
import 'package:smriti_mobile/features/games/presentation/sound_rhythm_match_screen.dart';

void main() {
  group('Cognitive Games Catalog Tests', () {
    test('Catalog contains all 5 implemented clinical games with valid properties', () {
      final games = CognitiveGamesCatalog.allGames;
      expect(games.length, greaterThanOrEqualTo(5));

      final gameIds = games.map((g) => g.id).toList();
      expect(gameIds, contains('market-day-basket'));
      expect(gameIds, contains('daily-routine-sequencer'));
      expect(gameIds, contains('faces-family-recall'));
      expect(gameIds, contains('sound-rhythm-match'));
      expect(gameIds, contains('odd-one-out'));

      for (final game in games.where((g) => !g.isComingSoon)) {
        expect(game.title.isNotEmpty, isTrue);
        expect(game.hindiTitle.isNotEmpty, isTrue);
        expect(game.category.isNotEmpty, isTrue);
        expect(game.duration.isNotEmpty, isTrue);
        expect(game.environmentId.isNotEmpty, isTrue);
      }
    });

    test('Environment mappings match the 5 Living World scenes', () {
      final games = CognitiveGamesCatalog.allGames;
      final market = games.firstWhere((g) => g.id == 'market-day-basket');
      final routine = games.firstWhere((g) => g.id == 'daily-routine-sequencer');
      final faces = games.firstWhere((g) => g.id == 'faces-family-recall');
      final sound = games.firstWhere((g) => g.id == 'sound-rhythm-match');
      final odd = games.firstWhere((g) => g.id == 'odd-one-out');

      expect(market.environmentId, equals('local_market'));
      expect(routine.environmentId, equals('home'));
      expect(faces.environmentId, equals('celebration'));
      expect(sound.environmentId, equals('riverside'));
      expect(odd.environmentId, equals('garden'));
    });
  });

  group('Game Session Model Tests', () {
    test('GameSessionModel serializes and deserializes accurately', () {
      final now = DateTime.now();
      final session = GameSessionModel(
        patientId: 'pat-1',
        gameType: 'market-day-basket',
        title: 'Market Day Basket',
        score: 95,
        difficultyLevel: 'Adaptive (5 items)',
        mistakes: 1,
        reactionTime: 2.1,
        durationSeconds: 85,
        currentLevel: 3,
        timestamp: now,
        roundDetails: [
          {'round': 1, 'score': 35},
          {'round': 2, 'score': 35},
          {'round': 3, 'score': 25},
        ],
      );

      final json = session.toJson();
      expect(json['patientId'], equals('pat-1'));
      expect(json['gameType'], equals('market-day-basket'));
      expect(json['score'], equals(95));
      expect(json['mistakes'], equals(1));
      expect(json['currentLevel'], equals(3));

      final restored = GameSessionModel.fromJson(json);
      expect(restored.patientId, equals('pat-1'));
      expect(restored.gameType, equals('market-day-basket'));
      expect(restored.score, equals(95));
      expect(restored.mistakes, equals(1));
      expect(restored.currentLevel, equals(3));
      expect(restored.roundDetails.length, equals(3));
    });
  });

  group('Daily Routine Sequencer Chronological Integrity', () {
    test('Routine catalog items have strictly monotonically increasing hour timestamps', () {
      final routines = DailyRoutineSequencerScreen.allRoutinesCatalog;
      expect(routines.length, equals(8));

      for (int i = 0; i < routines.length - 1; i++) {
        expect(
          routines[i].hour24,
          lessThan(routines[i + 1].hour24),
          reason: '${routines[i].title} (${routines[i].hour24}) should be before ${routines[i + 1].title} (${routines[i + 1].hour24})',
        );
      }
    });
  });

  group('Market Day Produce Catalog Integrity', () {
    test('Produce catalog contains authentic North-East vegetables and fruits with positive prices', () {
      final produce = MarketDayBasketScreen.produceCatalog;
      expect(produce.length, greaterThanOrEqualTo(5));

      for (final item in produce) {
        expect(item.id.isNotEmpty, isTrue);
        expect(item.name.isNotEmpty, isTrue);
        expect(item.emoji.isNotEmpty, isTrue);
        expect(item.unitPrice, greaterThan(0));
      }
    });
  });

  group('Faces & Family Catalog Integrity', () {
    test('Family catalog has verified members with non-empty stories and wrong options', () {
      final family = FacesFamilyRecallScreen.familyCatalog;
      expect(family.length, greaterThanOrEqualTo(5));

      for (final member in family) {
        expect(member.name.isNotEmpty, isTrue);
        expect(member.relation.isNotEmpty, isTrue);
        expect(member.imagePath.isNotEmpty, isTrue);
        expect(member.memoryStory.isNotEmpty, isTrue);
        expect(member.wrongOptions.length, greaterThanOrEqualTo(3));
        expect(member.wrongOptions.contains(member.name), isFalse);
      }
    });
  });

  group('Sound & Rhythm Instruments Integrity', () {
    test('Sound rhythm instruments contains all 4 authentic Assamese percussion items', () {
      final instruments = SoundRhythmMatchScreen.instruments;
      expect(instruments.length, equals(4));

      final names = instruments.map((i) => i.name).toList();
      expect(names, contains('Bihu Dhol'));
      expect(names, contains('Brass Taal'));
      expect(names, contains('Pepa Horn'));
      expect(names, contains('Bamboo Toka'));
    });
  });

  group('Odd One Out Logic Integrity', () {
    test('Every Odd One Out round contains exactly one odd item', () {
      final rounds = OddOneOutScreen.roundsCatalog;
      expect(rounds.length, greaterThanOrEqualTo(4));

      for (final round in rounds) {
        final oddItems = round.items.where((i) => i.isOdd).toList();
        expect(oddItems.length, equals(1), reason: 'Round "${round.categoryTheme}" must have exactly 1 odd item');
        expect(round.items.length, equals(4));
        expect(round.explanation.isNotEmpty, isTrue);
      }
    });
  });
}
