import 'cart.dart';

abstract class CartRepo {
  Future<Cart> fetchCart(String userId);
  Future<Cart> applyPromo(String cartId, String code);
}

class PromoRejected implements Exception {
  PromoRejected(this.reason);
  final String reason;
}
