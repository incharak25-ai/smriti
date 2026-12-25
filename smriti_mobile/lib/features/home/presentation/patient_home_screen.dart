import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/router.dart';
import '../../../core/constants/app_colors.dart';
import '../../authentication/presentation/state/auth_notifier.dart';
import '../../reminders/presentation/state/reminder_notifier.dart';
import '../../living_world/presentation/state/living_world_notifier.dart';
import '../../living_world/presentation/widgets/living_world_3d_view.dart';
import 'widgets/patient_top_header.dart';
import 'widgets/greeting_panel.dart';
import 'widgets/todays_journey_panel.dart';
import 'widgets/bottom_navigation_dock.dart';
import 'widgets/camera_presets_control.dart';
import 'widgets/environments_bottom_sheet.dart';
import 'widgets/interactive_object_modal.dart';
import '../../stories/presentation/my_stories_screen.dart';
import '../../games/presentation/cognitive_games_screen.dart';
import '../../reminders/presentation/daily_care_screen.dart';
import '../../ask_saathi/presentation/ask_saathi_screen.dart';
import '../../dashboard/presentation/dashboard_hub_sheet.dart';
import '../../family_portal/presentation/family_portal_screen.dart';
import '../../settings/presentation/settings_screen.dart';
import '../../../../core/services/app_audio_service.dart';
import 'widgets/saathi_companion_dialog.dart';

/// Smriti Patient Homepage — The Personalised Living World
/// Full-screen 3D sanctuary foundation with native Flutter HUD overlays.
class PatientHomeScreen extends ConsumerStatefulWidget {
  const PatientHomeScreen({super.key});

  @override
  ConsumerState<PatientHomeScreen> createState() => _PatientHomeScreenState();
}

