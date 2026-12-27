import 'package:flutter/material.dart';

abstract final class HomiesPalette {
  static const chocolate950 = Color(0xFF190A04);
  static const chocolate900 = Color(0xFF2B1408);
  static const chocolate800 = Color(0xFF3D1B0B);
  static const chocolate700 = Color(0xFF4E2310);
  static const chocolate300 = Color(0xFFDAB8A4);

  static const mint950 = Color(0xFF062F22);
  static const mint600 = Color(0xFF16A371);
  static const mint400 = Color(0xFF48DAA7);

  static const cream50 = Color(0xFFFFFEFC);
  static const cream100 = Color(0xFFFDFBF7);
  static const cream200 = Color(0xFFFBF5ED);
  static const cream400 = Color(0xFFEBD8C4);
  static const cream900 = Color(0xFF523B27);

  static const sosRed = Color(0xFFDC2626);
}

class HomiesTheme {
  static ThemeData light() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: HomiesPalette.mint600,
      onPrimary: HomiesPalette.cream50,
      secondary: HomiesPalette.chocolate700,
      onSecondary: HomiesPalette.cream100,
      error: HomiesPalette.sosRed,
      onError: HomiesPalette.cream50,
      surface: HomiesPalette.cream50,
      onSurface: HomiesPalette.chocolate950,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: HomiesPalette.cream100,
      appBarTheme: const AppBarTheme(
        backgroundColor: HomiesPalette.cream100,
        foregroundColor: HomiesPalette.chocolate950,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        color: HomiesPalette.cream50,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: HomiesPalette.cream400),
        ),
      ),
    );
  }

  static ThemeData dark() {
    const scheme = ColorScheme(
      brightness: Brightness.dark,
      primary: HomiesPalette.mint400,
      onPrimary: HomiesPalette.mint950,
      secondary: HomiesPalette.chocolate300,
      onSecondary: HomiesPalette.chocolate950,
      error: HomiesPalette.sosRed,
      onError: HomiesPalette.cream50,
      surface: HomiesPalette.chocolate900,
      onSurface: HomiesPalette.cream100,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: HomiesPalette.chocolate950,
      appBarTheme: const AppBarTheme(
        backgroundColor: HomiesPalette.chocolate950,
        foregroundColor: HomiesPalette.cream100,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        color: HomiesPalette.chocolate900,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: HomiesPalette.chocolate700),
        ),
      ),
    );
  }
}
