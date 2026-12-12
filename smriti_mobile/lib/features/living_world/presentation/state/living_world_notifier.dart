import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/living_world_state.dart';

final livingWorldNotifierProvider =
    StateNotifierProvider<LivingWorldNotifier, LivingWorldState>((ref) {
  return LivingWorldNotifier();
});

/// Riverpod StateNotifier controlling the 3D Living World
class LivingWorldNotifier extends StateNotifier<LivingWorldState> {
  LivingWorldNotifier() : super(_calculateInitialState());

  static LivingWorldState _calculateInitialState() {
    final hour = DateTime.now().hour;
    String initialAtmosphere = 'morning';
    if (hour >= 12 && hour < 17) {
      initialAtmosphere = 'afternoon';
    } else if (hour >= 17 && hour < 21) {
      initialAtmosphere = 'sunset';
    } else if (hour >= 21 || hour < 5) {
      initialAtmosphere = 'night';
    }

    return LivingWorldState(
      currentEnvironment: 'home',
      currentCameraPreset: 'overview',
      atmosphere: initialAtmosphere,
    );
  }

  void setSceneReady() {
    state = state.copyWith(isSceneReady: true);
  }

  void switchEnvironment(String envId) {
    state = state.copyWith(
      currentEnvironment: envId,
      currentCameraPreset: 'overview',
    );
  }

  void setCameraPreset(String preset) {
    state = state.copyWith(currentCameraPreset: preset);
  }

  void setAtmosphere(String atmosphere) {
    state = state.copyWith(atmosphere: atmosphere);
  }

  void setBreeze(double breeze) {
    state = state.copyWith(breeze: breeze);
  }

  void setSteam(double steam) {
    state = state.copyWith(steam: steam);
  }

  void setPaused(bool isPaused) {
    state = state.copyWith(isPaused: isPaused);
  }

  void onObjectTapped(Map<String, dynamic> objectData) {
    state = state.copyWith(tappedObject: objectData);
  }

  void clearTappedObject() {
    state = state.copyWith(clearTappedObject: true);
  }
}
