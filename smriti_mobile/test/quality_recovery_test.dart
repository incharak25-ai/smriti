import 'package:flutter_test/flutter_test.dart';
import 'package:smriti_mobile/core/constants/app_colors.dart';
import 'package:smriti_mobile/features/stories/domain/models/family_member_model.dart';
import 'package:smriti_mobile/features/games/presentation/sound_rhythm_match_screen.dart';

void main() {
  group('Quality Recovery Verification Tests', () {
    test('1. Family Member Model validates accurate grandson representation without saree', () {
      final catalog = FamilyMemberModel.verifiedFamilyCatalog;
      expect(catalog, isNotEmpty);

      // Find grandson Arjun
      final arjun = catalog.firstWhere((m) => m.imageId == 'arjun');
      expect(arjun.displayName, 'Arjun Sharma');
      expect(arjun.relationship, contains('Grandson'));
      expect(arjun.imagePath, 'assets/images/family/grandson_arjun.png');
      expect(arjun.verifiedByCaregiver, isTrue);
      expect(arjun.consentStatus, contains('Verified'));

      // Ensure description does not assign saree or inappropriate attire
      expect(arjun.memoryStory.toLowerCase(), isNot(contains('saree')));
      expect(arjun.memoryStory.toLowerCase(), isNot(contains('mekhela')));
      expect(arjun.memoryStory, contains('8-year-old grandson'));
    });

    test('2. Sound & Rhythm Match configures 4 authentic Assamese instruments with valid WAV assets', () {
      final instruments = SoundRhythmMatchScreen.instruments;
      expect(instruments.length, 4);

      final dhol = instruments.firstWhere((i) => i.id == 0);
      expect(dhol.name, 'Bihu Dhol');
      expect(dhol.soundAsset, 'bihu_dhol');

      final taal = instruments.firstWhere((i) => i.id == 1);
      expect(taal.name, 'Brass Taal');
      expect(taal.soundAsset, 'brass_taal');

      final pepa = instruments.firstWhere((i) => i.id == 2);
      expect(pepa.name, 'Pepa Horn');
      expect(pepa.soundAsset, 'pepa_horn');

      final toka = instruments.firstWhere((i) => i.id == 3);
      expect(toka.name, 'Bamboo Toka');
      expect(toka.soundAsset, 'bamboo_toka');
    });

    test('3. Smriti Brand Colors maintain Ivory, Gold, Terracotta and Forest Green identity', () {
      expect(AppColors.ivoryBackground.toARGB32(), 0xFFF8F3EA);
      expect(AppColors.goldPrimary.toARGB32(), 0xFFC9953C);
      expect(AppColors.terracotta.toARGB32(), 0xFFC86D51);
      expect(AppColors.forestGreen.toARGB32(), 0xFF526B55);
      expect(AppColors.brownDeep.toARGB32(), 0xFF59351F);
    });
  });
}
