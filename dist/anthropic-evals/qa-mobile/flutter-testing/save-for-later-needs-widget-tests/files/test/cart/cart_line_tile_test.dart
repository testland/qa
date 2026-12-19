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
