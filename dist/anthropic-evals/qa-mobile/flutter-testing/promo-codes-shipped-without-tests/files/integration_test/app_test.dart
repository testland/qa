import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:shop_app/main.dart' as app;

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> signInAndAddTwoItems(WidgetTester tester) async {
    app.main();
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('login-email')), 'qa@example.test');
    await tester.enterText(find.byKey(const Key('login-password')), 'not-a-real-password');
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('add-SKU-RED-M')));
    await tester.tap(find.byKey(const Key('add-SKU-BLU-L')));
    await tester.tap(find.byKey(const Key('nav-cart')));
    await tester.pumpAndSettle();
  }

  testWidgets('cart total is subtotal plus shipping', (tester) async {
    await signInAndAddTwoItems(tester);
    expect(find.text('€47.98'), findsOneWidget);
  });

  testWidgets('checkout places the order', (tester) async {
    await signInAndAddTwoItems(tester);
    await tester.tap(find.byKey(const Key('checkout')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('order-confirmation')), findsOneWidget);
  });
}
