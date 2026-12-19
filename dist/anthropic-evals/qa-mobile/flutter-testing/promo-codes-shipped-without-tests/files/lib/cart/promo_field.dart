import 'package:flutter/material.dart';
import '../promo/promo_code.dart';

class PromoField extends StatefulWidget {
  const PromoField({super.key, required this.onApply});
  final ValueChanged<PromoCode> onApply;

  @override
  State<PromoField> createState() => _PromoFieldState();
}

class _PromoFieldState extends State<PromoField> {
  final _controller = TextEditingController();
  PromoCode? _parsed;

  @override
  Widget build(BuildContext context) {
    final showError = _controller.text.trim().isNotEmpty && _parsed == null;
    return Row(children: [
      Expanded(
        child: TextField(
          key: const Key('promo-input'),
          controller: _controller,
          onChanged: (v) => setState(() => _parsed = PromoCode.parse(v)),
          decoration: InputDecoration(
            errorText: showError ? 'Code not recognised' : null,
          ),
        ),
      ),
      FilledButton(
        key: const Key('promo-apply'),
        onPressed: _parsed == null ? null : () => widget.onApply(_parsed!),
        child: const Text('Apply'),
      ),
    ]);
  }
}
