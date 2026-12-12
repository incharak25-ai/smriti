import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smriti_mobile/main.dart';

void main() {
  testWidgets('SmritiApp renders and mounts successfully', (WidgetTester tester) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: SmritiApp(),
      ),
    );

    // Initial frame builds
    await tester.pump();

    // Verify SmritiApp is rendered
    expect(find.byType(SmritiApp), findsOneWidget);
  });
}
