import 'package:flutter/material.dart';

/// Smriti Brand Color Palette
/// Derived from the master golden ginkgo visual identity:
/// Primary Ivory (#F8F3EA), Antique Gold (#C9953C), Deep Brown (#59351F)
class AppColors {
  AppColors._();

  // Background & Surfaces
  static const Color ivoryBackground = Color(0xFFF8F3EA);
  static const Color ivoryLight = Color(0xFFFFFDF9);
  static const Color ivoryCard = Color(0xFFFAF6F0);
  static const Color ivoryBorder = Color(0xFFEADBCE);

  // Golden Ginkgo Accents
  static const Color goldPrimary = Color(0xFFC9953C);
  static const Color goldLight = Color(0xFFDFB76C);
  static const Color goldDark = Color(0xFFA67828);
  static const Color goldMuted = Color(0xFFE2C898);
  static const Color champagne = Color(0xFFE9D7B5);

  // Deep Earth & Woods
  static const Color brownDeep = Color(0xFF59351F);
  static const Color espresso = Color(0xFF2D1F17);
  static const Color brownMuted = Color(0xFF786457);
  static const Color brownText = Color(0xFF3F2B20);
  static const Color textSecondary = Color(0xFF786457);
  static const Color textMuted = Color(0xFF786457);

  // Secondary Accents
  static const Color forestGreen = Color(0xFF526B55);
  static const Color sageLight = Color(0xFFE4EDE5);
  static const Color warmTerracotta = Color(0xFFC86D51);
  static const Color terracotta = Color(0xFFC86D51);

  // Status & Feedback
  static const Color success = Color(0xFF3E7B54);
  static const Color warning = Color(0xFFD97706);
  static const Color error = Color(0xFFBA3C3C);

  // Gradients
  static const LinearGradient goldGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFFDFB76C), Color(0xFFC9953C), Color(0xFFA67828)],
  );

  static const LinearGradient cardGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xFFFFFDF9), Color(0xFFF8F3EA)],
  );

  static const LinearGradient softGoldBorder = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0x60C9953C), Color(0x20C9953C)],
  );
}