class _PatientHomeScreenState extends ConsumerState<PatientHomeScreen>
    with RouteAware {
  int _selectedNavIndex = 0;
  bool _showJourneyPanel = false;
  PageRoute<dynamic>? _subscribedRoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final route = ModalRoute.of(context);
    if (route is PageRoute<dynamic> && route != _subscribedRoute) {
      smritiRouteObserver.unsubscribe(this);
      _subscribedRoute = route;
      smritiRouteObserver.subscribe(this, route);
    }
  }

  @override
  void dispose() {
    smritiRouteObserver.unsubscribe(this);
    super.dispose();
  }

  @override
  void didPushNext() {
    ref.read(livingWorldNotifierProvider.notifier).setPaused(true);
  }

  @override
  void didPopNext() {
    ref.read(livingWorldNotifierProvider.notifier).setPaused(false);
  }

  void _openEnvironmentsSheet() {
    final currentEnv = ref.read(livingWorldNotifierProvider).currentEnvironment;
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (_) => EnvironmentsBottomSheet(
        activeEnvironment: currentEnv,
        onEnvironmentSelected: (newEnv) {
          ref.read(livingWorldNotifierProvider.notifier).switchEnvironment(newEnv);
        },
      ),
    );
  }

  void _openMemoryHub() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (_) => const DashboardHubSheet(),
    );
  }

  void _openAskSaathi() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const AskSaathiScreen()),
    );
  }

  void _toggleSaathiSpeech() {
    final patient = ref.read(authNotifierProvider).patient;
    final name = patient?.name ?? 'Ramesh Sharma';
    showDialog(
      context: context,
      builder: (_) => SaathiCompanionDialog(patientName: name),
    );
  }

  String _getEnvironmentDisplayName(String id) {
    switch (id) {
      case 'assamese_village':
        return 'Assam Village';
      case 'local_market':
        return 'Local Market';
      case 'riverside':
        return 'Riverside';
      case 'celebration':
        return 'Celebration';
      case 'garden':
        return 'Lush Garden';
      case 'home':
      default:
        return 'Living Sanctuary';
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final patientName = authState.patient?.name ?? 'Ramesh Sharma';

    final livingWorldState = ref.watch(livingWorldNotifierProvider);
    final remindersAsync = ref.watch(patientRemindersNotifierProvider);
    final screenWidth = MediaQuery.of(context).size.width;
    final safeTop = MediaQuery.of(context).padding.top;
    final safeBottom = MediaQuery.of(context).padding.bottom;
    final isCompact = screenWidth < 768;

    // Listen for interactive object clicks from Three.js scene
    ref.listen(livingWorldNotifierProvider.select((s) => s.tappedObject), (prev, next) {
      if (next != null) {
        showDialog(
          context: context,
          builder: (_) => InteractiveObjectModal(
            objectData: next,
            onDismiss: () {
              Navigator.pop(context);
              ref.read(livingWorldNotifierProvider.notifier).clearTappedObject();
            },
          ),
        );
      }
    });

    return Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      body: Stack(
        children: [
          // ===================================================================
          // 1. FULL-SCREEN 3D LIVING WORLD BACKGROUND (100vw × 100dvh)
          // ===================================================================
          const Positioned.fill(
            child: LivingWorld3DView(),
          ),

          // ===================================================================
          // 2. TOP HEADER HUD
          // ===================================================================
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: PatientTopHeader(
              onVoiceSoundTap: _toggleSaathiSpeech,
              onProfileTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const SettingsScreen()),
                );
              },
            ),
          ),

          // ===================================================================
          // 3 & 4. GREETING PANEL + ACTION PILLS / JOURNEY PANEL
          // ===================================================================
          if (isCompact) ...[
            Positioned(
              left: 16,
              right: 16,
              top: safeTop + 68,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  GreetingPanel(
                    patientName: patientName,
                    isSpeaking: ref.watch(appAudioServiceProvider).isPlaying,
                    onListenSaathi: _toggleSaathiSpeech,
                    onOpenStories: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const MyStoriesScreen()),
                      );
                    },
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Material(
                        color: Colors.transparent,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(20),
                          onTap: _openMemoryHub,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: AppColors.goldPrimary,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.auto_stories_rounded, size: 14, color: Colors.white),
                                SizedBox(width: 6),
                                Text(
                                  'Memory Hub',
                                  style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      Material(
                        color: Colors.transparent,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(20),
                          onTap: _openAskSaathi,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: const Color(0xFF3F2B20).withValues(alpha: 0.85),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: AppColors.goldPrimary, width: 1.2),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.support_agent_rounded, size: 14, color: AppColors.goldPrimary),
                                SizedBox(width: 5),
                                Text(
                                  'Ask Saathi',
                                  style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      Material(
                        color: Colors.transparent,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(20),
                          onTap: () => setState(() => _showJourneyPanel = !_showJourneyPanel),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: const Color(0xFF3F2B20).withValues(alpha: 0.8),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: AppColors.goldPrimary, width: 1.2),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.calendar_today_rounded, size: 14, color: AppColors.goldPrimary),
                                const SizedBox(width: 6),
                                Text(
                                  _showJourneyPanel ? "Hide Journey" : "Today's Journey",
                                  style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (_showJourneyPanel) ...[
                    const SizedBox(height: 10),
                    remindersAsync.when(
                      data: (reminders) => TodaysJourneyPanel(
                        reminders: reminders,
                        onTakeMedicine: (id) {
                          ref.read(patientRemindersNotifierProvider.notifier).acknowledgeReminder(id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              backgroundColor: AppColors.forestGreen,
                              content: Text('Medicine marked as taken. Well done!'),
                            ),
                          );
                        },
                        onViewFullSchedule: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const DailyCareScreen()),
                          );
                        },
                        onGameTap: (_) {
                          Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const CognitiveGamesScreen()),
                          );
                        },
                      ),
                      loading: () => const SizedBox.shrink(),
                      error: (error, stackTrace) => const SizedBox.shrink(),
                    ),
                  ],
                ],
              ),
            ),
          ] else ...[
            Positioned(
              left: 24,
              top: 90,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 320),
                child: GreetingPanel(
                  patientName: patientName,
                  isSpeaking: ref.watch(appAudioServiceProvider).isPlaying,
                  onListenSaathi: _toggleSaathiSpeech,
                  onOpenStories: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const MyStoriesScreen()),
                    );
                  },
                ),
              ),
            ),
            // Desktop / Tablet layout
            Positioned(
              right: 24,
              top: 90,
              child: remindersAsync.when(
                data: (reminders) => TodaysJourneyPanel(
                  reminders: reminders,
                  onTakeMedicine: (id) {
                    ref.read(patientRemindersNotifierProvider.notifier).acknowledgeReminder(id);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        backgroundColor: AppColors.forestGreen,
                        content: Text('Medicine marked as taken. Well done!'),
                      ),
                    );
                  },
                  onViewFullSchedule: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const DailyCareScreen()),
                    );
                  },
                  onGameTap: (_) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const CognitiveGamesScreen()),
                    );
                  },
                ),
                loading: () => const SizedBox.shrink(),
                error: (error, stackTrace) => const SizedBox.shrink(),
              ),
            ),
          ],

          // ===================================================================
          // 5. CAMERA PRESETS & ENVIRONMENT CONTROLS
          // ===================================================================
          Positioned(
            left: isCompact ? 12 : 24,
            right: isCompact ? 12 : null,
            bottom: (isCompact ? 76 : 24) + safeBottom,
            child: CameraPresetsControl(
              activePreset: livingWorldState.currentCameraPreset,
              activeEnvironmentName: _getEnvironmentDisplayName(livingWorldState.currentEnvironment),
              onPresetSelected: (preset) {
                ref.read(livingWorldNotifierProvider.notifier).setCameraPreset(preset);
              },
              onOpenEnvironments: _openEnvironmentsSheet,
            ),
          ),

          // ===================================================================
          // 6. FLOATING BOTTOM NAVIGATION DOCK (CENTERED OVER 3D WORLD)
          // ===================================================================
          Positioned(
            bottom: (isCompact ? 12 : 24) + safeBottom,
            left: isCompact ? 8 : 0,
            right: isCompact ? 8 : 0,
            child: Center(
              child: BottomNavigationDock(
                selectedIndex: _selectedNavIndex,
                onDestinationSelected: (index) {
                  setState(() => _selectedNavIndex = index);
                  if (index == 1) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const MyStoriesScreen()),
                    ).then((_) {
                      if (mounted) setState(() => _selectedNavIndex = 0);
                    });
                  } else if (index == 2) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const DailyCareScreen()),
                    ).then((_) {
                      if (mounted) setState(() => _selectedNavIndex = 0);
                    });
                  } else if (index == 3) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const CognitiveGamesScreen()),
                    ).then((_) {
                      if (mounted) setState(() => _selectedNavIndex = 0);
                    });
                  } else if (index == 4) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const FamilyPortalScreen()),
                    ).then((_) {
                      if (mounted) setState(() => _selectedNavIndex = 0);
                    });
                  } else if (index == 5) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const SettingsScreen()),
                    ).then((_) {
                      if (mounted) setState(() => _selectedNavIndex = 0);
                    });
                  }
                },
              ),
            ),
          ),

          // ===================================================================
          // 7. RIGHT EDGE FLOATING ACTION BUTTON (WHATSAPP & AI ASSISTANT)
          // ===================================================================
          Positioned(
            right: isCompact ? 16 : 24,
            bottom: (isCompact ? 130 : 30) + safeBottom,
            child: Material(
              color: const Color(0xFF25D366),
              shape: const CircleBorder(),
              elevation: 4,
              shadowColor: Colors.black26,
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: _openMemoryHub,
                child: const Padding(
                  padding: EdgeInsets.all(12),
                  child: Icon(Icons.psychology_alt_rounded, color: Colors.white, size: 22),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
