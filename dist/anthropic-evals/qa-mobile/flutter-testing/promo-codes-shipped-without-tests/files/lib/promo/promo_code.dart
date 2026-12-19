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
