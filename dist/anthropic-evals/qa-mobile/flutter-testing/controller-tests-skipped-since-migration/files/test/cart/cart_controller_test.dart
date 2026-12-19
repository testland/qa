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
