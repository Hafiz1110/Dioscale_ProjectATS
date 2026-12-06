import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:project_rpl3/main.dart';

void main() {
  testWidgets('login page shows email form and validates empty fields', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const MyApp());

    expect(find.text('Dioscale'), findsOneWidget);
    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Masuk'), findsOneWidget);

    final signInButton = find.ancestor(
      of: find.text('Masuk'),
      matching: find.byType(FilledButton),
    );
    await tester.ensureVisible(signInButton);
    await tester.tap(signInButton);
    await tester.pump();

    expect(find.text('Masukkan email yang valid'), findsOneWidget);
    expect(find.text('Password wajib diisi'), findsOneWidget);
  });
}
