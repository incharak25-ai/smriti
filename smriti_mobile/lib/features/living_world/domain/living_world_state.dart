/// State of the 3D Living World Environment
class LivingWorldState {
  final String currentEnvironment;
  final String currentCameraPreset;
  final String atmosphere;
  final double breeze;
  final double steam;
  final bool isSceneReady;
  final bool isPaused;
  final Map<String, dynamic>? tappedObject;

  const LivingWorldState({
    this.currentEnvironment = 'home',
    this.currentCameraPreset = 'overview',
    this.atmosphere = 'morning',
    this.breeze = 1.0,
    this.steam = 1.0,
    this.isSceneReady = true,
    this.isPaused = false,
    this.tappedObject,
  });

  LivingWorldState copyWith({
    String? currentEnvironment,
    String? currentCameraPreset,
    String? atmosphere,
    double? breeze,
    double? steam,
    bool? isSceneReady,
    bool? isPaused,
    Map<String, dynamic>? tappedObject,
    bool clearTappedObject = false,
  }) {
    return LivingWorldState(
      currentEnvironment: currentEnvironment ?? this.currentEnvironment,
      currentCameraPreset: currentCameraPreset ?? this.currentCameraPreset,
      atmosphere: atmosphere ?? this.atmosphere,
      breeze: breeze ?? this.breeze,
      steam: steam ?? this.steam,
      isSceneReady: isSceneReady ?? this.isSceneReady,
      isPaused: isPaused ?? this.isPaused,
      tappedObject: clearTappedObject ? null : (tappedObject ?? this.tappedObject),
    );
  }
}
