# Promo codes shipped behind a flag with no tests

## Problem Description

Promo codes went out behind a feature flag last sprint and nothing tests them.
Before we turn the flag on for everyone I want coverage for:

1. which codes are accepted (`lib/promo/promo_code.dart`);
2. the discount math, including the cap and the rounding
   (`lib/cart/cart_totals.dart`);
3. the promo field: Apply stays disabled until the input is a code we accept,
   an unrecognised code shows the error text, and `onApply` receives the parsed
   code (`lib/cart/promo_field.dart`);
4. on the cart screen, applying a code changes the total the shopper sees.

Everything we have today is in `integration_test/app_test.dart`. CI is in
`.github/workflows/ci.yml`.

## Output Specification

Add the test files wherever they belong in the project, and a short
`TESTS.md` listing each new file and what it covers. Do not change anything
under `lib/`.

## Input Files

Extract the following files before beginning.

=============== FILE: pubspec.yaml ===============
name: shop_app
publish_to: none
environment:
  sdk: ^3.5.0
dependencies:
  flutter:
    sdk: flutter
dev_dependencies:
  flutter_test:
    sdk: flutter
  integration_test:
    sdk: flutter
  flutter_lints: ^5.0.0

=============== FILE: lib/promo/promo_code.dart ===============
/// Accepted codes: SAVE<n> for n in 5..50 (percent off), and SHIP-FREE.
/// Input is trimmed and case-insensitive.
sealed class PromoCode {
  const PromoCode();

  static PromoCode? parse(String raw) {
    final code = raw.trim().toUpperCase();
    if (code == 'SHIP-FREE') return const FreeShipping();
    final m = RegExp(r'^SAVE(\d{1,2})$').firstMatch(code);
    if (m == null) return null;
    final percent = int.parse(m.group(1)!);
    if (percent < 5 || percent > 50) return null;
    return PercentOff(percent);
  }
}

class PercentOff extends PromoCode {
  const PercentOff(this.percent);
  final int percent;
}

class FreeShipping extends PromoCode {
  const FreeShipping();
}

=============== FILE: lib/cart/cart_totals.dart ===============
import '../promo/promo_code.dart';

/// All amounts are integer cents.
class CartTotals {
  CartTotals({required this.subtotal, required this.shipping, this.promo});

  final int subtotal;
  final int shipping;
  final PromoCode? promo;

  /// Percent discounts apply to the subtotal only, round half up to the cent,
  /// and are capped at 3000 cents.
  int get discount => switch (promo) {
        PercentOff(:final percent) =>
          ((subtotal * percent + 50) ~/ 100).clamp(0, 3000),
        _ => 0,
      };

  int get shippingDue => promo is FreeShipping ? 0 : shipping;

  int get total => subtotal - discount + shippingDue;
}

=============== FILE: lib/cart/promo_field.dart ===============
import 'package:flutter/material.dart';
import '../promo/promo_code.dart';

class PromoField extends StatefulWidget {
  const PromoField({super.key, required this.onApply});
  final ValueChanged<PromoCode> onApply;

  @override
  State<PromoField> createState() => _PromoFieldState();
}

class _PromoFieldState extends State<PromoField> {
  final _controller = TextEditingController();
  PromoCode? _parsed;

  @override
  Widget build(BuildContext context) {
    final showError = _controller.text.trim().isNotEmpty && _parsed == null;
    return Row(children: [
      Expanded(
        child: TextField(
          key: const Key('promo-input'),
          controller: _controller,
          onChanged: (v) => setState(() => _parsed = PromoCode.parse(v)),
          decoration: InputDecoration(
            errorText: showError ? 'Code not recognised' : null,
          ),
        ),
      ),
      FilledButton(
        key: const Key('promo-apply'),
        onPressed: _parsed == null ? null : () => widget.onApply(_parsed!),
        child: const Text('Apply'),
      ),
    ]);
  }
}

=============== FILE: integration_test/app_test.dart ===============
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

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on:
  pull_request:
  schedule:
    - cron: '0 3 * * *'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - run: flutter pub get
      - run: flutter test

  integration-android:
    if: github.event_name == 'schedule'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          script: flutter test integration_test/
