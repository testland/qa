# MOB-412: cart controller tests skipped since the null-safety migration

## Problem Description

`test/cart/cart_controller_test.dart` has been marked skipped since the
null-safety migration, and the cart controller has gained promo-code handling
since then with no tests at all. Bring the file back to life and cover
`applyPromo`:

- a valid code replaces the cart with the one the repo returns;
- a rejected code (`PromoRejected`) keeps the previous cart and exposes the
  reason as `promoError`;
- any other error keeps the previous cart and shows the generic message;
- a second call while the first is still in flight does not call the repo again.

The tests have to run in CI on every pull request. Do not add packages: every new
dependency goes through a security review that takes weeks, so work with what is
in `pubspec.yaml`.

## Output Specification

1. The revived `test/cart/cart_controller_test.dart`, with the existing load test
   working and the four `applyPromo` cases added.
2. Any change CI needs, in `.github/workflows/ci.yml`.

Do not change anything under `lib/`.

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
  flutter_lints: ^5.0.0
  mockito: ^5.4.4
  build_runner: ^2.4.13

=============== FILE: .gitignore ===============
.dart_tool/
build/
coverage/
*.mocks.dart

=============== FILE: lib/cart/cart.dart ===============
class Cart {
  const Cart({required this.id, required this.total, this.promoCode});
  final String id;
  final int total; // cents
  final String? promoCode;
}

=============== FILE: lib/cart/cart_repo.dart ===============
import 'cart.dart';

abstract class CartRepo {
  Future<Cart> fetchCart(String userId);
  Future<Cart> applyPromo(String cartId, String code);
}

class PromoRejected implements Exception {
  PromoRejected(this.reason);
  final String reason;
}

=============== FILE: lib/cart/cart_controller.dart ===============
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

=============== FILE: test/cart/cart_controller_test.dart ===============
@Skip('broken since the null-safety migration, see MOB-412')
library;

import 'package:flutter_test/flutter_test.dart';
import 'package:mockito/mockito.dart';
import 'package:shop_app/cart/cart.dart';
import 'package:shop_app/cart/cart_controller.dart';
import 'package:shop_app/cart/cart_repo.dart';

class MockCartRepo extends Mock implements CartRepo {}

void main() {
  late MockCartRepo repo;

  setUp(() => repo = MockCartRepo());

  test('load fetches the cart for the user', () async {
    when(repo.fetchCart(any)).thenAnswer((_) async => const Cart(id: 'c1', total: 4200));
    final controller = CartController(repo, 'u1');
    await controller.load();
    expect(controller.cart!.total, 4200);
    verify(repo.fetchCart('u1')).called(1);
  });
}

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - run: flutter pub get
      - run: flutter analyze
      - run: flutter test
