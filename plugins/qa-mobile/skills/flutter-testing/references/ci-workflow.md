# Flutter CI workflow (GitHub Actions)

Companion to the flutter-testing skill's Step 7: the complete workflow and the
CI services the Flutter docs list.

## Workflow

The `test` job runs the unit and widget layers on every PR and uploads LCOV;
mock generation runs after `flutter pub get` and before the tests. The
`integration-android` job runs `integration_test/` on an Android emulator.

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - run: flutter pub get
      - run: dart run build_runner build --delete-conflicting-outputs
      - run: flutter test --coverage
      - uses: codecov/codecov-action@v5
        with:
          files: coverage/lcov.info

  integration-android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: subosito/flutter-action@v2
      - uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          script: flutter test integration_test/
```

## CI services

Per [flutter-testing-doc](https://docs.flutter.dev/testing/overview), Flutter
supports CI integration via "Fastlane / Travis CI / Cirrus CI / Codemagic /
Bitrise / Appcircle / Patrol (for native platform interactions)."
