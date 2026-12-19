class Cart {
  const Cart({required this.id, required this.total, this.promoCode});
  final String id;
  final int total; // cents
  final String? promoCode;
}
