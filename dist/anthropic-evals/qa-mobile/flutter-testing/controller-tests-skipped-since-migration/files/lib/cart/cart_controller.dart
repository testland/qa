import 'package:flutter/foundation.dart';
import 'cart.dart';
import 'cart_repo.dart';

class CartController extends ChangeNotifier {
  CartController(this._repo, this.userId);

  final CartRepo _repo;
  final String userId;
  Cart? cart;
  String? promoError;
  bool busy = false;

  Future<void> load() async {
    cart = await _repo.fetchCart(userId);
    notifyListeners();
  }

  Future<void> applyPromo(String code) async {
    final current = cart;
    if (current == null || busy) return;
    busy = true;
    promoError = null;
    notifyListeners();
    try {
      cart = await _repo.applyPromo(current.id, code.trim().toUpperCase());
    } on PromoRejected catch (e) {
      promoError = e.reason;
    } catch (_) {
      promoError = 'Could not apply the code. Try again.';
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}
