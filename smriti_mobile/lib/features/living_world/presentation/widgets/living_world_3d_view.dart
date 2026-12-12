import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import '../../../../core/constants/app_colors.dart';
import '../state/living_world_notifier.dart';

/// Full-screen Hardware-Accelerated 3D Living World WebGL View
/// Loads the bundled local Three.js sanctuary without internet dependency.
class LivingWorld3DView extends ConsumerStatefulWidget {
  const LivingWorld3DView({super.key});

  @override
  ConsumerState<LivingWorld3DView> createState() => _LivingWorld3DViewState();
}

class _LivingWorld3DViewState extends ConsumerState<LivingWorld3DView>
    with WidgetsBindingObserver {
  late final WebViewController _controller;
  bool _isControllerReady = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initWebViewController();
  }

  void _initWebViewController() {
    late final PlatformWebViewControllerCreationParams params;
    if (WebViewPlatform.instance is AndroidWebViewPlatform) {
      params = AndroidWebViewControllerCreationParams();
    } else {
      params = const PlatformWebViewControllerCreationParams();
    }

    final WebViewController controller =
        WebViewController.fromPlatformCreationParams(params);

    if (controller.platform is AndroidWebViewController) {
      final androidController = controller.platform as AndroidWebViewController;
      androidController.setAllowFileAccess(true);
      androidController.setAllowContentAccess(true);
    }

    controller
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(AppColors.ivoryBackground)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (url) {
            _isControllerReady = true;
            // Dismiss loading overlay smoothly once DOM/WebGL initialized
            Future.delayed(const Duration(milliseconds: 300), () {
              if (mounted) {
                ref.read(livingWorldNotifierProvider.notifier).setSceneReady();
              }
            });
            // Sync initial state
            final state = ref.read(livingWorldNotifierProvider);
            _syncStateToJs(state.currentEnvironment, state.currentCameraPreset, state.atmosphere);
          },
        ),
      )
      ..addJavaScriptChannel(
        'SmritiFlutterChannel',
        onMessageReceived: (JavaScriptMessage message) {
          _handleJavaScriptMessage(message.message);
        },
      )
      ..loadFlutterAsset('assets/web_3d/index.html');

    _controller = controller;

    // Safety fallback: Ensure transition overlay dismisses within 2 seconds
    Future.delayed(const Duration(milliseconds: 2000), () {
      if (mounted) {
        ref.read(livingWorldNotifierProvider.notifier).setSceneReady();
      }
    });
  }

  void _handleJavaScriptMessage(String rawJson) {
    try {
      final data = jsonDecode(rawJson) as Map<String, dynamic>;
      final type = data['type'] as String?;
      final payload = data['data'];

      final notifier = ref.read(livingWorldNotifierProvider.notifier);

      switch (type) {
        case 'scene_ready':
          notifier.setSceneReady();
          break;

        case 'object_tapped':
        case 'hotspot_clicked':
          if (payload is Map<String, dynamic>) {
            notifier.onObjectTapped(payload);
          }
          break;

        case 'environment_changed':
          if (payload is Map<String, dynamic> && payload['environmentId'] != null) {
            notifier.switchEnvironment(payload['environmentId'] as String);
          }
          break;

        case 'preset_changed':
          if (payload is Map<String, dynamic> && payload['preset'] != null) {
            notifier.setCameraPreset(payload['preset'] as String);
          }
          break;
      }
    } catch (e) {
      debugPrint('⚠️ [LivingWorld3D] Bridge parsing error: $e');
    }
  }

  void _syncStateToJs(String env, String preset, String atmosphere) {
    if (!_isControllerReady) return;
    _controller.runJavaScript('''
      if (window.Smriti3D) {
        window.Smriti3D.switchEnvironment('$env');
        window.Smriti3D.setCameraPreset('$preset');
        window.Smriti3D.setAtmosphere('$atmosphere');
      }
    ''');
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (!_isControllerReady) return;

    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.hidden) {
      // Pause WebGL rendering loop when backgrounded to preserve battery
      _controller.runJavaScript('window.Smriti3D?.pauseRendering();');
      ref.read(livingWorldNotifierProvider.notifier).setPaused(true);
    } else if (state == AppLifecycleState.resumed) {
      // Resume WebGL rendering when app returns to foreground
      _controller.runJavaScript('window.Smriti3D?.resumeRendering();');
      ref.read(livingWorldNotifierProvider.notifier).setPaused(false);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Listen for reactive changes to state and dispatch to JavaScript
    ref.listen(livingWorldNotifierProvider, (previous, next) {
      if (!_isControllerReady) return;

      if (previous?.currentEnvironment != next.currentEnvironment) {
        _controller.runJavaScript("window.Smriti3D?.switchEnvironment('${next.currentEnvironment}');");
      }
      if (previous?.currentCameraPreset != next.currentCameraPreset) {
        _controller.runJavaScript("window.Smriti3D?.setCameraPreset('${next.currentCameraPreset}');");
      }
      if (previous?.atmosphere != next.atmosphere) {
        _controller.runJavaScript("window.Smriti3D?.setAtmosphere('${next.atmosphere}');");
      }
      if (previous?.breeze != next.breeze) {
        _controller.runJavaScript("window.Smriti3D?.setBreeze(${next.breeze});");
      }
      if (previous?.steam != next.steam) {
        _controller.runJavaScript("window.Smriti3D?.setSteam(${next.steam});");
      }
      if (previous?.isPaused != next.isPaused) {
        if (next.isPaused) {
          _controller.runJavaScript('window.Smriti3D?.pauseRendering();');
        } else {
          _controller.runJavaScript('window.Smriti3D?.resumeRendering();');
        }
      }
    });

    final isSceneReady = ref.watch(
      livingWorldNotifierProvider.select((s) => s.isSceneReady),
    );

    return Stack(
      children: [
        // WebGL Canvas filling 100% of viewport
        Positioned.fill(
          child: WebViewWidget(controller: _controller),
        ),

        // Smooth initial warm transition overlay while WebGL loads
        if (!isSceneReady)
          Positioned.fill(
            child: Container(
              color: AppColors.ivoryBackground,
              child: const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(
                      color: AppColors.goldPrimary,
                      strokeWidth: 2.5,
                    ),
                    SizedBox(height: 16),
                    Text(
                      'Entering your sanctuary...',
                      style: TextStyle(
                        color: AppColors.brownMuted,
                        fontSize: 14,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
