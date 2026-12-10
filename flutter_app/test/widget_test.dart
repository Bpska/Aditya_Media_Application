import 'package:aditya_media/app.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('AdityaMediaApp renders splash screen', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const ProviderScope(child: AdityaMediaApp()));
    expect(find.byType(AdityaMediaApp), findsOneWidget);
  });
}
