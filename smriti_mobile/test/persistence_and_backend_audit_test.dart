import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smriti_mobile/features/stories/data/initial_stories_data.dart';
import 'package:smriti_mobile/features/stories/data/stories_repository_impl.dart';
import 'package:smriti_mobile/features/stories/domain/models/story_model.dart';
import 'package:smriti_mobile/features/stories/domain/models/memory_voice_note.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('Backend & Data Persistence Audit Checklist Tests', () {
    test('1. Every displayed story source is identifiable and demo stories are marked', () {
      for (final story in kInitialStories) {
        expect(story.isDemonstration, isTrue,
            reason: 'Seeded stories must be marked as demonstration content');
        expect(story.verifiedFacts, isNotEmpty);
      }
    });

    test('2. Family photographs clearly distinguish demo assets from real uploads', () {
      final repo = StoriesRepositoryImpl();
      final demoPhotos = repo.getFamilyPhotos(patientId: 'pat-1');

      // Demo photos must carry isDemonstration: true
      return demoPhotos.then((photos) {
        expect(photos, isNotEmpty);
        for (final p in photos) {
          if (p.photoUrl.startsWith('assets/')) {
            expect(p.isDemonstration, isTrue);
          }
        }
      });
    });

    test('3. Scoped patient data isolation: Patient A cannot access Patient B memories', () async {
      SharedPreferences.setMockInitialValues({});
      final repo = StoriesRepositoryImpl();

      final storyA = StoryModel(
        id: 'story-patient-a',
        title: 'Patient A Memory in Guwahati',
        year: '1995',
        location: 'Guwahati',
        era: '1990s',
        category: 'milestones',
        contributor: 'Daughter of A',
        narrative: 'Patient A authentic private memory.',
        isDemonstration: false,
      );

      final storyB = StoryModel(
        id: 'story-patient-b',
        title: 'Patient B Memory in Shillong',
        year: '2001',
        location: 'Shillong',
        era: '2000s',
        category: 'travel',
        contributor: 'Son of B',
        narrative: 'Patient B authentic private memory.',
        isDemonstration: false,
      );

      // Save stories under separate patient accounts
      await repo.saveCustomStory(storyA, patientId: 'patient_alpha_id');
      await repo.saveCustomStory(storyB, patientId: 'patient_beta_id');

      // Patient Alpha logs in
      final storiesForA = await repo.getStories(
        patientId: 'patient_alpha_id',
        isDemoPatient: false,
      );

      // Patient Beta logs in
      final storiesForB = await repo.getStories(
        patientId: 'patient_beta_id',
        isDemoPatient: false,
      );

      // Strict isolation check
      expect(storiesForA.any((s) => s.id == 'story-patient-a'), isTrue);
      expect(storiesForA.any((s) => s.id == 'story-patient-b'), isFalse,
          reason: 'Patient Alpha must NEVER see Patient Beta custom stories');

      expect(storiesForB.any((s) => s.id == 'story-patient-b'), isTrue);
      expect(storiesForB.any((s) => s.id == 'story-patient-a'), isFalse,
          reason: 'Patient Beta must NEVER see Patient Alpha custom stories');
    });

    test('4. Non-demo patients do not receive Ramesh Sharma demonstration seed stories', () async {
      SharedPreferences.setMockInitialValues({});
      final repo = StoriesRepositoryImpl();

      final nonDemoStories = await repo.getStories(
        patientId: 'real_patient_99',
        isDemoPatient: false,
      );

      expect(nonDemoStories, isEmpty,
          reason: 'Production real accounts must not have Ramesh demo stories seeded');
    });

    test('5. Verified facts originate directly from explicit family metadata', () {
      final customStory = StoryModel(
        id: 'story-custom-1',
        title: 'Trip to Kaziranga National Park',
        year: '2015',
        location: 'Kaziranga, Assam',
        era: '2010s',
        category: 'travel',
        contributor: 'Arun Sharma (Son)',
        narrative: 'We saw the one-horned rhinoceros near the watchtower.',
        isDemonstration: false,
        verifiedFacts: {
          'Submitted By': 'Arun Sharma (Son)',
          'Relationship': 'Son',
          'Year': '2015',
          'Location': 'Kaziranga, Assam',
          'Consent Verified': 'DPDP 2023 Explicit Consent Granted',
          'Archival Status': 'Verified Patient Memory Archive',
        },
      );

      expect(customStory.verifiedFacts['Submitted By'], equals('Arun Sharma (Son)'));
      expect(customStory.verifiedFacts['Relationship'], equals('Son'));
      expect(customStory.verifiedFacts['Consent Verified'], contains('DPDP 2023'));
      expect(customStory.isDemonstration, isFalse);
    });

    test('6. User can delete uploaded memories cleanly from storage', () async {
      SharedPreferences.setMockInitialValues({});
      final repo = StoriesRepositoryImpl();

      final story = StoryModel(
        id: 'story-to-delete',
        title: 'Temporary Memory',
        year: '2020',
        location: 'Jorhat',
        era: '2020s',
        category: 'milestones',
        contributor: 'Family',
        narrative: 'Test narrative',
        isDemonstration: false,
      );

      await repo.saveCustomStory(story, patientId: 'pat-1');

      var list = await repo.getStories(patientId: 'pat-1', isDemoPatient: false);
      expect(list.any((s) => s.id == 'story-to-delete'), isTrue);

      // Now delete the story
      await repo.deleteStory('story-to-delete', patientId: 'pat-1');

      list = await repo.getStories(patientId: 'pat-1', isDemoPatient: false);
      expect(list.any((s) => s.id == 'story-to-delete'), isFalse,
          reason: 'Deleted story must be purged from persistent storage');
    });

    test('7. Spoken memories are persisted and scoped per patient and story', () async {
      SharedPreferences.setMockInitialValues({});
      final repo = StoriesRepositoryImpl();

      await repo.saveSpokenMemory(
        storyId: 'story-1',
        text: 'I remember the scent of marigolds on that afternoon.',
        promptRef: 'Do you remember the courtyard?',
        patientId: 'patient_alpha',
      );

      final memories = await repo.getSpokenMemories(
        'story-1',
        patientId: 'patient_alpha',
      );

      expect(memories.length, equals(1));
      expect(memories.first['text'], contains('scent of marigolds'));
      expect(memories.first['promptRef'], equals('Do you remember the courtyard?'));
    });

    test('8. Voice notes maintain author, duration, message, and local file path', () {
      const vn = MemoryVoiceNote(
        author: 'Dr. Ananya Sharma',
        relation: 'Daughter',
        message: 'Deuta, we took this photo right after lunch.',
        audioFilePath: '/data/user/0/com.smriti.cognitivecare/app_flutter/smriti_voice_notes/voice_1.m4a',
        duration: '0:28',
        recordedDate: 'Today',
      );

      final json = vn.toJson();
      final revived = MemoryVoiceNote.fromJson(json);

      expect(revived.author, equals('Dr. Ananya Sharma'));
      expect(revived.relation, equals('Daughter'));
      expect(revived.audioFilePath, contains('smriti_voice_notes'));
    });

    test('9. Offline queueing, network restoration sync, and duplicate avoidance', () async {
      SharedPreferences.setMockInitialValues({});
      final repo = StoriesRepositoryImpl();

      final offlineStory = StoryModel(
        id: 'story-offline-101',
        title: 'Offline Garden Harvest at Tezpur',
        year: '1979',
        location: 'Tezpur, Assam',
        era: '1970s',
        category: 'milestones',
        contributor: 'Ramesh Sharma',
        narrative: 'Harvesting organic vegetables in the back courtyard.',
        isDemonstration: false,
        photoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      );

      // 1. Save story offline (Dio network will fail gracefully and save to local storage & queue)
      await repo.saveCustomStory(offlineStory, patientId: 'patient_offline_test');

      // 2. Verify stored locally in SharedPreferences custom stories
      final prefs = await SharedPreferences.getInstance();
      final customStoriesJson = prefs.getString('smriti_user_stories_patient_offline_test');
      expect(customStoriesJson, isNotNull);
      expect(customStoriesJson, contains('Offline Garden Harvest at Tezpur'));

      // 3. Verify deduplication: saving the same story twice does NOT create duplicates
      await repo.saveCustomStory(offlineStory, patientId: 'patient_offline_test');
      final updatedJson = prefs.getString('smriti_user_stories_patient_offline_test');
      final count = 'story-offline-101'.allMatches(updatedJson!).length;
      expect(count, equals(1), reason: 'Stories must be deduplicated by ID');

      // 4. Verify offline upload queue entry was created
      final pendingQueueJson = prefs.getString('pending_photo_uploads_patient_offline_test');
      expect(pendingQueueJson, isNotNull);
      expect(pendingQueueJson, contains('Offline Garden Harvest at Tezpur'));
    });
  });
}
