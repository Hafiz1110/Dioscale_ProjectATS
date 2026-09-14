import 'package:flutter/material.dart';
import 'package:project_rpl3/page/home.dart';
import 'package:project_rpl3/page/login.dart';
import 'package:project_rpl3/page/register.dart';

void main() {
  runApp(MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      routes: {
        "/login": (context) => LoginPage(),
        "/register": (context) => RegisterPage(),
        "/home": (context) => HomePage(),
      },
      home: const LoginPage(),
    );
  }
}
