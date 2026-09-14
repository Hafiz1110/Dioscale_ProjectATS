import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:project_rpl3/main.dart';

void main() {
  testWidgets('login page shows form and validates empty fields', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const MyApp());

    expect(find.text('Login'), findsOneWidget);
    expect(find.text('Please sign in to continue.'), findsOneWidget);
    expect(find.text('Username'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);

    final signInButton = find.ancestor(
      of: find.text('Sign in'),
      matching: find.byType(ElevatedButton),
    );
    await tester.ensureVisible(signInButton);
    await tester.tap(signInButton);
    await tester.pump();

    expect(find.text('Username wajib diisi'), findsOneWidget);
    expect(find.text('Password wajib diisi'), findsOneWidget);
  });
}
