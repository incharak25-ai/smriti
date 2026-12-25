import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app/app.dart';
import 'app_config.dart';
import 'core/constants/app_colors.dart';

export 'app/app.dart' show SmritiApp;

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  GoogleFonts.config.allowRuntimeFetching = true;

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
      systemNavigationBarColor: AppColors.ivoryBackground,
      systemNavigationBarIconBrightness: Brightness.dark,
    ),
  );

  await AppConfig.initialize();

  runApp(
    const ProviderScope(
      child: SmritiApp(),
    ),
  );
}
