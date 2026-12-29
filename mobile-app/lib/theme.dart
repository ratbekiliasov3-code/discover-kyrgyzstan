import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// One neutral ramp tinted toward the lake, one accent (the lake green), gold only for the check mark.
class C {
  static const bg = Color(0xFFFFFFFF);
  static const surface = Color(0xFFF2F4F4);
  static const line = Color(0xFFE4E8E8);
  static const ink = Color(0xFF0E1A18);
  static const mute = Color(0xFF5C6967);
  static const lake = Color(0xFF0A7A72);
  static const lakeSoft = Color(0xFFE2F6F3);
  static const gold = Color(0xFFC98F00);
  static const red = Color(0xFFC4372A);
}

ThemeData buildTheme() {
  TextStyle s(double size, FontWeight w, {Color color = C.ink, double? h}) =>
      GoogleFonts.onest(fontSize: size, fontWeight: w, color: color, height: h);
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: C.bg,
    colorScheme: ColorScheme.fromSeed(seedColor: C.lake, primary: C.lake, surface: C.bg),
    textTheme: TextTheme(
      headlineMedium: s(28, FontWeight.w600, h: 1.15),
      titleLarge: s(22, FontWeight.w600, h: 1.2),
      titleMedium: s(17, FontWeight.w500, h: 1.3),
      bodyLarge: s(16, FontWeight.w400, h: 1.5),
      bodyMedium: s(14, FontWeight.w400, color: C.mute, h: 1.4),
      labelLarge: s(16, FontWeight.w500),
      labelSmall: s(12, FontWeight.w500, color: C.mute),
      bodySmall: s(12, FontWeight.w400, color: C.mute),
      titleSmall: s(14, FontWeight.w500),
      labelMedium: s(14, FontWeight.w500),
      headlineSmall: s(20, FontWeight.w600, h: 1.2),
    ),
    dividerColor: C.line,
    splashFactory: NoSplash.splashFactory,
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: C.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: C.lake, width: 1.5)),
      hintStyle: s(16, FontWeight.w400, color: C.mute),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: C.lake,
        foregroundColor: Colors.white,
        minimumSize: const Size.fromHeight(52),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: s(16, FontWeight.w500),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: C.ink,
        minimumSize: const Size.fromHeight(52),
        side: const BorderSide(color: C.line),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: s(16, FontWeight.w500),
      ),
    ),
  );
}
