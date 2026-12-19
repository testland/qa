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
