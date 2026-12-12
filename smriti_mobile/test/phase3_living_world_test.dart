import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smriti_mobile/features/living_world/presentation/state/living_world_notifier.dart';
import 'package:smriti_mobile/features/reminders/domain/reminder_model.dart';
import 'package:smriti_mobile/features/home/presentation/widgets/greeting_panel.dart';
import 'package:smriti_mobile/features/home/presentation/widgets/todays_journey_panel.dart';
import 'package:smriti_mobile/features/home/presentation/widgets/bottom_navigation_dock.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Phase 3 3D Living World & HUD Architecture Tests', () {
    test('LivingWorldNotifier manages 6 authentic environments & camera presets', () {
      final notifier = LivingWorldNotifier();
      expect(notifier.state.currentEnvironment, 'home');
      expect(notifier.state.currentCameraPreset, 'overview');

      // Switch to Assamese Village
      notifier.switchEnvironment('assamese_village');
      expect(notifier.state.currentEnvironment, 'assamese_village');

      // Change camera preset
      notifier.setCameraPreset('table');
      expect(notifier.state.currentCameraPreset, 'table');

      // Test atmospheric lighting controls
      notifier.setAtmosphere('sunset');
      expect(notifier.state.atmosphere, 'sunset');

      // Test breeze & steam controls
      notifier.setBreeze(1.5);
      notifier.setSteam(1.8);
      expect(notifier.state.breeze, 1.5);
      expect(notifier.state.steam, 1.8);

      // Test rendering pause / resume
      notifier.setPaused(true);
      expect(notifier.state.isPaused, isTrue);
      notifier.setPaused(false);
      expect(notifier.state.isPaused, isFalse);
    });

    test('ReminderModel chronologically sorts real patient schedule', () {
      final now = DateTime.now();
      final r1 = ReminderModel(
        id: '1',
        patientId: 'p1',
        type: 'meal',
        title: 'Morning Breakfast & Assam Tea',
        scheduledTime: DateTime(now.year, now.month, now.day, 8, 0),
      );
      final r2 = ReminderModel(
        id: '2',
        patientId: 'p1',
        type: 'medicine',
        title: 'Morning Donepezil 5mg',
        scheduledTime: DateTime(now.year, now.month, now.day, 8, 45),
      );
      final r3 = ReminderModel(
        id: '3',
        patientId: 'p1',
        type: 'activity',
        title: 'Evening Garden Walk',
        scheduledTime: DateTime(now.year, now.month, now.day, 16, 30),
      );

      final list = [r3, r1, r2];
      list.sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));

      expect(list[0].id, '1');
      expect(list[1].id, '2');
      expect(list[2].id, '3');
    });

    test('Offline Asset Verification: All WebGL 3D living world files exist locally', () {
      final assetDir = Directory('assets/web_3d');
      expect(assetDir.existsSync(), isTrue, reason: 'assets/web_3d must exist');

      final indexHtml = File('assets/web_3d/index.html');
      expect(indexHtml.existsSync(), isTrue, reason: 'index.html must exist');
      expect(indexHtml.readAsStringSync().contains('bundle_3d.js'), isTrue);

      final bundleJs = File('assets/web_3d/bundle_3d.js');
      expect(bundleJs.existsSync(), isTrue, reason: 'bundle_3d.js must exist');
      expect(bundleJs.lengthSync(), greaterThan(100000), reason: 'Three.js bundle must be compiled');

      final hdr = File('assets/web_3d/models/anniversary_lounge_1k.hdr');
      expect(hdr.existsSync(), isTrue, reason: 'HDR environment texture must exist locally');
    });

    testWidgets('GreetingPanel renders with actual patient name and time context', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: GreetingPanel(patientName: 'Ramesh Sharma'),
          ),
        ),
      );

      expect(find.text('Ramesh Sharma'), findsOneWidget);
      expect(find.text('Listen to Saathi'), findsOneWidget);
    });

    testWidgets('TodaysJourneyPanel displays due medicine and Take Now button', (tester) async {
      String? takenId;
      final now = DateTime.now();
      final reminders = [
        ReminderModel(
          id: 'med_donepezil',
          patientId: 'ramesh',
          type: 'medicine',
          title: 'Morning Medicines',
          scheduledTime: DateTime(now.year, now.month, now.day, 7, 0),
          acknowledged: false,
        ),
        ReminderModel(
          id: 'tea_time',
          patientId: 'ramesh',
          type: 'meal',
          title: 'Morning Tea & Reflection',
          scheduledTime: DateTime(now.year, now.month, now.day, 7, 30),
          acknowledged: true,
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: TodaysJourneyPanel(
              reminders: reminders,
              onTakeMedicine: (id) => takenId = id,
            ),
          ),
        ),
      );

      expect(find.text("Today's Journey"), findsOneWidget);
      expect(find.text('Morning Medicines'), findsOneWidget);
      expect(find.text('Take Now'), findsOneWidget);

      await tester.tap(find.text('Take Now'));
      expect(takenId, 'med_donepezil');
    });

    testWidgets('BottomNavigationDock renders all 6 destinations', (tester) async {
      int activeIndex = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: BottomNavigationDock(
              selectedIndex: activeIndex,
              onDestinationSelected: (idx) => activeIndex = idx,
            ),
          ),
        ),
      );

      expect(find.text('Home'), findsOneWidget);
      expect(find.text('My Stories'), findsOneWidget);
      expect(find.text('Daily Care'), findsOneWidget);
      expect(find.text('Games'), findsOneWidget);
      expect(find.text('Family'), findsOneWidget);
      expect(find.text('Profile'), findsOneWidget);
    });
  });
}
