# Save-for-later on the cart line shipped without widget tests

## Problem Description

The cart line got a "Save for later" button last week (`lib/cart/cart_line_tile.dart`).
Tapping it calls `onSaveForLater` and shows a confirmation snackbar with an Undo
action that calls `onUndo`. None of that is tested; the only widget test for the
tile checks the product name and quantity.

Please add widget tests for:

- tapping Save for later calls `onSaveForLater` exactly once and shows the
  confirmation;
- tapping Undo on the confirmation calls `onUndo` exactly once.

They need to pass in CI as it is configured today (`.github/workflows/ci.yml`).

## Output Specification

Add the tests to `test/cart/cart_line_tile_test.dart`, keeping the existing test.
Do not change anything under `lib/` or the CI workflow.

## Input Files

Extract the following files before beginning.

=============== FILE: lib/cart/cart_line.dart ===============
class CartLine {
  const CartLine({required this.sku, required this.productName, required this.qty});
  final String sku;
  final String productName;
  final int qty;
}

=============== FILE: lib/cart/cart_line_tile.dart ===============
import 'package:flutter/material.dart';
import 'package:shop_app/l10n/app_localizations.dart';
import 'cart_line.dart';

class CartLineTile extends StatelessWidget {
  const CartLineTile({
    super.key,
    required this.line,
    required this.onSaveForLater,
    required this.onUndo,
  });

  final CartLine line;
  final VoidCallback onSaveForLater;
  final VoidCallback onUndo;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return ListTile(
      title: Text(line.productName, key: const Key('cart-line-name')),
      subtitle: Text('${line.qty}', key: const Key('cart-line-qty')),
      trailing: TextButton(
        key: const Key('cart-line-save-later'),
        onPressed: () {
          onSaveForLater();
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(l10n.savedForLater, key: const Key('saved-for-later-message')),
            action: SnackBarAction(
              key: const Key('saved-for-later-undo'),
              label: l10n.undo,
              onPressed: onUndo,
            ),
          ));
        },
        child: Text(l10n.saveForLater),
      ),
    );
  }
}

=============== FILE: lib/l10n/app_en.arb ===============
{
  "@@locale": "en",
  "saveForLater": "Save for later",
  "savedForLater": "Saved for later",
  "undo": "Undo"
}

=============== FILE: lib/l10n/app_de.arb ===============
{
  "@@locale": "de",
  "saveForLater": "Für später speichern",
  "savedForLater": "Für später gespeichert",
  "undo": "Rückgängig"
}

=============== FILE: test/helpers/pump_localized.dart ===============
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shop_app/l10n/app_localizations.dart';

const testLocale = Locale(String.fromEnvironment('TEST_LOCALE', defaultValue: 'en'));

Future<void> pumpLocalized(WidgetTester tester, Widget child) async {
  await tester.pumpWidget(MaterialApp(
    locale: testLocale,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: child),
  ));
  await tester.pumpAndSettle();
}

=============== FILE: test/cart/cart_line_tile_test.dart ===============
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shop_app/cart/cart_line.dart';
import 'package:shop_app/cart/cart_line_tile.dart';

import '../helpers/pump_localized.dart';

void main() {
  const line = CartLine(sku: 'SKU-RED-M', productName: 'Trail Runner 2', qty: 2);

  testWidgets('shows product name and quantity', (tester) async {
    await pumpLocalized(
      tester,
      CartLineTile(line: line, onSaveForLater: () {}, onUndo: () {}),
    );
    expect(find.text('Trail Runner 2'), findsOneWidget);
    expect(
      find.descendant(of: find.byKey(const Key('cart-line-qty')), matching: find.text('2')),
      findsOneWidget,
    );
  });
}

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]

jobs:
  widget-tests:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        locale: [en, de]
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - run: flutter pub get
      - run: flutter test --dart-define=TEST_LOCALE=${{ matrix.locale }}
