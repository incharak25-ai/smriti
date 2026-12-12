import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app_config.dart';
import 'core/constants/app_colors.dart';
import 'core/constants/app_theme.dart';
import 'features/authentication/domain/auth_state.dart';
import 'features/authentication/presentation/role_selection_screen.dart';
import 'features/authentication/presentation/state/auth_notifier.dart';
import 'features/authentication/presentation/widgets/ginkgo_logo_header.dart';
import 'features/home/presentation/authenticated_landing_screen.dart';
import 'features/home/presentation/patient_home_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Enable runtime font fetching with system font fallback
  GoogleFonts.config.allowRuntimeFetching = true;

  // Set system UI overlay style to match Warm Ivory theme
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
      systemNavigationBarColor: AppColors.ivoryBackground,
      systemNavigationBarIconBrightness: Brightness.dark,
    ),
  );

  // Initialize environment and configurations
  await AppConfig.initialize();

  runApp(
    const ProviderScope(
      child: SmritiApp(),
    ),
  );
}

/// Root Application Widget for Smriti
class SmritiApp extends ConsumerWidget {
  const SmritiApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authNotifierProvider);

    return MaterialApp(
      title: 'Smriti',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: _buildRootScreen(authState),
    );
  }

  Widget _buildRootScreen(AuthState authState) {
    switch (authState.status) {
      case AuthStatus.authenticated:
        if (authState.isPatient) {
          return const PatientHomeScreen();
        }
        return const AuthenticatedLandingScreen();

      case AuthStatus.loading:
        // Warm Ginkgo Splash while checking initial session
        if (authState.token != null) {
          if (authState.isPatient) {
            return const PatientHomeScreen();
          }
          return const AuthenticatedLandingScreen();
        }
        return const _SmritiSplashScreen();

      case AuthStatus.initial:
      case AuthStatus.unauthenticated:
      case AuthStatus.error:
        return const RoleSelectionScreen();
    }
  }
}

/// Warm Smriti Splash Screen with Golden Ginkgo Logo
class _SmritiSplashScreen extends StatelessWidget {
  const _SmritiSplashScreen();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            GinkgoLogoHeader(
              subtitle: 'Memories • Companionship • Continuity',
            ),
            SizedBox(height: 36),
            CircularProgressIndicator(
              color: AppColors.goldPrimary,
              strokeWidth: 2.5,
            ),
          ],
        ),
      ),
    );
  }
}
