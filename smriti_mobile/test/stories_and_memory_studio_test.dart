import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smriti_mobile/features/stories/data/initial_stories_data.dart';
import 'package:smriti_mobile/features/stories/domain/models/story_model.dart';
import 'package:smriti_mobile/features/stories/domain/models/memory_photo_model.dart';
import 'package:smriti_mobile/features/stories/presentation/state/stories_notifier.dart';
import 'package:smriti_mobile/features/stories/presentation/widgets/story_card.dart';
import 'package:smriti_mobile/features/stories/presentation/widgets/memory_timeline_view.dart';
import 'package:smriti_mobile/features/stories/presentation/widgets/family_photo_gallery_view.dart';
import 'package:smriti_mobile/features/stories/presentation/my_stories_screen.dart';

void main() {
  group('My Stories & Memory Studio Domain & Data Tests', () {
    test('kInitialStories contains authentic family stories with verified facts', () {
      expect(kInitialStories.length, greaterThanOrEqualTo(7));

      final weddingStory = kInitialStories.firstWhere((s) => s.id == 'story-1');
      expect(weddingStory.title, contains('1974 Family Wedding'));
      expect(weddingStory.isOriginalPhotograph, isTrue);
      expect(weddingStory.verifiedFacts['Wedding Date'], equals('December 14, 1974'));
      expect(weddingStory.reflectionPrompts.length, equals(3));
      expect(weddingStory.linkedEnvironment, equals('home'));

      final bihuStory = kInitialStories.firstWhere((s) => s.id == 'story-4');
      expect(bihuStory.title, contains('Rongali Bihu'));
      expect(bihuStory.linkedEnvironment, equals('assamese_village'));
    });

    test('StoryModel serializes and deserializes cleanly to/from JSON', () {
      final sample = kInitialStories.first;
      final json = sample.toJson();
      final revived = StoryModel.fromJson(json);

      expect(revived.id, equals(sample.id));
      expect(revived.title, equals(sample.title));
      expect(revived.year, equals(sample.year));
      expect(revived.location, equals(sample.location));
      expect(revived.isOriginalPhotograph, equals(sample.isOriginalPhotograph));
    });

    test('MemoryPhotoModel serializes and deserializes cleanly', () {
      final photo = MemoryPhotoModel(
        id: 'photo-test-1',
        patientId: 'pat-1',
        photoUrl: 'assets/images/family/daughter_priya.jpg',
        title: 'Your daughter Priya',
        taggedName: 'Priya Sharma',
        relation: 'Daughter',
        year: '2023',
        location: 'Jorhat, Assam',
        description: 'Priya smiling on the tea garden porch.',
        createdAt: DateTime(2023, 5, 1),
      );

      final json = photo.toJson();
      final revived = MemoryPhotoModel.fromJson(json);

      expect(revived.id, equals('photo-test-1'));
      expect(revived.taggedName, equals('Priya Sharma'));
      expect(revived.relation, equals('Daughter'));
      expect(revived.dpdpConsentGiven, isTrue);
    });
  });

  group('StoriesNotifier & State Tests', () {
    test('StoriesState filters stories by category accurately', () {
      final state = StoriesState(
        stories: kInitialStories,
        selectedFilter: 'travel',
      );

      final filtered = state.filteredStories;
      expect(filtered.length, equals(1));
      expect(filtered.first.id, equals('story-2'));
      expect(filtered.first.title, contains('Shillong Peak'));
    });

    test('StoriesState filters festivals category', () {
      final state = StoriesState(
        stories: kInitialStories,
        selectedFilter: 'festivals',
      );

      final filtered = state.filteredStories;
      expect(filtered.length, equals(1));
      expect(filtered.first.title, contains('Rongali Bihu'));
    });
  });

  group('My Stories UI Widgets Tests', () {
    testWidgets('StoryCard displays title, contributor, year, and action button',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      final story = kInitialStories.first;
      bool tappedView = false;
      bool tapped3D = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: StoryCard(
                story: story,
                onTapView: () => tappedView = true,
                onImmerse3D: (_) => tapped3D = true,
              ),
            ),
          ),
        ),
      );

      expect(find.text(story.title), findsOneWidget);
      expect(find.text(story.year), findsOneWidget);
      expect(find.text(story.contributor), findsOneWidget);
      expect(find.text('Sample Demonstration Story'), findsOneWidget);
      expect(find.text('View Memory Film'), findsOneWidget);

      await tester.tap(find.text('View Memory Film'));
      expect(tappedView, isTrue);

      await tester.tap(find.byIcon(Icons.view_in_ar_rounded));
      expect(tapped3D, isTrue);
    });

    testWidgets('MemoryTimelineView renders chronological rail with items',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: MemoryTimelineView(
                stories: kInitialStories.take(3).toList(),
                onSelectStory: (_) {},
              ),
            ),
          ),
        ),
      );

      expect(find.text('Winter 1974'), findsOneWidget);
      expect(find.text('Summer 1988'), findsOneWidget);
      expect(find.text('Spring 1999'), findsOneWidget);
    });

    testWidgets('FamilyPhotoGalleryView renders photos with relationship badges',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      final samplePhotos = [
        MemoryPhotoModel(
          id: 'p1',
          patientId: 'pat-1',
          photoUrl: 'assets/images/family/daughter_priya.jpg',
          title: 'Priya Sharma',
          relation: 'Daughter',
          year: '2023',
          location: 'Jorhat, Assam',
          createdAt: DateTime.now(),
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: FamilyPhotoGalleryView(
                photos: samplePhotos,
                onSelectPhoto: (_) {},
                onListenPhoto: (_) {},
              ),
            ),
          ),
        ),
      );

      expect(find.text('Priya Sharma'), findsOneWidget);
      expect(find.text('Daughter'), findsOneWidget);
      expect(find.text('Listen'), findsOneWidget);
    });

    testWidgets('MyStoriesScreen renders Hero banner, view mode controls, and story cards',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: MyStoriesScreen(),
          ),
        ),
      );

      await tester.pump(const Duration(milliseconds: 300));
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('My Stories & Memory Studio'), findsOneWidget);
      expect(find.text('Your Life, Your Memories, Your Family'), findsOneWidget);
      expect(find.text('Contribute Memory'), findsOneWidget);
      expect(find.text('Memory Theater'), findsOneWidget);
      expect(find.text('Timeline'), findsOneWidget);
      expect(find.text('Family Vault'), findsOneWidget);
    });
  });
}
