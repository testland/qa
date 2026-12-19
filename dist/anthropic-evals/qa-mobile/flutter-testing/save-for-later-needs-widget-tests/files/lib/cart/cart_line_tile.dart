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
