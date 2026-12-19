import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shop_app/l10n/app_localizations.dart';

const testLocale = Locale(String.fromEnvironment('TEST_LOCALE', defaultValue: 'en'));

Future<void> pumpLocalized(WidgetTester tester, Widget child) async {
  await tester.pumpWidget(MaterialApp(
    locale: testLocale,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(body: child),
  ));
  await tester.pumpAndSettle();
}
